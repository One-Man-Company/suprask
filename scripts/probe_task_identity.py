#!/usr/bin/env python3
"""Zondas: ar užduočių tapatybės vartas tikrai kerta tai, ką numato.

Kodėl šis failas egzistuoja
---------------------------
`scripts/check_task_identity.py` saugo sąlygą, kurios iki #683 niekas
nematavo: vaiko pažanga saugoma užduoties **indeksu** (`assets/js/app.js:654`)
ir „atlikta“ sprendžiama iš skaičiaus (`assets/js/progress.js:300`), o ne iš
klausimų tapatybės. Modulio ID lygmenyje sutartis jau saugoma
(`known_renames.json`, `known_path_order.json`), užduoties lygmenyje — ne.

Zondas stato **tikrą laikiną repo** (ne mock) ir per tikrą `report()` /
`accept()` kelią įrodo:

  A1  dabartinė būsena → 0 problemų, `checked=True` (kontrolinė);
  A2  užduotis įterpta į VIDURĮ → `changed`, įvardija modulį ir indeksus;
  A3  klausimas perrašytas toje pačioje vietoje → `changed`;
  A4  užduotis pridėta GALE → `appended`, **ne** klaida — saugus darbas
      neturi tapti raudonas (LL-37 atvirkštinė pusė);
  A5  užduotis nukirpta GALE → `truncated`, ne klaida;
  A6  neigiama kontrolė be fiksavimo failo → `checked=False` (ne „0 problemų“);
  A7  `main()` su fiksavimo failu ir be jo → rc 1 / rc 0 per tikrą kelią;
  B1  `accept()` be `--run-id` atsisako;
  B2  `accept()` su numeriu įrašo, ir būsena po jo vėl švari;
  B3  `accept()` be `--apply` disko nekeičia;
  C1  variantų perstatymas (`rebalance_answers.py`) → nekerta;
  D1  istorinis defektas realus: tikras modulis `e2d18f5` → dabar = įterpimas
      (seklus klonas, kuriame tos revizijos nėra, — `PRALEISTA`, žr. žemiau);
  E1  `check_published.task_identity` mato defektą ir švarią būseną;
  E2  `verdict()` dėl to raudonas, o švari būsena žalia;
  E3  ištrintas fiksavimas: CI vartas rc 1, o `verdict()` nebaudžia fixtūros;
  E4  modulis, pridėtas PO užfiksavimo → `task_identity_unpinned` jį įvardija
      su vardikliu (`3/4`), o `verdict()` raudonas (LL-317 / #98861);
  E5  po `--accept` → `unpinned` tuščias, `4/4`, `verdict()` vėl žalias:
      uždarymas įmanomas tame pačiame kelyje, o ne ranka.
  F1  tikras repo: saugyklos raktas (`progress.js` `const KEY`) palygintas su
      etalonu `scripts/known_progress_key.json`;
  F2  hermetinis repo su raktu `v2` → `progress_key_changed`, `verdict()`
      raudonas ta pačia priežastimi, o ta pati fixtūra su `v1` — žalia;
  F3  etalono nėra → „neišmatuota“ ir raudonas `verdict()` (be etalono
      negalima pasakyti, ar vaiko pažanga išliks);
  F4  dvi `const KEY` deklaracijos → „neišmatuota“, o ne pirmoji (LL-233);
  F5  `--accept-key` be `--run-id` atsisako ir disko nekeičia; su numeriu
      įrašo, o senas raktas lieka `history` su savo provenancija (F5a).

Kodėl D1 turi „PRALEISTA“ šaką (LL-303, 2 punktas)
--------------------------------------------------
D1 įrodymas gyvena **git istorijoje** (`git show e2d18f5:…`), todėl jam
reikia ne vieno commit'o, o visos istorijos. CI klonas nuo #868 toks ir yra:
`.github/workflows/validate.yml` → `actions/checkout@v4` su `with: fetch-depth: 0`,
todėl ten D1 išmatuojamas (matuota 2026-12-13 švariame klone: `15/15`,
`kind=changed, moved=2`; su `--depth 1` — `14/14 (+1 praleista)`). Šaka
lieka tam atvejui, kai zondą paleidžia SEKLUS klonas — `git clone --depth N`
rankiniu būdu, kuriame `e2d18f5` dar nepasiekiamas. Tada `git show` grąžina
128, ir sakyti „modulis arba git nėra“ būtų netiesa: įrodymas yra, tik jo
šioje kopijoje nėra. Skirtumas svarbus, nes iki šio pakeitimo CI klonas buvo
seklus ir zondas kiekvieną kartą baigdavosi `KLAIDA D1` (14/15, rc 1).
Pasekmė ne „vienas raudonas zondas“: CI žingsnis yra
`for f in scripts/probe_*.py` su `bash -e`, todėl pirmas kritęs zondas
nutraukdavo visą ciklą, o kartu su juo ir 8 tolesnius `validate` darbo
žingsnius (dokumentų skaičiai, programos eilė, agentai, iliustracijos,
pamokos, kalba, garsas, sim registras). Trijų patikrintų CI paleidimų
žurnaluose (`48929735547`, `48985467217`, `48988076357`) kaltininkas buvo
skirtingas zondas, o grandinės elgsena ta pati. Todėl:
  · revizija pasiekiama → D1 teigia kaip iki šiol;
  · revizijos nėra, bet klonas **sekli** → `PRALEISTA` (neišmatuota, sąžininga);
  · revizijos nėra pilname klone → `KLAIDA` (įrodymas iš tikro dingo).

Naudojimas:
    python3 scripts/probe_task_identity.py     # 0 — visi lūkesčiai išsipildė
    (be tinklo, < 3 s; įsijungia į CI ciklą `for f in scripts/probe_*.py`)
"""
from __future__ import annotations

import json
import contextlib
import io
import pathlib
import shutil
import subprocess
import sys
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

# D1 įrodymas: ta revizija, kurioje `07-balsiai-ir-priebalsiai` turėjo kitokią
# užduočių tvarką. Viena konstanta, kad `git show`, `git cat-file` ir pranešimas
# negalėtų išsiskirti (LL-21).
EVIDENCE_REV = "e2d18f5"

import check_task_identity as cti  # noqa: E402

results: list[tuple[str, bool, str]] = []
skipped: list[str] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK    ' if ok else 'KLAIDA'} {name}" + (f" — {detail}" if detail else ""))


def skip(name: str, detail: str = "") -> None:
    """Patikra neatlikta — ir tai pasakoma, o ne tyliai įskaitoma kaip sėkmė.

    Skirtumas nuo `check(..., True)`: praleista patikra nėra įrodyta, todėl
    ji neskaičiuojama bendrame vardiklyje ir visada atspausdinama (LL-37).
    """
    skipped.append(name)
    print(f"PRALEISTA {name}" + (f" — {detail}" if detail else ""))


def git_history_state(rev: str) -> tuple[str, str]:
    """Ar `rev` pasiekiama šioje kopijoje: ('ok' | 'shallow' | 'missing', paaiškinimas).

    `shallow` reiškia: istorijos nėra todėl, kad klonas seklus (CI), o ne
    todėl, kad įrodymas dingo. Šių dviejų atvejų sulieti negalima — pirmas
    yra „neišmatuota“, antras yra klaida (LL-37, LL-303).
    """
    probe = subprocess.run(["git", "rev-parse", "--is-shallow-repository"],
                           cwd=ROOT, capture_output=True, text=True)
    if probe.returncode != 0:
        return "missing", ("git neprieinamas arba tai ne repo: "
                           f"`git rev-parse` rc={probe.returncode}")
    shallow = probe.stdout.strip() == "true"
    have = subprocess.run(["git", "cat-file", "-e", f"{rev}^{{commit}}"],
                          cwd=ROOT, capture_output=True, text=True)
    if have.returncode == 0:
        return "ok", f"revizija {rev} pasiekiama"
    if shallow:
        # CI klonas yra pilnas (`fetch-depth: 0`), tad ši šaka reiškia rankinį
        # `--depth` kloną — todėl sakoma, ką daryti, o ne vien ko trūksta.
        return "shallow", (f"sekli git kopija — revizijos {rev} joje nėra; "
                           f"istorinis įrodymas čia nepatikrinamas "
                           f"(pilnas `git clone` jį išmatuoja)")
    return "missing", (f"pilname klone revizijos {rev} nėra — įrodymas dingo "
                       f"(`git cat-file` rc={have.returncode})")


def build_repo(base: pathlib.Path) -> pathlib.Path:
    """Minimalus repo: viena klasė, trys moduliai po tris užduotis."""
    g = base / "content" / "lt" / "grade-01"
    (g / "kalba").mkdir(parents=True)
    for mid, qs in {"01-pirmas": ["K1", "K2", "K3"],
                    "02-antras": ["A1", "A2", "A3"],
                    "03-trecias": ["T1", "T2", "T3"]}.items():
        write_module(g, mid, qs, create=True)
    return g


def write_module(g: pathlib.Path, mid: str, qs: list[str],
                 rotate: bool = False, create: bool = False) -> None:
    path = g / "kalba" / f"{mid}.json"
    if create:
        data = {"id": mid, "title": mid, "subtitle": "", "minutes": 10, "tasks": []}
    else:
        data = json.loads(path.read_text(encoding="utf-8"))
    tasks = []
    for i, q in enumerate(qs):
        opts = ["x", "y", "z"]
        if rotate:
            # `rebalance_answers.py` poveikis: variantai pasukti, klausimas tas pats.
            k = i % 3
            opts = opts[k:] + opts[:k]
        tasks.append({"q": q, "options": opts, "answer": 0, "hint": "h", "why": "w"})
    data["tasks"] = tasks           # tvarka svarbi — tai ne rinkinys
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8")


def fresh() -> tuple[pathlib.Path, pathlib.Path]:
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="ti-probe-"))
    return tmp, build_repo(tmp)


def paths(tmp: pathlib.Path) -> tuple[pathlib.Path, pathlib.Path]:
    return tmp / "content" / "lt", tmp / "scripts" / "known_task_identity.json"


def pin(tmp: pathlib.Path, run: int = 1) -> dict:
    content, base = paths(tmp)
    return cti.accept(run, True, content_dir=content, baseline=base)


def rep(tmp: pathlib.Path) -> dict:
    content, base = paths(tmp)
    return cti.report(content_dir=content, baseline=base)


def module_of(rep: dict, kind: str, mid: str) -> dict | None:
    for item in rep[kind]:
        if item["module"].endswith("/" + mid):
            return item
    return None


def main() -> int:
    # ---------------------------------------------------------------- A1
    real = cti.report()
    check("A1 tikras repo: užfiksuota ir švaru",
          real["checked"] and not real["changed"]
          and real["pinned_modules"] == real["modules"],
          f"{real['modules']} moduliai · {real['tasks']} užduočių · "
          f"užfiksuota {real['pinned_modules']}")

    tmp, g = fresh()
    pin(tmp)

    # ---------------------------------------------------------------- A2
    write_module(g, "02-antras", ["A1", "NAUJAS", "A2", "A3"])   # įterpta į vidurį
    r = rep(tmp)
    hit = module_of(r, "changed", "02-antras")
    check("A2 įterpta į VIDURĮ → changed su persikėlusiais klausimais",
          bool(hit) and bool(hit["moved"]) and not r["appended"],
          f"moved={len(hit['moved']) if hit else 0}")

    # ---------------------------------------------------------------- A3
    write_module(g, "02-antras", ["A1", "KITAS KLAUSIMAS", "A3"])
    r = rep(tmp)
    hit = module_of(r, "changed", "02-antras")
    check("A3 klausimas perrašytas toje pačioje vietoje → changed",
          bool(hit) and hit["indices"] == [1] and not hit["moved"],
          f"indices={hit['indices'] if hit else None}")

    # ---------------------------------------------------------------- A4
    write_module(g, "02-antras", ["A1", "A2", "A3", "A4"])
    r = rep(tmp)
    check("A4 užduotis pridėta GALE → appended, ne klaida",
          bool(module_of(r, "appended", "02-antras")) and not r["changed"],
          f"appended={[m['module'].split('/')[-1] for m in r['appended']]}")

    # ---------------------------------------------------------------- A5
    write_module(g, "02-antras", ["A1", "A2"])
    r = rep(tmp)
    check("A5 užduotis nukirpta GALE → truncated, ne klaida",
          bool(module_of(r, "truncated", "02-antras")) and not r["changed"],
          f"truncated={[m['module'].split('/')[-1] for m in r['truncated']]}")

    # ---------------------------------------------------------------- A6
    tmp2, g2 = fresh()
    r = rep(tmp2)
    check("A6 nėra fiksavimo failo → checked=False (ne „0 problemų“)",
          r["checked"] is False, r["note"])

    # ---------------------------------------------------------------- A7
    # Tikras CLI kelias: modulio globalūs katalogai perjungiami laikinai, o
    # rc imamas iš `main()`, o ne iš savo formulės (LL-21: teiginys apie rc
    # turi būti matuojamas ten, kur rc atsiranda).
    old_content, old_base = cti.CONTENT, cti.BASELINE
    old_argv = sys.argv
    cti.CONTENT, cti.BASELINE = paths(tmp2)[0], paths(tmp2)[1]
    try:
        sys.argv = ["check_task_identity.py", "--json"]
        rc_absent = cti.main()
    finally:
        cti.CONTENT, cti.BASELINE = old_content, old_base
        sys.argv = old_argv
    check("A7 be fiksavimo `main()` grąžina rc=1", rc_absent == 1, f"rc={rc_absent}")

    # ---------------------------------------------------------------- A8
    # Aprėptis matoma ten, kur žmogus skaito (LL-317 / #98861). Iki šios
    # pataisos neužfiksuotas modulis davė `PROBLEMŲ: 0` be jokio vardiklio:
    # atsakymas į „ar kas pasikeitė“ buvo skaitomas kaip „nieko daryti
    # nereikia“. Naujas modulis neturi paimti rc (tai teisingas kūrėjo
    # darbas, LL-38), bet eilutė turi pasakyti, kokia dalis išmatuota, ir
    # kokia komanda tą aprėptį uždaro.
    tmp3, g3 = fresh()
    pin(tmp3, 11)
    write_module(g3, "04-ketvirtas", ["V1", "V2"], create=True)   # po užfiksavimo
    old_content, old_base = cti.CONTENT, cti.BASELINE
    old_argv = sys.argv
    cti.CONTENT, cti.BASELINE = paths(tmp3)[0], paths(tmp3)[1]
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            sys.argv = ["check_task_identity.py"]
            rc_gap = cti.main()
    finally:
        cti.CONTENT, cti.BASELINE = old_content, old_base
        sys.argv = old_argv
    out = buf.getvalue()
    check("A8 neužfiksuotas modulis: rc 0, bet eilutėje vardiklis ir komanda",
          rc_gap == 0 and "aprėptis 3/4" in out and "užfiksuok" in out,
          f"rc={rc_gap} · {[ln for ln in out.splitlines() if 'PROBLEMŲ' in ln]}")

    # ---------------------------------------------------------------- B1
    content2, base2 = paths(tmp2)
    res = cti.accept(None, False, content_dir=content2, baseline=base2)
    check("B1 accept be --run-id atsisako", res["ok"] is False, res.get("error", ""))

    # ---------------------------------------------------------------- B3
    dry = cti.accept(7, False, content_dir=content2, baseline=base2)
    check("B3 sausa eiga disko nekeičia", dry["ok"] and not base2.exists(),
          f"failas yra={base2.exists()}")

    # ---------------------------------------------------------------- B2
    res = cti.accept(7, True, content_dir=content2, baseline=base2)
    r = rep(tmp2)
    check("B2 accept su numeriu įrašo ir būsena vėl švari",
          res["ok"] and base2.exists() and r["checked"] and not r["changed"],
          f"accepted_at={res.get('accepted_at')} · run={res['data']['grades']['grade-01']['run']}")

    # ---------------------------------------------------------------- C1
    write_module(g2, "01-pirmas", ["K1", "K2", "K3"], rotate=True)
    r = rep(tmp2)
    saved = json.loads((g2 / "kalba" / "01-pirmas.json").read_text(encoding="utf-8"))
    check("C1 variantų perstatymas (tas pats klausimas) → nekerta",
          not r["changed"] and not r["truncated"] and not r["appended"],
          f"pirmo varianto options={saved['tasks'][0]['options']} (pasukta)")

    # ---------------------------------------------------------------- D1
    real_mod = (ROOT / "content" / "lt" / "grade-01" / "lietuviu-kalba"
                / "07-balsiai-ir-priebalsiai.json")
    state, why = git_history_state(EVIDENCE_REV)
    if not real_mod.exists():
        check("D1 istorinis defektas realus (ne išgalvotas pavyzdys)", False,
              f"modulio nebėra: {real_mod.relative_to(ROOT)}")
    elif state == "shallow":
        skip("D1 istorinis defektas realus (ne išgalvotas pavyzdys)", why)
    else:
        ok_d1, detail = False, why
        blob = subprocess.run(
            ["git", "show", f"{EVIDENCE_REV}:{real_mod.relative_to(ROOT)}"],
            cwd=ROOT, capture_output=True, text=True)
        if blob.returncode == 0 and blob.stdout:
            old = cti.module_signatures(json.loads(blob.stdout))
            new = cti.module_signatures(json.loads(real_mod.read_text(encoding="utf-8")))
            d = cti.diff_module(old, new)
            ok_d1 = d["kind"] == "changed" and bool(d["moved"])
            detail = (f"{EVIDENCE_REV} {len(old)} → dabar {len(new)}, "
                      f"kind={d['kind']}, moved={len(d['moved'])}")
        else:
            detail = (f"`git show {EVIDENCE_REV}:…` rc={blob.returncode} — "
                      f"įrodymas neperskaitytas")
        check("D1 istorinis defektas realus (ne išgalvotas pavyzdys)", ok_d1, detail)

    # ---------------------------------------------------------------- E1
    # Ar `check_published.py` (publikavimo vaidmens vartas) tą patį defektą
    # mato ir kerta per `verdict()`. Be šito įtraukimas galėtų tyliai nunykti:
    # CI vartas liktų žalias, o publikavimo ataskaita skelbtų „sutampa“.
    import check_published as cp  # noqa: PLC0415
    old_cp_root = cp.ROOT
    try:
        # Defektas turi būti toje pačioje būsenoje, kurią matys `cp`: A5 žingsnis
        # modulį sutrumpino (saugu), tad įterpiamas į vidurį dar kartą.
        write_module(g, "02-antras", ["A1", "VIDURYS", "A2"])
        cp.ROOT = tmp
        bad = cp.task_identity(1)
        # ta pati būsena, bet be pakeitimo: užfiksuojama iš naujo
        pin(tmp, 8)
        ok_case = cp.task_identity(1)
    finally:
        cp.ROOT = old_cp_root
    check("E1 check_published.task_identity mato defektą ir švarią būseną",
          bad["task_identity_checked"] and bad["task_identity_changed"]
          and ok_case["task_identity_checked"] and not ok_case["task_identity_changed"],
          f"defektas={len(bad['task_identity_changed'])} · "
          f"po priėmimo={len(ok_case['task_identity_changed'])}")

    # ---------------------------------------------------------------- E2
    # Fixtūra turi visas „patikra įvyko“ vėliavas: kitaip `verdict()` raudonas
    # dėl NEŠIO priežasties (neišsiųstų commit'ų patikra), ir zondas kaltintų
    # ne tą vietą (LL-40 — matuok defekto ruože, o ne savo fixtūroje).
    base_ok = {"scope_checked": True, "unpushed_checked": True, "behind_checked": True,
               "published_measured": True, "live_measured": True, "bytes_checked": True,
               "path_order_checked": True, "task_identity_checked": True}
    v_bad = cp.verdict(dict(base_ok, task_identity_changed=bad["task_identity_changed"]))
    v_ok = cp.verdict(dict(base_ok, task_identity_changed=[]))
    check("E2 verdict: defektas raudonas, švari būsena žalia",
          v_bad["ok"] is False and v_ok["ok"] is True,
          f"bad={v_bad['ok']} ok={v_ok['ok']}")

    # ---------------------------------------------------------------- E3
    # Fiksavimo failo TRŪKUMAS yra klaida, bet ją kerta CI vartas
    # (`check_task_identity.main()`), ne `check_published.verdict()`: pastarojo
    # kelias turi likti žalias, kai nelyginama, kitaip fixtūros be `scripts/`
    # taptų raudonos dėl įrankio, ne dėl svetainės, ir mokytų apeiti vartus.
    old_content, old_base = cti.CONTENT, cti.BASELINE
    old_argv = sys.argv
    cti.CONTENT, cti.BASELINE = paths(tmp2)[0], paths(tmp2)[1]
    removed = paths(tmp2)[1]
    removed.unlink(missing_ok=True)
    try:
        sys.argv = ["check_task_identity.py", "--json"]
        rc_gate = cti.main()
    finally:
        cti.CONTENT, cti.BASELINE = old_content, old_base
        sys.argv = old_argv
    check("E3 ištrintas fiksavimas: CI vartas rc=1, o verdict() nebaudžia fixtūros",
          rc_gate == 1 and cp.verdict(dict(base_ok, task_identity_checked=False))["ok"] is True,
          f"gate rc={rc_gate}")

    # ---------------------------------------------------------------- E4
    # Aprėptis (#98861, LL-317). Naujas modulis po užfiksavimo nėra
    # „pasikeitęs“ — jis neturi su kuo lygintis. Iki pataisos ši būsena
    # davė `changed == []`, `checked == True` ir **jokio** dydžio išvestyje,
    # tad vartai apie jį tylėjo. Tikrinama per `cp.task_identity()` ir
    # `cp.verdict()`, t. y. per tą kelią, kuriuo sprendžia publikavimas.
    old_cp_root = cp.ROOT
    try:
        write_module(g, "04-ketvirtas", ["V1", "V2"], create=True)   # PO užfiksavimo
        cp.ROOT = tmp
        gap = cp.task_identity(1)
    finally:
        cp.ROOT = old_cp_root
    tu = gap["task_identity_unpinned"]
    v_gap = cp.verdict(dict(base_ok, **{k: gap[k] for k in
                                        ("task_identity_changed", "task_identity_unpinned",
                                         "task_identity_modules", "task_identity_pinned")}))
    check("E4 modulis po užfiksavimo → unpinned su vardikliu, verdict raudonas",
          tu == ["grade-01/04-ketvirtas"]
          and gap["task_identity_modules"] == 4 and gap["task_identity_pinned"] == 3
          and v_gap["ok"] is False
          and any("neužfiksuota" in r for r in v_gap["reasons"]),
          f"unpinned={tu} · {gap['task_identity_pinned']}/{gap['task_identity_modules']} · "
          f"verdict={v_gap['ok']}")

    # ---------------------------------------------------------------- E5
    # Uždarymas tame pačiame kelyje: `--accept --apply` turi grąžinti
    # 4/4 ir žalią sprendimą. Be šito E4 mokytų vartų apeiti (LL-38) —
    # klaidą matytum, o komandos, kuri ją uždaro, niekas nepaleistų.
    pin(tmp, 9)
    try:
        cp.ROOT = tmp
        closed = cp.task_identity(1)
    finally:
        cp.ROOT = old_cp_root
    v_closed = cp.verdict(dict(base_ok, **{k: closed[k] for k in
                                           ("task_identity_changed", "task_identity_unpinned",
                                            "task_identity_modules", "task_identity_pinned")}))
    check("E5 po --accept → unpinned tuščias, 4/4, verdict vėl žalias",
          closed["task_identity_unpinned"] == []
          and closed["task_identity_modules"] == 4 and closed["task_identity_pinned"] == 4
          and v_closed["ok"] is True,
          f"{closed['task_identity_pinned']}/{closed['task_identity_modules']} · "
          f"verdict={v_closed['ok']}")

    # ---------------------------------------------------------------- F1
    # Trečioji `localStorage` sutartis: saugyklos raktas (#902). Tikrame repo
    # raktas turi būti palygintas su etalonu — ne „nežinomas“, ir ne
    # „nepakitęs“ vien todėl, kad failo nerasta (LL-37).
    rk = real["progress_key"]
    check("F1 tikras repo: saugyklos raktas palygintas su etalonu",
          rk["checked"] and not rk["changed"] and rk["key"] == rk["pinned"] != "",
          f"{rk['key']} · etalonas {str(rk['pin_accepted_at'])[:10]} "
          f"· run #{rk['pin_run']}")

    # ---------------------------------------------------------------- F2
    # Hermetinis „kitas repo“: tas pats `progress.js`, bet raktas v2.
    # Tikrinama per `check_published.progress_key_contract()`, t. y. per tą
    # kelią, kuriuo sprendžia publikavimas, o ne per savo formulę (LL-21).
    fr = pathlib.Path(tempfile.mkdtemp(prefix="ti-key-"))
    (fr / "assets" / "js").mkdir(parents=True)
    (fr / "scripts").mkdir(parents=True)
    shutil.copy(cti.PROGRESS_JS, fr / "assets" / "js" / "progress.js")
    shutil.copy(cti.KEY_PIN, fr / "scripts" / "known_progress_key.json")
    old_cp_root = cp.ROOT
    try:
        cp.ROOT = fr
        same = cp.progress_key_contract()
        text = (fr / "assets" / "js" / "progress.js").read_text(encoding="utf-8")
        (fr / "assets" / "js" / "progress.js").write_text(
            text.replace("suprask:progress:v1", "suprask:progress:v2"), encoding="utf-8")
        bumped = cp.progress_key_contract()
        v_bumped = cp.verdict(dict(base_ok, **bumped))
    finally:
        cp.ROOT = old_cp_root
    check("F2 raktas v1 → v2: changed ir raudonas verdict, ta pati fixtūra žalia",
          same["progress_key_checked"] and not same["progress_key_changed"]
          and bumped["progress_key_changed"] and bumped["progress_key"] == "suprask:progress:v2"
          and v_bumped["ok"] is False
          and any("saugyklos raktas" in r for r in v_bumped["reasons"]),
          f"{bumped['progress_key']} · verdict={v_bumped['ok']}")

    # ---------------------------------------------------------------- F3
    # Etalono nebuvimas yra NEIŠMATUOTA, o ne „raktas geras“. Ir priešingai
    # nei užduočių tapatybėje (E3), čia `check_published` irgi raudonas:
    # be etalono negalima pasakyti, ar vaiko pažanga išliks, o šis kelias yra
    # vienintelis, pro kurį deploy'as praeina.
    (fr / "assets" / "js" / "progress.js").write_text(text, encoding="utf-8")
    (fr / "scripts" / "known_progress_key.json").unlink()
    try:
        cp.ROOT = fr
        no_pin = cp.progress_key_contract()
        v_nopin = cp.verdict(dict(base_ok, **no_pin))
    finally:
        cp.ROOT = old_cp_root
    check("F3 nėra etalono → neišmatuota ir raudonas verdict (ne „nepakitęs“)",
          no_pin["progress_key_checked"] is False and no_pin["progress_key_changed"] is False
          and v_nopin["ok"] is False
          and any("neįvyko" in r for r in v_nopin["reasons"]),
          no_pin["progress_key_note"][:60])

    # ---------------------------------------------------------------- F4
    # Dvi `const KEY` deklaracijos — „neaišku, kuri galioja“, o ne pirmoji.
    # Tai ta pati klaida, kurią `_version_of()` padarė su `?v=` (LL-233).
    (fr / "assets" / "js" / "progress.js").write_text(
        'const KEY = "suprask:progress:v1";\nconst KEY = "suprask:progress:v9";\n',
        encoding="utf-8")
    dup = cti.progress_key(js=fr / "assets" / "js" / "progress.js",
                           pin=cti.KEY_PIN)
    check("F4 dvi `const KEY` deklaracijos → neišmatuota, ne pirmoji",
          dup["checked"] is False and dup["changed"] is False and "2 " in dup["note"],
          dup["note"][:70])

    # ---------------------------------------------------------------- F5
    # Uždarymas tame pačiame kelyje: `--accept-key` be `--run-id` atsisako,
    # o su numeriu įrašo ir **seną raktą palieka `history`** (kitaip migracija
    # atrodytų kaip raktas, kuris visada buvo toks).
    (fr / "assets" / "js" / "progress.js").write_text(
        text.replace("suprask:progress:v1", "suprask:progress:v2"), encoding="utf-8")
    shutil.copy(cti.KEY_PIN, fr / "scripts" / "known_progress_key.json")
    js_f, pin_f = fr / "assets" / "js" / "progress.js", fr / "scripts" / "known_progress_key.json"
    orig = pin_f.read_text(encoding="utf-8")
    refused = cti.accept_key(None, True, js=js_f, pin=pin_f)
    before = pin_f.read_text(encoding="utf-8")
    accepted = cti.accept_key(77, True, js=js_f, pin=pin_f)
    after = cti.progress_key(js=js_f, pin=pin_f)
    hist = accepted.get("history") or []
    check("F5 --accept-key: be run-id atsisako ir disko nekeičia; su run-id įrašo",
          refused["ok"] is False and refused["error"].find("--run-id") >= 0
          and before == orig
          and accepted["ok"] is True and accepted["written"] is True
          and after["checked"] and not after["changed"]
          and json.loads(pin_f.read_text(encoding="utf-8"))["run"] == 77,
          f"atsisakymas paliko failą tą patį={before == orig} · run=77 įrašytas")
    check("F5a priėmimas saugo seną raktą su jo provenancija (`history`)",
          len(hist) == 1 and hist[0].get("key") == "suprask:progress:v1"
          and hist[0].get("run") == 902 and bool(hist[0].get("accepted_at")),
          f"history={[(h.get('key'), h.get('run')) for h in hist]}")

    # ---------------------------------------------------------------- F6
    # Trečia būsena: veidrodis **be svetainės kodo** (`content/` yra,
    # `assets/js/` nėra). Tai zondų fixtūra, o ne svetainė: nėra ko saugoti,
    # tad `verdict()` neturi būti raudonas dėl įrankio — ta pati taisyklė
    # kaip E3 užduočių tapatybei. Be šios šakos `probe_publish_sets.py`
    # (50/63) krisdavo kiekvienas žingsnis, o priežastis būtų ne svetainė.
    (fr / "assets" / "js" / "progress.js").unlink()
    try:
        cp.ROOT = fr
        absent = cp.progress_key_contract()
        v_absent = cp.verdict(dict(base_ok, **absent))
    finally:
        cp.ROOT = old_cp_root
    check("F6 veidrodis be `progress.js` → netaikoma, verdict nebaudžia fixtūros",
          absent["progress_key_applicable"] is False
          and absent["progress_key_checked"] is False
          and v_absent["ok"] is True,
          f"applicable={absent['progress_key_applicable']} · verdict={v_absent['ok']}")

    for t in (tmp, tmp2, fr):
        shutil.rmtree(t, ignore_errors=True)

    failed = [n for n, ok, _ in results if not ok]
    total = len(results) - len(failed)
    tail = f" (+{len(skipped)} praleista)" if skipped else ""
    print(f"\n{total}/{len(results)}{tail}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
