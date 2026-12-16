# publikavimo-agentas — 2026-12-16T1157

- paleidimas: #946 (manual)
- trukmė: 1342s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash
- backlog: NEIŠSTUMTA: 6 commit'ų nepraėjo turinio vartų (91 failų) — garsas: KLAIDA —  | Sugeneruok iš naujo: .venv/bin/python scripts/generate_audio.py --all. Laukia: 59c32f04 [sistema] darbinės kopijos likutis prieš publikavimo-agentas paleidimą; 0cd5808d [sistema] darbinės kopijos likutis prieš simuliaciju-inzinierius paleidimą; d861e535 [sistema] darbinės kopijos likutis prieš kurejas paleidimą. Sprendžia žmogus arba kūrusysis vaidmuo, o ne publikavimas.

## Ataskaita

│ scripts/check_audio.py
│ @@ -40,6 +40,7 @@
│  import argparse
│  import array
│  import json
│ +import os
│  import pathlib
│  import shutil
│  import subprocess
│ @@ -48,9 +49,37 @@
│  ROOT = pathlib.Path(__file__).resolve().parent.parent
│  sys.path.insert(0, str(ROOT / "scripts"))
│
│ +importselves = None
│  import generate_audio  # noqa: E402
│
│  AUDIO = ROOT / "assets" / "audio" / "lt"
│ +
│ +# Įrankių paieška. Bėgiklio `suprask-agent@.service` PATH'as siauras
│ +# (`~/.local/bin` ir sisteminiai katalogai), o `ffmpeg`/`ffprobe` gyvena
│ +# Hermes įrankių kataloge `~/.hermes/tools/ffmpeg-*/bin`. Todėl 2026-12-16
│ +# (#946) publikavimo vartai (`push_backlog` → `run_checks` → šis failas)
│ +# krito kiekvieną kartą: „22 050 Hz patikra neatlikta — nėra ffprobe“,
│ +# nors įrašai sveiki. Paieška nepraleidžia patikros: nerastas įrankis
│ +# vis tiek yra KLAIDA (LL-175, #914).
│ +TOOL_DIRS: tuple[pathlib.Path, ...] = (
│ +    pathlib.Path.home() / ".hermes" / "tools",
│ +    pathlib.Path.home() / ".local" / "bin",
│ +)
│ +
│ +
│ +def tool_path(name: str) -> str:
│ +    """Įrankio kelias: pirmiausia PATH, paskui žinomi įranki knjiž KATALOGAI."""
│ +    found = shutil.which(name)
│ +    if found:
│ +        return found
│ +    for base in TOOL_DIRS:
│ +        direct = base / name
│ +        if direct.is_file() and os.access(direct, os.X_OK):
│ +            return str(direct)
│ +        for cand in sorted(base.glob(f"*/bin/{name}")):
│ +            if cand.is_file() and os.access(cand, os.X_OK):
│ +                return str(cand)
│ +    return ""
│
│
│  def referenced(manifest: dict) -> set[str]:
│ scripts/check_audio.py
│ @@ -49,7 +49,6 @@
│  ROOT = pathlib.Path(__file__).resolve().parent.parent
│  sys.path.insert(0, str(ROOT / "scripts"))
│
│ -importselves = None
│  import generate_audio  # noqa: E402
│
│  AUDIO = ROOT / "assets" / "audio" / "lt"
│ scripts/check_audio.py
│ @@ -67,7 +67,7 @@
│
│
│  def tool_path(name: str) -> str:
│ -    """Įrankio kelias: pirmiausia PATH, paskui žinomi įranki knjiž KATALOGAI."""
│ +    """Įrankio kelias: pirmiausia PATH, paskui žinomi įrankių katalogai."""
│      found = shutil.which(name)
│      if found:
│          return found
│ scripts/check_audio.py
│ @@ -101,7 +101,7 @@
│  def _pcm(path: pathlib.Path, rate: int = 8000) -> array.array:
│      """Įrašo signalas kaip 16 bitų PCM (8 kHz — pakanka balsui atpažinti)."""
│      out = subprocess.run(
│ -        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1",
│ +        [tool_path("ffmpeg") or "ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1",
│           "-ar", str(rate), "-"], capture_output=True,
│      ).stdout
│      samples = array.array("h")
│ scripts/check_audio.py
│ @@ -204,7 +204,7 @@
│                      problems.append(f"{item['where']}: mišinio dalis „{part}“ "
│                                      "nėra modulio pokalbio replika")
│
│ -    if not decls or not shutil.which("ffmpeg"):
│ +    if not decls or not tool_path("ffmpeg"):
│          return problems
│      for item in decls:
│          entry = manifest.get(item["key"])
│ scripts/check_audio.py
│ @@ -248,7 +248,8 @@
│              # (c) Nukirpimas: mišinys neturi būti trumpesnis už ilgiausią repliką.
│              def dur(p: pathlib.Path) -> float:
│                  out = subprocess.run(
│ -                    ["ffprobe", "-v", "error", "-show_entries", "format=duration",
│ +                    [tool_path("ffprobe") or "ffprobe", "-v", "error",
│ +                     "-show_entries", "format=duration",
│                       "-of", "csv=p=0", str(p)], capture_output=True, text=True,
│                  ).stdout.strip()
│                  try:
│ scripts/check_audio.py
│ @@ -342,7 +342,8 @@
│      engine_failed: list[str] = []
│      engine_skip = ""
│      if probe_engine:
│ -        if not shutil.which("ffprobe"):
│ +        ffprobe_bin = tool_path("ffprobe")
│ +        if not ffprobe_bin:
│              engine_skip = "nėra ffprobe"
│          else:
│              for text in texts:
│ @@ -355,7 +356,7 @@
│                      if not path.exists():
│                          continue
│                      proc = subprocess.run(
│ -                        ["ffprobe", "-v", "error", "-select_streams", "a:0",
│ +                        [ffprobe_bin, "-v", "error", "-select_streams", "a:0",
│                           "-show_entries", "stream=sample_rate", "-of", "csv=p=0", str(path)],
│                          capture_output=True, text=True,
│                      )
│ scripts/probe_audio_engine_unmeasured.py
│ @@ -58,16 +58,18 @@
│      """Pakeičia tik `ffprobe` kvietimus; `ffmpeg` (dvibalsių signalas) lieka tikras."""
│      def run(*a, **k):
│          argv = a[0] if a else k.get("args")
│ -        if isinstance(argv, (list, tuple)) and argv and argv[0] == "ffprobe":
│ +        if isinstance(argv, (list, tuple)) and argv and os.path.basename(str(argv[0])) == "ffprobe":
│              return fake_proc(rc, out)
│          return orig_run(*a, **k)
│      return types.SimpleNamespace(run=run)
│
│
│ -# P1: ffprobe nėra.
│ +# P1: ffprobe nėra (PATH ir žinomi įrankių katalogai tušti).
│  orig_shutil, orig_subprocess = ca.shutil, ca.subprocess
│ +orig_dirs = ca.TOOL_DIRS
│  try:
│      ca.shutil = types.SimpleNamespace(which=lambda _name: None)
│ +    ca.TOOL_DIRS = ()
│      d = ca.check(probe_engine=True)
│      check("P1 be ffprobe: ok False",
│            d["ok"] is False, f"ok={d['ok']}")
│ scripts/probe_audio_engine_unmeasured.py
│ @@ -80,6 +80,7 @@
│            d["engine_probed"] is False, f"engine_probed={d['engine_probed']}")
│  finally:
│      ca.shutil, ca.subprocess = orig_shutil, orig_subprocess
│ +    ca.TOOL_DIRS = orig_dirs
│
│  # P2: ffprobe yra, visi 22 050 Hz (subprocess.run – vietinis stub, ne tikras ffprobe).
│  try:
│ scripts/probe_audio_engine_unmeasured.py
│ @@ -124,9 +124,11 @@
│  finally:
│      ca.shutil, ca.subprocess, ca.generate_audio = orig_shutil, orig_subprocess, or

… PRALEISTA 21358 SIMBOLIŲ IŠ 39358 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00946/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

eatlikta“). Bet bėgiklio `suprask-agent@.service` PATH'as (`/home/zoltanas/.local/bin` + sisteminiai katalogai) neturi Hermes įrankių katalogo `~/.hermes/tools/ffmpeg-*/bin`, kuriame gyvena `ffmpeg` ir `ffprobe`. Todėl `run_checks()` / `push_backlog()` vartai krito kiekvieną bėgimą („garsas: KLAIDA — … Sugeneruok iš naujo…“), 941–945 paleidimai atmesti, o 946 pradžioje 6 commit'ai (91 failas) liko neišstumti — nors tame pačiame medyje ranka paleistas tas pats `.venv/bin/python scripts/check_audio.py` grąžina 0 ir „9256/9256, ffprobe patikrinti 9256 įrašai“. Tas pats failas: raudonas bėgiklio apvalkale, žalias interaktyviame apvalkale.
│  - **Priežastis:** `shutil.which("ffprobe")` ieško tik `PATH`. Hermes shell į PATH įtraukia ~/.hermes/tools katalogą, o systemd unit — ne. Patikra gera, bet įrankio paieška priklauso nuo to, kas paleido, o ne nuo duomenų; todėl vartas matavo aplinką ir slėpė turinio būseną. Tai ne LL-38 (slenkstis) ir ne LL-175 (tyli žalia, kai įrankio nėra — dabar raudona teisingai), o tos pačios šeimos atvejis: vartas, kurį galima paleisti keliais keliais, turi visais duoti tą patį atsakymą.
│ -- **Taisyklė:** (1) Įrankio paieška turi apimti ir žinomus įrankių katalogus, ne tik `PATH`; neradus — vis tiek KLAIDA (patikra lieka „neišmatuota“, ne „žalia“ — LL-175). (2) Skirtingi paleidimo keliai (interaktyvus shell, systemd bėgiklis, CI) matarikia tą patį dalyką: paleisk tą patį įrankį su bėgiklio PATH prieš taisymą ir po. (3) Publikavimo ar kūrimo žingsnis, kuris krenta tik bėgiklyje, gali būti ne turinio klaida — pirmiau paleisk tą patį įrankį ranka tame pačiame medyje ir palygink rc.
│ +- **Taisyklė:** (1) Įrankio paieška turi apimti ir žinomus įrankių katalogus, ne tik `PATH`; neradus — vis tiek KLAIDA (patikra lieka „neišmatuota“, ne „žalia“ — LL-175). (2) Skirtingi paleidimo keliai (interaktyvus shell, (systemd bėgiklis, CI) matuoja tą patį dalyką: paleisk tą patį įrankį su bėgiklio PATH prieš taisymą ir po. (3) Publikavimo ar kūrimo žingsnis, kuris krenta tik bėgiklyje, gali būti ne turinio klaida — pirmiau paleisk tą patį įrankį ranka tame pačiame medyje ir palygink rc.
│  - **Patikra:** prieš: `env PATH=/home/zoltanas/.local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin .venv/bin/python scripts/check_audio.py` → rc 1 „KLAIDA: 22 050 Hz (Piper balso) patikra neatlikta — nėra ffprobe“; po pataisos: tas pats → rc 0 „✔ Garsas pilnas: 4628 tekstų, 9256 įrašų … ffprobe patikrinti 9256 įrašai“. `python3 scripts/probe_audio_engine_unmeasured.py` → 15/15; be įrankio: `env PATH=/nonexistent HOME=/nonexistent .venv/bin/python scripts/check_audio.py` → rc 1 „nėra ffprobe“ (patikra nepraleista).
│ /home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/ll330.md
│ @@ -3,5 +3,5 @@
│
│  - **Simptomas:** 2026-12-15 #914 `check_audio.py` 22 050 Hz patikrą padarė privaloma (be `ffprobe` → KLAIDA „neatlikta“). Bet bėgiklio `suprask-agent@.service` PATH'as (`/home/zoltanas/.local/bin` + sisteminiai katalogai) neturi Hermes įrankių katalogo `~/.hermes/tools/ffmpeg-*/bin`, kuriame gyvena `ffmpeg` ir `ffprobe`. Todėl `run_checks()` / `push_backlog()` vartai krito kiekvieną bėgimą („garsas: KLAIDA — … Sugeneruok iš naujo…“), 941–945 paleidimai atmesti, o 946 pradžioje 6 commit'ai (91 failas) liko neišstumti — nors tame pačiame medyje ranka paleistas tas pats `.venv/bin/python scripts/check_audio.py` grąžina 0 ir „9256/9256, ffprobe patikrinti 9256 įrašai“. Tas pats failas: raudonas bėgiklio apvalkale, žalias interaktyviame apvalkale.
│  - **Priežastis:** `shutil.which("ffprobe")` ieško tik `PATH`. Hermes shell į PATH įtraukia ~/.hermes/tools katalogą, o systemd unit — ne. Patikra gera, bet įrankio paieška priklauso nuo to, kas paleido, o ne nuo duomenų; todėl vartas matavo aplinką ir slėpė turinio būseną. Tai ne LL-38 (slenkstis) ir ne LL-175 (tyli žalia, kai įrankio nėra — dabar raudona teisingai), o tos pačios šeimos atvejis: vartas, kurį galima paleisti keliais keliais, turi visais duoti tą patį atsakymą.
│ -- **Taisyklė:** (1) Įrankio paieška turi apimti ir žinomus įrankių katalogus, ne tik `PATH`; neradus — vis tiek KLAIDA (patikra lieka „neišmatuota“, ne „žalia“ — LL-175). (2) Skirtingi paleidimo keliai (interaktyvus shell, (systemd bėgiklis, CI) matuoja tą patį dalyką: paleisk tą patį įrankį su bėgiklio PATH prieš taisymą ir po. (3) Publikavimo ar kūrimo žingsnis, kuris krenta tik bėgiklyje, gali būti ne turinio klaida — pirmiau paleisk tą patį įrankį ranka tame pačiame medyje ir palygink rc.
│ +- **Taisyklė:** (1) Įrankio paieška turi apimti ir žinomus įrankių katalogus, ne tik `PATH`; neradus — vis tiek KLAIDA (patikra lieka „neišmatuota“, ne „žalia“ — LL-175). (2) Skirtingi paleidimo keliai (interaktyvus shell, systemd bėgiklis, CI) matuoja tą patį dalabe dalyką: paleisk tą patį įrankį su bėgiklio PATH prieš taisymą ir po. (3) Publikavimo ar kūrimo žingsnis, kuris krenta tik bėgiklyje, gali būti ne turinio klaida — pirmiau paleisk tą patį įrankį ranka tame pačiame medyje ir palygink rc.
│  - **Patikra:** prieš: `env PATH=/home/zoltanas/.local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin .venv/bin/python scripts/check_audio.py` → rc 1 „KLAIDA: 22 050 Hz (Piper balso) patikra neatlikta — nėra ffprobe“; po pataisos: tas pats → rc 0 „✔ Garsas pilnas: 4628 tekstų, 9256 įrašų … ffprobe patikrinti 9256 įrašai“. `python3 scripts/probe_audio_engine_unmeasured.py` → 15/15; be įrankio: `env PATH=/nonexistent HOME=/nonexistent .venv/bin/python scripts/check_audio.py` → rc 1 „nėra ffprobe“ (patikra nepraleista).
│ /home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/ll330.md
│ @@ -3,5 +3,5 @@
│
│  - **Simptomas:** 2026-12-15 #914 `check_audio.py` 22 050 Hz patikrą padarė privaloma (be `ffprobe` → KLAIDA „neatlikta“). Bet bėgiklio `suprask-agent@.service` PATH'as (`/home/zoltanas/.local/bin` + sisteminiai katalogai) neturi Hermes įrankių katalogo `~/.hermes/tools/ffmpeg-*/bin`, kuriame gyvena `ffmpeg` ir `ffprobe`. Todėl `run_checks()` / `push_backlog()` vartai krito kiekvieną bėgimą („garsas: KLAIDA — … Sugeneruok iš naujo…“), 941–945 paleidimai atmesti, o 946 pradžioje 6 commit'ai (91 failas) liko neišstumti — nors tame pačiame medyje ranka paleistas tas pats `.venv/bin/python scripts/check_audio.py` grąžina 0 ir „9256/9256, ffprobe patikrinti 9256 įrašai“. Tas pats failas: raudonas bėgiklio apvalkale, žalias interaktyviame apvalkale.
│  - **Priežastis:** `shutil.which("ffprobe")` ieško tik `PATH`. Hermes shell į PATH įtraukia ~/.hermes/tools katalogą, o systemd unit — ne. Patikra gera, bet įrankio paieška priklauso nuo to, kas paleido, o ne nuo duomenų; todėl vartas matavo aplinką ir slėpė turinio būseną. Tai ne LL-38 (slenkstis) ir ne LL-175 (tyli žalia, kai įrankio nėra — dabar raudona teisingai), o tos pačios šeimos atvejis: vartas, kurį galima paleisti keliais keliais, turi visais duoti tą patį atsakymą.
│ -- **Taisyklė:** (1) Įrankio paieška turi apimti ir žinomus įrankių katalogus, ne tik `PATH`; neradus — vis tiek KLAIDA (patikra lieka „neišmatuota“, ne „žalia“ — LL-175). (2) Skirtingi paleidimo keliai (interaktyvus shell, systemd bėgiklis, CI) matuoja tą patį dalabe dalyką: paleisk tą patį įrankį su bėgiklio PATH prieš taisymą ir po. (3) Publikavimo ar kūrimo žingsnis, kuris krenta tik bėgiklyje, gali būti ne turinio klaida — pirmiau paleisk tą patį įrankį ranka tame pačiame medyje ir palygink rc.
│ +- **Taisyklė:** (1) Įrankio paieška turi apimti ir žinomus įrankių katalogus, ne tik `PATH`; neradus — vis tiek KLAIDA (patikra lieka „neišmatuota“, ne „žalia“ — LL-175). (2) Skirtingi paleidimo keliai (interaktyvus shell, systemd bėgiklis, CI) matuoja tą patį dalyką: paleisk tą patį įrankį su bėgiklio PATH prieš taisymą ir po. (3) Publikavimo ar kūrimo žingsnis, kuris krenta tik bėgiklyje, gali būti ne turinio klaida — pirmiau paleisk tą patį įrankį ranka tame pačiame medyje ir palygink rc.
│  - **Patikra:** prieš: `env PATH=/home/zoltanas/.local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin .venv/bin/python scripts/check_audio.py` → rc 1 „KLAIDA: 22 050 Hz (Piper balso) patikra neatlikta — nėra ffprobe“; po pataisos: tas pats → rc 0 „✔ Garsas pilnas: 4628 tekstų, 9256 įrašų … ffprobe patikrinti 9256 įrašai“. `python3 scripts/probe_audio_engine_unmeasured.py` → 15/15; be įrankio: `env PATH=/nonexistent HOME=/nonexistent .venv/bin/python scripts/check_audio.py` → rc 1 „nėra ffprobe“ (patikra nepraleista).
Sprendimas: **ištaisyta** — 6 neišstumti commit'ai (80 publikuojamų failų, tarp j Baldwin jų 117-asis modulis `44-nulis-yra Adaptable skaicius`) buvo užblokuoti `check_audio.py` ffprobe vartų, nesalebėgiklio systemd PATH neturi Hermes įrankių katalogo; vartai pataisyti.

`python3 scripts/check_published.py` (šio bėgimo pradžioje, prieš pinimą):
- Repozitorija: 117 modulių; Paskelbta: 116 modulių (`grade-01`: repo 117, gyvai 116)
- Neišstumta: 6 commit'ai (80 publikuojamų failų); svetainė pastatyta iš `2529086e`, repo HEAD `59c32f04`
- `NESKELBTA (1): 44-nulis-yra-skaicius`; 74 trūksta garso failo; 4 pasenę pagrindiniai failai; 1 pasenęs kodas (`geometrija.js`); `path_unpinned` 1; `task_identity_unpinned` 1; rc 1
- Po pataisymų `--no-bytes`: liko tik „1 neskelbta; kelio seka skiriasi; 80 neišstumtas“ (t. y. deploy atsilikimas); `--path-order` 117/117 rc 0; `check_task_identity.py` 117/117 · PROBLEMŲ 0

Priežastis: #914 (2026-12-15) `check_audio.py` 22 050 Hz patikrą padarė privaloma, bet bėgiklio `suprask-agent@.service` PATH'e (`~/.local/bin` + sisteminiai katalogai) nėra `ffprobe` — jis gyvena `~/.hermes/tools/ffmpeg-*/bin`. Todėl `push_backlog()` vartai krito kaskart („garsas: KLAIDA — … Sugeneruok iš naujo“), 941–945 paleidimai atmesti, o 6 commit'ai liko neišstumti.

Ką pakeičiau (failai repo):
- `scripts/check_audio.py` — pridėta `tool_path(name)`: ieško PATH, paskui `TOOL_DIRS` (`~/.hermes/tools/*/bin/name`, `~/.local/bin/name`); naudojama ffprobe 22 050 Hz patikrai, `check_mixes()` ffmpeg vartui, `_pcm()` ir trukmės matavimui. Įrankio neradus — vis tiek KLAIDA (patikra nepraleista)
- `scripts/probe_audio_engine_unmeasured.py` — P1 be ffprobe (TOOL_DIRS=()), P5 su tuščiu HOME, `fake_subprocess` lygina `basename(argv[0])`
- `scripts/known_path_order.json` — užfiksuota 116→117 ID (#946; įterpimas 102 vietoje prieš `06-garso-isgavimas`)
- `scripts/known_task_identity.json` — užfiksuota 117/117 modulių (#946)
- `research/wiki/guidelines/pamokos.md` — LL-330 (naujas defekto tipas); `check_lessons.py` 330 įrašai
- `research/wiki/changelog.md` — įrašas „Publikavimo patikra #946: ištaisyta“

Patikra (realus paleidimas):
- Bėgiklio PATH su `.venv/bin/python`: prieš — rc 1 „KLAIDA: 22 050 Hz … neatlikta — nėra ffprobe“; po — rc 0 „✔ Garsas pilnas: 4628 tekstų, 9256 įrašų … ffprobe patikrinti 9256 įrašai“
- `probe_audio_engine_unmeasured.py` 15/15; `PATH=/nonexistent HOME=/nonexistent` → rc 1 „nėra ffprobe“ (patikra nepraleista)
- `validate_content.py --grade 1 --strict` 0/0; `check_registry.py --grade 1` 117 modulių / 523 užduočių / 117 sim / našlaičiai 0 / PROBLEMŲ 0; `check_language --grade 1 --strict` 0/0; `check_docs_facts` 0/0; `check_ui` 0/0; `check_art` ✔; `check_agents` rc 0; `--scope` rc 0

HTTP (realios užklausos, 12:15):
- `content/lt/grade-01/matematika/04-skaiciu-tiese.json` → 200 (4984 B = repo)
- `content/lt/grade-01/lietuviu-kalba/03-sakinio-zodziai.json` → 200 (5459 B = repo)
- `content/lt/grade-01/pasaulio-pazinimas/45-zmogaus-saraso-tema.json` → 200 (8428 B = repo)
- `matematika/44-nulis-yra-skaicius.json` → dar 404 (neišstumta iki bėgiklio push'o); neigiama kontrolė `99-nera.json` → 404

Bėgiklio `_publish()` paleidžia `push origin HEAD:refs/heads/main` su šiuo commit'u, tad kartu išstumia ir tuos 6 commit'us; po Pages statybos svetainė turi rodyti 117 modulių. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/**` neliesti; joks modulio ID nekeistas, nieko nešalinta, `git push` nedarytas. `ĮGYVENDINTA:` eilutės nėra — atvirų pasiūlymų šio vaidmens failams neįgyvendinau.

## klaidos

```
session_id: local-2ca5b904ec9f51b15ea9bdfa71c6158b1f164fb112e3b13021044b09ceeb42da
```
