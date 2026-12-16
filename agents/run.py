#!/usr/bin/env python3
"""
SUPRASK agentų bėgiklis (v2).

Vienas paleidimas = vienas vaidmuo = vienas įrašas `agents/runs.db`.
Registras yra vienintelis tiesos šaltinis dashboard'ui.

    python3 agents/run.py kritikas
    python3 agents/run.py ideator --trigger dashboard
    python3 agents/run.py kurejas --dry-run

Kiekvienas agentas privalo laikytis docs/SVIETIMAS-1-GAIRES.md.
"""

from __future__ import annotations

import argparse
import contextlib
import datetime as dt
import fcntl
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
import traceback
from contextlib import contextmanager
from pathlib import Path

import db
import scope as grade_scope
import pause as system_pause

ROOT = Path(__file__).resolve().parent.parent
AGENTS = ROOT / "agents"
LOG_DIR = AGENTS / "log"
WORK_DIR = AGENTS / "work"
PROPOSALS = AGENTS / "proposals"
STATE_FILE = AGENTS / "state.json"
LOCK_FILE = AGENTS / ".run.lock"      # bendras rašymo užraktas (flock)
WAIT_DIR = AGENTS / ".wait"           # eilės tvarka: viena eilutė vienam laukiančiajam
GIT_LOCK = AGENTS / ".git.lock"       # trumpas: git operacijos

def role_lock_file(role: str) -> Path:
    """Kiekvienas vaidmuo turi savo užraktą.

    Anksčiau buvo vienas bendras užraktas: kol kūrėjas dirbdavo ilgą eilę,
    visi kiti agentai tiesiog praleisdavo savo laiką. Dabar dubliuojasi tik
    tas pats vaidmuo, o git operacijos serializuojamos atskiru GIT_LOCK.
    """
    return AGENTS / f".run.{role}.lock"


#: Paleidimas, kurį šis procesas atidarė ir dar neuždarė.  Bet kokia lūžis
#: anksčiau palikdavo eilutę `running` amžiams — 2026-11-16 paleidimas #314 taip
#: „dirbo“ parą ir dashboard'as rodė agentą, kurio seniai nebuvo.  `__main__`
#: žemiau uždar įrašą prieš bet kokį išėjimą.
ACTIVE_RUN_ID: int | None = None


def begin_run(role: str, trigger: str, model: str, note: str = "") -> int:
    """`db.start_run`, bet įsimenamas, kad lūžis jį uždarų (žr. aukščiau)."""
    global ACTIVE_RUN_ID
    ACTIVE_RUN_ID = db.start_run(role, trigger, model, note)
    return ACTIVE_RUN_ID


def abandon_active_run(exc: BaseException) -> int | None:
    """Uždaro paleidimą, kurį lūžis būtų palikęs `running`.

    Niekada neliečia jau uždaryto įrašo: įprastas kelias pats išsikviečia
    `finish_run`, o ši funkcija tik užtikrina, kad lūžio atveju neliktų
    amžinai „veikiančios“ eilutės.  Grąžina uždarą `run_id` arba `None`.
    """
    global ACTIVE_RUN_ID
    run_id, ACTIVE_RUN_ID = ACTIVE_RUN_ID, None
    if not run_id:
        return None
    try:
        rows = [r for r in db.recent_runs(200) if int(r["id"]) == int(run_id)]
    except Exception:  # noqa: BLE001 — niekada negriaunam išėjimo dėl to
        return None
    row = rows[0] if rows else None
    if not row or (row.get("status") or "") != "running":
        return None
    try:
        started = dt.datetime.fromisoformat(
            (row.get("started") or "").replace(" ", "T")[:19])
        elapsed = max(0, int((dt.datetime.now() - started).total_seconds()))
    except (TypeError, ValueError):
        elapsed = 0
    reason = f"{type(exc).__name__}: {exc}".strip() or type(exc).__name__
    try:
        db.finish_run(
            int(run_id), "interrupted", 70, elapsed, "",
            f"Paleidėjas lūžo: {reason}"[:4000],
            detail=reason[:500],
        )
    except Exception:  # noqa: BLE001
        return None
    return int(run_id)


@contextmanager
def git_lock(timeout: int = 900):
    """Leidžia vienu metu atlikti tik vieną git veiksmą (commitas + push)."""
    handle = open(GIT_LOCK, "w")
    deadline = time.time() + timeout
    try:
        while True:
            try:
                fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except BlockingIOError:
                if time.time() > deadline:
                    raise TimeoutError("git užraktas užimtas ilgiau nei laukta")
                time.sleep(5)
        yield
    finally:
        try:
            fcntl.flock(handle, fcntl.LOCK_UN)
        finally:
            handle.close()

HERMES = os.environ.get("SUPRASK_HERMES_BIN") or shutil.which("hermes") or "/home/zoltanas/.local/bin/hermes"

# Atsarginis profilis, jei pagrindinio providerio raktas atmetamas (401/429).
FALLBACK_PROFILE = os.environ.get("SUPRASK_FALLBACK_PROFILE", "deepseek41flash")

# Požymiai, kad tai providerio klaida, o ne atsakymas.
FAIL_MARKERS = (
    "rejected your api key",
    "http 401",
    "http 429",
    "can't be reached",
    "provider said",
    "rate limit",
)

# Infrastruktūros, o NE turinio gedimas: modelio vartai atsisakė priimti užduotį
# (`runtime_draining`, `update_paused`), ryšys nutrūko arba provideris prašė
# palaukti. 2026-11-14 trys tokie paleidimai (#281–#283) truko po 5 s, bet
# kiekvienas „paskelbė“ savo paties žurnalą (`agents/log/kurejas-…md`) ir taip
# visam laikui užblokavo tris eilės pasiūlymus (#14726, #15045, #15581).
# Toks gedimas negali būti verčiamas turinio sprendimu: jo metu modelis net
# negavo užduoties, todėl pasiūlymas grąžinamas į eilę, o neblokuojamas.
INFRA_MARKERS = (
    "runtime_draining",
    "update_paused",
    "gateway draining",
    "couldn't start the model connection",
    "connection refused",
    "connection reset",
    "temporarily unavailable",
    "http 502",
    "http 503",
    "http 504",
)

# Kiek kartų tas pats pasiūlymas grąžinamas į eilę po infrastruktūros gedimo,
# kol sustojama. Be ribos eilė suktųsi amžinai, jei vartai neveikia visą dieną.
INFRA_MAX_ATTEMPTS = 3

# ---------------------------------------------------------------------------
# Providerio KVOTA — ketvirta nesėkmės rūšis, kurią sistema iki 2026-12-11
# skaitė kaip turinio gedimą. Matuota `runs.db`: dešimt `kalbu-redaktorius`
# paleidimų iš eilės po ~1210 s (`#832`–`#843`), visi „Pakeista tik paleidimo
# ataskaita“ — 3,4 valandos vieno lango ir nulis failų. Priežastis ne modulis:
# `education41-gemini` raktas yra nemokamo lygio (20 užklausų per parą), o
# `deepseek41flash` tą pačią popietę atsakė „insufficient credits“. Bėgiklis
# tokį atsakymą klasifikavo `failed` (t. y. „vaidmuo dirbo ir nepavyko“), tad:
#   1) eilė laikė jį modulio klaida ir ėjo prie kito modulio — 10 kartų;
#   2) kiekvienas bandymas vėl laukė ~20 min to paties atsakymo.
# Todėl trys dalys: (a) kvota = `infra`, ne `failed`; (b) profilis, gavęs
# kvotos atsakymą, rašomas į `agents/.cooldown/<profilis>` ir kitus paleidimus
# praleidžiamas be laukimo; (c) jei kvotos atsakymas ateina per pirmas
# minutes ir dar nėra nė vieno darbo failo — procesas nutraukiamas iškart
# (`run_cmd`), nes laukti daugiau nėra ko.
# ---------------------------------------------------------------------------
QUOTA_MARKERS = (
    "insufficient credits",
    "insufficient_quota",
    "rate limit exceeded",
    "too_many_requests",
    "rejected your api key",
    "http 401",
    "http 429",
)

# siauresnis sąrašas TIK procesui žudyti. Skirtumas sąmoningas: platųjį
# sąrašą galima taikyti tik PO paleidimo (kai jau žinoma, kad darbo failų
# nėra), o žudymas vyksta tuo metu, kai vaidmuo dar gali rašyti ataskaitą —
# todėl čia tik tos frazės, kurių pats vaidmuo neparašo, nes jos ateina iš
# providerio adapterio (`provider said: …`, `Gemini HTTP 429 …`).
HARD_QUOTA_MARKERS = (
    "too_many_requests",
    "insufficient_quota",
    "insufficient credits to make this request",
    "rate limit exceeded for model",
    "rate-limited every one of",
    "rejected your api key",
)

# Kiek sekundžių nuo paleidimo pradžios dar verta laukti kvotos atsakymo.
# Hermes 429 kartoja 3 kartus su ilgomis pauzėmis; matuota 1210 s vienam
# paleidimui. Po šio lango atsakymas jau nebeatneš darbo.
QUOTA_ABORT_S = 180

COOLDOWN_DIR = AGENTS / ".cooldown"
COOLDOWN_DEFAULT_S = 1800
COOLDOWN_MAX_S = 8 * 3600

# Šio paleidimo ataskaita. Ji nėra DARBAS: bėgiklis ją rašo pats, todėl ji
# atsiranda ir tada, kai modelis nepradėjo darbo. Kol žurnalas buvo skaičiuojamas
# kaip pakeistas failas, 5 s gedimas atrodė kaip „paskelbta 1 failų“, o eilės
# apsauga („0 failų = ne bandymas“) niekada negalėjo suveikti.
LOG_PREFIX = "agents/log/"

# Pasiūlymų tipai, kurie KURIA naują failą. Tik jiems galioja „jau sukurtas =
# nebe darbas“ taisyklė; `kritika`, `ux` ir `atitiktis` apie esamą modulį turi
# egzistuojantį tikslą teisėtai, nes jų darbas — jį taisyti (#22168).
CREATION_TYPES = ("tema", "metodas")

# Laukimo užraktui ribos (#516). Viena bendra 900 s riba buvo trumpesnė už tai,
# ko laukiama: eilės vaidmens vienas darbas trunka iki 2098 s (p95, `runs.db`
# 2026-11-24), o `kurejas` eilė laiko užraktą dar ilgiau. Todėl paleidimas,
# atėjęs eilės lango metu, dūsdavo po 15 min ir visas jo dienos darbas dingdavo:
# 6 `skipped` paleidimai, 5 iš jų — būtent `Užraktas užimtas ilgiau nei 900 s`.
# `kritikas` (14:00) krisdavo į `kalbu-redaktorius` eilę (13:10, iki 4 modulių)
# kiekvieną antradienį/penktadienį — 2 iš 7 paleidimų = 28 % jo darbo.
#
# 2026-11-30 (#662) išmatuota, kad ir tos dvi statinės ribos pralaimi:
# 41 iš 174 paleidimų (7 d.) vis dar baigėsi `skipped: lock`, o TIKRO laikytojo
# pabaiga buvo pasiekiama per vid. 16 min po laukimo pradžios. Priežastis ne
# per mažas skaičius, o tai, kad laukiama NE to, kas laiko užraktą: 900 s
# biudžetas taikomas ir `publikavimo-agentui` (median 426 s), ir `kritikui`
# (median 432 s, p90 4553 s). Be to, paėmęs užraktą laikytojas užrašo į
# `runs.db` SAVO terminą — `started + ROLES[role]["timeout"]`, po kurio jis
# būtinai baigsis. Todėl biudžetas skaičiuojamas iš laikytojo termino, o
# statinės ribos lieka tik tam atvejui, kai laikytojo eilutės rasti nepavyksta.
LOCK_WAIT_DEFAULT = 900
LOCK_WAIT_QUEUE = 2700
# Kiek vėliau nei laikytojo terminas dar verta laukti: laikytojas terminą
# pasiekia retai (jis skirtas biudžetui, ne trukmei), todėl lubos yra
# `HOLDER_DEADLINE_MAX`, o rezervas dengia commit'o + push'o likutį.
HOLDER_DEADLINE_SLACK = 120
# Lubos NĖRA „kiek trunka darbas“ — jos yra SAUGIKLIS nuo amžino laukimo, kai
# laikytojo eilutės `runs.db` nėra (pvz. procesas žuvo palikęs `running`).
# `HOLDER_DEADLINE_MAX` — vieno laikytojo indėlio lubos; `LOCK_WAIT_TOTAL_MAX` —
# VISOS eilės lubos, kad keičiantis laikytojams laukimas neliktų beribis.
# 2026-12-01 išmatuota (diskrečiųjų įvykių modelis, 146 realūs paleidimai
# atkartoti 1:1): kai užraktą ima TIK eilės tvarka (FIFO), ilgiausias būtinas
# laukimas yra 19189 s, todėl 6 h luba išgelbsti visus 45 prarastus paleidimus,
# o 4,5 h — 41/45, 2 h — tik 21/45.
HOLDER_DEADLINE_MAX = 21600
LOCK_WAIT_TOTAL_MAX = 21600

# Kiek laiko žymė `agents/.wait/<role>` laikoma galiojančia. Žymė atnaujinama
# kas `WAIT_POLL_S`, kol paleidimas laukia; pasenusi (lūžusio proceso) ignoruojama.
WAIT_MARKER_FRESH_S = 300
# Kaip dažnai laukiantysis tikrina eilę ir užraktą. 10 s yra kompromisas:
# dažniau — bereikalingas `/proc/locks` skaitymas, rečiau — prarastas laikas
# tarp atleidimo ir paėmimo (FIFO tvarka tai nebekeičia, tik trukmę).
WAIT_POLL_S = 10

# Dokumentai, kuriuose kiekvienas modulis keičia skaičių (#5400). Juos perrašo
# `scripts/sync_docs_facts.py`; bėgiklis prideda juos prie publikuojamų failų,
# kad commit'as būtų vientisas (modulis + teisingi skaičiai).
DOC_TARGETS = (
    "README.md",
    "docs/ARCHITEKTURA.md",
    "content/lt/grades.json",
    "research/wiki/grades/01/index.md",
    "research/wiki/grades/README.md",
)

# Ataskaitos dydžio riba (#4455). Iki šios datos ataskaita buvo VISAS modelio
# stdout su įrankių išklotinėmis: 2026-11-08 — 139 failai / 2,9 MB, 2026-11-17 —
# 399 failai / 8,0 MB (mediana 14 KB, didžiausias 83 KB). Kadangi ataskaitos
# patenka į git (#484), jų dydis yra repo dydis, o GitHub Pages publikuoja repo.
# Nuo čia rašoma pradžia ir pabaiga, o vidurys (įrankių išklotinės) lieka
# `agents/work/<vaidmuo>/<paleidimas>/ataskaita-visa.md` — katalogas ignoruojamas.
# Riba NIEKADA neturi būti tyli (LL-37): žymė pasako, kiek simbolių praleista ir
# kur yra visas tekstas.
REPORT_HEAD = 6000
REPORT_TAIL = 12000
REPORT_MAX = REPORT_HEAD + REPORT_TAIL


def infra_reason(*texts: str) -> str:
    """Trumpa infrastruktūros gedimo priežastis arba `""`, jei jo nebuvo.

    Kvota (`HTTP 429`, „insufficient credits“) yra ta pati klasė kaip
    „draining“: modelis negavo užduoties, todėl paleidimas negali būti
    skaitomas kaip turinio verdiktas (žr. `QUOTA_MARKERS`).
    """
    blob = " ".join(t or "" for t in texts).lower()
    for marker in INFRA_MARKERS:
        if marker in blob:
            return marker
    return quota_reason(*texts)


def quota_reason(*texts: str) -> str:
    """Providerio kvotos atsisakymas tekste arba `""`.

    Platusis sąrašas: taikomas tik PO paleidimo, kai jau žinoma, kad darbo
    failų nėra. Vaidmens tekste žodis „429“ gali pasitaikyti teisėtai
    (pvz. sveikatos inspektorius, radęs lūžusią nuorodą), todėl vienas
    skaičius čia dar nereiškia kvotos — reikia providerio frazės.
    """
    blob = " ".join(t or "" for t in texts).lower()
    for marker in QUOTA_MARKERS:
        if marker in blob:
            return marker
    return ""


def quota_abort_hit(*texts: str) -> bool:
    """Ar galima NUTRAUKTI procesą dėl kvotos (tik providerio frazės)."""
    blob = " ".join(t or "" for t in texts).lower()
    return any(marker in blob for marker in HARD_QUOTA_MARKERS)


def parse_retry_after(text: str) -> int:
    """Kiek sekundžių provideris prašo palaukti, iš jo paties pranešimo.

    `… retry in 16h32m34s …` → 59554; `… retry in 33m …` → 1980; jei laiko
    nėra — 0 (tada galioja `COOLDOWN_DEFAULT_S`). Lubos taikomos atskirai
    (`COOLDOWN_MAX_S`), kad neteisingai perskaitytas skaičius neišjungtų
    profilio visai savaitei.
    """
    if not text:
        return 0
    for pattern, parts in (
        (r"(\d+)\s*h\s*(\d+)\s*m\s*(\d+)\s*s", ("h", "m", "s")),
        (r"(\d+)\s*h\s*(\d+)\s*m", ("h", "m")),
        (r"(\d+)\s*h", ("h",)),
        (r"(\d+)\s*m\s*(\d+)\s*s", ("m", "s")),
        (r"(\d+)\s*m", ("m",)),
    ):
        match = re.search(pattern, text, re.I)
        if match:
            scale = {"h": 3600, "m": 60, "s": 1}
            return sum(int(v) * scale[p] for v, p in zip(match.groups(), parts))
    return 0


def cooldown_path(profile: str) -> Path:
    return COOLDOWN_DIR / profile


def cooldown_until(profile: str) -> float:
    """Iki kada profilis atidėtas (epoch sek., 0 — neatidėtas)."""
    try:
        return float(cooldown_path(profile).read_text(encoding="utf-8").split()[0])
    except (OSError, ValueError, IndexError):
        return 0.0


def cooldown_reason(profile: str) -> str:
    """Kodėl profilis atidėtas (antra žymės eilutė) arba `""`."""
    try:
        lines = cooldown_path(profile).read_text(encoding="utf-8").splitlines()
    except OSError:
        return ""
    return lines[1].strip() if len(lines) > 1 else ""


def cooldown_note(profile: str, now: float | None = None) -> str:
    """Žmogui skaitomas paaiškinimas, kodėl profilis praleidžiamas (arba `""`)."""
    now = now or time.time()
    until = cooldown_until(profile)
    if until <= now:
        return ""
    return (f"profilio `{profile}` kvota išsėmta ({cooldown_reason(profile) or 'kvota'}) — "
            f"dar {max(1, int((until - now) / 60))} min "
            f"(`agents/.cooldown/{profile}`)")


def clear_cooldown(profile: str) -> None:
    try:
        cooldown_path(profile).unlink(missing_ok=True)
    except OSError:
        pass


def note_quota_cooldown(profile: str, *texts: str, now: float | None = None) -> str:
    """Įrašo profilio kvotos žymę ir grąžina paaiškinimą (arba `""`).

    Žymė NĖRA bausmė modeliui: ji tik pasako, kad tas pats raktas duotą
    laiko tarpą atsakys tuo pačiu. Sėkmingas paleidimas ją nuima
    (`clear_cooldown`), todėl pasibaigusi kvota atsistato pati, o ne laukia
    rankinio veiksmo.
    """
    marker = quota_reason(*texts)
    if not marker:
        return ""
    blob = " ".join(t or "" for t in texts)
    wait = parse_retry_after(blob) or COOLDOWN_DEFAULT_S
    wait = max(60, min(wait, COOLDOWN_MAX_S))
    now = now if now is not None else time.time()
    try:
        COOLDOWN_DIR.mkdir(parents=True, exist_ok=True)
        cooldown_path(profile).write_text(f"{now + wait:.0f}\n{marker}\n", encoding="utf-8")
    except OSError:
        return ""
    return (f"kvota: `{profile}` atsisakė darbo ({marker}) — profilis atidedamas "
            f"{int(wait / 60)} min")


# Žymės, kuriomis modelis pats pasako, kad baigėsi ėjimų/ŽINGSNIŲ biudžetas.
# Tai TREČIA nesėkmės rūšis, kurios iki 2026-11-19 sistema neskirdė nuo
# „vaidmuo nieko neveikė“: 2026-11-19 matuota `runs.db` — VISI 10 `empty`
# paleidimų (dizaineris #383, leidejas #369/#320, kritikas #367/#317,
# ideator #295, sveikatos-inspektorius #375, tikrintojas #373,
# publikavimo-agentas #338/#336/#306/#294) ataskaitose rašo „baigėsi
# iteracijų limitas“ / „pasiekiau žingsnių limitą“ — darbas buvo
# IŠMATUOTAS, bet neįrašytas į failą. Statistika tai vadino tuščiu
# paleidimu ir siuntė architektą taisyti vaidmens, o ne biudžeto.
#
# Sąmoningai NE "budget": `goal_query()` kiekvienam `/goal` paleidimui
# rašo „20-turn budget“, todėl bendras žodis duotų klaidingą teigiamą
# kiekvienam kūrėjo paleidimui.
EXHAUST_MARKERS = (
    "iteracijų limit",
    "žingsnių limit",
    "žingsnių skaiči",
    "turn limit",
    "maximum number of turns",
    "ran out of turns",
    "reached the turn",
    # 2026-11-21 (#429): sąrašas buvo siauresnis už kalbą, kuria vaidmenys
    # iš tikrųjų rašo. Išmatavus 400 paleidimų ataskaitas, 6 iš jų sakė
    # „baigėsi ėjimai“, bet tik 4 buvo atpažinti: #425 `kritikas` (699 s,
    # „Baigėsi iteracijos prieš įrašant pasiūlymą“) ir #320 `leidejas`
    # (478 s, „baigėsi žingsniai“) liko `empty`. Pasekmė ne kosmetinė:
    # `empty` reiškia „vaidmuo neturi ką veikti“ (architektas mažina grafiką),
    # o `kurejas_queue.py` tokią eilutę net blokuoja (žr. `blocked += 1`
    # šaką), nors kaltas biudžetas. Todėl žymimos ir trumposios formos —
    # be žodžio „limitas“, kuris lietuviškai dažnai praleidžiamas.
    "baigėsi iteracij",
    "baigėsi žingsniai",
    "baigėsi ėjim",
    "nebeliko ėjim",
    "neužteko ėjim",
    "išnaudojau ėjim",
)


def exhausted_reason(*texts: str) -> str:
    """Ar paleidimas baigėsi dėl ėjimų biudžeto, o ne dėl nieko darbo.

    Grąžina rastą žymę (tuščia eilutė — biudžetas nebuvo kaltas). Ši
    informacija reikalinga trims vartotojams: `main()` (statusas),
    `scripts/kurejas_queue.py` (pasiūlymas negali būti blokuojamas dėl
    biudžeto) ir `scripts/system_report.py` (atskira kolona — kitaip
    talpos trūkumas atrodo kaip sugedęs vaidmuo).
    """
    blob = " ".join(t or "" for t in texts).lower()
    for marker in EXHAUST_MARKERS:
        if marker in blob:
            return marker
    return ""



def answer_tail(text: str, limit: int = 4000) -> str:
    """Pabaiga, ne pradžia: agento išvada yra išvedimo GALE (#100080, 3 dalis).

    `agents/runs.db` saugo `summary[:4000]`, o Hermes one-shot atspausdina
    įrankių išklotines PIRIAU atsakymo — todėl saugoma suvestinė buvo vien
    `│` eilutės: 60 iš 60 paskutinių `published` paleidimų `summary` prasidėjo
    `│`. Matuota 2026-12-14 per 60 realių `agents/work/*/*/ataskaita-visa.md`:
    pirmi 4000 simb. yra vien įrankių išklotinė 60/60 atvejų, o paskutiniai
    4000 — proza (agento išvada) 40/60. Todėl į `summary` imama pabaiga, o
    visa išklotinė lieka `agents/work/` (katalogas į repo neįtraukiamas).
    """
    text = (text or "").strip()
    if len(text) <= limit:
        return text
    return text[-limit:]


def work_files(files: list[str]) -> list[str]:
    """Failai, kurie yra šio paleidimo DARBAS (be jo paties ataskaitos).

    Ataskaita (`agents/log/<role>-<laikas>.md`) rašoma visada, todėl ji negali
    būti įrodymu, kad kažkas padaryta. Ji vis dar patenka į commit'ą, kai yra
    ką publikuoti, bet ne į sprendimą „ar paleidimas ką nors nuveikė“.
    """
    return [f for f in files if not f.startswith(LOG_PREFIX)]


def cap_report(text: str, full_path: Path) -> str:
    """Apriboja ataskaitos dydį, bet praleidimą pasako žodžiais (#4455, LL-37).

    Grąžina pradžią ir pabaigą su žyme, kurioje yra praleistų simbolių skaičius
    ir visas tekstas. Pabaiga svarbiausia: ten agento išvados ir matavimai, dėl
    kurių ataskaita apskritai egzistuoja; vidurys paprastai yra įrankių
    išklotinės, kurias galima perskaityti `agents/work/` kopijoje.
    """
    if len(text) <= REPORT_MAX or not text.strip():
        return text
    full_path.parent.mkdir(parents=True, exist_ok=True)
    full_path.write_text(text, encoding="utf-8")
    omitted = len(text) - REPORT_HEAD - REPORT_TAIL
    try:
        where = str(full_path.relative_to(ROOT))
    except ValueError:
        where = str(full_path)
    marker = (
        f"\n\n… PRALEISTA {omitted} SIMBOLIŲ IŠ {len(text)} (įrankių išklotinės) — "
        f"visa ataskaita: {where} (katalogas `agents/work/` į repo neįtraukiamas)\n\n"
    )
    return text[:REPORT_HEAD] + marker + text[-REPORT_TAIL:]


def resolve_status(pre_status: str, publish_status: str) -> str:
    """Galutinis paleidimo statusas: paskelbtas darbas sveria daugiau (LL-10).

    `pre_status` — modelio išėjimo kodas ir `FAIL_MARKERS`; `publish_status` —
    bėgiklio sprendimas po validacijos. Taisyklė viena: jei failai PASKELBTI,
    paleidimas negali būti `failed`, kad ir ką modelis atsakė išėjimo kodu.
    Priešingu atveju neigiamas atsakymas nepakeičiamas: `published` be failų
    neįmanomas, o `rejected`/`conflict` lieka tokie, kokie yra.

    Kodėl funkcija, o ne eilutė `main()` viduje: 2026-11-17 paaiškėjo, kad
    `#291` paskelbė 5 failus ir vis tiek buvo įrašytas `failed`, o jo
    pasiūlymas — `blocked`. Tokios taisyklės negalima tikrinti kitaip, kaip
    ištraukus ją į vieną vietą su lentele.
    """
    if publish_status == "published":
        return "published"
    if pre_status in ("ok", "partial"):
        return publish_status
    return pre_status


# Vaidmuo → failas, profilis, įrankių rinkinys, limitai, grafikas
ROLES: dict[str, dict] = {
    "ideator": {
        "file": "roles/ideator.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        # Du langai: 47 programos pozicijos ir 1 klasė — vienas paleidimas
        # neša 1–3 pasiūlymus, todėl vieno lango nepakanka kūrėjui maitinti.
        # Vėliausias 07:40, kad iki 09:00 kūrėjo eilė jau turėtų temos įrašų.
        "max_turns": 30, "budget": 1200, "timeout": 7200,
        "cadence": "kasdien 2 langai (07:10, 07:40)",
        "on_calendar": ["*-*-* 07:10:00", "*-*-* 07:40:00"],
        "description": "Ieško naujų pamokų idėjų ir temų, teikia pasiūlymus",
    },
    "metodininkas": {
        "file": "roles/metodininkas.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 40, "budget": 1500, "timeout": 9600,
        "cadence": "kasdien", "on_calendar": "*-*-* 08:20:00",
        "description": "Kuria vaizdavimo metodus ir simuliacijų scenarijus pasiūlymams",
    },
    "kurejas": {
        "file": "roles/kurejas.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 60, "budget": 2400, "timeout": 14400,
        # Trys langai per dieną: vienas modulis = 10–13 min, o iki 2026-11-22
        # eilė turėjo TIK vieną langą (09:00) ir jis baigdavosi po 76 min, nes
        # eilė tuščėjo (3 įrašai, visi `kritika`) — per dieną atsirado 1 modulis,
        # nors programoje 12 pozicijų be modulio. Turinio augimui reikia ir
        # pasiūlos (`scripts/backlog_proposals.py`), ir laiko.
        #   09:00 — po rytinio ideatoriaus/metodininko
        #   10:20 — antras langas iki simuliacijų inžinieriaus (11:00)
        #   20:50 — vakare, kai po architekto (20:20) niekas neberašo
        "cadence": "kasdien 3 langai (09:00, 10:20, 20:50)",
        "on_calendar": ["*-*-* 09:00:00", "*-*-* 10:20:00", "*-*-* 20:50:00"],
        "description": "Eilės darbuotojas: ima pasiūlymus po vieną ir įgyvendina, kol eilė tuščia",
        # Eilės režimas: vienas paleidimas apdoroja iki N pasiūlymų, po kiekvieno
        # publikuoja ir atleidžia užraktą. Žr. scripts/kurejas_queue.py.
        # Kiekvienas eilės darbas paleidžiamas per `/goal` su baigties kontraktu,
        # kad agentas dirbtų, kol darbas tikrai baigtas, o ne kol baigsis ėjimai.
        "goal": True,  # du žingsniai: /goal sesijoje → --resume su užduotimi
        "queue": {"command": "scripts/kurejas_queue.py", "max_items": 60, "max_minutes": 720},
    },
    "simuliaciju-inzinierius": {
        "file": "roles/simuliaciju-inzinierius.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 60, "budget": 2400, "timeout": 14400,
        "cadence": "kasdien", "on_calendar": "*-*-* 11:00:00",
        "description": "Kuria ir tobulina interaktyvias simuliacijas, atidaro PR",
    },
    "dizaineris": {
        "file": "roles/dizaineris.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 30, "budget": 1200, "timeout": 7200,
        "cadence": "antradieniais, ketvirtadieniais, šeštadieniais", "on_calendar": "Tue,Thu,Sat *-*-* 12:30:00",
        "description": "Tobulina klasių struktūrą ir sąsają (desktop/tablet pirmiausia)",
    },
    "kritikas": {
        "file": "roles/kritikas.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 40, "budget": 1800, "timeout": 9600,
        "cadence": "kasdien", "on_calendar": "*-*-* 14:00:00",
        "description": "Nepriklausoma kritika: pedagogika, UX, turinio teiginiai, gairių laikymasis",
    },
    "programos-derintojas": {
        "file": "roles/programos-derintojas.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 40, "budget": 1500, "timeout": 9600,
        "cadence": "pirmadieniais, ketvirtadieniais", "on_calendar": "Mon,Thu *-*-* 15:00:00",
        "description": "Derina turinį su oficialia programa ir amžiaus tinkamumu",
    },
    "leidejas": {
        "file": "roles/leidejas.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 30, "budget": 1200, "timeout": 7200,
        "cadence": "kasdien", "on_calendar": "*-*-* 16:30:00",
        "description": "Sujungia patvirtintus PR, atnaujina changelog ir publikavimą",
    },
    "kalbu-redaktorius": {
        "file": "roles/kalbu-redaktorius.md", "profile": "education41-gemini", "toolsets": "terminal,file",
        "max_turns": 30, "budget": 1200, "timeout": 7200,
        "cadence": "antradieniais, penktadieniais", "on_calendar": "Tue,Fri *-*-* 13:10:00",
        "description": "Kalbos ir UX redaktorius: formuluočių vienareikšmiškumas + ką vaikas mato desktop/planšetėje/telefone su Brave skydais (Gemini 4 Hydrogen; atsarginis — DeepSeek 4.1 Flash)",
            # Ne vienas modulis per paleidimą, o eilė: ji ima tik tuos modulius,
        # kurių failas nepakitęs nuo paskutinės peržiūros (žr. kalbu_queue.py).
        "queue": {"command": "scripts/kalbu_queue.py", "max_items": 4, "max_minutes": 240},
},
    "sistemos-architektas": {
        "file": "roles/sistemos-architektas.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 60, "budget": 2400, "timeout": 14400,
        "cadence": "kasdien", "on_calendar": "*-*-* 20:20:00",
        "description": "Sistemos architektas: matuoja visų agentų darbą, taiso sistemines problemas, "
                       "keičia grafikus ir promptus, prireikus prideda agentų",
    },
    "publikavimo-agentas": {
        "file": "roles/publikavimo-agentas.md", "profile": "deepseek41flash", "toolsets": "terminal,file",
        "max_turns": 26, "budget": 1000, "timeout": 4800,
        # `inspect` — vaidmuo, kurio rezultatas yra ATASKAITA, ne failai. Tik
        # tokiems paleidimams „failų nepakeista“ virsta `checked` (žr. main()).
        # Kūrėjui tas pats virsdavo klaidinga sėkme: 37 pasiūlymai per 40 s
        # buvo „patikrinti“ nieko nepadarius (#117 serija).
        "inspect": True,
        "cadence": "kasdien 5 kartus (06:20, 11:40, 16:00, 19:30, 23:00)",
        # Laikai parinkti taip, kad iki artimiausio kito agento būtų ≥20 min, o
        # nuo kritiko (14:00) — 2 h. Anksčiau 14:10 krisdavo ant kritiko.
        "on_calendar": ["*-*-* 06:20:00", "*-*-* 11:40:00", "*-*-* 16:00:00",
                        "*-*-* 19:30:00", "*-*-* 23:00:00"],
        "description": "Užtikrina, kad sukurtas turinys būtų paskelbtas ir neprarastų ankstesnių modulių",
    },
    "tikrintojas": {
        "file": "roles/tikrintojas.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 30, "budget": 900, "timeout": 4800, "inspect": True,
        "cadence": "kasdien", "on_calendar": "*-*-* 05:50:00",
        "description": "Validuoja turinį ir sąsają, registruoja klaidas",
    },
    "sveikatos-inspektorius": {
        "file": "roles/sveikatos-inspektorius.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 30, "budget": 900, "timeout": 4800, "inspect": True,
        "cadence": "ketvirtadieniais", "on_calendar": "Thu *-*-* 06:50:00",
        "description": "Tikrina gyvą svetainę, nuorodas ir našumą",
    },
    "tyrejas": {
        "file": "roles/tyrejas.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 40, "budget": 1500, "timeout": 9600,
        "cadence": "pirmadieniais", "on_calendar": "Mon *-*-* 06:40:00",
        "description": "Tiria naujus metodus ir tyrimus, papildo research/wiki/",
    },
    "kuratorius": {
        "file": "roles/kuratorius.md", "profile": "deepseek41flash", "toolsets": "terminal,file,web",
        "max_turns": 30, "budget": 900, "timeout": 4800, "inspect": True,
        "cadence": "sekmadieniais", "on_calendar": "Sun *-*-* 18:00:00",
        "description": "Savaitės suvestinė, changelog, atviri klausimai",
    },
}

HEADER = """Tu esi SUPRASK platformos agentas. SUPRASK — atvira, nemokama, interaktyvi vizualinio
mokymosi platforma Lietuvos 1–12 klasei. {headline}

PRIVALOMA TVARKA
1. Perskaityk: docs/SVIETIMAS-1-GAIRES.md, docs/KURINIO-STANDARTAS.md, docs/ARCHITEKTURA.md.
2. Perskaityk savo vaidmens failą (įtrauktas žemiau), agents/state.json ir agents/proposals/.
3. Dirbk TIK savo vaidmens ribose. Nekeisk kitų vaidmenų failų, nekeisk AGENTS.md.
4. NENAUDOK mokamų paslaugų, CDN, išorinių API. Niekur nerašyk asmens duomenų.
5. Tavo rezultatas — FAILAS repo, ne ataskaita. Paleidimo ataskaitą į `agents/log/` ir
   `agents/state.json` eilutę `roles.<vaidmuo>` rašo bėgiklis, todėl tau jų rašyti nereikia
   (vaidmens faile prašomi kiti `state.json` blokai — tavo). Jei baigiasi žingsniai ar kvota,
   PIRMIAU įrašyk savo darbo failą (pasiūlymą, modulį, taisymą, changelog įrašą), o ne ataskaitą:
   paleidimas, kuriame pakeista tik ataskaita, laikomas tuščiu ir jo rezultatas neskelbiamas.
6. Jei šiame paleidime įgyvendinai pasiūlymą iš eilės, pirmoje ataskaitos eilutėje parašyk
   `ĮGYVENDINTA: #<nr>` (kelis — `#<nr>, #<nr>`). Bėgiklis uždaro TIK tuos numerius, kurių
   tikslo failas tikrai pakeistas šiame commit'e. Be šios eilutės įgyvendintas pasiūlymas
   lieka eilėje ir tą patį darbą kitas paleidimas gauna antrą kartą.

PROJEKTO KATALOGAS: {root}
ŠIANDIEN: {today}
PALEIDIMO NR.: {run_id}

--- PLATFORMOS BŪKLĖ ---
{stats}

--- PASKUTINIAI PALEIDIMAI ---
{recent}

--- ATVIRI PASIŪLYMAI ---
{proposals}

--- VAIDMUO: {role} ---
{role_text}

--- PAMOKOS IŠ ANKSTESNIŲ DEFEKTŲ (privaloma) ---
{lessons}

Prieš kurdamas ar taisydamas prisimink: šios pamokos atsirado iš realių vaiko
matytų klaidų. Jei tavo darbas galėtų pakartoti kurią nors — sustok ir daryk
kitaip. Jei randi NAUJĄ defekto tipą, kurio sąraše nėra, darbo pabaigoje
pridėk pamoką į research/wiki/guidelines/pamokos.md tokiu pačiu formatu
(Simptomas / Priežastis / Taisyklė / Patikra) ir įrašyk tai ataskaitoje.

--- PASKUTINĖ TAVO ATASKAITA (ištrauka) ---
{last_log}

--- BAIGTIES SĄLYGA ---
{definition_of_done}
"""

PROPOSAL_RULES = """
--- PASIŪLYMŲ FORMATAS ---
Jei tavo vaidmuo teikia pasiūlymus, rašyk juos į `agents/proposals/<data>-<vaidmuo>-<slug>.json`:

{
  "role": "ideator",
  "run_id": <paleidimo nr.>,
  "created": "<ISO laikas>",
  "type": "tema|metodas|simuliacija|struktura|ux|kritika|atitiktis",
  "title": "trumpas pavadinimas",
  "body": "kas siūloma ir kodėl (lietuviškai, 3–8 sakiniai)",
  "target": "content/lt/grade-XX/... arba assets/js/sims/...",
  "priority": "high|normal|low",
  "status": "new",
  "evidence": ["šaltinis arba failas, kuriuo remiamasi"]
}
Vienas paleidimas — ne daugiau kaip 3 pasiūlymai. Pasiūlymas be šaltinio arba be konkretaus tikslo yra atmestas.
"""


def read(path: Path, default: str = "") -> str:
    try:
        return path.read_text(encoding="utf-8")
    except OSError:
        return default


def last_log_excerpt(role: str, limit: int = 3000) -> str:
    logs = sorted(LOG_DIR.glob(f"{role}-*.md"))
    if not logs:
        return "(dar nėra)"
    return read(logs[-1])[-limit:]


def platform_stats() -> dict:
    try:
        return db.content_stats()
    except Exception:  # noqa: BLE001
        return {}


def headline(stats: dict) -> str:
    """Viena eilutė apie platformos dydį — imama iš failų, ne iš kodo.

    Buvo įrašyta ranka („13 modulių, 13 simuliacijų“) ir atsiliko nuo tikrovės:
    kiekvienas agentas kiekvieną paleidimą skaitė melagingą skaičių ir galėjo
    siūlyti tai, kas jau yra.
    """
    if not stats:
        return "Šiuo metu gyva 1 klasė."
    return (f"Šiuo metu gyva {stats.get('grades_live', 0)} klasė "
            f"({stats.get('modules', 0)} modulių, {stats.get('sims', 0)} simuliacijų).")


def recent_runs_text(limit: int = 12) -> str:
    try:
        rows = db.recent_runs(limit)
    except Exception:  # noqa: BLE001
        return "(nėra duomenų)"
    if not rows:
        return "(dar nėra paleidimų)"
    lines = ["id | vaidmuo | statusas | trukmė | baigta"]
    for r in rows:
        lines.append(f"{r['id']} | {r['role']} | {r['status']} | {r['duration_s'] or '-'}s | {r['finished'] or '-'}")
    return "\n".join(lines)


def open_proposals_text(limit: int = 10) -> str:
    try:
        rows = db.proposals(limit, status="new")
    except Exception:  # noqa: BLE001
        return "(nėra duomenų)"
    if not rows:
        return "(atvirų pasiūlymų nėra)"
    out = []
    for r in rows:
        out.append(f"#{r['id']} [{r['type']}/{r['priority']}] {r['title']} → {r['target']}")
    return "\n".join(out)



LESSONS_FILE = ROOT / "research" / "wiki" / "guidelines" / "pamokos.md"

# Programos padengties eilė (sugeneruota `scripts/curriculum_backlog.py` iš
# `research/wiki/curriculum/*.md`). Promptas ją įterpia, todėl agentas mato
# ne 29 žmogaus surašytas temas, o visas programos pozicijas su kodais.
BACKLOG_FILE = ROOT / "research" / "wiki" / "curriculum" / "backlog.json"


def lessons_brief(limit: int = 40) -> str:
    """Trumpas pamokų sąrašas — agentas mato jas kiekvieną paleidimą."""
    try:
        text = LESSONS_FILE.read_text(encoding="utf-8")
    except OSError:
        return "(pamokų registro nėra)"
    items = re.findall(r"^## (LL-\d+ — [^\n]+)", text, re.M)
    return "\n".join(items[:limit]) or "(pamokų dar nėra)"


def goal_query(proposal: dict) -> str:
    """Trumpas `/goal` tekstas su baigties kontraktu.

    Svarbu: `/goal` one-shot režime TIK nustato tikslą ir baigia darbą per kelias
    sekundes. Todėl tikslas nustatomas atskiru paleidimu, o pats darbas atliekamas
    `--resume <sesija>` paleidime — tada tikslas jau įkeltas ir teisėjas tikrina
    kiekvieną ėjimą.
    """
    target = (proposal.get("target") or "").strip()
    title = (proposal.get("title") or "").strip()
    checks = ("python3 scripts/validate_content.py; python3 scripts/check_audio.py; "
              "python3 scripts/check_art.py; python3 scripts/check_agents.py")
    return "\n".join([
        f"/goal Įgyvendink pasiūlymą #{proposal.get('id')}: „{title}“.",
        f"outcome: {target or title} įgyvendintas ir paskelbtas, visos patikros žalios",
        f"verification: {checks}",
        "constraints: neliesk kitų modulių, nekeisk agentų ar scope failų, nesilpnink kokybės vartų",
        f"boundaries: {target or 'tik šio pasiūlymo failai'}",
        "stop when: pasiūlymas netinka arba po dviejų bandymų patikros nepraeina — parašyk ataskaitą ir sustok",
    ])


def _backlog_brief(grade: int, limit: int = 40) -> list[str]:
    """Programos padengties eilė iš `research/wiki/curriculum/backlog.json`.

    Kodėl ne vien `scope.json`: tas sąrašas yra 29 eilutės, kurias žmogus
    surašė ranka. Programa yra platesnė (1 kl. — 47 pozicijos su kodais
    26.x.x), ir būtent jos agentui reikia, kad „kurk daugiau turinio" turėtų
    adresą: ką, kokiame faile, pagal kokį programos punktą.
    """
    path = BACKLOG_FILE
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return []
    rows = [r for r in data.get("rows", []) if r.get("grade", grade) == grade]
    todo = [r for r in rows if r.get("status") != "covered"]
    if not todo:
        return []
    order = {"missing": 0, "partial": 1}
    todo.sort(key=lambda r: (order.get(r.get("status"), 2), r.get("key", "")))
    c = data.get("counts", {})
    lines = [
        "",
        f"--- PROGRAMOS PADENGTIS (sugeneruota iš research/wiki/curriculum/backlog.json, {grade} kl.) ---",
        f"Programos pozicijų {data.get('curriculum_positions', '?')}: "
        f"padengta {c.get('covered', '?')}, iš dalies {c.get('partial', '?')}, "
        f"BE MODULIO {c.get('missing', '?')}. Modulių dabar {data.get('modules_now', '?')}.",
        "Tai eilė, iš kurios imamas darbas. `target` — failas, kurio dar nėra;",
        "`(be srauto)` reiškia, kad programos temai repo neturi krypties — tai",
        "STRUKTŪRINĖ spraga: rašyk į `research/wiki/guidelines/klausimai.md`, o ne",
        "sukiok modulį netinkamoje vietoje.",
        "",
        "| Būsena | Kodas | Tema | target |",
        "|---|---|---|---|",
    ]
    for r in todo[:limit]:
        note = f" — {r['gap'][:70]}" if r.get("gap") else ""
        lines.append(f"| {r.get('status')} | {r.get('key', '')} | {r.get('topic', '')}{note} "
                     f"| `{r.get('target') or '(be srauto)'}` |")
    if len(todo) > limit:
        lines.append(f"| … | | dar {len(todo) - limit} pozicijų — žr. backlog.md | |")
    lines.append("")
    return lines


def scope_brief() -> str:
    """Kurias klases žmogus įjungė ir kokias minimalias temas reikia padengti."""
    data = grade_scope.report()
    enabled = [g for g in data["grades"] if g["enabled"]]
    if not enabled:
        return ("\n--- KLASIŲ APIMTIS (privaloma) ---\n"
                "Šiuo metu **nė viena klasė neįjungta**. Nekurk turinio; rašyk ataskaitoje, "
                "kad lauki žmogaus sprendimo dashboard'e.\n")

    lines = ["\n--- KLASIŲ APIMTIS (privaloma) ---",
             "Žmogus dashboard'e įjungė šias klases: " + ", ".join(f"{g['grade']} kl." for g in enabled),
             "Kitų klasių NEliesti: jų turinys nekuriamas, net jei tema atrodo tinkama.",
             ""]
    for g in enabled:
        lines.append(f"{g['grade']} klasė ({g['age']}): modulių dabar {g['modules']}.")
        if g.get("subjects"):
            covered = sum(1 for x in g["subjects"] if x["covered"])
            lines.append(f"  Privalomi dalykai ({covered}/{len(g['subjects'])} jau turi modulių):")
            for x in g["subjects"]:
                lines.append(f"    - {x['label']} — {'jau yra' if x['covered'] else 'DAR NĖRA'}")
        if g["min_topics"]:
            lines.append("  Minimalios temos, kurios PRIVALO būti padengtos (žmogaus sąrašas):")
            for c in g["coverage"]:
                if c["covered"]:
                    mark = "jau yra" + (f" ({', '.join(c['modules'][:2])})" if c.get("modules") else "")
                elif c.get("partial"):
                    near = ", ".join(c["modules"][:2]) or "—"
                    mark = f"iš dalies ({near}) — temos branduolio dar nėra"
                else:
                    mark = "DAR NĖRA"
                lines.append(f"    - {c['topic']} — {mark}")
        else:
            lines.append("  Minimalių temų sąrašas tuščias — vadovaukis programos žemėlapiu.")
        lines += _backlog_brief(int(g["grade"]))
    lines += [
        "",
        "TAISYKLĖS:",
        "1. Minimalus sąrašas yra APATINĖ RIBA, ne visas darbas. Kurk žymiai daugiau turinio,",
        "   apimančio ir kitas tos klasės programos temas.",
        "2. Vienai temai gali būti KELI moduliai, o jų skaičius NERIBOJAMAS, jei temai",
        "   išnagrinėti reikia kelių žingsnių (pvz., skirtingi to paties reiškinio aspektai).",
        "2a. Kiekvienas PRIVALOMAS DALYKAS turi turėti bent vieną modulį JAU DABAR; dalyko moduliai",
        "    turi atitikti tos klasės bendrąją programą (ne vyresnės), o vienam dalykui gali būti",
        "    keli moduliai pagal skirtingas pasiekimų sritis.",
        "2b. Žyma „iš dalies“ NĖRA padengta tema: modulis temą paliečia, bet temos branduolio",
        "    (vienos didelės idėjos, kurią vaikas supranta darydamas) dar nėra. Skliaustuose nurodytas",
        "    modulis, kurį verta perskaityti prieš kuriant, kad nekartotum jau padaryto modelio.",
        "2c. PROGRAMOS PADENGTIS blokas yra tikslesnis už žmogaus sąrašą: jis sugeneruotas iš",
        "    `research/wiki/curriculum/*.md` ir rodo programos kodus (26.1.1 …). Jei abu nesutaria,",
        "    laikykis jo, o nesutarimą įrašyk `research/wiki/guidelines/klausimai.md`.",
        "3. Kiekviena tema turi būti išnagrinėta visapusiškai: kas tai, kodėl taip, kaip atpažinti,",
        "   kur gyvenime sutinkama, ką daryti kitaip — tiek, kiek leidžia klasės amžius.",
        "4. Kalba ir uždavinių sudėtingumas — tos klasės vaikui, ne vyresniam.",
        "",
    ]
    return "\n".join(lines)


def build_prompt(role: str, cfg: dict, run_id: int, proposal: dict | None = None, focus: str = "") -> str:
    role_text = read(AGENTS / cfg["file"])
    if not role_text:
        raise SystemExit(f"Nerastas vaidmens failas: {cfg['file']}")
    dod = ""
    for line in role_text.splitlines():
        if line.lower().startswith("## baigties sąlyga"):
            dod = role_text.split(line, 1)[1].strip()
            break
    st = platform_stats()
    body = HEADER.format(
        root=ROOT,
        today=dt.date.today().isoformat(),
        run_id=run_id,
        headline=headline(st),
        stats=json.dumps(st, ensure_ascii=False),
        recent=recent_runs_text(),
        proposals=open_proposals_text(),
        role=role,
        role_text=role_text.strip(),
        last_log=last_log_excerpt(role),
        lessons=lessons_brief(),
        definition_of_done=dod or "Įrašyk ataskaitą ir grąžink trumpą santrauką.",
    )
    body += scope_brief()
    if "PASIŪLYMŲ FORMATAS" in role_text or cfg.get("proposals", True):
        body += PROPOSAL_RULES
    if focus:
        body += ("\n--- ŠIO PALEIDIMO UŽDUOTIS (privaloma) ---\n"
                 f"{focus.strip()}\n"
                 "Šis blokas viršesnis už bendrą vaidmens aprašą: jei jie nesutaria, laikykis šio bloko.\n")
    if proposal:
        body += (
            "\n--- ŠIO PALEIDIMO UŽDUOTIS (privaloma) ---\n"
            f"Įgyvendink TIK pasiūlymą #{proposal['id']}: „{proposal.get('title', '')}“.\n"
            f"Tikslas (failas): {proposal.get('target') or '(nepasakyta)'}\n"
            f"Kodėl: {(proposal.get('body') or '')[:600]}\n"
            f"Įrodymai: {(proposal.get('evidence') or '')[:400]}\n"
            "Nepradėk kitų pasiūlymų. Jei šis pasiūlymas netinka (pasenęs, prieštarauja gairėms), "
            "paaiškink ataskaitoje ir NIEKO nekurki — bėgiklis jį pažymės kaip blocked.\n"
        )
    return body


def update_state(role: str, cfg: dict, status: str, log_path: Path) -> None:
    try:
        state = json.loads(read(STATE_FILE, "{}") or "{}")
    except json.JSONDecodeError:
        state = {}
    state.setdefault("roles", {})[role] = {
        "last_run": dt.datetime.now().isoformat(timespec="seconds"),
        "status": status,
        "log": str(log_path.relative_to(ROOT)),
        "description": cfg["description"],
        "cadence": cfg["cadence"],
    }
    state["updated"] = dt.datetime.now().isoformat(timespec="seconds")
    STATE_FILE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def parse_porcelain(text: str) -> list[str]:
    """`git status --porcelain` eilutės → gryni failų keliai."""
    files: list[str] = []
    for line in text.splitlines():
        if not line.strip():
            continue
        path = line[3:].strip()
        if " -> " in path:
            path = path.split(" -> ", 1)[1]
        path = path.strip('"')
        if path:
            files.append(path)
    return files


RUNTIME_RE = re.compile(r"^agents/\.(?:git\.lock|run[^/]*\.lock|wait(?:[./][^/]+)?|cooldown(?:/[^/]+)?)$")


def is_runtime_artifact(rel: str) -> bool:
    """Ar kelias yra vykdymo būsena, o ne turinys.

    Užraktų failai (`agents/.run.<role>.lock`, `agents/.git.lock`) sukuriami
    kiekvieną paleidimą ir visada tušti — jie nieko nesako apie pakeitimą.
    2026-11-08 būtent toks tuščias `agents/.run.ideator.lock` pateko į
    `[sistema]` commit'ą e4a924b, o su nauja žinute jis atrodytų kaip turinys,
    kurį kažkas pakeitė. Todėl jie nepatenka nei į `changed_files()`, nei į
    likučio commit'ą (LL-45).
    """
    return bool(RUNTIME_RE.match(rel))


def foreign_role_of_file(rel: str) -> str | None:
    """Kuriam vaidmeniui failas PRIKLAUSO pagal patį kelią (arba `None`).

    Tai ne spėjimas „pagal laiką“: tikrinamos tik tos vietos, kuriose vaidmuo
    įrašytas į patį failo vardą — `agents/log/<role>-<laikas>.md` ir
    `agents/work/<role>/…`. Toks failas fiziškai negali būti šio paleidimo
    darbas, kad ir kada jis atsirado (LL-49).

    Netyčia priskyrus svetimą ataskaitą, ji patektų į ne to vaidmens commit'ą,
    o tikrasis savininkas savo `changed_files()` sąraše jos neberastų — todėl
    šis atskyrimas yra saugus tik viena kryptimi: jis gali atmesti tik tai, ką
    galima įrodyti esant svetima, ir niekada neatmeta to, kas galėtų būti sava.
    """
    for other in ROLES:
        if rel.startswith(f"agents/log/{other}-") or rel.startswith(f"agents/work/{other}/"):
            return other
    return None


def proposal_author(rel: str) -> str | None:
    """`agents/proposals/*.json` autorystė pagal failo lauką `role`.

    Pasiūlymo formate `role` yra privalomas, todėl pusiau parašytas failas
    dažniausiai jau turi autorių. Jei failo perskaityti nepavyksta (agentas dar
    rašo), grąžinamas `None` — abejotino failo NEatmetame: geriau įspėjimas
    negu tyliai pamestas darbas.
    """
    if not (rel.startswith("agents/proposals/") and rel.endswith(".json")):
        return None
    try:
        data = json.loads((ROOT / rel).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError, UnicodeDecodeError):
        return None
    role = data.get("role") if isinstance(data, dict) else None
    return role if isinstance(role, str) and role in ROLES else None


def file_owner(rel: str) -> str | None:
    """Vienas įrodytas savininkas, jei jį galima nustatyti iš failo."""
    return foreign_role_of_file(rel) or proposal_author(rel)


def publication_plan(files: list[str], role: str, foreign: list[str]) -> tuple[list[str], dict[str, list[str]], list[str]]:
    """Ką šis paleidimas tikrai gali publikuoti, o ką — ne.

    `changed_files(before)` lygina tik laiko tarpą, todėl tame pačiame sąraše
    atsiduria ir kito vaidmens darbas, jei jis ėjo tuo pačiu metu (LL-49).
    Autorystės iš turinio atkurti negalima, todėl čia daromi du dalykai:

    1. **Įrodyta svetimybė** — failai, kurių savininkas matomas iš kelio arba iš
       pasiūlymo `role` lauko, pašalinami iš publikavimo sąrašo ir paliekami jų
       vaidmens paleidimui. Tai vienintelė kryptis, kurioje klaida saugi.
    2. **Neįrodyta autorystė** — jei per paleidimą dirbo kitas vaidmuo, apie tai
       pasakoma žodžiu (grąžinami įspėjimai), o ne tyliai priskiriama sau.

    Grąžina `(publikuotini, svetimi_pagal_vaidmenį, įspėjimai)`.
    """
    own: list[str] = []
    foreign_files: dict[str, list[str]] = {}
    for f in files:
        owner = file_owner(f)
        if owner and owner != role:
            foreign_files.setdefault(owner, []).append(f)
        else:
            own.append(f)

    warnings: list[str] = []
    if foreign_files:
        count = sum(len(v) for v in foreign_files.values())
        parts = ", ".join(f"{r}: {len(v)}" for r, v in sorted(foreign_files.items()))
        warnings.append(
            f"{count} failų priklauso kitiems vaidmenims ({parts}) — jų neimame, "
            f"paliekame tų vaidmenų paleidimams"
        )
    if foreign:
        warnings.append(
            f"per šį paleidimą dirbo ir {', '.join(foreign)}: {len(own)} failų autorystė "
            f"neįrodyta (bendras darbinis katalogas), tad gali būti ir jų pakeitimų"
        )
    return own, foreign_files, warnings


class RoleWatch:
    """Stebi, kurie kiti vaidmenys ėjo per šio paleidimo laiką.

    Vieno patikrinimo paleidimo pradžioje neužtenka: kitas vaidmuo gali pradėti
    ir baigti visiškai mūsų viduje, ir tada pabaigoje jo užraktas jau būtų
    atlaisvintas. Todėl imame ėminius kas kelias sekundes per visą paleidimą;
    bendras rašymo užraktas `agents/.run.lock` laikomas visą `main()` laiką,
    todėl ėminio pakanka, kad užfiksuotume faktą „dirbo“.
    """

    def __init__(self, role: str, interval: float = 5.0):
        self.role = role
        self.interval = interval
        self._seen: dict[str, str] = {}
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def _sample(self) -> None:
        try:
            for other in active_role_locks(exclude=self.role):
                self._seen.setdefault(other, dt.datetime.now().isoformat(timespec="seconds"))
        except Exception:  # noqa: BLE001 — stebėjimas neturi griauti paleidimo
            pass

    def _loop(self) -> None:
        while not self._stop.wait(self.interval):
            self._sample()

    def start(self) -> "RoleWatch":
        self._sample()
        self._thread = threading.Thread(target=self._loop, name=f"role-watch-{self.role}", daemon=True)
        self._thread.start()
        return self

    def stop(self) -> None:
        self._stop.set()
        if self._thread is not None:
            self._thread.join(timeout=5)
            self._thread = None

    def roles(self) -> list[str]:
        """Kiti vaidmenys, kurių užraktas buvo laikomas bent per vieną ėminį."""
        return sorted(self._seen)


def changed_files(before: str) -> list[str]:
    """Failai, kuriuos pakeitė ŠIS paleidimas (ne buvę prieš jį).

    Sąrašas NĖRA kerpamas. Anksčiau čia buvo `[:40]`, ir tai tyliai atmesdavo
    likusius: kai ataskaitos nustojo būti `.gitignore` (#484), vienas paleidimas
    turėjo paskelbti 141 failą, o paskelbė 40 — 101 ataskaita liko darbinėje
    kopijoje ir nukeliavo į kito vaidmens `[sistema]` commit'ą (#4454, LL-37).
    Tikrų failų skaičių riboja pats commit'as, todėl ribos nereikia; `stage()`
    deda failus dalimis, kad ilgas sąrašas neužkimštų argumentų eilutės.

    `-uall` būtinas: be jo `git status` nesutrackintą katalogą rodo viena
    eilute („agents/log/“), ir sąraše atsiranda katalogas vietoj failų — tada
    nei komituojamų failų skaičius, nei ataskaita nemato tikrovės.
    """
    try:
        after = subprocess.run(["git", "status", "--porcelain", "-uall"], cwd=ROOT, capture_output=True, text=True, timeout=20).stdout
    except Exception:  # noqa: BLE001
        return []
    before_paths = set(parse_porcelain(before))
    return [f for f in parse_porcelain(after)
            if f not in before_paths and not is_runtime_artifact(f)]


def git_snapshot() -> str:
    try:
        return subprocess.run(["git", "status", "--porcelain", "-uall"], cwd=ROOT, capture_output=True, text=True, timeout=20).stdout
    except Exception:  # noqa: BLE001
        return ""



# ---------------------------------------------------------------------------
# PUBLIKAVIMAS
#
# Anksčiau bėgiklis tik užrašydavo, kad agentas kažką pakeitė, ir palikdavo
# pakeitimus darbinėje kopijoje — todėl svetainėje niekas nesikeitė (agentas
# paprastai neturi laiko atlikti commit/push/PR). Dabar paskelbimas yra BĖGIKLIO
# darbas: jis validuoja, commituoja ir stumia į `main`, o jei patikra krenta —
# pakeitimus atmeta.
# ---------------------------------------------------------------------------

PROTECTED = ("docs/SVIETIMAS-1-GAIRES.md",)


def git(*args: str, timeout: int = 180) -> subprocess.CompletedProcess:
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, timeout=timeout)


def head_sha() -> str:
    """Dabartinis HEAD. `""`, jei git neatsako (šviežias klonas be istorijos)."""
    try:
        out = git("rev-parse", "HEAD", timeout=20).stdout.strip()
        return out if re.fullmatch(r"[0-9a-f]{7,40}", out) else ""
    except Exception:  # noqa: BLE001
        return ""


# Commit'o antraštė, kurią bėgiklis laiko ĮRODYTU šio paleidimo darbu:
# `[vaidmuo] #<paleidimas>: …`. Modelis, kuris nusprendžia sukomituoti pats
# (o taip nutiko bent du kartus — #516 ir #542), rašo būtent tokią antraštę,
# nes ją mato kiekvieno ankstesnio commit'o žinutėje.
OWN_COMMIT_RE = re.compile(r"^\[(?P<role>[a-z0-9-]+)\]\s+#(?P<run>\d+):")


def own_commits_since(base_head: str, role: str, run_id: int) -> tuple[list[str], list[str], str]:
    """Ką modelis sukomitavo PATS per šį paleidimą → (failai, sha, pastaba).

    Kodėl tai būtina (#516, #542): `changed_files()` matuoja `git status`, t. y.
    tik NEKOMITUOTUS pakeitimus. Jei modelis darbo pabaigoje padaro
    `git commit` (jam niekas to nedraudžia, o commit'o antraštę jis mato
    kiekviename `git log`), darbinė kopija tampa švari, `changed_files()`
    grąžina tuščią sąrašą, o bėgiklis paleidimą įrašo „empty / Pakeista tik
    paleidimo ataskaita“ — nors darbas JAU yra istorijoje.

    Pasekmės buvo trys, visos matuojamos:
      1. statistika tokius paleidimus skaičiavo kaip nenaudingus (architektas
         43 %), nors jie paskelbė 5 commit'us;
      2. `publish()` negavo failų sąrašo, todėl **nė vienas vartas nebuvo
         paleistas** — modulio/scenarijaus turinys galėjo patekti į `main`
         be `validate_content.py`, be garso ir kalbos patikros (LL-211);
      3. pasiūlymai liko `new`, tad eilė tą patį darbą būtų davusi antrą kartą.

    Autorystė imama TIK iš antraštės `[role] #<run_id>:` — tai vienintelis
    įrodymas, kurį galima perskaityti be spėjimo (LL-49 principas: atmesti
    galima tik tai, kas įrodyta). Kito vaidmens ar kito paleidimo commit'as
    neįtraukiamas, kad svetimas darbas nebūtų priskirtas (LL-45).
    """
    if not base_head:
        return [], [], ""
    try:
        raw = git("log", "--format=%H%x00%s", "--no-merges", f"{base_head}..HEAD",
                  timeout=30).stdout
    except Exception:  # noqa: BLE001
        return [], [], ""
    shas: list[str] = []
    for line in raw.splitlines():
        if "\x00" not in line:
            continue
        sha, subject = line.split("\x00", 1)
        found = OWN_COMMIT_RE.match(subject.strip())
        if found and found.group("role") == role and int(found.group("run")) == run_id:
            shas.append(sha.strip())
    if not shas:
        return [], [], ""
    files: list[str] = []
    for sha in shas:
        try:
            names = git("show", "--name-only", "--format=", sha, timeout=30).stdout
        except Exception:  # noqa: BLE001
            continue
        for name in names.splitlines():
            name = name.strip()
            if name and not is_runtime_artifact(name) and name not in files:
                files.append(name)
    if not files:
        return [], shas, ""
    note = (f"modelis pats sukomitavo {len(shas)} commit'ą (-us) "
            f"({', '.join(s[:7] for s in shas[:3])}{' …' if len(shas) > 3 else ''}): "
            f"{len(files)} failų įtraukti į patikrą, nors darbinė kopija švari")
    return files, shas, note


def undo_own_commits(base_head: str, shas: list[str]) -> str:
    """Atsuka modelio pačio commit'us, jei jie yra VISI tarp `base_head..HEAD`.

    Reikia tik tada, kai tokio commit'o turinys NEpraeina vartų: įprastas
    `revert()` atstato failus iš HEAD, o jei darbas jau HEAD'e — jis nieko
    nepakeistų, ir ataskaita meluotų („pakeitimai atmesti“, nors jie liko).

    Dvi sąlygos, abi būtinos:
      1. tarp `base_head..HEAD` nėra NĖ VIENO kito commit'o — kitaip atsukimas
         numestų ir svetimą darbą;
      2. nė vienas savas commit'as nėra pasiekęs `origin/main` — jau išstumto
         negalima „atšaukti“ lokaliniu reset'u, tik pasakyti žodžiais.
    """
    if not base_head or not shas:
        return ""
    try:
        between = [c for c in git("rev-list", f"{base_head}..HEAD", timeout=30).stdout.split() if c]
    except Exception:  # noqa: BLE001
        return ""
    if set(between) != set(shas):
        return (f"commit'ų atsukti negalima: tarp jų yra ir kitų "
                f"({len(between)} tarp {base_head[:7]}..HEAD, savų {len(shas)})")
    for sha in shas:
        if git("merge-base", "--is-ancestor", sha, "origin/main", timeout=30).returncode == 0:
            return (f"commit'as {sha[:7]} jau yra origin/main — lokalus atsukimas "
                    f"tik atitolintų kopiją; reikia pataisymo commit'o")
    if git("-c", "advice.detachedHead=false", "reset", "--hard", base_head,
           timeout=30).returncode == 0:
        return f"{len(shas)} savo commit'ų atsukta į {base_head[:7]} po nepavykusios validacijos"
    return ""


def _tracked(rel: str) -> bool:
    """Ar failas jau yra repo istorijoje (ištrintas failas lieka trackinamas)."""
    return git("ls-files", "--error-unmatch", rel).returncode == 0


def stage(paths: list[str], chunk: int = 400) -> None:
    """`git add -A` konkrečiais keliais, dalimis.

    `-A` būtinas, kad ištrintas failas būtų komituotas kaip trynimas, o ne
    tyliai praleistas. Dalimis — kad sąrašas be `[:40]` ribos (#4454) netilptų
    į argumentų eilutės limitą, kai pakeitimų šimtai ar tūkstančiai.
    """
    for i in range(0, len(paths), chunk):
        git("add", "-A", "--", *paths[i:i + chunk])


def changed_list() -> list[str]:
    """Visi pakeisti ir nauji failai (be ignoruojamų ir be užraktų)."""
    try:
        return [f for f in parse_porcelain(git("status", "--porcelain", "-uall").stdout)
                if not is_runtime_artifact(f)]
    except Exception:  # noqa: BLE001
        return []


def run_with_quota_watch(cmd: list[str], timeout: int, *, label: str = "",
                         work_pending=None, abort_s: int = QUOTA_ABORT_S):
    """Paleidžia procesą grupėje, skaito abu srautus ir nutraukia jį dėl kvotos.

    Kodėl (LL-36 — taisyklė be paleidžiamo įrodymo supūva): 2026-12-11 dešimt
    `kalbu-redaktorius` paleidimų iš eilės truko po ~1210 s tam pačiam
    providerio 429 atsakymui — 3,4 valandos lango, nulis failų. Hermes 429
    kartoja 3 kartus su ilgomis pauzėmis, todėl laukti buvo ne ko: atsakymas
    jau žinomas po pirmos sekundės.

    Nutraukiama TIK kai tenkinamos abi sąlygos: (1) sraute pasirodė
    providerio frazė (`HARD_QUOTA_MARKERS`, ne bendras žodis „429“),
    (2) `work_pending()` sako, kad darbo failų dar nėra. Antroji sąlyga
    saugo nuo klaidingo žudymo: jei agentas jau ką nors įrašė, tas darbas
    visada lieka ir bus publikuotas.

    Grąžina `(kodas, stdout, stderr)`; nutraukimo atveju prie abiejų
    pridedama žymė, kad ataskaita neskaitytų to atsakymu.
    """
    work_pending = work_pending or (lambda: not changed_list())
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                            text=True, start_new_session=True)
    t0 = time.time()
    chunks: dict[str, list[str]] = {"out": [], "err": []}
    killed: list[str] = []

    def pump(stream, key: str) -> None:
        try:
            for line in stream:
                chunks[key].append(line)
                if killed or time.time() - t0 > abort_s:
                    continue
                if quota_abort_hit(line) and work_pending():
                    killed.append(line.strip()[:160])
                    with contextlib.suppress(ProcessLookupError):
                        os.killpg(proc.pid, signal.SIGKILL)
                    return
        finally:
            with contextlib.suppress(Exception):
                stream.close()

    readers = [threading.Thread(target=pump, args=(proc.stdout, "out"), daemon=True),
               threading.Thread(target=pump, args=(proc.stderr, "err"), daemon=True)]
    for reader in readers:
        reader.start()
    try:
        proc.wait(timeout=timeout)
    except subprocess.TimeoutExpired:
        with contextlib.suppress(ProcessLookupError):
            os.killpg(proc.pid, signal.SIGKILL)
        proc.wait()
        for reader in readers:
            reader.join(timeout=5)
        raise
    for reader in readers:
        reader.join(timeout=10)
    out = "".join(chunks["out"]).strip()
    err = "".join(chunks["err"]).strip()
    if killed:
        note = (f"[nutraukta: providerio kvota — {killed[0]} — po "
                f"{int(time.time() - t0)} s, darbo failų nebuvo]")
        print(f"{label}: {note}" if label else note)
        out = (out + "\n\n" + note).strip()
        err = (note + "\n" + err).strip()
    return proc.returncode, out, err


def venv_python() -> str:
    """Projekto venv python, jei yra: garso generavimui reikia piper/edge-tts
    paketų, kurių sisteminiame python'e nėra. Po systemd unit'u
    `sys.executable` yra /usr/bin/python3 — todėl garso taisymas tyliai
    nepavykdavo ir visas paleidimas būdavo atmetamas."""
    candidate = ROOT / ".venv" / "bin" / "python"
    return str(candidate) if candidate.exists() else sys.executable


def sync_docs(files: list[str]) -> tuple[list[str], str]:
    """Sugeneruoja dokumentų skaičius prieš juos tikrinant (#5400).

    Kodėl ne atskiras vaidmuo: `check_docs_facts.py` yra CI vartuose
    (`.github/workflows/validate.yml`), bet ne bėgiklyje, todėl kiekvienas
    modulio commit'as galėjo išstumti pasenusius skaičius ir palikti raudoną CI.
    Įtraukti vartus be sinchronizavimo reikštų ką kita: kūrėjas, kuris neturi
    teisės rašyti `README.md`, būtų atmetamas dėl failo, kurio nelietė (LL-19
    šeima — pataisa grupės viduje, kuri negali pakeisti grupės būsenos).
    """
    if not files or not any(f.startswith(("content/", "assets/js/sims/")) for f in files):
        return files, ""
    before = set(parse_porcelain(git_snapshot()))
    try:
        proc = subprocess.run([sys.executable, "scripts/sync_docs_facts.py", "--apply"],
                              cwd=ROOT, capture_output=True, text=True, timeout=120)
    except Exception as exc:  # noqa: BLE001
        return files, f"dokumentų sinchronizavimas nepavyko: {exc}"
    # Tik tai, ką pakeitė SINCHRONIZAVIMAS. Jei `README.md` jau buvo nešvarus
    # prieš jį (žmogaus nebaigtas darbas), jis nepatenka į sąrašą — kitaip
    # agento commit'as pasisavintų svetimą pakeitimą (LL-45 šeima, ta pati
    # priežastis, dėl kurios `_publish` nenaudoja `git add -A`).
    touched = [f for f in parse_porcelain(git_snapshot())
               if f in DOC_TARGETS and f not in files and f not in before]
    note = ""
    if proc.returncode != 0:
        tail = (proc.stdout or proc.stderr).strip().splitlines()[-1:] or [""]
        note = f"dokumentų sinchronizavimas baigėsi klaida ({tail[0][:120]})"
    if touched:
        note = (note + "; " if note else "") + f"dokumentai atnaujinti: {', '.join(touched)}"
    return files + touched, note


def run_checks(files: list[str], allow_audio_repair: bool = True) -> tuple[bool, str]:
    """Paleidžia validatorius, susijusius su pakeistais failais.

    Jei garso patikra krenta dėl NAUJŲ tekstų, bandom vieną kartą sugeneruoti
    trūkstamus įrašus (`generate_audio.py`) ir tikrinam iš naujo. Be to naujo
    modulio niekada nepavyktų paskelbti — jo žodžiai dar neturi garso.
    """
    checks: list[tuple[str, list[str]]] = []
    if any(f.startswith(("content/", "assets/audio/")) for f in files) or not files:
        checks.append(("turinys", [sys.executable, "scripts/validate_content.py"]))
        checks.append(("garsas", [venv_python(), "scripts/check_audio.py"]))
        # LL-52 / #5544: kalbos tikrintuvas buvo CI vartuose, bet ne bėgiklyje,
        # todėl publikavimas galėjo aplenkti amžiaus ir formuluočių patikrą.
        # `--strict` krenta tik dėl KLAIDŲ (įspėjimai neblokuoja).
        grades = sorted({
            m.group(1) for f in files
            if (m := re.match(r"content/[^/]+/grade-(\d+)/", f))
        })
        for grade_no in grades or []:
            checks.append((f"kalba (grade {grade_no})",
                           [sys.executable, "scripts/check_language.py",
                            "--grade", grade_no, "--strict"]))
    if any(f.startswith(("agents/", "deploy/", "scripts/")) for f in files) or not files:
        # Sistemos vientisumas: po architekto pakeitimų neturi likti vaidmens be
        # timer'io, modelio ar baigties sąlygos.
        checks.append(("agentai", [sys.executable, "scripts/check_agents.py"]))
    if any(f.startswith(("content/", "assets/js/sims/")) for f in files) or not files:
        # #5400: dokumentų skaičiai (README, ARCHITEKTURA, wiki, grades.json)
        # atsilieka po KIEKVIENO modulio, o CI šis žingsnis yra
        # (`.github/workflows/validate.yml`) — bėgiklyje jo nebuvo, todėl
        # publikavimas galėjo išstumti commit'ą su pasenusiais skaičiais ir
        # raudoną CI. Dokumentus prieš tai atnaujina `sync_docs()`; šis vartas
        # tikrina tai, kas tikrai bus išstumta.
        checks.append(("dokumentai", [sys.executable, "scripts/check_docs_facts.py"]))
    if any(f.startswith("assets/") for f in files) or not files:
        checks.append(("sąsaja", [sys.executable, "scripts/check_ui.py"]))
        # LL-13: iliustracijos scenos privalo naudoti art.js — be šito agentas
        # galėtų paskelbti plokščių stačiakampių pamoką.
        checks.append(("iliustracijos", [sys.executable, "scripts/check_art.py"]))
    if not checks:
        return True, "validatoriai nereikalingi (pakeitimai tik docs/research/agents)"

    report = []
    ok = True
    for name, cmd in checks:
        try:
            proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=600)
        except Exception as exc:  # noqa: BLE001
            report.append(f"{name}: NEPAVYKO paleisti ({exc})")
            ok = False
            continue
        tail = (proc.stdout or proc.stderr).strip().splitlines()
        line = " | ".join(tail[-2:]) if tail else ""
        report.append(f"{name}: {'OK' if proc.returncode == 0 else 'KLAIDA'} — {line[:300]}")
        if proc.returncode != 0:
            ok = False
            if name == "garsas" and allow_audio_repair:
                repair = subprocess.run(
                    [venv_python(), "scripts/generate_audio.py", "--engine", "piper"],
                    cwd=ROOT, capture_output=True, text=True, timeout=1800,
                )
                if repair.returncode == 0:
                    again = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=900)
                    tail2 = (again.stdout or again.stderr).strip().splitlines()
                    report.append(f"garsas (po generavimo): {'OK' if again.returncode == 0 else 'KLAIDA'} — {' | '.join(tail2[-1:])[:200]}")
                    if again.returncode == 0:
                        ok = True
    return ok, "\n".join(report)


def revert(files: list[str]) -> str:
    """Atmeta agento pakeitimus (kad blogas turinys nepatektų į repo).

    Grąžina pastabą, kur atsidūrė NETRACKINTI dalis, arba `""`.

    Ataskaitos (`agents/log/…`) NEKELIAMOS: bėgiklis jau įrašė jos kelią į
    `runs.db` (`log_path`) ir `agents/state.json`. 2026-11-17 paleidimas #337
    dirbo 571 s, bet `log_path` rodė į neegzistuojantį failą, nes jo paties
    ataskaita buvo nukelta į `agents/work/_reverted/`: atmesto paleidimo
    audito pėdsakas dingo būtent tada, kai jo labiausiai reikia. Ataskaita yra
    ne agento darbas (`work_files()`), o bėgiklio įrašas, todėl ji lieka
    vietoje ir patenka į kitą `[sistema]` likučio commit'ą.
    """
    tracked = [f for f in files if git("ls-files", "--error-unmatch", f).returncode == 0]
    for i in range(0, len(tracked), 400):
        git("checkout", "--", *tracked[i:i + 400])
    # NEĮTRACKINTŲ failų NETRINAMĖ: anksčiau revert() ištrindavo bet ką, kas
    # nebuvo git'e — taip dingo `agents/pause.py` (žmogaus kurtas failas) po
    # atmesto paleidimo. Dabar jie perkeliami į agents/work/<run>/reverted/.
    untracked = [f for f in files if f not in tracked]
    if not untracked:
        return ""
    rescue = ROOT / "agents" / "work" / "_reverted" / dt.datetime.now().strftime("%Y%m%dT%H%M%S")
    moved = 0
    for f in untracked:
        if f.startswith(("agents/log/", "agents/work/")):
            continue
        target = ROOT / f
        try:
            if target.is_file():
                dest = rescue / f
                dest.parent.mkdir(parents=True, exist_ok=True)
                target.replace(dest)
                moved += 1
        except OSError:
            pass
    if not moved:
        return ""
    try:
        where = str(rescue.relative_to(ROOT))
    except ValueError:
        where = str(rescue)
    return (f"{moved} neįtrauktų failų perkelti į {where} "
            "(atmesti, bet nesunaikinti — darbas nemokamas, kartoti brangu)")


def already_built(target: str, created: str, kind: str = "") -> tuple[bool, str]:
    """Ar pasiūlymo tikslas JAU sukurtas po jo datos? → (taip/ne, įrodymas).

    Taikoma TIK kūrimo pasiūlymams (`tema`, `metodas`), nes `kritika` ir `ux`
    apie jau esamą modulį teisėtai turi egzistuojantį tikslą — jų darbas yra
    jį TAISYTI, o ne kurti. Be šio atskyrimo taisyklė uždarytų visas kritikos
    pastabas vien todėl, kad failas yra (LL-18 šeima: taisymas, kuris gyvenime
    teisingas, bet modeliui atrodo neteisingas).

    Nurodytas #22168: pasiūlymas #19519 (metodas, tikslas
    `22-medziai-krumai-zoles`) buvo duotas kūrėjui #347, nors tą patį modulį
    jau sukūrė #346 (commit 4b411ea), o ideatoriaus tema #19399 jau buvo
    `done`. Modulis vietoje ir visi vartai žali, tad vienintelis to paleidimo
    trūkumas buvo tai, kad eilė to paties paprašė antrą kartą.

    Priežastis: būseną `new` keičia trys vietos — `kurejas_queue.triage()`
    (prieš eilės darbą), `mark_implemented()` (po publikavimo) ir
    `curriculum_backlog` generuojama eilė. Kai paleidimas kviečiamas tiesiogiai
    su `--proposal` (dashboard, rankinis paleidimas), `triage()` nevykdoma,
    o `mark_implemented()` reikalauja pakeisto tikslo TAME PAČIAME commite —
    kai darbas jau padarytas, jo nėra, tad pasiūlymas lieka pakibęs.

    Ši funkcija yra VIENAS šaltinis abiem keliams (`triage()` ir `run.py`),
    kad taisyklė negalėtų išsiskirti: du sluoksniai, skaičiuojantys tą patį
    skirtingai, ir yra šio defekto priežastis.
    """
    if (kind or "").strip().lower() not in CREATION_TYPES:
        return False, f"tipas „{kind}“ taiso esamą modulį, ne kuria naują"
    paths = target_paths(target or "")
    if not paths:
        return False, "tikslas nenurodo failo kelio"
    missing = [p for p in paths if not (ROOT / p).is_file()]
    if missing:
        return False, f"tikslo dar nėra: {', '.join(missing[:2])}"
    try:
        asked = dt.datetime.fromisoformat(created or "").timestamp()
    except (TypeError, ValueError):
        return False, "pasiūlymo data neperskaitoma"
    stamps: list[tuple[str, int]] = []
    for rel in paths:
        try:
            out = subprocess.run(["git", "log", "--diff-filter=A", "--format=%ct", "--", rel],
                                 cwd=ROOT, capture_output=True, text=True, timeout=20)
        except (OSError, subprocess.SubprocessError):
            continue
        for s in out.stdout.split():
            if s.strip().isdigit():
                stamps.append((rel, int(s)))
    if not stamps:
        return False, "failo sukūrimo datos nėra git istorijoje"
    rel, made = min(stamps, key=lambda x: x[1])
    if made <= asked:
        return False, f"{rel} sukurtas {dt.datetime.fromtimestamp(made):%Y-%m-%d} — ne po prašymo"
    return True, f"{rel} sukurtas {dt.datetime.fromtimestamp(made):%Y-%m-%d %H:%M}, po prašymo"


def target_paths(target: str) -> list[str]:
    """Pasiūlymo `target` tekstas → failų keliai, kuriuos jis iš tikrųjų nurodo.

    Pasiūlymo formate `target` buvo laisvas tekstas, todėl kritikas rašė
    „assets/js/sims/geometrija.js:112 (sim pastaba); alternatyva — sim.config
    raktas“ arba „…16-vandens-busenos.json (sim.config.words) + assets/js/sims/
    pasaulis.js“. Toks target NIEKADA nesutapdavo su publikavimo `files`, todėl
    sėkmingai paskelbtas darbas likdavo neuždarytas, o eilė jį pavadindavo
    `blocked` — 2026-11-08 visi 6 blokuoti pasiūlymai buvo „paleidimas nepavyko:
    kurejas #N: **published**“. Tai ne pasiūlymų klaida, o bėgiklio aklumas.
    """
    out: list[str] = []
    for token in re.split(r"\s*(?:\+|;|,)\s*", target or ""):
        token = token.strip().strip("`'\"")
        token = re.sub(r"\s*\([^()]*\)\s*$", "", token)          # … (sim.config.words)
        token = re.sub(r":\d+(?:[-–]\d+)?$", "", token)          # …:112
        token = token.strip().strip("`'\"")
        if not token:
            continue
        if " " in token:
            head = token.split(" ", 1)[0]
            if "/" in head:
                token = head
            elif " — " in token or " – " in token:
                continue
            else:
                continue
        if "/" in token and "." in token.rsplit("/", 1)[-1] and token not in out:
            out.append(token)
    return out


def mark_implemented(proposal_id: int | None, files: list[str], commit_sha: str) -> bool:
    """Pažymi įgyvendintą TIK tą pasiūlymą, kurį paleidimas ėmėsi vykdyti.

    Anksčiau (`close_proposals`) užtekdavo, kad pasiūlymo `target` failas patektų
    į commit'ą: pirmas sėkmingas publikavimas tylomis uždarydavo visas atviras
    kritikos pastabas tam pačiam failui, nors jų niekas netaisė (#486). Todėl dabar
    reikia dviejų dalykų: aiškaus pasiūlymo numerio IR pakeisto jo tikslo.
    """
    if not proposal_id:
        return False
    try:
        row = next((r for r in db.proposals(500) if int(r["id"]) == int(proposal_id)), None)
    except Exception:  # noqa: BLE001
        return False
    if not row:
        return False
    target = (row.get("target") or "").strip()
    wanted = target_paths(target)
    # Pakeistas turi būti BENT VIENAS tikslo failas. Jei tikslas ne tuščias, bet
    # failo kelio iš jo ištraukti nepavyksta („docs/“), laikome neįrodyta ir
    # pasiūlymo neuždarome.
    if wanted and not (set(wanted) & set(files)):
        return False
    if target and not wanted:
        return False
    try:
        db.set_proposal_status(int(proposal_id), "done", f"įgyvendinta commit {commit_sha[:7]}")
        return True
    except Exception:  # noqa: BLE001
        return False


def reopen_after_infra(proposal_id: int, reason: str) -> tuple[bool, int]:
    """Grąžina pasiūlymą į eilę po infrastruktūros gedimo.

    `blocked` yra kapinės: eilė blokuotų nebeliečia, o `--retry-blocked` yra
    rankinis veiksmas, kurio niekas nekviečia. Todėl modelio vartų gedimas
    (paleidimas be nė vieno darbo failo) negali siųsti pasiūlymo ten — 2026-11-14
    taip dingo trys eilės įrašai per 20 sekundžių (#14726, #15045, #15581).

    Kartojimasis skaičiuojamas iš pasiūlymo `note`: po `INFRA_MAX_ATTEMPTS`
    bandymų sustojama ir pasiūlymas blokuojamas, kad neveikiantys vartai
    neleistų eilei suktis amžinai. Grąžina `(grąžintas į eilę?, bandymo nr.)`.
    """
    row = next((r for r in db.proposals(500) if int(r["id"]) == int(proposal_id)), None)
    note = (row or {}).get("note") or ""
    found = re.match(r"infrastruktūros klaida (\d+)", note)
    attempt = (int(found.group(1)) if found else 0) + 1
    if attempt >= INFRA_MAX_ATTEMPTS:
        db.set_proposal_status(int(proposal_id), "blocked",
                               f"infrastruktūros klaida {attempt}: {reason}")
        return False, attempt
    db.set_proposal_status(int(proposal_id), "new",
                           f"infrastruktūros klaida {attempt}: {reason}")
    return True, attempt


def declared_proposals(text: str | list[str] | None) -> list[int]:
    """Pasiūlymų numeriai, kuriuos modelis PATS pasakė įgyvendinęs.

    Eilutė `ĮGYVENDINTA: #4455` yra vienintelis būdas uždaryti eilės įrašą
    vaidmeniui, kuris paleidžiamas grafiku, o ne eilės režimu su `--proposal`
    (`sistemos-architektas`, `simuliaciju-inzinierius`, `dizaineris`).
    Iki 2026-11-18 toks paleidimas `implemented_id` neturėjo, tad
    `mark_implemented()` grąžindavo `False`, ir įgyvendintas darbas likdavo
    `new`: #4455 buvo įgyvendintas (commit f662b27 — `cap_report`,
    `REPORT_MAX`, `check_agents.py` vartai), o eilėje kabėjo 10 dienų ir
    kiekvieną kartą buvo duodamas tam pačiam vaidmeniui iš naujo (#22168),
    o `check_agents.py` kiekvieną paleidimą skelbė įspėjimą apie 8 laukiančius
    sisteminius pasiūlymus.

    #486 draudžia uždaryti pasiūlymą vien todėl, kad pakeistas jo tikslo
    failas — todėl čia reikalaujama, kad modelis numerį PASAKYTŲ, o
    `mark_implemented()` dar patikrina, ar tas failas tikrai pakeistas šiame
    commit'e. Deklaracija be pakeitimo neuždaroma, o pakeitimas be deklaracijos
    taip pat — abu įrodymai privalomi.

    Nuo 2026-12-14 (`#100080`) numerio ieškoma VISUOSE šio paleidimo
    ataskaitos artefaktuose, ne tik modelio išvedime: vaidmens failas liepia
    ataskaitą rašyti į `agents/log/`, tad modelis taip ir padarė, o išvedime
    liko įrankių išklotinė. Todėl `#95555` buvo įgyvendintas, bet eilėje
    kabėjo `new` (LL-319).
    """
    if isinstance(text, str) or text is None:
        texts: list[str] = [text or ""]
    else:
        texts = [t or "" for t in text]
    found: list[int] = []
    for chunk in texts:
        for line in chunk.splitlines():
            clean = BOX_RE.sub("", ANSI_RE.sub("", line)).strip()
            clean = LEAD_MARKUP_RE.sub("", clean)
            m = DECLARED_RE.match(clean)
            if not m:
                continue
            for sharp, bare in re.findall(r"#(\d{1,6})|(\d{4,6})", m.group(1)):
                pid = int(sharp or bare)
                if pid not in found:
                    found.append(pid)
    # Sąmoninga riba `[:3]` buvo tyli: paleidimas #929 deklaravo penkis
    # įgyvendintus pasiūlymus (ĮGYVENDINTA: #24307, #24447, #29003, #106266,
    # #107536), o uždaryti tegalėjo tris — #106266 ir #107536 liko `new`
    # eilėje ir kitas paleidimas būtų gavęs jau padarytą darbą (LL-37).
    # Sąrašo neribojame: kiekvieną numerį dar patvirtina `mark_implemented()`,
    # kuris reikalauja pakeisto to paties tikslo failo tame pačiame commite.
    return found


def declaration_texts(role: str, run_id: int, out: str, files: list[str]) -> list[str]:
    """Visi šio paleidimo tekstai, kuriuose modelis galėjo parašyti `ĮGYVENDINTA:`.

    `#100080`: `declared_proposals()` skaitė TIK modelio išvedimą, o vaidmens
    failas liepia ataskaitą rašyti į `agents/log/*.md`. Modelis taip ir padarė —
    failas `tikrintojas-2026-12-13T0604.md:3` turi `ĮGYVENDINTA: #95555`, o
    bėgiklio saugoma suvestinė prasideda įrankių išklotine (`│ …`), tad
    įgyvendintas pasiūlymas liko eilėje niekam nesakant (60 iš 60 paskutinių
    `published` paleidimų suvestinių prasidėjo `│`). Deklaracija yra įrodymas,
    o įrodymo ieškome visur, kur jis gali būti:

    1. modelio išvedimas (`out`),
    2. šiame paleidime pakeisti `agents/log/*.md` — bėgiklio ataskaita ir
       modelio pačio parašyti failai,
    3. visa ataskaita `agents/work/<vaidmuo>/<paleidimas>/ataskaita-visa.md`
       (be `REPORT_MAX` ribos; katalogas į repo neįtraukiamas).

    Sąrašas, o ne sujungtas tekstas: kiekvienas šaltinis skaitomas atskirai,
    kad vieno didelio failo įrankių išklotinė neatimtų vietos kitam.
    """
    texts: list[str] = []
    if out and out.strip():
        texts.append(out)
    full = WORK_DIR / role / f"{run_id:05d}" / "ataskaita-visa.md"
    try:
        if full.is_file():
            texts.append(full.read_text(encoding="utf-8", errors="replace"))
    except OSError:
        pass
    for rel in files or []:
        if not (rel.startswith(LOG_PREFIX) and rel.endswith(".md")):
            continue
        try:
            path = ROOT / rel
            if path.is_file():
                texts.append(path.read_text(encoding="utf-8", errors="replace"))
        except OSError:
            continue
    return texts


def undeclared_targets(files: list[str], declared: list[int] | None = None,
                       closed: list[int] | None = None,
                       rows: list[dict] | None = None) -> list[int]:
    """Nauji pasiūlymai, kurių tikslas pakeistas, bet numeris NIEKUR nepasakytas.

    LL-319 atvirkštinė pusė: uždaryti negalima be deklaracijos (#486), bet
    tyla irgi neturi būti nematoma. `#100080` prašo, kad toks atvejis patektų
    į `runs.detail` — kitaip darbas atrodytų atliktas, o eilė to paties darbo
    duotų dar kartą. Sąmoningai NEuždaro: pakeistas failas gali būti kito
    pasiūlymo šalutinis poveikis.
    """
    done = set(int(x) for x in (declared or [])) | set(int(x) for x in (closed or []))
    files_set = set(files or [])
    out: list[int] = []
    if rows is None:
        try:
            rows = db.proposals(500, status="new")
        except Exception:  # noqa: BLE001
            return []
    for row in rows:
        try:
            pid = int(row["id"])
        except (KeyError, TypeError, ValueError):
            continue
        if pid in done:
            continue
        wanted = target_paths((row.get("target") or "").strip())
        if wanted and set(wanted) & files_set:
            out.append(pid)
    return out


def close_proposals(files: list[str], commit_sha: str, implemented_id: int | None = None,
                    declared: list[int] | None = None) -> list[int]:
    """Uždaro įgyvendintus pasiūlymus. Grąžina TIKRAI uždarytų numerių sąrašą.

    `--proposal` režime numeris yra eilės sprendimas; grafiku paleistam vaidmeniui
    jį pasako pats modelis (`declared_proposals`). Visais atvejais numerį dar
    turi patvirtinti `mark_implemented()` — tikslo failas privalo būti pakeistas.
    Jau uždaryti ar blokuoti įrašai neliečiami: deklaracija negali perrašyti
    žmogaus sprendimo.
    """
    ids = ([implemented_id] if implemented_id else [])
    ids += [d for d in (declared or []) if d not in ids]
    closed: list[int] = []
    for pid in ids:
        if pid != implemented_id:
            try:
                row = next((r for r in db.proposals(500) if int(r["id"]) == int(pid)), None)
            except Exception:  # noqa: BLE001
                continue
            if not row or (row.get("status") or "") != "new":
                continue
        if mark_implemented(pid, files, commit_sha):
            closed.append(int(pid))
    return closed


def _union_markdown(path: Path) -> None:
    """Sujungia `<<<<<<<` blokus palikdamas ABU variantus (žurnalų įrašai)."""
    import re

    text = path.read_text(encoding="utf-8")
    pattern = re.compile(r"<<<<<<< [^\n]*\n(.*?)\n=======\n(.*?)\n>>>>>>> [^\n]*\n", re.S)
    text = pattern.sub(lambda m: m.group(1).rstrip("\n") + "\n\n" + m.group(2).rstrip("\n") + "\n", text)
    path.write_text(text, encoding="utf-8")


def _merge_json_union(rel: str, path: Path) -> bool:
    """Sujungia index.json / path.json taip, kad NĖ VIENAS modulio ID nedingtų.

    Vartotojo pažanga saugoma `localStorage` pagal modulio ID. Jei ID dingtų ar
    pasikeistų, vaiko atliktos užduotys liktų be pamokos, todėl sąjunga, o ne
    „naujesnė versija laimi“.
    """
    try:
        theirs = json.loads(git("show", f"origin/main:{rel}").stdout)
    except (json.JSONDecodeError, Exception):  # noqa: BLE001
        return False
    try:
        ours = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return False

    if rel.endswith("index.json") and isinstance(theirs.get("strands"), list):
        merged = dict(theirs)
        by_id = {s.get("id"): s for s in theirs["strands"]}
        for strand in ours.get("strands", []):
            target = by_id.get(strand.get("id"))
            if target is None:
                target = {"id": strand.get("id"), "title": strand.get("title"),
                          "emoji": strand.get("emoji"), "modules": []}
                by_id[strand["id"]] = target
            have = {m.get("id") for m in target.get("modules", [])}
            target.setdefault("modules", [])
            for mod in strand.get("modules", []):
                if mod.get("id") not in have:
                    target["modules"].append(mod)
        merged["strands"] = list(by_id.values())
    elif rel.endswith("path.json") and isinstance(theirs.get("sequence"), list):
        merged = dict(theirs)
        seq = list(theirs["sequence"])
        for mid in ours.get("sequence", []):
            if mid not in seq:
                seq.append(mid)
        merged["sequence"] = seq
    else:
        return False

    path.write_text(json.dumps(merged, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return True


def _locked_inodes() -> dict[int, int] | None:
    """`inode → pid` iš `/proc/locks`, arba `None`, jei sąrašo nėra.

    Skaitome, o NE bandome užrakinti: `flock(LOCK_EX|LOCK_NB)` zondas
    užrakina svetimą failą kelioms mikrosekundėms, ir jei būtent tą akimirką
    tas vaidmuo bando pradėti darbą, jo `main()` pamato `BlockingIOError` ir
    paleidimas praleidžiamas („toks pats agentas jau dirba“). Vienam
    patikrinimui tai buvo teorinis atvejis, bet stebėjimas kas 5 s per valandos
    paleidimą daro jį realų. `/proc/locks` atsako į tą patį klausimą nieko
    neliesdamas.
    """
    try:
        text = Path("/proc/locks").read_text(encoding="utf-8")
    except OSError:
        return None
    holders: dict[int, int] = {}
    for line in text.splitlines():
        parts = line.split()
        if len(parts) < 6 or parts[1] == "->":  # „->“ eilutė = laukiantis, ne laikantis
            continue
        try:
            pid = int(parts[4])
            inode = int(parts[5].rsplit(":", 1)[1])
        except (ValueError, IndexError):
            continue
        holders[inode] = pid
    return holders


_PROC_LOCKS_OK: bool | None = None


def _proc_locks_usable() -> bool:
    """Ar `/proc/locks` tikrai rodo `flock` užraktus (patikrinama vieną kartą).

    Tuščias ar nepilnas `/proc/locks` (kita OS, kita izoliuota aplinka) atrodytų
    kaip „nė vienas vaidmuo nedirba“ — ir `ensure_clean()` vėl imtų svetimą
    darbą. Todėl pirmą kartą užrakiname savo laikiną failą ir patikriname, ar jis
    tame sąraše atsirado; jei ne, naudojamas senasis `flock` zondas.
    """
    global _PROC_LOCKS_OK
    if _PROC_LOCKS_OK is not None:
        return _PROC_LOCKS_OK
    ok = False
    path: Path | None = None
    try:
        fd, name = tempfile.mkstemp(prefix="suprask-lockprobe-")
        path = Path(name)
        with os.fdopen(fd, "a", encoding="utf-8") as fh:
            fcntl.flock(fh, fcntl.LOCK_EX)
            holders = _locked_inodes() or {}
            ok = holders.get(path.stat().st_ino) == os.getpid()
            fcntl.flock(fh, fcntl.LOCK_UN)
    except OSError:
        ok = False
    finally:
        if path is not None:
            path.unlink(missing_ok=True)
    _PROC_LOCKS_OK = ok
    return ok


def role_of_pid(pid: int) -> str | None:
    """Vaidmuo, kurį paleido procesas `pid` (`agents/run.py <vaidmuo>`).

    Reikalinga tam, kad būtų galima pasakyti, KAS laiko bendrą rašymo užraktą.
    Iki 2026-11-24 to niekas nesakė: `active_role_locks()` skaitė
    `agents/.run.<role>.lock` failus, kurių NIEKAS nebenaudoja nuo commit
    `378dbd8` (2026-11-08, „vienas užraktas visiems“). Vietoje to, kad
    reikalautų dviejų užraktų, atsakymas imamas iš to paties šaltinio, kuris
    užraktą laiko: `/proc/locks` duoda PID, o `/proc/<pid>/cmdline` — vaidmenį.
    """
    try:
        raw = Path(f"/proc/{pid}/cmdline").read_bytes()
    except OSError:
        return None
    args = [a.decode("utf-8", "replace") for a in raw.split(b"\0") if a]
    for i, arg in enumerate(args[:-1]):
        if arg.endswith("agents/run.py") and args[i + 1] in ROLES:
            return args[i + 1]
    return None


def lock_holder_role(exclude: str = "") -> str | None:
    """Vaidmuo, kuris DABAR laiko bendrą rašymo užraktą (`agents/.run.lock`)."""
    if not _proc_locks_usable():
        return None
    holders = _locked_inodes() or {}
    try:
        inode = LOCK_FILE.stat().st_ino
    except OSError:
        return None
    pid = holders.get(inode)
    if not pid or pid == os.getpid():
        return None
    role = role_of_pid(pid)
    return role if role and role != exclude else None


def active_role_locks(exclude: str = "") -> list[str]:
    """Vaidmenys, kurių paleidimas šiuo metu vyksta.

    Nuo 2026-11-24 šaltinis yra TAS PATS užraktas, kuris tikrai laikomas:
    bendras `agents/.run.lock` (PID iš `/proc/locks` → vaidmuo iš
    `/proc/<pid>/cmdline`). Anksčiau čia buvo skaitomi
    `agents/.run.<role>.lock` failai, kurių niekas neužrakina nuo commit
    `378dbd8`, todėl funkcija **visada** grąžindavo tuščią sąrašą: žurnalas
    sakydavo „laukia, kol baigs kitas agentas“ be vardo, o `RoleWatch` niekada
    nematydavo svetimo vaidmens (LL-49 apsauga buvo akla, nors vartai žali).

    Savas vaidmuo praleidžiamas (`exclude`): `flock` užraktas priklauso failo
    aprašui, ne procesui, todėl bandymas užrakinti savo paties failą per antrą
    deskriptorių atrodytų kaip svetimas užraktas.

    Senasis keliass vaidmenų užraktų skaitymas paliktas kaip papildomas
    šaltinis: jei kada nors vėl imamas užraktas pagal vaidmenį, jis bus
    matomas be šio failo pakeitimo.
    """
    active: list[str] = []
    holder = lock_holder_role(exclude)
    if holder:
        active.append(holder)

    holders = _locked_inodes() if _proc_locks_usable() else None
    for other in sorted(ROLES):
        if other == exclude or other in active:
            continue
        path = role_lock_file(other)
        if not path.exists():  # neužrakintas paleidimas dar nesukūrė failo
            continue
        if holders is not None:
            try:
                inode = path.stat().st_ino
            except OSError:
                continue
            if holders.get(inode, os.getpid()) != os.getpid():
                active.append(other)
            continue
        try:
            with open(path, "a", encoding="utf-8") as fh:
                try:
                    fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
                except BlockingIOError:
                    active.append(other)
                else:
                    fcntl.flock(fh, fcntl.LOCK_UN)
        except OSError:
            continue
    return active


def queue_roles() -> set[str]:
    """Vaidmenys, kurių paleidimas yra EILĖ (vienas procesas, daug darbų)."""
    return {r for r, c in ROLES.items() if c.get("queue")}


def role_wait_marker(role: str) -> Path:
    """Žymė `agents/.wait/<role>`: šis vaidmuo šiuo metu laukia užrakto.

    Reikalinga tam, kad eilės vaidmuo (kuris laiko užraktą ilgiausiai) galėtų
    UŽLEISTI kelią grafikiniam vaidmeniui. Be šios žymės abu procesai lenktyniauja
    `flock(LOCK_NB)` kas 10 s ir laimi tas, kuris anksčiau paklausė — taip
    `kritikas` (14:00) pralaimėdavo `kalbu-redaktorius` eilės darbams, o po
    900 s būdavo paleidžiamas kaip `skipped` (2026-11-24 #511, 2026-11-20 #408).

    Nuo 2026-12-01 žymė yra ir **eilės bilietas**: jos TURINYS yra laukimo
    pradžios laikas (mikrosekundėmis), todėl pagal jį galima nustatyti, kas
    atėjo pirmiau (žr. `lock_turn()`). Anksčiau lenktyniavo kas 10 s
    paklausiantis procesas, todėl vėliau atėjęs laimėdavo prieš seniai
    laukiantį — 7 iš 45 `skipped` paleidimų (11-24…12-01) įvyko būtent taip.
    """
    return WAIT_DIR / role


def mark_waiting(role: str, since: float | None = None) -> None:
    """Įrašo/atnaujina laukimo žymę-bilietą (kviečiama kas 10 s, kol laukiama).

    Turinys — NUSTATYTAS laukimo pradžios laikas, o ne „dabar“: jei žymė
    atnaujinama kiekvieną ciklą, bilieto numeris keistųsi ir laukiantysis
    amžinai atsidurtų eilės gale (LL-266 šeima: būsena, kuri grįžta atgal).
    Todėl `since` perduodamas pirmą kartą ir nebekeičiamas.
    """
    try:
        WAIT_DIR.mkdir(parents=True, exist_ok=True)
        path = role_wait_marker(role)
        stamp = since
        if stamp is None:
            try:
                stamp = float(path.read_text(encoding="utf-8").strip())
            except (OSError, ValueError):
                stamp = time.time()
        if path.exists():
            # Atnaujinam tik mtime (šviežumui), turinio (eilės numerio) NE.
            os.utime(path, None)
            return
        path.write_text(f"{stamp:.6f}", encoding="utf-8")
    except OSError:
        pass


def clear_waiting(role: str) -> None:
    try:
        role_wait_marker(role).unlink(missing_ok=True)
    except OSError:
        pass


def waiting_tickets(exclude: str = "") -> list[tuple[float, str]]:
    """Visi DABAR laukiantys vaidmenys su savo bilieto laiku (seniausias pirmas).

    Pasenusi žymė (procesas lūžo, kol laukė) ignoruojama — kitaip eilė amžinai
    užleistų kelią vaidmeniui, kurio nebėra. Bilieto laikas imamas iš TURINIO;
    jei turinys nesuprantamas (sena žymė be laiko), atsargiai naudojamas
    `mtime`, kad elgsena liktų teisinga ir pereinamuoju laikotarpiu.
    """
    now = dt.datetime.now().timestamp()
    found: list[tuple[float, str]] = []
    try:
        entries = list(WAIT_DIR.iterdir())
    except OSError:
        entries = []
    for path in entries:
        role = path.name
        if role == exclude or role not in ROLES:
            continue
        try:
            if now - path.stat().st_mtime > WAIT_MARKER_FRESH_S:
                continue
            raw = path.read_text(encoding="utf-8").strip()
        except OSError:
            continue
        try:
            stamp = float(raw)
        except ValueError:
            stamp = path.stat().st_mtime
        found.append((stamp, role))
    found.sort()
    return found


def waiting_roles(exclude: str = "") -> list[str]:
    """Kiti vaidmenys, kurie DABAR laukia užrakto (seniausias pirmas)."""
    return [role for _, role in waiting_tickets(exclude)]


def lock_turn(role: str) -> tuple[bool, list[str]]:
    """Ar `role` dabar eilės galva? (FIFO teisingumas užrakto dalybai)

    Kodėl to reikia (2026-12-01 matavimas). Užraktas imamas
    `flock(LOCK_EX | LOCK_NB)` kas 10 s, t. y. laimi tas, kuris pirmas paklausė
    po atleidimo — ne tas, kuris laukia ilgiausiai. Iš 45 `skipped` paleidimų
    (11-24…12-01) **7** įvyko būtent taip: seniai laukiantis procesas pralaimėjo
    vėliau atėjusiam, kuris po to laikė užraktą ilgiau nei laukiančiajam liko
    biudžeto (pvz. #678 `dizaineris` laukė nuo 12:30, o 12:53 užraktą paėmė
    #675 `simuliaciju-inzinierius` ir laikė iki 13:49 — abu prarado langą).

    Diskrečiųjų įvykių modelis (146 realūs paleidimai atkartoti 1:1) rodo, kad
    VIEN eilės tvarka sumažina prarastus paleidimus 45 → 13, o ilgesnis
    kantrybės biudžetas be eilės tvarkos — nė vieno (45 → 45). Todėl taisoma
    ne luba, o dalybos tvarka.

    Grąžina `(ar_šis_vaidmuo_pirmas, laukiančių_vardai)`. Jei savo bilieto
    sąraše nėra (žymė dar neįrašyta), laukiama — kitaip pirmas ciklas
    aplenktų jau laukiančiuosius (LL-17: sąlyga turi tikrinti dabartį, o ne
    tai, ko tikimasi).
    """
    tickets = waiting_tickets()
    names = [r for _, r in tickets]
    if not tickets:
        return True, []
    if role not in names:
        return False, names
    return names[0] == role, names


def holder_deadline_wait(role: str, now: dt.datetime | None = None) -> int | None:
    """Kiek sekundžių verta laukti, kol `role` baigs SAVO darbą.

    Laikytojas, ėmęs užraktą, iš karto įrašo į `runs.db` `started` eilutę, o jo
    terminas yra `started + ROLES[role]["timeout"]` — po jo procesą žudo
    systemd (`TimeoutStartSec`). Todėl laukti ilgiau nei terminas + rezervas
    yra beprasmiška, o laukti trumpiau — tai prarasti savo langą (LL-10:
    „skipped“ yra rezultatas, kurį vaidmuo gauna net nepradėjęs darbo).

    Grąžina `None`, jei laikytojo eilutės rasti nepavyksta (tada galioja
    statinės ribos). Gryna funkcija be šalutinio poveikio, kad zondas galėtų
    išbandyti kiekvieną šaką be `runs.db`.
    """
    raw = db.running_since(role)
    if not raw:
        return None
    try:
        started = dt.datetime.fromisoformat(raw.replace(" ", "T"))
    except ValueError:
        return None
    if started.tzinfo is None:
        started = started.astimezone()
    now = now or dt.datetime.now().astimezone()
    deadline = started + dt.timedelta(seconds=int(ROLES[role]["timeout"]))
    need = (deadline - now).total_seconds() + HOLDER_DEADLINE_SLACK
    return max(0, min(int(need), HOLDER_DEADLINE_MAX))


def lock_wait_budget(env_wait: str | None, holders: list[str], current: int,
                     elapsed: float = 0) -> int:
    """Kiek sekundžių VISAI laukti užrakto, atsižvelgiant į tai, KAS jį laiko.

    Gryna funkcija (be laiko ir būsenos), kad būtų išbandoma zonde: taisyklė
    „eilės laužiamas užraktas laikomas ilgiau“ turi turėti įrodymą, o ne likti
    docstringu (LL-36). `env_wait` visada laimi — rankinis paleidimas turi
    galėti nustatyti savo ribą.

    Nuo #662 laukiama pagal laikytojo TERMINĄ, ne pagal statines ribas: kai
    laikytojo eilutė `runs.db` randama, biudžetas yra „liko iki jo termino +
    rezervas“ (lubos `HOLDER_DEADLINE_MAX`). Statinės ribos lieka atsargai,
    kai eilutės nėra arba jų kelias nesutampa.

    Nuo 2026-12-01 (#688) biudžetas yra VISOS eilės, o ne vieno laikytojo:
    `elapsed` (kiek jau laukta) pridedamas prie laikytojo likučio. Be to
    kiekvienas naujas laikytojas NUNULINDYDavo skaitiklį — procesas, laukęs
    4 h ir sulaukęs kito 4 h laikytojo, būdavo praleidžiamas iš karto, nors su
    eilės tvarka jo langas jau artėjo (LL-17: sąlyga turi matuoti dabartį, o
    ne vien paskutinį įvykį).
    """
    if env_wait:
        try:
            return int(env_wait)
        except ValueError:
            return current
    elapsed = max(0, int(elapsed))
    for holder in holders:
        if holder in ROLES:
            need = holder_deadline_wait(holder)
            if need is not None:
                return min(max(current, elapsed + need), max(current, LOCK_WAIT_TOTAL_MAX))
    if any(h in queue_roles() for h in holders):
        return min(max(current, elapsed + LOCK_WAIT_QUEUE), max(current, LOCK_WAIT_TOTAL_MAX))
    return current


def yield_to_waiting(role: str, max_wait_s: int = 1800,
                     step_s: float = 5, give_s: float = 15) -> str:
    """Eilės vaidmuo palaukia, kol grafikinis vaidmuo paims užraktą.

    Kviečiama tarp eilės darbų (užrakto nelaikant). Grąžina žmogui skaitomą
    priežastį arba tuščią eilutę, jei užleisti nereikėjo. Tai vienintelė vieta,
    kur eilė savanoriškai atsisako pirmumo: jos darbas gali laukti kito lango,
    o grafikinis vaidmuo (kritikas, architektas) kito šanso šiandien neturi.

    `step_s` ir `give_s` — kad zondas galėtų išbandyti šią šaką per sekundę,
    o ne per 20 (LL-36: taisyklė be paleidžiamo įrodymo supūva).
    """
    others = waiting_roles(exclude=role)
    if not others:
        return ""
    who = ", ".join(others)
    started = time.time()
    while waiting_roles(exclude=role) and time.time() - started < max_wait_s:
        time.sleep(step_s)
    if not waiting_roles(exclude=role):
        # Užraktą laikantis darbas baigėsi — duodam laukiančiam jį paimti.
        time.sleep(give_s)
        return f"užleista laukiančiam: {who}"
    return f"laukiama {who} ilgiau nei {max_wait_s} s — tęsiu eilę"


def ensure_clean(role: str) -> str:
    """Prieš paleidimą darbinė kopija turi būti švari.

    Būtent nešvarūs likučiai iš ankstesnių paleidimų blokuodavo `git merge`
    („local changes would be overwritten“), todėl publikavimas krisdavo su
    `conflict`, o commit'ai likdavo neišstumti — 18 commit'ų, 3 moduliai.

    Tačiau visi vaidmenys dalijasi VIENA darbine kopija, todėl „nešvaru“ dar
    nereiškia „likutis“. 2026-11-08 `ideator` paleidimas šitaip pasisavino dar
    nebaigtą kūrėjo darbą (`agents/run.py`, `research/wiki/guidelines/pamokos.md`)
    į `[sistema]` commit'ą e4a924b: žinutė nebepasakė nei kas, nei kodėl, o
    kūrėjo `changed_files()` po to teturėjo vieną ataskaitos failą (LL-45).
    Todėl aktyvaus kito vaidmens atveju medis NELIEČIAMAS, o paleidimas gauna
    aiškų pranešimą: sąžiningas `conflict` vėliau yra pigesnis už svetimą darbą
    commit'e dabar.
    """
    try:
        if not git("status", "--porcelain", "-uall").stdout.strip():
            return ""
    except Exception:  # noqa: BLE001
        return ""

    # `git add` + `commit` privalo būti serializuoti su publikavimu: du vaidmenys
    # gali pradėti tą pačią sekundę, o be užrakto jų indeksai susipina.
    # Laukimas trumpas: likutis nėra skubus, o `publish()` gali laikyti užraktą
    # ilgai (validacija + garso generavimas), todėl verčiau pranešti, o ne
    # užblokuoti visą paleidimą.
    try:
        with git_lock(timeout=180):
            dirty = [f for f in parse_porcelain(git("status", "--porcelain", "-uall").stdout)
                     if not is_runtime_artifact(f)]
            if not dirty:  # kol laukėme užrakto, kitas paleidimas jau sutvarkė medį
                return ""
            busy = active_role_locks(exclude=role)
            if busy:
                return (f"darbinė kopija nešvari ({len(dirty)} failų), bet dirba "
                        f"{', '.join(busy)} — svetimo darbo nekomituoju, palieku jį "
                        f"tam paleidimui")
            stage(dirty)
            listed = ", ".join(dirty[:12]) + (" …" if len(dirty) > 12 else "")
            body = (f"Likutį rado „{role}“ paleidimas prieš pradėdamas savo darbą.\n\n"
                    f"Kas: {len(dirty)} failų — {listed}\n"
                    f"Kodėl likutis: nė vienas kitas vaidmuo nebuvo aktyvus "
                    f"(bendras rašymo užraktas `agents/.run.lock` laisvas), tad tai "
                    f"nutrūkusio ar rankinio paleidimo likutis, o ne vykstantis darbas (LL-45).")
            # Neutralus prefiksas: tai NĖRA agento darbas, tik darbinės kopijos likutis.
            if git("commit", "-m", f"[sistema] darbinės kopijos likutis prieš {role} paleidimą",
                   "-m", body).returncode == 0:
                return f"sutvarkytas darbinės kopijos likutis ({len(dirty)} failų, commit [sistema])"
            return ""
    except TimeoutError:
        return "darbinės kopijos likučio netvarkau: git užraktą laiko kitas paleidimas"



def backlog_changes() -> list[str]:
    """Failai, kuriuos keičia laukiantys (`origin/main..HEAD`) commit'ai."""
    out = git("diff", "--name-only", "origin/main..HEAD").stdout
    return [line.strip() for line in out.splitlines() if line.strip()]


def backlog_gate(files: list[str]) -> tuple[bool, str]:
    """Ar laukiantis backlog'as praeitų turinio vartus (prieš `push` į `main`).

    #56655: anksčiau `push_backlog()` tiesiog `push`'indavo — jei kuris nors
    paleidimas buvo atmestas jau PO to, kai modelis sukomitavo, arba commit'as
    liko iš nutrūkusio paleidimo, jis vis tiek atsidurdavo `main` ir gyvoje
    svetainėje be jokio validatoriaus. Tai LL-10/LL-211 šeima: „paskelbta“
    turi reikšti „praėjo vartus“, o ne „buvo git istorijoje“.

    Vartai paleidžiami TIK tam, ką tikrai išstums šis `push` (failų sąrašas iš
    `origin/main..HEAD`), ir **nemutuoja** darbo medžio: garso taisymas
    (`allow_audio_repair=True`) sugeneruotų mp3, kurių niekas nesukomituotų,
    tad `push` vis tiek iškeliautų be jų. Trūkstamas garsas čia yra kliūtis,
    ne automatinė taisyklė — apie jį turi spręsti žmogus arba kūrusysis
    vaidmuo.
    """
    ok, report = run_checks(files, allow_audio_repair=False)
    if ok:
        return True, report
    failed = [line for line in report.splitlines() if "KLAIDA" in line or "NEPAVYKO" in line]
    return False, " | ".join(failed)[:400] or report[:400]


def push_backlog() -> str:
    """Išstumia tai, kas jau sucommituota, bet dar nepasiekė `main`.

    Publikavimo agentui tai pagrindinis veiksmas: jo darbas prasideda nuo to,
    kad repo ir svetainė sutaptų.
    """
    git("fetch", "origin")
    pending = [c for c in git("rev-list", "origin/main..HEAD").stdout.split() if c]
    if not pending:
        return "backlog'o nėra"
    # Vartai prieš merge: krentant vartams darbo medis lieka toks, koks buvo,
    # tad nepavykęs paleidimas nepalieka pusiau sujungtos šakos.
    files = backlog_changes()
    passed, report = backlog_gate(files)
    if not passed:
        subjects = git("log", "--format=%h %s", "-3", "origin/main..HEAD").stdout.strip()
        return (f"NEIŠSTUMTA: {len(pending)} commit'ų nepraėjo turinio vartų "
                f"({len(files)} failų) — {report}. Laukia: "
                f"{subjects.replace(chr(10), '; ')[:300]}. Sprendžia žmogus arba "
                f"kūrusysis vaidmuo, o ne publikavimas.")
    merge = git("merge", "--no-edit", "origin/main")
    if merge.returncode != 0:
        conflicts = [c for c in git("diff", "--name-only", "--diff-filter=U").stdout.split() if c]
        ok = bool(conflicts)
        for rel in conflicts:
            target = ROOT / rel
            if rel.endswith(".md"):
                _union_markdown(target)
            elif rel.endswith(("index.json", "path.json")) and _merge_json_union(rel, target):
                pass
            else:
                ok = False
                break
            git("add", rel)
        if not ok:
            git("merge", "--abort")
            return f"konfliktas: {', '.join(conflicts[:3])}"
        git("commit", "--no-edit")
    push = git("push", "origin", "HEAD:refs/heads/main", timeout=300)
    if push.returncode != 0:
        return f"push nepavyko: {push.stderr.strip()[:120]}"
    git("branch", "-f", "main", "HEAD")
    return f"išstumta {len(pending)} commit'ų"


ANSI_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
BOX_RE = re.compile(r"^[\s│┃┆┊╎╏|┌┐└┘├┤┬┴┼─━═╭╮╰╯▏▕]+")
# Eilutės, kurios yra įrankio išklotinė, o ne agento išvada.
NOISE_RE = re.compile(r'(^\s*[{}]|": |^\+|^@@|^diff |^\+\+\+|^---)')
# Įrankių išklotinės, kurias Hermes TUI atspausdina į stdout. 2026-11-18 commit'o
# 939a510 žinutė buvo „Kodėl (agento teiginys, nepatikrintas): įrankio išklotinė 1:
# content/lt/grade-01/... | @@ -1,5 +1,5 @@ | +eilutė“ — `NOISE_RE` šio atvejo
# nepagauna, nes `@@` eilutėje yra viduryje, o ne pradžioje (LL-47 šeima).
TOOL_ECHO_RE = re.compile(r"^\s*įrankio išklotin|\\|\s*@@\s|\|\s*\+\w", re.I)
DECLARED_RE = re.compile(r"^įgyvendinta[s]?\s*:\s*(.+)$", re.I)
LEAD_MARKUP_RE = re.compile(r"^[\s*_>•\-–—]+")



def summary_line(text: str, limit: int = 90) -> str:
    """Pirmoji prasminga atsakymo eilutė — žinutės KŪNUI, ne antraštei.

    Hermes TUI rašo į stdout ir rėmelį, ir įrankių išklotines, todėl anksčiau
    commit'o žinutė būdavo „│ assets/js/app.js“, o git istorija — neįskaitoma:
    pagal ją neįmanoma pasakyti, ką paleidimas pakeitė. Imame pirmą eilutę,
    kuri turi bent tris žodžius ir nėra išklotinės fragmentas.

    2026-11-16 paaiškėjo, kad šio filtro nepakanka antraštei: „import json,
    glob, os“ ir „\"\"\"#319 zondas A …“ yra trys žodžiai be išklotinės ženklų,
    tad patekdavo į `git log` (LL-47, #5190). Todėl antraštė imama iš pakeistų
    failų (`commit_subject`), o šis tekstas lieka kūne kaip agento teiginys.
    """
    for line in (text or "").splitlines():
        clean = BOX_RE.sub("", ANSI_RE.sub("", line)).strip()
        clean = clean.lstrip("#>*-+ ").strip()
        if len(clean) < 12 or len(clean.split()) < 3:
            continue
        if NOISE_RE.search(line) or NOISE_RE.search(clean) or TOOL_ECHO_RE.search(line):
            continue
        return clean[:limit]
    return ""


def commit_subject(role: str, run_id: int, work: list[str], limit: int = 100) -> str:
    """Commit'o antraštė iš TIKRAI pakeistų failų.

    Failų sąrašas yra vienintelis dalykas, apie kurį `git` žino, kad pasikeitė;
    modelio pirmoji eilutė gali būti kodo fragmentas arba šaltinio citata
    (`[ideator] #312: sources/pradinio-bp-rekomendacijos-2024.txt:35165–35166`).
    Antraštė turi atsakyti į „kas pasikeitė“, o „kodėl“ lieka kūne.
    """
    if not work:
        return f"[{role}] #{run_id}"
    core = work[0] if len(work) == 1 else f"{len(work)} failai — " + ", ".join(work)
    subject = f"[{role}] #{run_id}: {core}"
    if len(subject) > limit:
        subject = subject[: limit - 1].rstrip(" ,—-") + "…"
    return subject


def commit_message(role: str, run_id: int, files: list[str], summary: str,
                   notes: list[str] | None = None) -> str:
    """Pilna commit'o žinutė: antraštė iš failų, kūne — kas ir kodėl."""
    work = [f for f in files if not f.startswith(LOG_PREFIX)] or files
    listed = ", ".join(files[:12]) + (" …" if len(files) > 12 else "")
    claim = summary_line(summary)
    msg = (f"{commit_subject(role, run_id, work)}\n\n"
           f"Kas: {len(files)} failų — {listed}\n")
    if claim:
        msg += f"Kodėl (agento teiginys, nepatikrintas): {claim}\n"
    msg += "Paskelbta automatiškai po validacijos."
    if notes:
        # Autorystės pastaba – commit'o žinutėje, nes `git log` yra vienintelis
        # audito pėdsakas, kuris išlieka po to, kai `detail` pasensta (LL-49).
        msg += "\n\n" + "\n".join(f"- {n}" for n in notes)
    return msg


def publish(role: str, run_id: int, files: list[str], summary: str, allow_revert: bool = True,
            implemented_id: int | None = None, foreign_roles: list[str] | None = None,
            notes: list[str] | None = None, declared: list[int] | None = None,
            own_base: str = "", own_shas: list[str] | None = None) -> dict:
    with git_lock():
        return _publish(role, run_id, files, summary, allow_revert, implemented_id,
                        foreign_roles or [], notes or [], declared or [],
                        own_base, own_shas or [])


def _publish(role: str, run_id: int, files: list[str], summary: str, allow_revert: bool = True,
             implemented_id: int | None = None, foreign_roles: list[str] | None = None,
             notes: list[str] | None = None, declared: list[int] | None = None,
             own_base: str = "", own_shas: list[str] | None = None) -> dict:
    """Validuoja ir paskelbia agento pakeitimus. Grąžina rezultatą.

    `foreign_roles` — kiti vaidmenys, kurie ėjo per tą patį laiką (LL-49).
    Jų buvimas keičia dvi vietas: commit'o žinutė pasako, kad failų autorystė
    neįrodyta, o nepavykusi validacija NIEKO neatmeta — atsukimas `git status`
    sąraše esančius failus grąžintų į HEAD ir taip ištrintų dar nebaigtą kito
    vaidmens darbą.
    """
    foreign = [r for r in (foreign_roles or []) if r != role]
    notes = list(notes or [])
    if not files:
        detail = "Agentas failų nepakeitė — rezultato nėra."
        if notes:
            detail += " " + "; ".join(notes)
        return {"status": "empty", "detail": detail, "sha": "", "validation": ""}

    # Tik savo paties ataskaita pakeitęs paleidimas NĖRA darbas. 2026-11-14
    # trys 5 s infrastruktūros gedimai taip „paskelbė“ po vieną žurnalą
    # (commit bf25b86, 622c29e, 0a6be1f — kiekviename po vieną `agents/log/`
    # failą), o eilė kiekvieną jų palaikė įrodymu ir užblokavo pasiūlymą.
    if not work_files(files):
        detail = "Pakeista tik paleidimo ataskaita — darbo rezultato nėra."
        if notes:
            detail += " " + "; ".join(notes)
        return {"status": "empty", "detail": detail, "sha": "", "validation": ""}

    protected = [f for f in files if f in PROTECTED]
    if protected:
        note = revert(files)
        detail = f"Liečia apsaugotą failą: {', '.join(protected)}"
        if note:
            detail += f". {note}"
        return {"status": "rejected", "detail": detail, "sha": "", "validation": ""}

    ok, validation = run_checks(files)
    if not ok:
        # `--publish-only` neturi ko atsukti: ten pakeitimai galėjo būti padaryti
        # žmogaus, ne agento. Todėl rankiniu atveju tik pranešame, o neatmetame.
        if allow_revert and not foreign:
            # Jei darbas jau modelio sukomituotas, `revert()` jo neatšauktų
            # (atstato iš HEAD, o HEAD jau turi tą darbą) — todėl pirmiau
            # atsukame jo commit'us (#516/#542, LL-211).
            undone = undo_own_commits(own_base, own_shas or [])
            note = revert(files)
            detail = "Validacija nepraėjo — pakeitimai atmesti."
            if undone:
                detail += f" {undone}."
            if note:
                detail += f" {note}."
        elif allow_revert:
            detail = (
                "Validacija nepraėjo — pakeitimai PALIKTI darbinėje kopijoje, nes per "
                f"paleidimą dirbo {', '.join(foreign)}: atmetimas ištrintų ir jų nebaigtą "
                "darbą (LL-49)."
            )
        else:
            detail = "Validacija nepraėjo — pakeitimai PALIKTI darbinėje kopijoje (rankinis režimas)."
        if notes:
            detail += " " + "; ".join(notes)
        return {"status": "rejected", "detail": detail, "sha": "", "validation": validation}

    branch = f"agent/{role}-{dt.date.today().isoformat()}"
    git("checkout", "-B", branch)

    # Antraštė — iš pakeistų failų, ne iš modelio pirmos eilutės. Modelio
    # teiginys lieka kūne kaip „kodėl (nepatikrintas)“ (LL-47, #5190).
    msg = commit_message(role, run_id, files, summary, notes)

    # Komituojame TIK šio paleidimo failus: `git add -A` kartą įtraukė ir
    # žmogaus nebaigtus pakeitimus į agento commit'ą. Ištrinti failai irgi yra
    # šio paleidimo pakeitimas — anksčiau `(ROOT / f).exists()` juos numesdavo
    # tyliai, o trynimas likdavo darbinėje kopijoje (ta pati LL-37 šeima).
    paths = [f for f in files if (ROOT / f).exists() or _tracked(f)]
    missing = [f for f in files if f not in paths]
    if not paths:
        detail = f"Nėra ką commituoti: pakeista {len(files)}, nė vieno failo nėra vietoje."
        return {"status": "empty", "detail": detail, "sha": "", "validation": validation}
    stage(paths)
    commit = git("commit", "-m", msg)
    if commit.returncode != 0 and "nothing to commit" not in (commit.stdout + commit.stderr):
        return {"status": "rejected", "detail": f"Commit nepavyko: {commit.stderr.strip()[:200]}", "sha": "", "validation": validation}

    sha = git("rev-parse", "HEAD").stdout.strip()

    # Integracija: sujungiame su naujausiu origin/main ir stumiame į main.
    git("fetch", "origin")
    merge = git("merge", "--no-edit", "origin/main")
    if merge.returncode != 0:
        conflicts = [c for c in git("diff", "--name-only", "--diff-filter=U").stdout.split() if c]
        resolved_all = bool(conflicts)
        for rel in conflicts:
            target = ROOT / rel
            if rel.endswith(".md"):
                _union_markdown(target)
            elif rel.endswith(("index.json", "path.json")) and _merge_json_union(rel, target):
                pass
            else:
                resolved_all = False
                break
            git("add", rel)
        if not resolved_all:
            git("merge", "--abort")
            return {"status": "conflict", "detail": f"Konfliktas su origin/main: {', '.join(conflicts[:3])}", "sha": sha, "validation": validation}
        git("commit", "--no-edit")

    push = git("push", "origin", "HEAD:refs/heads/main", timeout=300)
    if push.returncode != 0:
        return {"status": "unpushed", "detail": f"Push nepavyko: {push.stderr.strip()[:200]}", "sha": sha, "validation": validation}

    git("push", "-f", "origin", f"HEAD:refs/heads/{branch}")  # šaka ateičiai / atsukimui

    # Lokalus `main` turi sekti paskutinį paskelbtą commit'ą. Be to `git push
    # origin main` (rankinis ar iš kito vaidmens) atsimušė kaip non-fast-forward.
    git("branch", "-f", "main", "HEAD")
    closed = close_proposals(files, sha, implemented_id, declared)

    # #100080 (2 dalis): pakeistas tikslo failas be jokios deklaracijos buvo
    # tyla. Dabar tai pasakoma `runs.detail` — ne uždarymas (failas gali būti
    # kito pasiūlymo šalutinis poveikis, #486), bet matoma eilutė, pagal kurią
    # galima atskirti „įgyvendinta, bet niekas nepasakė“ nuo „neliesta“.
    silent = undeclared_targets(files, declared, closed)

    # Skaičiuojame tai, kas TIKRAI pateko, o ne tai, ką prašėme. Anksčiau
    # `detail` rodė `len(files)`, nors komituota būdavo mažiau (LL-37, LL-21).
    # Jei kas nors vis dar nešvaru po publikavimo — pasakome tai garsiai.
    dirty = set(parse_porcelain(git("status", "--porcelain", "-uall").stdout))
    left = [f for f in paths if f in dirty]
    detail = f"Paskelbta {len(paths)} failų"
    if missing:
        detail += f", {len(missing)} nebuvo vietoje ({', '.join(missing[:2])})"
    if left:
        detail += f", {len(left)} liko nešvarūs ({', '.join(left[:2])})"
    if closed:
        detail += f", uždaryta {', '.join(f'#{i}' for i in closed)}"
    if silent:
        detail += (f", dėmesio: pakeistas {', '.join(f'#{i}' for i in silent[:3])} "
                   "tikslo failas be deklaracijos — eilėje liks")
    if notes:
        detail += "; " + "; ".join(notes)
    return {"status": "published", "detail": detail, "sha": sha, "validation": validation}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("role", choices=sorted(ROLES))
    ap.add_argument("--dry-run", action="store_true", help="tik parodyti promptą")
    ap.add_argument("--trigger", default="manual", choices=["manual", "schedule", "dashboard", "queue"])
    ap.add_argument("--note", default="")
    ap.add_argument("--timeout", type=int, default=0)
    ap.add_argument("--ignore-pause", action="store_true",
                    help="paleisti nepaisant pauzės (sąmoningas rankinis paleidimas)")
    ap.add_argument("--proposal", type=int, default=0,
                    help="įgyvendinti tik šį pasiūlymą (queue režimui)")
    ap.add_argument("--publish-only", action="store_true",
                    help="nepaleisti modelio — tik validuoti ir paskelbti jau esančius pakeitimus")
    args = ap.parse_args()

    cfg = ROLES[args.role]
    db.init()

    proposal = None
    if args.proposal:
        rows = [r for r in db.proposals(500) if int(r["id"]) == args.proposal]
        if not rows:
            print(f"Nerastas pasiūlymas #{args.proposal}")
            return 2
        proposal = rows[0]
        if proposal.get("status") in ("done", "blocked") and not args.publish_only:
            print(f"Pasiūlymas #{args.proposal} jau {proposal['status']} — praleista")
            return 0

        # #22168: tiesioginis paleidimas (`--proposal`, dashboard, rankinis) kaip
        # tik eilė kviesdavo „ar tikslas jau sukurtas“. Eilės `triage()` čia
        # nevykdoma, o `mark_implemented()` reikalauja pakeisto tikslo TAME
        # PAČIAME commite — todėl jau padarytas darbas buvo statomas antrą
        # kartą (kūrėjas #347 statė `22-medziai-krumai-zoles`, kurį jau sukūrė
        # #346). Taisyklė ta pati (`already_built()`), kad abu keliai nesiskirtų.
        if not args.publish_only:
            built, why = already_built(proposal.get("target") or "",
                                       proposal.get("created") or "",
                                       proposal.get("type") or "")
            if built:
                db.set_proposal_status(int(proposal["id"]), "obsolete",
                                       f"jau įgyvendinta: {why}")
                print(f"Pasiūlymas #{args.proposal} jau įgyvendintas ({why}) — praleista")
                return 0

        # Klasė, kurią žmogus išjungė dashboard'e, nekuriama — net jei pasiūlymas
        # jai jau buvo eilėje.
        pg = grade_scope.grade_of_target(proposal.get("target") or "")
        if pg is not None and not grade_scope.is_enabled(pg):
            db.set_proposal_status(int(proposal["id"]), "blocked", f"{pg} klasė išjungta")
            print(f"{pg} klasė išjungta — pasiūlymas #{args.proposal} praleistas")
            return 0
    # PAUZĖ — vienas taškas VISIEMS vaidmenims: kiekvienas agentas eina per
    # main(), todėl pakanka šios vienos patikros. Ji atliekama prieš užraktą ir
    # prieš bet kokį modelio kvietimą, kad pauzė nieko nekainuotų.
    paused, until = system_pause.is_paused()
    if paused and not args.ignore_pause:
        run_id = db.start_run(args.role, args.trigger, f"hermes:{cfg['profile']}", "paused")
        db.finish_run(run_id, "paused", 0, 0, "", f"Sistema pristabdyta iki {until}.")
        print(f"{args.role}: sistema pristabdyta iki {until} — praleista")
        return 0

    LOG_DIR.mkdir(parents=True, exist_ok=True)
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    PROPOSALS.mkdir(parents=True, exist_ok=True)

    # Užraktas: vienu metu dirba vienas agentas (git ir turinio vientisumas)
    # RAŠYMO UŽRAKTAS — VIENAS VISIEMS VAIDMENIMS.
    #
    # Buvo po užraktą kiekvienam vaidmeniui, kad ilgas kūrėjo darbas neblokuotų
    # kitų. Bet visi agentai dirba TAME PAČIAME darbiniame kataloge, todėl du
    # rašantys agentai vienu metu reiškia, kad pirmasis publikuoja antrojo
    # nebaigtus pakeitimus (taip `pasaulis.js` pateko į kalbos redaktoriaus
    # commit'ą 5b58476). Serializuojam rašymą, o laukiame, o ne praleidžiame —
    # kitaip agentas tyliai praranda savo dienos paleidimą.
    lock_handle = open(LOCK_FILE, "w")
    # Kiek laukti: eilės vaidmuo laiko užraktą ilgiausiai, tad jei jis dirba,
    # laukiama ilgiau (žr. LOCK_WAIT_QUEUE). ENV vis dar perrašo abu atvejus.
    env_wait = os.environ.get("SUPRASK_LOCK_WAIT")
    started_wait = time.time()
    notified = False
    wait_s = int(env_wait) if env_wait else LOCK_WAIT_DEFAULT
    while True:
        # `flock` bandomas TIK tada, kai šis procesas yra eilės galva. Būtent
        # čia ir buvo defektas: anksčiau kiekvienas laukiantysis kas 10 s
        # bandydavo `flock(LOCK_NB)`, todėl po atleidimo užraktą gaudavo tas,
        # kuris atsitiktinai paklausė pirmas, o ne tas, kuris laukia ilgiausiai.
        # Išmatuota (11-24…12-01): 7 iš 45 `skipped` paleidimų pralaimėjo
        # vėliau atėjusiam ir neteko savo lango.
        my_turn, names = lock_turn(args.role)
        if my_turn:
            try:
                fcntl.flock(lock_handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
                clear_waiting(args.role)
                break
            except BlockingIOError:
                pass
        others = active_role_locks(args.role)
        elapsed = time.time() - started_wait
        wait_s = lock_wait_budget(env_wait, others, wait_s, elapsed=elapsed)
        # Žymė yra ir EILĖS BILIETAS (turinys — laukimo pradžia), todėl
        # rašoma PIRMĄ kartą ir neperrašoma: kitaip laukiantysis kiekvieną
        # ciklą atsidurtų eilės gale ir niekada nepatektų į priekį.
        mark_waiting(args.role, since=started_wait)
        if not notified:
            waiters = f", laukia: {', '.join(names)}" if names else ""
            print(f"{args.role}: laukia, kol baigs {', '.join(others) or 'kitas agentas'}"
                  f" (iki {wait_s} s){waiters}")
            notified = True
        if time.time() - started_wait > wait_s:
            clear_waiting(args.role)
            holders = ", ".join(others) or "nežinomas"
            run_id = db.start_run(args.role, args.trigger, f"hermes:{cfg['profile']}", "skipped: lock")
            db.finish_run(run_id, "skipped", None, int(time.time() - started_wait), "",
                          f"Užraktas užimtas ilgiau nei {wait_s} s ({holders}).",
                          detail=f"Užraktą laikė: {holders}")
            print(f"{args.role}: užraktas užimtas ilgiau nei {wait_s} s — praleista")
            lock_handle.close()
            return 0
        time.sleep(WAIT_POLL_S)

    run_id = begin_run(args.role, args.trigger, f"hermes:{cfg['profile']}", args.note)

    if args.publish_only:
        files = changed_list()
        # #5400: tas pats sinchronizavimas kaip įprastame kelyje. Be jo
        # `--publish-only` (publikavimo agento atkūrimo kelias) atsimuštų į
        # dokumentų vartus dėl skaičių, kurių niekas neatnaujino — ir paruoštas
        # modulis liktų nepaskelbtas (LL-09).
        files, doc_note = sync_docs(files)
        if doc_note:
            print(f"{args.role}: {doc_note}")
        result = publish(args.role, run_id, files, f"atkurtas {args.role} darbas", allow_revert=False)
        db.upsert_proposals(sorted(PROPOSALS.glob("*.json")))
        db.finish_run(run_id, result["status"], 0, 0, "", result["detail"], files,
                      commit_sha=result["sha"], validation=result["validation"], detail=result["detail"])
        print(f"{args.role} #{run_id}: {result['status']} — {result['detail']}"
              + (f" (commit {result['sha'][:7]})" if result["sha"] else ""))
        return 0 if result["status"] == "published" else 1

    cleaned = ensure_clean(args.role)
    if cleaned:
        print(f"{args.role}: {cleaned}")

    backlog_note = ""
    if args.role == "publikavimo-agentas" and not args.dry_run:
        # #112684: rezultatas rašomas ir į runs.db, ir su `flush=True` į journal,
        # ir į ataskaitos antraštę, o ne lieka Python stdout buferyje iki
        # paleidimo pabaigos — kitaip po paleidimo neįmanoma pasakyti, ar
        # backlog'as išstumtas, ar atsisakė vartai, ar krito push.
        backlog_note = push_backlog()
        print(f"publikavimo-agentas: {backlog_note}", flush=True)
        db.append_run_note(run_id, f"backlog: {backlog_note}")

    prompt = build_prompt(args.role, cfg, run_id, proposal, args.note)

    if args.dry_run:
        print(prompt)
        db.finish_run(run_id, "dry-run", None, 0, "", "Sausas bėgimas.")
        return 0

    stamp = dt.datetime.now().strftime("%Y-%m-%dT%H%M")
    log_path = LOG_DIR / f"{args.role}-{stamp}.md"
    work = WORK_DIR / args.role / f"{run_id:05d}"
    work.mkdir(parents=True, exist_ok=True)

    fd, query_path = tempfile.mkstemp(prefix=f"suprask-{args.role}-", suffix=".txt")
    goal_path = query_path + ".goal"
    before = git_snapshot()
    # HEAD prieš paleidimą — tam, kad pabaigoje pamatytume ir commit'us, kuriuos
    # modelis padarė PATS (žr. `own_commits_since`, #516/#542/LL-211). Be šito
    # savarankiškas `git commit` padarydavo paleidimą „empty“ ir apeidavo vartus.
    head_before = head_sha()
    # Stebėjimas prasideda TĄ PAČIĄ akimirką kaip ir `before` nuotrauka: tik
    # tada laiko tarpas ir „kas dar dirbo“ matuojami tais pačiais rėmais (LL-49).
    watch = RoleWatch(args.role).start()
    started = dt.datetime.now()
    timeout = args.timeout or cfg["timeout"]

    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(prompt)

        def run_cmd(cmd: list[str]):
            """Paleidžia hermes atskiroje procesų grupėje per `run_with_quota_watch`.

            Timeout metu žudoma VISA grupė: anksčiau `subprocess.run(timeout=…)`
            nužudydavo tik tiesioginį vaiką, o `hermes` anūkai likdavo gyvi ir
            toliau rašė į darbinę kopiją — taip kitas agentas gaudavo svetimą
            darbą. Kvotos nutraukimo taisyklė aprašyta
            `run_with_quota_watch()` (`QUOTA_MARKERS`).

            `work_pending` lyginamas su `before` nuotrauka, o ne su „medis
            švarus“: prieš paleidimą medis gali būti nešvarus dėl kito
            vaidmens darbo (`ensure_clean` jo nekomituoja), ir tada bet kokia
            kvota liktų nepastebėta.
            """
            return run_with_quota_watch(
                cmd, timeout, label=args.role,
                work_pending=lambda: not changed_files(before))

        def invoke(profile: str):
            """Vienas paleidimas. Jei vaidmuo turi `goal` ir yra pasiūlymas —
            pirmiausia nustatomas tikslas, po to tas pats darbas atliekamas
            `--resume`, kad veiktų `/goal` teisėjo ciklas.

            BE ĖJIMŲ IR LAIKO LIMITŲ (2026-11-22, žmogaus sprendimas):
            `--max-turns` ir `--run-budget` buvo dirbtinės lubos, o ne apsauga.
            Matuota: ideatorius 2× baigėsi ėjimų limitu NEPARAŠĘS pasiūlymo
            (420 s ir 879 s, 0 darbo failų), kūrėjas #447 po 3600 s turėjo
            PARAŠYTĄ modulį, bet jo nepaskelbė. Agentas turi baigti darbą, o ne
            atsiskaityti už tai, kad baigėsi biudžetas. Lieka TIK proceso
            watchdog'as (`cfg["timeout"]`), kuris saugo nuo pakibusio proceso;
            jo metu paruoštas darbas publikuojamas (žr. `TimeoutExpired`).
            `--yolo` — jokių patvirtinimo klausimų (agentas dirba be žmogaus).
            """
            base = [
                HERMES, "-p", profile, "chat",
                "-Q",
                "--yolo",
                "-t", cfg["toolsets"],
                "--in", str(ROOT),
            ]

            if not (cfg.get("goal") and proposal):
                return run_cmd(base + ["--query-file", query_path])

            # 1 žingsnis: tikslas (politika įrašoma sesijoje, todėl vėliau
            # --max-turns / --run-budget nebegalima perduoti).
            with open(goal_path, "w", encoding="utf-8") as fh:
                fh.write(goal_query(proposal))
            gcode, gout, gerr = run_cmd(base + ["--query-file", goal_path])
            session = ""
            for token in (gerr + " " + gout).split():
                if token.startswith("local-"):
                    session = token.strip()
                    break
            if "goal set" not in (gout + gerr).lower() or not session:
                print(f"{args.role}: /goal nepavyko ({gout.splitlines()[:1]}) — dirbu be tikslo")
                return run_cmd(base + ["--query-file", query_path])

            # 2 žingsnis: darbas toje pačioje sesijoje su įkeltu tikslu.
            # `--yolo` kartojamas SĄMONINGAI: be jo šis žingsnis (t. y. tikrasis
            # darbas) vėl klaustų patvirtinimo, o one-shot režime jo niekas
            # nepatvirtins — paleidimas tiesiog nepadarytų darbo.
            work_cmd = [HERMES, "-p", profile, "--resume", session, "chat",
                        "-Q", "--yolo", "-t", cfg["toolsets"],
                        "--query-file", query_path, "--in", str(ROOT)]
            code, out, err = run_cmd(work_cmd)
            return code, (f"[goal {session[:20]}] " + out), err

        def classify(code: int, out: str, err: str) -> str:
            low = out.lower()
            if any(marker in low for marker in FAIL_MARKERS):
                return "failed"
            if code == 0:
                return "ok"
            # Hermes one-shot išeina su 1 po pilno atsakymo (stderr — tik session_id).
            if len(out) > 200 and "session_id" in err:
                return "partial"
            return "failed"

        used_profile = cfg["profile"]
        cooling = cooldown_note(used_profile)
        if cooling:
            # Kvota išsėmta ankstesniame paleidime — antras 20 min laukimas
            # to paties atsakymo būtų grynas nuostolis (2026-12-11: 10 × 1210 s).
            code, out, err = 1, f"[profilis praleistas] {cooling}", ""
            status = "failed"
        else:
            code, out, err = invoke(used_profile)
            status = classify(code, out, err)
            if status == "failed":
                quota_note = note_quota_cooldown(used_profile, out, err)
                if quota_note:
                    out = f"{out}\n\n[{quota_note}]".strip()

        # Provider failure (401/429) — bandome atsarginį profilį, kad ciklas nenutrūktų.
        if status == "failed" and FALLBACK_PROFILE and FALLBACK_PROFILE != used_profile:
            fallback_cooling = cooldown_note(FALLBACK_PROFILE)
            if fallback_cooling:
                out = f"{out}\n\n[atsarginis profilis {FALLBACK_PROFILE} praleistas] {fallback_cooling}".strip()
            else:
                code2, out2, err2 = invoke(FALLBACK_PROFILE)
                status2 = classify(code2, out2, err2)
                if status2 in ("ok", "partial"):
                    code, out, err, status = code2, out2, err2, status2
                    used_profile = FALLBACK_PROFILE
                    out = f"[atsarginis profilis {FALLBACK_PROFILE}]\n\n{out}"
                else:
                    quota_note2 = note_quota_cooldown(FALLBACK_PROFILE, out2, err2)
                    if quota_note2:
                        out = f"{out}\n\n[{quota_note2}]".strip()

        # Sėkmingas paleidimas įrodo, kad raktas vėl veikia — žymė nusiima pati.
        if status in ("ok", "partial"):
            clear_cooldown(used_profile)

        elapsed = int((dt.datetime.now() - started).total_seconds())

        # Ataskaita rašoma su riba (#4455), o visas tekstas lieka `agents/work/`.
        # Statuso eilutė čia yra PIRMINĖ: ją nustato modelio išėjimas ir
        # `FAIL_MARKERS`, o galutinį sprendimą (ar failai paskelbti) priima
        # `publish()` po to, kai šis failas jau įtrauktas į commit'ą. Todėl
        # eilutė taip ir vadinasi — kitaip ataskaitoje likdavo „exit: 1 → failed“
        # paleidimui, kuris iš tikrųjų paskelbė darbą (#291), ir tai buvo
        # skaitoma kaip galutinis verdiktas.
        report = cap_report(out or "", work / "ataskaita-visa.md")
        log_path.write_text(
            f"# {args.role} — {stamp}\n\n"
            f"- paleidimas: #{run_id} ({args.trigger})\n"
            f"- trukmė: {elapsed}s\n"
            f"- modelio išėjimas: {code} (pirminis statusas: {status})\n"
            f"- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`\n"
            f"- modelis: hermes:{used_profile}\n"
            + (f"- backlog: {backlog_note}\n" if backlog_note else "")
            + f"\n## Ataskaita\n\n{report or '(tuščia)'}\n\n"
            + (f"## klaidos\n\n```\n{err[-2000:]}\n```\n" if err else ""),
            encoding="utf-8",
        )

        files = changed_files(before)
        # Modelio pačio commit'ai: `changed_files()` jų nemato (darbinė kopija
        # švari), todėl be šito paleidimas liktų „empty“ ir vartai nebūtų
        # paleisti (#516, #542, LL-211).
        own_files, own_shas, own_note = own_commits_since(head_before, args.role, run_id)
        if own_files:
            files = sorted(set(files) | set(own_files))
        watch.stop()
        foreign = watch.roles()
        files, foreign_files, notes = publication_plan(files, args.role, foreign)
        if own_note:
            notes = notes + [own_note]
        # #5400: dokumentų skaičiai atnaujinami PRIEŠ publikavimą, kad vartai
        # tikrintų tai, kas bus išstumta. Svetimo vaidmens atveju neliečiama —
        # tada shared failas gali būti jo nebaigtas darbas (LL-49).
        if not foreign:
            files, doc_note = sync_docs(files)
            if doc_note:
                notes = notes + [doc_note]
        work = work_files(files)
        if foreign_files or foreign:
            print(f"{args.role}: " + "; ".join(notes))
        db.upsert_proposals(sorted(PROPOSALS.glob("*.json")))

        # Infrastruktūros gedimas atskiriamas nuo turinio gedimo. Kai nėra nė
        # vieno darbo failo, o modelio vartai atsakė „draining“, modelis
        # užduoties net negavo — toks paleidimas neturi sudeginti pasiūlymo.
        infra = infra_reason(out, err) if not work else ""
        if infra and status in ("failed", "partial", "ok"):
            status = "infra"

        # Talpos trūkumas — trečia nesėkmės rūšis (2026-11-19). Vaidmuo dirbo:
        # matavo, skaitė, darė išvadas, bet baigėsi ėjimai PIRMS failo įrašymo.
        # Tai nėra „vaidmuo neturi ką veikti“ (nuo to priklauso, ar mažinti
        # grafiką) ir nėra „pasiūlymas netinkamas“ (nuo to priklauso, ar siųsti
        # `blocked`). Be šios šakos visi 10 `empty` paleidimų buvo skaitomi kaip
        # tuščias darbas, o eilė užblokuodavo gerą pasiūlymą.
        #
        # `inspect` vaidmenų (tikrintojas, publikavimo-agentas, kuratorius,
        # sveikatos-inspektorius) ŠI ŠAKA NELIEČIA, ir tai išmatuota, o ne
        # numanoma. Jų rezultatas yra ataskaita, todėl „baigėsi žingsniai“ jų
        # tekste reiškia „pabaigiau suvestinę“, ne „praradau failą“. 2026-11-21
        # matuota per 352 realias ataskaitas: platus žymeklių sąrašas be šio
        # vartų duotų 8 klaidingus teigiamus (visi — `checked` publikavimo
        # agentai ir tikrintojai, t. y. būtent tie, kurių ataskaita ir yra
        # darbas), o su vartais — 0. Be vartų `checked` virstų `exhausted`,
        # ir patikros vaidmuo atrodytų kaip nuolat prarandantis darbą.
        exhaust = "" if cfg.get("inspect") else exhausted_reason(out, err)
        if exhaust and not work and status in ("ok", "partial", "empty"):
            status = "exhausted"
        # Failai parašyti, bet paskutiniai žingsniai liko nebaigti — darbas yra,
        # todėl toliau sprendžia publikavimas (`resolve_status`, LL-10), o ne
        # biudžeto žymė.

        # Paskelbimas — bėgiklio, ne agento, darbas.
        result = publish(args.role, run_id, files, out or args.role,
                         implemented_id=int(proposal["id"]) if proposal else None,
                         foreign_roles=foreign, notes=notes,
                         # #100080: deklaracijos ieškome visuose ataskaitos
                         # artefaktuose, ne tik modelio išvedime.
                         declared=declared_proposals(
                             declaration_texts(args.role, run_id, out or "", files)),
                         own_base=head_before, own_shas=own_shas)
        # LL-10 vienu lygmeniu aukščiau: paleidimo rezultatas yra PASKELBTI
        # failai, o ne modelio išėjimo kodas. `hermes` one-shot dažnai išeina su
        # 1 po pilno atsakymo (todėl `partial`), o modelis, palikęs paskutinius
        # žingsnius ataskaitai, išeina su klaida po to, kai darbas jau padarytas.
        # Iki 2026-11-17 toks paleidimas buvo įrašomas `failed`, nors commit'as
        # egzistavo: #291 „Paskelbta 5 failų“ → `failed`, o jo pasiūlymas —
        # `blocked`. Statistika tokius skaičiavo kaip nenaudingus (architektas
        # 28 %, kūrėjas 31 %), o eilė neteko įrašų. Taisyklė — `resolve_status()`.
        status = resolve_status(status, result["status"])
        if status == "infra" and infra:
            # `detail` iš publikavimo („Agentas failų nepakeitė“) slepia
            # PRIEŽASTĮ, o `runs.db` detail yra tai, ką žmogus ir dashboard'as
            # perskaito pirmiausia: infrastruktūros atveju ten turi būti
            # providerio atsakymas, ne publikavimo verdiktas (LL-10).
            result["detail"] = f"Infrastruktūros gedimas ({infra}): {result['detail']}"
        # Patikros vaidmenys (tikrintojas, publikavimo-agentas, kuratorius,
        # sveikatos inspektorius) iš esmės failų nekeičia — jų rezultatas yra
        # ataskaita. „empty“ klaidingai atrodydavo kaip „nieko nepadarė“, todėl
        # jiems skiriame „checked“.
        # KŪRĖJUI toks paaukštinimas yra klaidinga sėkmė: 2026-11-07 eilė per
        # 40 s „patikrino“ 37 pasiūlymus, kurių nė vienas nebuvo liestas, o
        # statistika rodė 3 % nenaudingų paleidimų. Todėl `checked` — tik tiems
        # vaidmenims, kurių ROLES įraše yra `inspect`.
        if status == "empty" and len((out or "").strip()) > 400 and cfg.get("inspect"):
            status = "checked"

        if proposal:
            pid = int(proposal["id"])
            if status == "published":
                mark_implemented(pid, files, result["sha"])
            elif status == "infra":
                requeued, attempt = reopen_after_infra(pid, infra)
                print(f"{args.role}: infrastruktūros klaida ({infra}) — pasiūlymas #{pid} "
                      f"{'grąžintas į eilę' if requeued else 'BLOKUOTAS'} (bandymas {attempt}/{INFRA_MAX_ATTEMPTS})")
            elif status in ("rejected", "conflict", "unpushed", "failed", "timeout"):
                db.set_proposal_status(pid, "blocked", f"{status}: {result['detail'][:120]}")

        db.finish_run(
            # #100080 (3 dalis): `summary` — agento išvada, ne įrankių išklotinė;
            # visa išklotinė lieka `agents/work/` (`cap_report`).
            run_id, status, code, elapsed, str(log_path.relative_to(ROOT)),
            answer_tail(out), work,
            commit_sha=result["sha"], validation=result["validation"], detail=result["detail"],
        )
        update_state(args.role, cfg, status, log_path)

        print(
            f"{args.role} #{run_id}: {status} per {elapsed}s ({used_profile}), "
            f"failų: {len(files)}, {result['detail']}"
            + (f", commit {result['sha'][:7]}" if result["sha"] else "")
        )
        return 0 if status in ("ok", "partial", "published", "empty") else (
            # 75 = EX_TEMPFAIL: darbas nepadarytas, bet procesas nesugedo, o
            # priežastis — ėjimų limitas, ne turinys. Atskirta nuo 1 (lūžis),
            # kad žurnale ir vartuose `exhausted` nebūtų skaitomas kaip klaida;
            # statuso tiesa vis tiek yra `agents/runs.db`, o ne išėjimo kodas
            # (LL-10). `kurejas_queue.py` skaito DB, ne kodą.
            75 if status == "exhausted" else 1)

    except subprocess.TimeoutExpired:
        elapsed = int((dt.datetime.now() - started).total_seconds())
        # Laikas baigėsi, BET darbas gali būti padarytas. 2026-11-22 #447
        # parašė visą modulį (`10-garsine-sandara.json` + index + path + 136 s
        # garso), o po 3600 s ši šaka įrašė tik „Baigėsi laikas" — darbas liko
        # darbinėje kopijoje, o kitas paleidimas jį sušlavė į `[sistema]`
        # commit'ą. Modulis atsirado, bet be autorystės, be validacijos ir su
        # `blocked` pasiūlymu. Todėl laiko limitas PIRMIAU publikuoja tai, kas
        # jau paruošta, o tik paskui skelbia timeout.
        published = ""
        files = changed_files(before) if "before" in dir() else []
        try:
            watch.stop()
            foreign = watch.roles()
            # Modelio pačių commit'ų atvejis galioja ir čia: laikas gali baigtis
            # PO to, kai darbas jau sukomituotas (#516, #542, LL-211).
            own_files, own_shas_t, own_note_t = own_commits_since(
                head_before if "head_before" in dir() else "", args.role, run_id)
            if own_files:
                files = sorted(set(files) | set(own_files))
            files, foreign_files, notes = publication_plan(files, args.role, foreign)
            if own_note_t:
                notes = notes + [own_note_t]
            if work_files(files):
                result = publish(args.role, run_id, files, "laiko limitas — publikuojamas jau paruoštas darbas",
                                 implemented_id=int(proposal["id"]) if proposal else None,
                                 foreign_roles=foreign, notes=notes,
                                 own_base=head_before if "head_before" in dir() else "",
                                 own_shas=own_shas_t)
                published = f" Laikas baigėsi, bet darbas paskelbtas: {result['detail']}"
                db.finish_run(run_id, result["status"], 124, elapsed, str(log_path.relative_to(ROOT)),
                              "Laiko limitas; paruoštas darbas paskelbtas.",
                              commit_sha=result["sha"], validation=result["validation"],
                              detail=f"Laikas ({timeout}s). {result['detail']}")
                log_path.write_text(
                    f"# {args.role} — {stamp}\n\n- paleidimas: #{run_id}\n"
                    f"- Baigėsi laikas ({timeout}s), bet darbas paskelbtas: {result['detail']}\n",
                    encoding="utf-8")
                update_state(args.role, cfg, result["status"], log_path)
                print(f"{args.role} #{run_id}: {result['status']} (timeout, bet paskelbta) "
                      f"— {result['detail']}" + (f", commit {result['sha'][:7]}" if result["sha"] else ""))
                return 0 if result["status"] == "published" else 124
        except Exception as exc:  # noqa: BLE001 — publikavimas neturi maskuoti timeout
            published = f" (publikavimas po timeout nepavyko: {exc})"
            print(f"{args.role}: publikavimas po timeout nepavyko — {exc}")
        log_path.write_text(
            f"# {args.role} — {stamp}\n\n- paleidimas: #{run_id}\n- Baigėsi laikas ({timeout}s).{published}\n",
            encoding="utf-8",
        )
        db.finish_run(run_id, "timeout", 124, elapsed, str(log_path.relative_to(ROOT)),
                      f"Baigėsi laikas ({timeout}s).", detail=f"Baigėsi laikas ({timeout}s).{published}")
        update_state(args.role, cfg, "timeout", log_path)
        print(f"{args.role} #{run_id}: timeout{published}")
        return 124
    finally:
        watch.stop()
        Path(query_path).unlink(missing_ok=True)
        Path(goal_path).unlink(missing_ok=True)
        clear_waiting(args.role)
        fcntl.flock(lock_handle, fcntl.LOCK_UN)
        lock_handle.close()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SystemExit:
        raise
    except BaseException as exc:  # noqa: BLE001 — lūžis turi užsidaryti, ne pakibti
        traceback.print_exc()
        closed = abandon_active_run(exc)
        if closed:
            print(f"run #{closed}: pažymėtas interrupted (paleidėjas lūžo)",
                  file=sys.stderr)
        sys.exit(70)
