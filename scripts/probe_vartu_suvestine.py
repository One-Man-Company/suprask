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

Taisymas turi dvi dalis, ir abi gali supūti tyliai, todėl abi matuojamos:

  · ciklas turi BĖGTI per visus zondus ir grąžinti suvestinę, o ne sustoti
    ties pirmu (LL-303 taisyklė 3);
  · `continue-on-error: true` be žingsnio, kuris priima nuosprendį, yra
    TYLI ŽALIA — raudonas vartas praeitų nepastebėtas (LL-37 ta pačia
    kryptimi). Todėl kiekvienas `run:` žingsnis turi `id`, o paskutinis
    „Vartų suvestinė“ tikrina juos visus ir krenta, jei bent vienas nepraėjo.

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
      „nepaleistas“ — nežinojimas niekada nėra žalia.

Naudojimas:
    python3 scripts/probe_vartu_suvestine.py    # 0 — visi lūkesčiai išsipildė
    (be tinklo, be git, < 2 s; įsijungia į CI ciklą `for f in scripts/probe_*.py`)
"""
from __future__ import annotations

import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
WORKFLOW = ROOT / ".github" / "workflows" / "validate.yml"

# Žingsnis, kuris priima nuosprendį, o ne matuoja ką nors pats.
SUMMARY_NAME = "Vartų suvestinė"

# Sąmoningos išimtys: `run:` žingsnis, kuris TURI blokuoti visus tolesnius, jei
# krenta (pvz. paruošimas, be kurio kiti vartai matuoja ne tą patį). Šiandien
# tokių nėra; jei atsiranda — įrašomas čia su priežastimi, o ne tyliai
# apeinamas `continue-on-error` praleidimu.
BLOCKING: dict[str, str] = {}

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


def run_bash(body: str, workdir: pathlib.Path) -> subprocess.CompletedProcess:
    """Paleidžia tekstą taip, kaip GitHub Actions: `bash -eo pipefail`."""
    script = workdir / "zingsnis.sh"
    script.write_text(body, encoding="utf-8")
    return subprocess.run(
        ["bash", "--noprofile", "--norc", "-eo", "pipefail", str(script)],
        cwd=str(workdir), capture_output=True, text=True, timeout=120,
    )


def fake_probes(where: pathlib.Path, failing: tuple[str, ...] = ("probe_1_krenta.py",)) -> pathlib.Path:
    """Trys zondai: krentantis ir du, kurie palieka pėdsaką, kad buvo paleisti."""
    scripts = where / "scripts"
    scripts.mkdir(parents=True, exist_ok=True)
    for name in ("probe_1_krenta.py", "probe_2_geras.py", "probe_3_geras.py"):
        rc = 1 if name in failing else 0
        (scripts / name).write_text(
            "import pathlib, sys\n"
            "sav = pathlib.Path(__file__)\n"
            "(sav.parent / (sav.stem + '.paleistas')).write_text('x', encoding='utf-8')\n"
            f"print('zondas {name}')\n"
            f"sys.exit({rc})\n",
            encoding="utf-8",
        )
    return scripts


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
        check("T1 suvestinė sako, kiek praėjo iš kiek",
              "praėjo 2 iš 3" in result.stdout and "krito 1 iš 3" in result.stdout,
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

    print(f"\n{CHECKS - len(FAILS)} / {CHECKS} · {len(FAILS)} problemų")
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
