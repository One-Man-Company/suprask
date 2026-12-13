#!/usr/bin/env python3
"""Zondas #93215: ar vartų grandinė paleidžia VISUS vartus ir ar suvestinė krenta.

Kodėl šis failas egzistuoja
---------------------------
`.github/workflows/validate.yml` žingsnius vykdo `bash -e`, todėl pirmas
kritęs žingsnis nutraukdavo visus tolesnius. 2026-12-12 (#93215) vienas
raudonas zondas (`probe_task_identity.py`, seklus CI klonas) paslėpė 8 vartus,
o žurnale liko viena eilutė „nepraėjo“ be to, kurių vartų nebeturiu. Ta pati
grandinės savybė kartojo tris paleidimus iš eilės su vis kitu kaltininku
(`probe_ll299_flex_etikete.py`, `probe_palette_gate.py`,
`probe_task_identity.py`) — tai ne atsitiktinumas, o konstrukcija (LL-303).

Taisymas turi tris dalis, ir visos gali supūti tyliai, todėl visos matuojamos:

  · ciklas turi BĖGTI per visus zondus ir grąžinti suvestinę, o ne sustoti
    ties pirmu (LL-303 taisyklė 3);
  · `continue-on-error: true` be žingsnio, kuris priima nuosprendį, yra
    TYLI ŽALIA — raudonas vartas praeitų nepastebėtas (LL-37 ta pačia
    kryptimi). Todėl kiekvienas `run:` žingsnis turi `id`, o paskutinis
    „Vartų suvestinė“ tikrina juos visus ir krenta, jei bent vienas nepraėjo;
  · `rc 0` nelygu „išmatuota“ (LL-310). Zondas be neprivalomo įrankio
    (playwright, `--base`) sąmoningai atsako `PRALEISTA` + rc 0 (LL-303
    taisyklė 1), o ciklas, skaičiuojantis vien išėjimo kodą, skelbė
    `praėjo 84 iš 84`, nors 35 iš 84 zondų (visas naršyklės sluoksnis) tame
    paleidime nebuvo išmatuoti nė karto. Suvestinė privalo atskirti
    `praėjo` / `praleista` / `krito` ir įvardyti priežastis, o praleidimo
    klasifikacija — būti ŽODIS eilutės pradžioje, ne rc ir ne žodis kur
    nors tekste.

Ką zondas tikrina
-----------------
  S1  kiekvienas `run:` žingsnis (išskyrus suvestinę) turi `id` ir
      `continue-on-error: true` — kitaip jis vėl nutrauks grandinę;
  S2  suvestinė įvardija BŪTENT tuos pačius `id` ir tuos pačius vardus, be
      praleistų ir be pasenusių įrašų;
  S3  suvestinė turi `if: always()` ir baigiasi `exit` (be jo ji būtų
      ataskaita, o ne vartas);
  T1  TIKRAS paleidimas: ciklo tekstas iš workflow su trim zondais
      (1 krenta, 2 praeina) vykdomas `bash -eo pipefail` — visi trys
      paleisti, rc 1, suvestinė įvardija „1 iš 3“;
  T2  neigiama kontrolė: senasis ciklas (`for …; do python3 "$f"; done`) tame
      pačiame scenarijuje sustoja ties pirmu — be šios kontrolės T1 rodytų
      tik tai, kad naujasis ciklas apskritai grąžina rc ≠ 0 (LL-28);
  T3  TIKRAS paleidimas: suvestinė su visais `success` → rc 0 ir kiekvienas
      vartas eilutėje ✔;
  T4  suvestinė su VIENU `failure` → rc 1, ✘ įvardija tą vartą, o kiti lieka ✔;
  T5  tuščia (`skipped`, nepaleisto žingsnio) baigtis → rc 1, žodis
      „nepaleistas“ — nežinojimas niekada nėra žalia;
  T6  TIKRAS paleidimas su vienu `PRALEISTA` zondu (rc 0): suvestinė sako
      `praėjo 2, praleista 1, krito 0 iš 3`, yra VIENA `::notice::` eilutė su
      priežastimi („nėra playwright“), o `::error::` nėra;
  T7  neigiama kontrolė: zondas, kuris nieko nesako ir grąžina 0, NĖRA
      praleistas — kitaip praleidimu taptų tyla, o ne pasakytas žodis (LL-28);
  T8  neigiama kontrolė: zondas, kuris mini `PRALEISTA` sakinio viduryje
      („žr. PRALEISTA eilutes“), NĖRA praleistas — be šios kontrolės
      `grep 'PRALEISTA'` suskaičiuotų 36 vietoj 35 (LL-21);
  T9  vien `PRALEISTA` be kritimų → rc 0 (LL-303 taisyklė 1 lieka: praleidimas
      neužrašo raudonos), bet žurnale yra `NEMATUOTA: <failas>` ir notice;
  T10 kiekvienoje suvestinėje `praėjo + praleista + krito == iš viso`, o
      „iš viso“ lygu paleistų zondų skaičiui — skaičius perskaičiuojamas, o ne
      nurašomas (LL-21);
  T11 zondas, kuris atsako `PRALEISTA` IR krenta, skaitomas vieną kartą — kaip
      `krito` (viena baigtis vienam zondui), todėl `praėjo` negali tapti
      neigiamas, o `praleista` — padvigubėti (LL-27 ta pačia kryptimi);
  N1  „Zondai (naršyklė)“: nepakilęs statinis serveris yra RAUDONAS
      (`::error::`, rc 1), o ne 38 × `PRALEISTA` — tikras žingsnio teksto
      paleidimas su padirbtu `curl`;
  N2  „Zondai (naršyklė)“: tuščias naršyklės zondų sąrašas yra RAUDONAS
      (`::error::`, rc 1) — tuščias ciklas niekada nėra žalia (LL-37);
  N3  „Zondai (naršyklė)“: vienas `PRALEISTA` zondas → rc 0, `NEMATUOTA:` ir
      LYGIAI VIENA `::notice::` su priežastimi, o zondas, kuris neimportuoja
      playwright, tame cikle nė paleidžiamas;
  N4  „Zondai (naršyklė)“: kritimas → rc 1, `KRITO:`, viena `::error::` eilutė,
      o `--base` gauna TIK tas zondas, kuris pats turi `add_argument("--base"`.

Naudojimas:
    python3 scripts/probe_vartu_suvestine.py    # 0 — visi lūkesčiai išsipildė
    (be tinklo, be git, < 2 s; įsijungia į CI ciklą `for f in scripts/probe_*.py`)
"""
from __future__ import annotations

import os
import pathlib
import re
import shlex
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
WORKFLOW = ROOT / ".github" / "workflows" / "validate.yml"

# Žingsnis, kuris priima nuosprendį, o ne matuoja ką nors pats.
SUMMARY_NAME = "Vartų suvestinė"
# Antras matavimo žingsnis: naršyklės zondai (sąrašas renkamas iš failų).
BROWSER_STEP = "Zondai (naršyklė)"

# Sąmoningos išimtys: `run:` žingsnis, kuris TURI blokuoti visus tolesnius, jei
# krenta (pvz. paruošimas, be kurio kiti vartai matuoja ne tą patį). Šiandien
# tokių nėra; jei atsiranda — įrašomas čia su priežastimi, o ne tyliai
# apeinamas `continue-on-error` praleidimu.
BLOCKING: dict[str, str] = {}

# Elgsenos, kurias zondų ciklas privalo atskirti. `PRALEISTA` yra sąmoninga
# sutartis (LL-303 taisyklė 1), o `minejimas` — tekstas, kuriame žodis minimas
# kaip nuoroda („žr. PRALEISTA eilutes“): jis NĖRA praleidimas (LL-310).
KIND: dict[str, str] = {
    "geras": "{printable}\n",
    "krenta": "{printable}\nsys.exit(1)\n",
    "praleista": "print('PRALEISTA: nėra playwright — elgsenos patikra neatlikta')\n",
    "praleista_krenta": "print('PRALEISTA: nėra playwright — elgsenos patikra neatlikta')\nsys.exit(1)\n",
    "tylus": "",
    "minejimas": "print('  Neišmatuota: T6, T7 — žr. PRALEISTA eilutes.')\n",
}

# Suvestinės eilutė, kurią zondas perskaito atgal (T10): skaičiai turi sueiti.
SUMMARY_LINE = re.compile(r"Zondai: praėjo (\d+), praleista (\d+), krito (\d+) iš (\d+)\.")
# Ta pati eilutė „Zondai (naršyklė)“ žingsnyje (N3/N4).
BROWSER_SUMMARY = re.compile(
    r"Naršyklės zondai: praėjo (\d+), praleista (\d+), krito (\d+) iš (\d+)\.")

STEP_START = re.compile(r"^      - (?:name|uses):")
ID_LINE = re.compile(r"^\s{8}id:\s*(\S+)\s*$", re.M)
COE_LINE = re.compile(r"^\s{8}continue-on-error:\s*true\s*$", re.M)
IF_ALWAYS = re.compile(r"^\s{8}if:\s*always\(\)\s*$", re.M)
STEP_OUTCOME = re.compile(r"\$\{\{\s*steps\.([A-Za-z0-9_-]+)\.outcome\s*\}\}")

FAILS: list[str] = []
CHECKS = 0


def check(name: str, ok: bool, detail: str = "") -> None:
    global CHECKS
    CHECKS += 1
    print(f"{'✔' if ok else '✘'} {name}" + (f" — {detail}" if detail else ""))
    if not ok:
        FAILS.append(name)


def parse_steps(text: str) -> list[dict]:
    """Skaito workflow žingsnius be PyYAML: ima `- name:`/`- uses:` blokus."""
    lines = text.splitlines()
    starts = [i for i, line in enumerate(lines) if STEP_START.match(line)]
    steps = []
    for pos, start in enumerate(starts):
        end = starts[pos + 1] if pos + 1 < len(starts) else len(lines)
        block = lines[start:end]
        name = re.match(r"^      - name:\s*(.*?)\s*$", block[0])
        steps.append({"name": name.group(1) if name else None,
                      "line": start + 1, "lines": block})
    return steps


def run_body(step: dict) -> str:
    """Grąžina `run:` tekstą; `|` blokas atitraukiamas iki bendro lygio."""
    lines = step["lines"]
    for i, line in enumerate(lines):
        m = re.match(r"^\s{8}run:\s*(.*)$", line)
        if not m:
            continue
        inline = m.group(1).strip()
        if inline and inline not in {"|", "|-", ">", ">-"}:
            return inline
        body: list[str] = []
        for follow in lines[i + 1:]:
            if not follow.strip():
                body.append("")
                continue
            indent = len(follow) - len(follow.lstrip(" "))
            if indent < 10:
                break
            body.append(follow[10:])
        return "\n".join(body).rstrip() + "\n"
    return ""


def run_bash(body: str, workdir: pathlib.Path,
             env: dict[str, str] | None = None) -> subprocess.CompletedProcess:
    """Paleidžia tekstą taip, kaip GitHub Actions: `bash -eo pipefail`."""
    script = workdir / "zingsnis.sh"
    script.write_text(body, encoding="utf-8")
    return subprocess.run(
        ["bash", "--noprofile", "--norc", "-eo", "pipefail", str(script)],
        cwd=str(workdir), capture_output=True, text=True, timeout=120, env=env,
    )


def fake_probes(where: pathlib.Path, plan: dict[str, str] | None = None) -> pathlib.Path:
    """Zondai pagal `plan`: failo vardas → elgsena.

    Elgsenos (`KIND`): ``geras`` išmatuoja ir praeina, ``krenta`` praeina su rc 1,
    ``praleista`` sako `PRALEISTA` + rc 0 (LL-303 taisyklė 1), ``tylus`` nieko
    nesako ir grąžina 0, ``minejimas`` mini žodį `PRALEISTA` sakinio viduryje.
    Visi palieka pėdsaką, kad buvo paleisti.
    """
    if plan is None:
        plan = {"probe_1_krenta.py": "krenta",
                "probe_2_geras.py": "geras",
                "probe_3_geras.py": "geras"}
    scripts = where / "scripts"
    scripts.mkdir(parents=True, exist_ok=True)
    for name, kind in plan.items():
        (scripts / name).write_text(
            "import pathlib, sys\n"
            "sav = pathlib.Path(__file__)\n"
            "(sav.parent / (sav.stem + '.paleistas')).write_text('x', encoding='utf-8')\n"
            + KIND[kind].format(printable=f"print('zondas {name}')"),
            encoding="utf-8",
        )
    return scripts


def fake_browser_probe(print_line: str = "print('zondas')", *, exit_code: int = 0,
                       playwright: bool = True, base: bool = False,
                       silent: bool = False) -> str:
    """Padirbtas `scripts/probe_*.py` naršyklės žingsniui.

    `playwright=True` įrašo importo eilutę (pagal ją žingsnis renka sąrašą),
    `base=True` — `add_argument("--base"` (pagal tai pridedamas `--base`), o
    `sys.argv[1:]` visada paliekamas `.args` faile, kad būtų matoma, su kokiais
    argumentais zondas TIKRAI paleistas.
    """
    lines = ["import pathlib, sys"]
    if playwright:
        # Sąmoningai sudedama iš dalių: šio failo tekstas neturi atitikti
        # `grep -l`, kuriuo workflow renka naršyklės zondų sąrašą — kitaip
        # zondas patektų į naršyklės žingsnį, nors playwright neimportuoja
        # (tada jis būtų matuojamas ten, kur nieko neveikia).
        lines.append("# " + "from " + "playwright.sync_api import sync_playwright")
    lines.append("sav = pathlib.Path(__file__)")
    lines.append("(sav.with_suffix('.args')).write_text("
                 "' '.join(sys.argv[1:]), encoding='utf-8')")
    if base:
        lines.append("# parser.add_" + 'argument("--base", default=None)')
    if not silent:
        lines.append(print_line)
    if exit_code:
        lines.append(f"sys.exit({exit_code})")
    return "\n".join(lines) + "\n"


def browser_sandbox(root: pathlib.Path, probes: dict[str, str],
                    curl_up: bool = True) -> dict[str, str]:
    """Katalogas su padirbtais įrankiais + aplinka, kurioje žingsnis paleidžiamas.

    Tikrinamos TIK žingsnio bash taisyklės, todėl išoriniai veiksmai pakeisti:
    `python3 -m pip/playwright/http.server` nieko nedaro (be tinklo, be
    serverio), `python3 - <<'PY'` grąžina kelią, `curl` atsako pagal
    `FAKE_CURL_UP`, o `sleep` negaišina laiko.
    """
    bindir = root / "bin"
    bindir.mkdir(parents=True, exist_ok=True)
    (bindir / "python3").write_text(
        "#!/bin/sh\n"
        'if [ "$1" = "-m" ]; then\n'
        '  case "$2" in pip|playwright|http.server) exit 0;; esac\n'
        "fi\n"
        'if [ "$1" = "-" ]; then echo /padirbta/chrome; exit 0; fi\n'
        f"exec {shlex.quote(sys.executable)} \"$@\"\n", encoding="utf-8")
    (bindir / "curl").write_text(
        "#!/bin/sh\n[ \"${FAKE_CURL_UP:-1}\" = \"1\" ] && exit 0\nexit 7\n",
        encoding="utf-8")
    (bindir / "sleep").write_text("#!/bin/sh\nexit 0\n", encoding="utf-8")
    scripts = root / "scripts"
    scripts.mkdir(exist_ok=True)
    for name, content in probes.items():
        (scripts / name).write_text(content, encoding="utf-8")
    for tool in ("python3", "curl", "sleep"):
        (bindir / tool).chmod(0o755)
    env = dict(os.environ)
    env["PATH"] = str(bindir) + os.pathsep + env.get("PATH", "")
    env["FAKE_CURL_UP"] = "1" if curl_up else "0"
    return env


def main() -> int:
    text = WORKFLOW.read_text(encoding="utf-8")
    steps = parse_steps(text)
    gates = [s for s in steps if run_body(s) and s["name"] != SUMMARY_NAME]
    summary = next((s for s in steps if s["name"] == SUMMARY_NAME), None)

    check("S0 workflow turi zondų ciklą ir suvestinę",
          any(s["name"] == "Zondai (be tinklo)" for s in steps) and summary is not None,
          f"žingsnių {len(steps)}, vartų su `run:` {len(gates)}")
    if summary is None:
        print("\nRezultatas: 1 nepavykę (be suvestinės zondas nemato nieko)")
        return 1

    summary_body = run_body(summary)
    summary_ids = STEP_OUTCOME.findall(summary_body)
    entries = re.findall(r'"([^"|]+)\|\$\{\{\s*steps\.', summary_body)

    # S1. Kiekvienas matuojantis žingsnis turi `id` ir `continue-on-error: true`.
    for step in gates:
        block = "\n".join(step["lines"])
        ident = ID_LINE.search(block)
        if step["name"] in BLOCKING:
            continue
        check(f"S1 „{step['name']}“ turi `id`", ident is not None,
              f"eilutė {step['line']}")
        check(f"S1 „{step['name']}“ neblokuoja grandinės (`continue-on-error: true`)",
              COE_LINE.search(block) is not None, f"eilutė {step['line']}")

    # S2. Suvestinė įvardija tuos pačius `id` ir tuos pačius vardus.
    gate_ids: list[str] = []
    for step in gates:
        ident = ID_LINE.search("\n".join(step["lines"]))
        if ident is not None:
            gate_ids.append(ident.group(1))
    check("S2 suvestinė mini kiekvieną vartą (`steps.<id>.outcome`)",
          set(gate_ids) == set(summary_ids),
          f"trūksta {sorted(set(gate_ids) - set(summary_ids))}, "
          f"pasenę {sorted(set(summary_ids) - set(gate_ids))}")
    check("S2 suvestinėje nėra pasikartojančių `id`",
          len(summary_ids) == len(set(summary_ids)),
          f"įrašų {len(summary_ids)}, unikalių {len(set(summary_ids))}")
    gate_names = [s["name"] for s in gates]
    check("S2 suvestinės eilutės vardai sutampa su žingsnių vardais",
          entries == gate_names,
          f"suvestinė {entries[:3]}…, žingsniai {gate_names[:3]}…")

    # S3. Suvestinė paleidžiama visada ir tikrai krenta.
    check("S3 suvestinė turi `if: always()`",
          IF_ALWAYS.search("\n".join(summary["lines"])) is not None)
    check("S3 suvestinė baigiasi `exit` (ne vien ataskaita)",
          re.search(r"^\s*exit\s", summary_body, re.M) is not None)

    # T1. Tikras ciklo paleidimas: visi zondai, nepaisant pirmo kritimo.
    probe_step = next((s for s in steps if s["name"] == "Zondai (be tinklo)"), None)
    body = run_body(probe_step) if probe_step else ""
    check("T0 zondo ciklo tekstas rastas", bool(body.strip()), f"simbolių {len(body)}")

    with tempfile.TemporaryDirectory() as tmp1:
        tmp = pathlib.Path(tmp1)
        fake_probes(tmp)
        result = run_bash(body, tmp)
        ran = sorted(p.name for p in (tmp / "scripts").glob("*.paleistas"))
        check("T1 ciklas grąžina rc ≠ 0, kai zondas krito", result.returncode != 0,
              f"rc {result.returncode}")
        check("T1 PO kritusio zondo paleisti ir likę zondai",
              ran == ["probe_1_krenta.paleistas", "probe_2_geras.paleistas",
                      "probe_3_geras.paleistas"], str(ran))
        check("T1 žurnalas įvardija kritusį zondą",
              "KRITO: scripts/probe_1_krenta.py" in result.stdout,
              result.stdout.strip().splitlines()[-1][:80])
        check("T1 suvestinė sako, kiek praėjo, kiek praleista, kiek krito",
              "praėjo 2, praleista 0, krito 1 iš 3" in result.stdout
              and "krito 1 iš 3" in result.stdout,
              " | ".join(ln for ln in result.stdout.splitlines() if "iš 3" in ln))
        check("T1 viena `::error::` eilutė su skaičiumi",
              sum(1 for ln in result.stdout.splitlines() if ln.startswith("::error::")) == 1
              and "::error::Zondai: krito 1 iš 3" in result.stdout)

    # T2. Neigiama kontrolė: senasis ciklas TIKRAI sustoja ties pirmu.
    with tempfile.TemporaryDirectory() as tmp2:
        tmp = pathlib.Path(tmp2)
        fake_probes(tmp)
        old = "for f in scripts/probe_*.py; do\n  python3 \"$f\"\ndone\n"
        result_old = run_bash(old, tmp)
        ran_old = sorted(p.name for p in (tmp / "scripts").glob("*.paleistas"))
        check("T2 neigiama kontrolė: senasis ciklas sustoja ties pirmu",
              result_old.returncode != 0 and ran_old == ["probe_1_krenta.paleistas"],
              f"rc {result_old.returncode}, paleisti {ran_old}")
        check("T2 neigiama kontrolė nesako, kiek zondų liko",
              "iš 3" not in result_old.stdout)

    # T3–T5. Tikras suvestinės paleidimas su įvairiomis baigtimis.
    def summary_run(outcomes: dict[str, str]) -> subprocess.CompletedProcess:
        filled = STEP_OUTCOME.sub(lambda m: outcomes.get(m.group(1), "success"), summary_body)
        with tempfile.TemporaryDirectory() as tmp3:
            return run_bash(filled, pathlib.Path(tmp3))

    ok_run = summary_run({})
    check("T3 visi vartai `success` → rc 0", ok_run.returncode == 0,
          f"rc {ok_run.returncode}")
    check("T3 kiekvienas vartas turi savo eilutę (✔)",
          ok_run.stdout.count("✔") == len(gate_ids) and "✘" not in ok_run.stdout,
          f"✔ {ok_run.stdout.count('✔')} iš {len(gate_ids)}")
    check("T3 suvestinė sako „praėjo N iš N“",
          f"praėjo {len(gate_ids)} iš {len(gate_ids)}" in ok_run.stdout)

    bad_id = gate_ids[3] if len(gate_ids) > 3 else gate_ids[0]
    bad_name = gate_names[gate_ids.index(bad_id)]
    bad_run = summary_run({bad_id: "failure"})
    check("T4 vienas `failure` → rc 1", bad_run.returncode == 1,
          f"rc {bad_run.returncode}")
    check("T4 ✘ įvardija būtent tą vartą",
          f"✘ {bad_name}" in bad_run.stdout, bad_name)
    check("T4 kiti vartai lieka ✔ (grandinė nemeta jų)",
          bad_run.stdout.count("✔") == len(gate_ids) - 1,
          f"✔ {bad_run.stdout.count('✔')}")
    check("T4 žurnalas turi vieną `::error::` su skaičiumi",
          sum(1 for ln in bad_run.stdout.splitlines() if ln.startswith("::error::")) == 1
          and "nepraėjo 1 iš" in bad_run.stdout)

    empty_run = summary_run({bad_id: ""})
    skipped_run = summary_run({bad_id: "skipped"})
    check("T5 tuščia baigtis (žingsnis nepaleistas) → rc 1",
          empty_run.returncode == 1 and "nepaleistas" in empty_run.stdout,
          f"rc {empty_run.returncode}")
    check("T5 `skipped` → rc 1, o ne žalia",
          skipped_run.returncode == 1 and "— skipped" in skipped_run.stdout,
          f"rc {skipped_run.returncode}")

    # T6–T10. Praleidimas vs išmatavimas: pati #94967 priežastis.
    def probe_run(plan: dict[str, str]) -> subprocess.CompletedProcess:
        with tempfile.TemporaryDirectory() as tmp4:
            root = pathlib.Path(tmp4)
            fake_probes(root, plan)
            return run_bash(body, root)

    mixed = probe_run({"probe_1_geras.py": "geras",
                       "probe_2_praleista.py": "praleista",
                       "probe_3_geras.py": "geras"})
    check("T6 vienas `PRALEISTA` neskaitomas kaip praėjęs",
          "praėjo 2, praleista 1, krito 0 iš 3" in mixed.stdout,
          " | ".join(ln for ln in mixed.stdout.splitlines() if "iš 3" in ln))
    check("T6 praleidimas neužrašo raudonos (rc 0)",
          mixed.returncode == 0, f"rc {mixed.returncode}")
    notices = [ln for ln in mixed.stdout.splitlines() if ln.startswith("::notice::")]
    check("T6 lygiai viena `::notice::` eilutė su skaičiumi ir priežastimi",
          len(notices) == 1 and "1 iš 3" in notices[0] and "nėra playwright" in notices[0],
          notices[0][:120] if notices else "notice nėra")
    check("T6 praleidimas nerašo `::error::`",
          not any(ln.startswith("::error::") for ln in mixed.stdout.splitlines()))
    check("T6 žurnalas įvardija nematuotą failą",
          "NEMATUOTA: scripts/probe_2_praleista.py" in mixed.stdout)

    silent = probe_run({"probe_1_geras.py": "geras", "probe_2_tylus.py": "tylus"})
    check("T7 neigiama kontrolė: tyla nėra praleidimas",
          "praėjo 2, praleista 0, krito 0 iš 2" in silent.stdout
          and not any(ln.startswith("::notice::") for ln in silent.stdout.splitlines()),
          " | ".join(ln for ln in silent.stdout.splitlines() if "iš 2" in ln))

    mention = probe_run({"probe_1_geras.py": "geras", "probe_2_minejimas.py": "minejimas"})
    check("T8 neigiama kontrolė: žodis sakinio viduryje nėra praleidimas",
          "praėjo 2, praleista 0, krito 0 iš 2" in mention.stdout
          and not any(ln.startswith("::notice::") for ln in mention.stdout.splitlines()),
          " | ".join(ln for ln in mention.stdout.splitlines() if "iš 2" in ln))

    only_skip = probe_run({"probe_1_praleista.py": "praleista"})
    check("T9 vien praleidimai → rc 0, bet notice ir NEMATUOTA pasakyti",
          only_skip.returncode == 0
          and "praėjo 0, praleista 1, krito 0 iš 1" in only_skip.stdout
          and "NEMATUOTA: scripts/probe_1_praleista.py" in only_skip.stdout
          and only_skip.stdout.count("::notice::") == 1,
          f"rc {only_skip.returncode}")

    runs = {"T1": (result, 3), "T6": (mixed, 3),
            "T7": (silent, 2), "T8": (mention, 2), "T9": (only_skip, 1)}
    for vardas, (paleista, laukta) in runs.items():
        m = SUMMARY_LINE.search(paleista.stdout)
        if m:
            praleido, praleisti, krito_n, is_viso = (int(x) for x in m.groups())
            ok_t10 = praleido + praleisti + krito_n == is_viso == laukta
            eilute = m.group(0)
        else:
            ok_t10, eilute = False, "suvestinės eilutės nėra"
        check(f"T10 {vardas}: praėjo + praleista + krito == iš viso", ok_t10, eilute)

    # T11. Vienas zondas, dvi baigtys: PRALEISTA ir kritimas — skaitoma kaip krito.
    double = probe_run({"probe_1_geras.py": "geras",
                        "probe_2_praleista_krenta.py": "praleista_krenta"})
    check("T11 PRALEISTA + kritimas skaitomas vieną kartą kaip krito",
          double.returncode == 1
          and "praėjo 1, praleista 0, krito 1 iš 2" in double.stdout
          and "NEMATUOTA: scripts/probe_2_praleista_krenta.py" not in double.stdout
          and "::error::Zondai: krito 1 iš 2" in double.stdout,
          " | ".join(ln for ln in double.stdout.splitlines() if "iš 2" in ln))

    # ── N0–N4. „Zondai (naršyklė)“ žingsnio elgsena (#95555) ────────────────
    # S1/S2 mato tik `id` ir įrašą suvestinėje. Trys šio žingsnio taisyklės
    # (tuščias sąrašas raudonas, nepakilęs serveris raudonas, `PRALEISTA` nėra
    # žalia) buvo nematomos: jas išėmus CI liktų žalias (LL-36). Todėl žingsnio
    # tekstas paleidžiamas TIKRAI, o padirbta tik aplinka (pip / playwright /
    # http.server / curl / sleep) — bash taisyklės lieka tos pačios.
    brow = next((s for s in steps if s["name"] == BROWSER_STEP), None)
    brow_body = run_body(brow) if brow else ""
    check("N0 workflow turi „Zondai (naršyklė)“ žingsnį su `run:`",
          bool(brow_body.strip()), f"simbolių {len(brow_body)}")

    if brow_body:
        # N1. Serveris nepakilo → raudona, o ne 50 × PRALEISTA.
        with tempfile.TemporaryDirectory() as tmpn:
            root = pathlib.Path(tmpn)
            down = run_bash(brow_body, root, env=browser_sandbox(root, {}, curl_up=False))
            check("N1 nepakilęs statinis serveris → rc ≠ 0",
                  down.returncode != 0, f"rc {down.returncode}")
            check("N1 žurnalas įvardija serverį, o ne tyli žalia",
                  "::error::Naršyklės zondai: statinis serveris 8987 nepakilo" in down.stdout)
            check("N1 nė vienas zondas nepaleistas",
                  "Naršyklės zondai: praėjo" not in down.stdout)

        # N2. Tuščias sąrašas → raudona.
        with tempfile.TemporaryDirectory() as tmpn:
            root = pathlib.Path(tmpn)
            empty = run_bash(brow_body, root, env=browser_sandbox(root, {}))
            check("N2 tuščias naršyklės zondų sąrašas → rc ≠ 0",
                  empty.returncode != 0, f"rc {empty.returncode}")
            check("N2 žurnalas sako, kad sąrašas tuščias",
                  "neimportuoja playwright — sąrašas tuščias" in empty.stdout)
            check("N2 tuščias ciklas nepraneša „praėjo 0 iš 0“",
                  "Naršyklės zondai: praėjo" not in empty.stdout)

        # N3. `PRALEISTA` nėra žalia; zondas be playwright į ciklą nepatenka.
        with tempfile.TemporaryDirectory() as tmpn:
            root = pathlib.Path(tmpn)
            mixed_n = run_bash(brow_body, root, env=browser_sandbox(root, {
                "probe_1_geras.py": fake_browser_probe("print('zondas 1')"),
                "probe_2_praleista.py": fake_browser_probe(
                    "print('PRALEISTA: nėra playwright — elgsenos patikra neatlikta')"),
                "probe_3_be_playwright.py": fake_browser_probe(
                    "print('be playwright')", playwright=False),
            }))
            check("N3 vienas `PRALEISTA` neužrašo raudonos (rc 0)",
                  mixed_n.returncode == 0, f"rc {mixed_n.returncode}")
            m = BROWSER_SUMMARY.search(mixed_n.stdout)
            check("N3 suvestinė skiria praėjo / praleista ir suma sueina",
                  bool(m) and "praėjo 1, praleista 1, krito 0 iš 2" in mixed_n.stdout,
                  m.group(0) if m else "suvestinės eilutės nėra")
            check("N3 žurnale `NEMATUOTA:` su failo vardu",
                  "NEMATUOTA: scripts/probe_2_praleista.py" in mixed_n.stdout)
            notices = [ln for ln in mixed_n.stdout.splitlines() if ln.startswith("::notice::")]
            check("N3 lygiai viena `::notice::` su priežastimi",
                  len(notices) == 1 and "nėra playwright" in notices[0]
                  and "1 iš 2" in notices[0],
                  notices[0][:110] if notices else "notice nėra")
            check("N3 praleidimas nerašo `::error::`",
                  not any(ln.startswith("::error::") for ln in mixed_n.stdout.splitlines()))
            check("N3 zondas be playwright importo šiame cikle nepaleistas",
                  not (root / "scripts" / "probe_3_be_playwright.args").exists())

        # N4. Kritimas → raudona; `--base` gauna tik jį turintis zondas.
        with tempfile.TemporaryDirectory() as tmpn:
            root = pathlib.Path(tmpn)
            bad_n = run_bash(brow_body, root, env=browser_sandbox(root, {
                "probe_1_geras.py": fake_browser_probe("print('zondas 1')"),
                "probe_2_su_base.py": fake_browser_probe("print('zondas 2')", base=True),
                "probe_3_krenta.py": fake_browser_probe("print('zondas 3')", exit_code=1),
            }))
            check("N4 kritimas → rc 1", bad_n.returncode == 1, f"rc {bad_n.returncode}")
            m = BROWSER_SUMMARY.search(bad_n.stdout)
            check("N4 suvestinė sako, kiek krito, ir suma sueina",
                  bool(m) and "praėjo 2, praleista 0, krito 1 iš 3" in bad_n.stdout,
                  m.group(0) if m else "suvestinės eilutės nėra")
            check("N4 žurnalas įvardija kritusį zondą",
                  "KRITO: scripts/probe_3_krenta.py" in bad_n.stdout)
            errors = [ln for ln in bad_n.stdout.splitlines() if ln.startswith("::error::")]
            check("N4 lygiai viena `::error::` eilutė su skaičiumi",
                  len(errors) == 1 and "krito 1 iš 3" in errors[0],
                  errors[0][:110] if errors else "error nėra")
            base_args = root / "scripts" / "probe_2_su_base.args"
            plain_args = root / "scripts" / "probe_1_geras.args"
            check("N4 `--base` gauna tik jį turintis zondas",
                  base_args.exists() and "--base http://127.0.0.1:8987/" in base_args.read_text()
                  and plain_args.exists() and plain_args.read_text().strip() == "",
                  f"su base: {base_args.read_text() if base_args.exists() else '—'}, "
                  f"be base: {plain_args.read_text() if plain_args.exists() else '—'}")

    print(f"\n{CHECKS - len(FAILS)} / {CHECKS} · {len(FAILS)} problemų")
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
