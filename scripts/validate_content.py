#!/usr/bin/env python3
"""
SUPRASK turinio validatorius.

Tikrina modulių JSON pagal docs/KURINIO-STANDARTAS.md ir
docs/SVIETIMAS-1-GAIRES.md. Naudojamas CI ir agentų (tikrintojas).

Naudojimas:
    python3 scripts/validate_content.py
    python3 scripts/validate_content.py --grade 1
    python3 scripts/validate_content.py --strict
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content" / "lt"
SIMS_DIR = ROOT / "assets" / "js" / "sims"

REQUIRED_MODULE = [
    "id", "grade", "strand", "title", "subtitle", "minutes",
    "outcomes", "concept", "tasks", "reflect", "teacher", "sources", "svietimas1",
]
REQUIRED_TEACHER = ["goal", "prompt", "offline", "misconceptions"]

FORBIDDEN_UI_WORDS = [
    "skill", "level", "streak", "challenge", "score", "badge", "leaderboard",
    "reward", "unlock", "checkpoint", "quest",
]

LITHUANIAN_CHARS = set("ąčęėįšųūžĄČĘĖĮŠŲŪŽ")

SIMPLIFIED_MAX = {1: 60, 2: 70, 3: 90, 4: 100}

# Simbolių ribos iš `docs/KURINIO-STANDARTAS.md` §2 lentelės. Tai **antras**
# egzempliorius, todėl `check_limits_against_standard()` kiekvieno paleidimo
# pradžioje lygina jį su dokumentu (LL-38): kai šios ribos buvo neprižiūrimos,
# `concept.big_idea` vartas tikrino 260 simbolių, o standartas jau seniai sakė
# 240 — modulis, kurio `big_idea` 245 simboliai, atrodė praėjęs patikrą.
FIELD_LIMITS = {
    "title": 42,
    "subtitle": 80,
    "concept.title": 40,
    "concept.big_idea": 240,
    "concept.steps": 200,  # kiekvienas žingsnis atskirai
}
STANDARD_DOC = ROOT / "docs" / "KURINIO-STANDARTAS.md"



class Report:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []

    def err(self, msg: str) -> None:
        self.errors.append(msg)

    def warn(self, msg: str) -> None:
        self.warnings.append(msg)


def registered_sims() -> set[str]:
    """Renka simuliacijų ID iš assets/js/sims/*.js SIMS eksportų."""
    ids: set[str] = set()
    for f in SIMS_DIR.glob("*.js"):
        text = f.read_text(encoding="utf-8")
        block = re.search(r"export const SIMS\s*=\s*\{(.*?)\n\};", text, re.S)
        if not block:
            continue
        for m in re.finditer(r'^\s*(?:"([a-z0-9][a-z0-9-]+)"|([a-z0-9][a-z0-9-]+))\s*[:,]', block.group(1), re.M):
            ids.add(m.group(1) or m.group(2))
    return ids


# --- sim.config gyvumas (LL-61, #14726, #16338) ---------------------------
# `sim.config` yra vienintelis turinio kelias į simuliacijos žodžius: tą patį
# tekstą rodo mygtukas ir tą patį taria balsas, o `scripts/generate_audio.py`
# iš jo surenka garso manifestą. Jei komponentas config neima arba jo rakto
# neskaito, turinys tampa negyvas: JSON'e pakeistas žodis pakeičia garso
# įrašą, bet ekrane lieka sena kietai įrašyta eilutė — vaikas mato viena,
# girdi kita. Būtent taip 10 dienų gyvavo 17-judejimas (LL-61, #14726).
# Todėl tai klaida, o ne įspėjimas: negyva konfigūracija neša klaidingą
# informaciją vaikui ir jos niekas nepastebi be šios taisyklės.
_SIM_BODIES: dict[str, tuple[str, str]] | None = None


def _obj_body(src: str, start: int) -> str:
    """Objekto literalas nuo `const X = {` iki jį uždarančio skliausto."""
    if start < 0:
        return ""
    i = src.find("{", start)
    if i < 0:
        return ""
    depth = 0
    for j in range(i, len(src)):
        if src[j] == "{":
            depth += 1
        elif src[j] == "}":
            depth -= 1
            if depth == 0:
                return src[i:j + 1]
    return ""


def _mount_params(body: str) -> set[str] | None:
    """`mount({ ... })` raktų sąrašas. Skliaustai skaičiuojami, nes
    numatytoji reikšmė (`config = {}`) turi savo skliaustus."""
    m = re.search(r"mount\s*\(\s*\{", body)
    if not m:
        return None
    start = m.end() - 1
    depth = 0
    end = -1
    for j in range(start, len(body)):
        if body[j] == "{":
            depth += 1
        elif body[j] == "}":
            depth -= 1
            if depth == 0:
                end = j
                break
    if end < 0:
        return None
    parts, depth, cur = [], 0, ""
    for ch in body[start + 1:end]:
        if ch in "{[(":
            depth += 1
        elif ch in "}])":
            depth -= 1
        if ch == "," and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    parts.append(cur)
    return {p.split("=", 1)[0].strip() for p in parts if p.split("=", 1)[0].strip()}


def sim_component_bodies() -> dict[str, tuple[str, str]]:
    """SIMS raktas -> (failas, komponento objekto tekstas). Skaitoma kartą."""
    global _SIM_BODIES
    if _SIM_BODIES is not None:
        return _SIM_BODIES
    bodies: dict[str, tuple[str, str]] = {}
    for f in sorted(SIMS_DIR.glob("*.js")):
        src = f.read_text(encoding="utf-8")
        block = re.search(r"export const SIMS\s*=\s*\{(.*?)\n\};", src, re.S)
        if not block:
            continue
        reg = block.group(1)
        for key, var in re.findall(r'^\s*"([a-z0-9-]+)"\s*:\s*([A-Za-z_$][\w$]*)', reg, re.M):
            body = _obj_body(src, src.find(f"const {var} = {{"))
            if body:
                bodies[key] = (f.name, body)
        # Trumpasis registras (`desimtukas,` — matematika.js) leidžia raktą
        # sutapatinti su to paties vardo konstanta.
        for key in re.findall(r"^\s*([a-z][a-z0-9-]*)\s*,\s*$", reg, re.M):
            body = _obj_body(src, src.find(f"const {key} = {{"))
            if body:
                bodies[key] = (f.name, body)
    _SIM_BODIES = bodies
    return bodies


# --- sim.config žodžių skiemenys (LL-108, LL-123, #29003) -----------------
# `sim.config.words[].syllables` reikšmė gali būti bet kokia: gyvumo patikra
# tikrina tik rakto panaudojimą, garso vartai — ar įrašas yra, o ar „mo“ +
# „kyk“ + „la“ duoda žodį „mokykla“, netikrino niekas. Todėl du priešingi to
# paties žodžio skaidymai gyveno tame pačiame faile, o visi vartai buvo žali
# (LL-123). Ši patikra nesprendžia kalbos taisyklės (ar mo-kyk-la, ar
# mo-ky-kla — tai sprendžia šaltinis), tik sustabdo atvejį, kai plytelės rodo
# kitą žodį, negu vaikas turi perskaityti.
_VOWELS = set("aąeęėiįiouųūyAĄEĘĖIĮIOUŲŪY")


def check_sim_words(rel: str, cfg: dict, rep: Report) -> None:
    words = cfg.get("words")
    if not isinstance(words, list):
        return
    for i, item in enumerate(words, 1):
        if not isinstance(item, dict) or "syllables" not in item:
            continue
        word = item.get("word")
        syllables = item.get("syllables")
        if not isinstance(word, str) or not word.strip():
            rep.err(
                f"{rel}: „sim.config.words[{i}]“ neturi „word“ — skiemenų "
                "neįmanoma palyginti su žodžiu (#29003, LL-108)"
            )
            continue
        if not isinstance(syllables, list) or not syllables:
            rep.err(
                f"{rel}: „sim.config.words[{i}].syllables“ turi būti ne tuščias "
                f"sąrašas žodžiui „{word}“ (#29003, LL-108)"
            )
            continue
        if any(not isinstance(s, str) or not s.strip() for s in syllables):
            rep.err(
                f"{rel}: „sim.config.words[{i}].syllables“ žodyje „{word}“ turi "
                "tuščią ar ne tekstinį skiemenį (#29003, LL-108)"
            )
            continue
        joined = "".join(syllables)
        if joined.casefold() != word.strip().casefold():
            rep.err(
                f"{rel}: „sim.config.words[{i}]“ skiemenys {syllables} sudaro "
                f"„{joined}“, o žodis yra „{word}“ — plytelės rodo ne tą žodį, "
                "kurį vaikas turi perskaityti (#29003, LL-108)"
            )
        for j, syl in enumerate(syllables, 1):
            if not any(ch in _VOWELS for ch in syl):
                rep.err(
                    f"{rel}: „sim.config.words[{i}].syllables[{j}]“ = „{syl}“ "
                    f"neturi nė vieno balsio — tai ne skiemuo žodyje „{word}“ "
                    "(#29003, LL-123)"
                )


# --- sim.config zone/miss danga (LL-117, #24447) --------------------------
# Grįžtamasis ryšys, priklausantis nuo pasirinkto elemento, turi būti visas:
# jei `questions[]` klausimas turi `zone`, tai kiekvienai `zones[]` daliai,
# išskyrus tą zoną, `miss` žemėlapyje turi būti įrašas. Trūkstamas įrašas
# anksčiau atrodė kaip veikiantis atsarginis sakinys kode (LL-117), todėl
# vaikas, paspaudęs kitą dalį, girdėdavo bendrą frazę, kuri nepaaiškino jo
# klaidos. Patikra neturi reikalauti konkrečių žodžių, tik dangos — todėl ji
# neprieštarauja mokytojo laisvei formuluoti.
def check_zone_miss(rel: str, cfg: dict, rep: Report) -> None:
    blocks: list[tuple[str, dict]] = []
    if isinstance(cfg.get("zones"), list) and isinstance(cfg.get("questions"), list):
        blocks.append(("sim.config", cfg))
    for key, val in cfg.items():
        if (isinstance(val, dict) and isinstance(val.get("zones"), list)
                and isinstance(val.get("questions"), list)):
            blocks.append((f"sim.config.{key}", val))
    for where, block in blocks:
        zone_ids = []
        for z in block.get("zones") or []:
            if isinstance(z, dict) and isinstance(z.get("id"), str) and z["id"].strip():
                zone_ids.append(z["id"])
        for qi, q in enumerate(block.get("questions") or [], 1):
            if not isinstance(q, dict) or "zone" not in q:
                continue
            zone = q.get("zone")
            if zone not in zone_ids:
                rep.err(
                    f"{rel}: „{where}.questions[{qi}].zone“ = „{zone}“ nėra "
                    f"„{where}.zones[]“ sąraše ({', '.join(zone_ids) or 'tuščias'}) "
                    "(#24447, LL-117)"
                )
                continue
            miss = q.get("miss")
            if not isinstance(miss, dict):
                rep.err(
                    f"{rel}: „{where}.questions[{qi}]“ turi „zone“, bet neturi "
                    f"„miss“ žemėlapio — neteisingos dalys lieka be paaiškinimo "
                    "(#24447, LL-117)"
                )
                continue
            expected = set(zone_ids) - {zone}
            missing = sorted(expected - set(miss))
            extra = sorted(set(miss) - expected)
            if missing:
                rep.err(
                    f"{rel}: „{where}.questions[{qi}].miss“ neaprašo "
                    f"{len(missing)} dalies (-ų) ({', '.join(missing)}) — vaikas "
                    "paspaudęs jas girdi bendrą frazę, o ne savo klaidos "
                    "paaiškinimą (#24447, LL-117)"
                )
            if extra:
                rep.err(
                    f"{rel}: „{where}.questions[{qi}].miss“ turi raktų ne iš "
                    f"„zones[] - {{zone}}“ ({', '.join(extra)}) — žemėlapis "
                    "neturėtų nei neteisingos zonos, nei nežinomos dalies "
                    "(#24447, LL-117)"
                )


def check_sim_config(rel, comp: str, cfg, rep: Report) -> None:
    """Tikrina, ar modulio `sim.config` tikrai pasiekia simuliaciją.

    Ribos (sąmoningos): raktas ieškomas komponento kūne kaip žodis, todėl
    paminėjimas komentare taisyklę apgauna, o rakto reikšmės panaudojimo
    teisingumo ji nevertina. Ji gaudo visišką negyvumą (config neimamas arba
    raktas nenaudojamas) — būtent tą atvejį, kai vaikas mato viena, o girdi
    kita. Elgsenos zondas (kad config eilutė atsirastų DOM'e) liktų
    check_view.py pusėje.
    """
    if not isinstance(cfg, dict):
        rep.err(
            f"{rel}: „sim.config“ turi būti objektas, o yra {type(cfg).__name__} — "
            "komponentas masyvo nepriima ir žodžiai liktų nepanaudoti (#14726)"
        )
        return
    if not cfg:
        return
    # Konfigūracijos prasminės patikros nepriklauso nuo to, ar komponento
    # kūną pavyko perskaityti: jos skaito tik `sim.config` duomenis.
    check_sim_words(rel, cfg, rep)
    check_zone_miss(rel, cfg, rep)
    entry = sim_component_bodies().get(comp)
    if entry is None:
        # Jei kūno rasti nepavyko, tyliai nepraeikime (LL-37): pasakome, kad
        # šio modulio gyvumo patikrinti negalėjome.
        rep.warn(f"{rel}: nepavyko perskaityti simuliacijos „{comp}“ kūno — sim.config gyvumas nepatikrintas")
        return
    fname, body = entry
    params = _mount_params(body)
    if not params or "config" not in params:
        rep.err(
            f"{rel}: simuliacija „{comp}“ ({fname}) montuojasi be „config“ "
            f"(mount({', '.join(sorted(params or []))})), todėl modulio raktai "
            f"({', '.join(map(str, cfg))}) į ekraną ir balsą nepatenka — prijunk config (LL-61)"
        )
        return
    # Komponentas, kuris config skaito bendrai (Object.entries/values/keys),
    # raktų vardų kode nemini sąmoningai — tada raktų tikrinti negalima.
    if re.search(r"Object\.(?:entries|values|keys)\(\s*config\b", body):
        return
    for key in cfg:
        if not re.search(rf"\b{re.escape(str(key))}\b", body):
            rep.err(
                f"{rel}: „sim.config.{key}“ simuliacija „{comp}“ ({fname}) nenaudoja — "
                "turinys keistų garso įrašą, bet ne ekraną (#14726)"
            )
    check_sim_palette(rel, comp, cfg, rep)
    check_verdict_pair(rel, cfg, rep)


# --- spėjimo šakos: ar neteisinga šaka ką nors pasako (LL-258) -----------
# `verdictRight` ir `verdictWrong` yra to paties įvykio dvi išvestys. Kai
# neteisinga šaka yra teisingosios kopija su vienu žodžiu priekyje, ji
# atrodo kaip grįžtamasis ryšys (tekstas yra, garso įrašas yra), bet vaikas,
# spėjęs kitaip, išgirsta tą patį sakinį kaip teisingai atspėjęs. Nė vienas
# ikišiolinis vartas dviejų šakų tarpusavyje nelygino: `check_audio` klausė
# „ar yra įrašas“, `check_language` — „ar sakinys trumpas“, o šis failas —
# „ar laukas ne tuščias“ (#69438, LL-258).
#
# Ribos (sąmoningos): tikrinamas TIK raktų poros, kurias modelis deklaruoja
# kaip `verdictRight`/`verdictWrong`; kitų modelių poros (`cmpYes`/`cmpNo`)
# turi savo reikšmę ir savo žodyną, tad bendra taisyklė ten negalėtų būti
# vienoda. Skaičiuojami žodžiai nuo 3 raidžių: „o“, „ir“, „taip“ neša
# gramatiką, ne prasmę.
VERDICT_PAIR = ("verdictRight", "verdictWrong")
VERDICT_SHARE_LIMIT = 0.5


def _verdict_words(text: str) -> list[str]:
    return [w for w in re.findall(r"[^\W\d_]+", str(text).lower(), re.UNICODE) if len(w) > 2]


def verdict_pair_problem(right: str, wrong: str) -> str:
    """Grąžina problemos aprašymą arba tuščią eilutę (gryna funkcija — zondas)."""
    if not str(wrong).strip():
        return "neteisinga šaka tuščia — vaikas, spėjęs kitaip, negirdi nieko"
    rw = set(_verdict_words(right))
    ww = _verdict_words(wrong)
    if not ww:
        return "neteisingoje šakoje nėra nė vieno prasminio žodžio"
    shared = [w for w in ww if w in rw]
    share = len(shared) / len(ww)
    if share >= VERDICT_SHARE_LIMIT:
        return (
            f"neteisinga šaka pasako beveik tą patį kaip teisingoji "
            f"({round(share * 100)} % žodžių bendri, riba < {round(VERDICT_SHARE_LIMIT * 100)} %; "
            f"bendri: {', '.join(sorted(set(shared))[:6])}) — įvardyk vaiko pasirinkimą"
        )
    return ""


def check_verdict_pair(rel, cfg: dict, rep: Report) -> None:
    sentences = cfg.get("sentences")
    if not isinstance(sentences, dict):
        return
    right, wrong = (sentences.get(k) for k in VERDICT_PAIR)
    if not isinstance(right, str) or not isinstance(wrong, str):
        return
    problem = verdict_pair_problem(right, wrong)
    if problem:
        rep.err(
            f"{rel}: „sim.config.sentences.{VERDICT_PAIR[1]}“ {problem} "
            f"(teisingoji: „{right}“, neteisingoji: „{wrong}“) — LL-258, gairės T2.3"
        )
    missing = verdict_unnamed_guess(cfg, wrong)
    if missing:
        rep.err(
            f"{rel}: „sim.config.sentences.{VERDICT_PAIR[1]}“ neįvardija nė vieno "
            f"neteisingo spėjimo varianto ({missing}) — vaikas, spėjęs kitaip, "
            f"neišgirsta, kad jo spėjimas buvo kitas (LL-258, gairės T2.3)"
        )


def _stem(label: str, n: int = 4) -> str:
    """Kalbos kamienas: „Forma“ → „form“ (1 kl. linksniai keičia galūnę)."""
    clean = re.sub(r"[^\w]+", "", str(label).lower(), flags=re.UNICODE)
    return clean[:n]


def verdict_unnamed_guess(cfg: dict, wrong: str) -> str:
    """Neteisingi spėjimo variantai, kurių neteisinga šaka nepavadina.

    Tuščia eilutė — bent vienas neteisingas variantas įvardytas arba modulis
    neturi `guess`/`truth` (tada taisyklė netaikoma sąmoningai, o ne tyliai).
    """
    guesses = [g for g in (cfg.get("guess") or []) if isinstance(g, dict) and g.get("label")]
    truth = str(cfg.get("truth") or "").strip()
    if not guesses or not truth:
        return ""
    others = [g for g in guesses if g.get("id") != truth]
    if not others:
        return ""
    haystack = str(wrong).lower()
    if any(_stem(g["label"]) and _stem(g["label"]) in haystack for g in others):
        return ""
    return ", ".join(f"„{g['label']}“" for g in others)


# --- sim.config.palette: ar seką įmanoma išspręsti be spalvos ------------
# Standartas §4.4 reikalauja, kad spalva niekada nebūtų vienintelis informacijos
# nešėjas, bet iki šios taisyklės ji buvo tikrinama vien CSS lygmenyje
# (`check_ui.py` skaito `main.css`). Modelio sprendžiamumas yra **duomenų**
# savybė: 07-desningumai penkias sekas 2026-11-24 tebūtų sudėjęs iš vienodų
# apskritimų, o visi vartai likę žali (#46530, LL-174). Ši patikra skaito
# `sim.config`, todėl gaudo ir būsimą regresiją: config pataisymas, kuris
# grąžina spalvotus apskritimus, tampa raudonu vartu, o ne tyliu pedagoginiu
# defektu, kurį randa tik žmogus.
SEQ_KEYS = ("seq", "options", "answer")


def _palette_tasks(cfg: dict) -> list[tuple[str, dict]]:
    """`sim.config` sąrašai, kurie yra sekos uždaviniai (turi `seq`, `options`, `answer`).

    Rakto vardas sąmoningai nefiksuojamas („tasks“, „items“ …): komponentas
    pats pasirenka, o taisyklė turi galioti visiems, kurie deklaruoja paletę.
    """
    out: list[tuple[str, dict]] = []
    for key, value in cfg.items():
        if not isinstance(value, list):
            continue
        for i, t in enumerate(value, 1):
            if isinstance(t, dict) and all(k in t for k in SEQ_KEYS):
                out.append((f"{key}[{i}]", t))
    return out


def _period(shapes: list[str]) -> int | None:
    """Mažiausias periodas (ne didesnis už pusę ilgio) arba None.

    Ta pati taisyklė kaip simuliacijos `ruleOf()`: periodas ieškomas iki
    `len // 2`, nes ilgesnis „periodas“ reiškia, kad grupė nesikartoja.
    """
    n = len(shapes)
    for p in range(1, n // 2 + 1):
        if all(shapes[j] == shapes[j + p] for j in range(n - p)):
            return p
    return None


def check_sim_palette(rel: str, comp: str, cfg, rep: Report) -> None:
    """Paletės žetonai turi antrą nešėją (formą), o uždavinys — vieną sprendimą be spalvos."""
    del comp  # adresatas jau yra `rel`; paletė tikrinama iš `sim.config`
    if not isinstance(cfg, dict):
        return
    palette = cfg.get("palette")
    if not isinstance(palette, dict) or not palette:
        return
    tasks = _palette_tasks(cfg)
    if not tasks:
        return
    # 1) Kiekvienas žetonas egzistuoja paletėje IR turi ne tuščią formą.
    #    Žetonas be formos būtų atpažįstamas tik atspalviu (LL-174).
    shape: dict[str, str] = {}
    for token, spec in palette.items():
        if not isinstance(spec, dict):
            rep.err(f"{rel}: „sim.config.palette.{token}“ turi būti objektas su forma (LL-174)")
            continue
        form = str(spec.get("shape") or "").strip()
        if not form:
            rep.err(
                f"{rel}: paletės žetonas „{token}“ neturi „shape“ — be spalvos jo "
                "neatskirtum nuo kitų (standartas §4.4)"
            )
            continue
        shape[token] = form

    for where, t in tasks:
        used = [k for k in (t.get("seq") or []) if k != "?"] + list(t.get("options") or [])
        missing = [str(k) for k in used if k not in shape]
        if missing:
            rep.err(
                f"{rel}: „sim.config.{where}“ naudoja žetonus, kurių paletėje nėra arba "
                f"kurie be formos: {', '.join(sorted(set(missing)))}"
            )
            continue
        options = list(t.get("options") or [])
        forms = [shape[k] for k in options]
        # 2) Atsakymų variantai privalo skirtis forma. Jei du variantai turi tą
        #    pačią formą, be spalvos abu atrodo vienodai teisingi.
        dup = {f for f in forms if forms.count(f) > 1}
        if dup:
            rep.err(
                f"{rel}: „sim.config.{where}“ atsakymų variantai nesiskiria forma "
                f"({', '.join(sorted(dup))}) — be spalvos jų neatskirtum (LL-174)"
            )
            continue
        seq = list(t.get("seq") or [])
        if seq.count("?") != 1:
            continue  # trūkstamos vietos skaičių tikrina simuliacijos pusė
        slot = seq.index("?")
        seq_forms = [shape[k] for k in seq[:slot]]
        tail_forms = [shape[k] for k in seq[slot + 1:]]
        solvable = []
        for k, form in zip(options, forms):
            filled = seq_forms + [form] + tail_forms
            # 3) Seka po įterpimo privalo periodiškai kartotis: kitaip
            #    „taisyklė“, kurią vaikas turi atrasti, neegzistuoja.
            if _period(filled) is not None:
                solvable.append(k)
        if not solvable:
            rep.err(
                f"{rel}: „sim.config.{where}“ nė vienas variantas nepadaro sekos "
                "periodiškos — uždavinys be sprendimo (LL-174)"
            )
        # Sąmoningai NĖRA atšakos „daugiau nei vienas sprendimas“: kai viena
        # vieta tuščia, sprendimas be spalvos yra unikalus (patikrinta
        # išvardijus visas 2–5 žetonų sekas iki 9 vietų — 0 atvejų). Atšaka,
        # kuri negali suveikti, būtų tas pats, kaip vartas be imties (LL-37).
        correct = options[t["answer"]] if isinstance(t.get("answer"), int) and 0 <= t["answer"] < len(options) else None
        if correct is not None and solvable and correct not in solvable:
            # Uždavinys išsišakoja: variantas, kurį modelis laiko teisingu,
            # be spalvos nepadaro sekos periodiška, o kitas — padaro. Vaikas,
            # kuris skaito formą, ir vaikas, kuris skaito spalvą, gautų
            # skirtingus atsakymus (LL-18 šeima).
            rep.err(
                f"{rel}: „sim.config.{where}“ teisingas variantas „{correct}“ nesutampa "
                f"su tuo, kuris sprendžiasi be spalvos ({', '.join(solvable)}) — "
                "atsakymas priklauso nuo spalvos (standartas §4.4)"
            )


def word_count(text: str) -> int:
    return len(re.findall(r"[\wąčęėįšųūžĄČĘĖĮŠŲŪŽ'-]+", text))


def normalize_for_match(text: str) -> str:
    """Sutvarko tekstą palyginimui: mažosios raidės, vientisi tarpai, vienodi brūkšniai."""
    text = str(text).lower().replace("−", "-").replace("–", "-").replace("—", "-")
    return re.sub(r"\s+", " ", text).strip()


def _significant_words(text: str) -> list[str]:
    """Turininiai žodžiai, kuriuos užuomina galėtų perskaityti vietoj vaiko."""
    return [w for w in re.findall(r"[a-ząčęėįšųūž0-9]+", normalize_for_match(text)) if len(w) >= 5]


def _word_stem(word: str) -> str:
    """Kamienas be galūnės: penkių raidžių žodis duoda keturias, ilgesnis — dviem mažiau."""
    return word[: max(4, len(word) - 2)]


def hint_leaks_option(options: list, answer: int, hint: str, question: str) -> list[str]:
    """Užuominos žodžiai, kurie išduoda būtent teisingą variantą (LL-22, LL-111, #18246).

    Vartas lygina ne visą varianto tekstą (tai jau daro klaida aukščiau), o atskirus
    žodžius kitu linksniu: „Į viršų“ ir „eik per viršų“ yra tas pats atsakymas vaikui.
    Kad įspėjimas nešauktų be reikalo, žodis skaitomas išdaviku tik tada, kai jis
    vartojamas **viename** variante (jei jį turi keli variantai, jis varianto
    nepasirenka) ir jo nėra klausime (ką klausimas pasakė, to užuomina nebeišduoda).
    """
    hint_n = normalize_for_match(hint)
    question_n = normalize_for_match(question)
    leaks = []
    for word in _significant_words(options[answer]):
        stem = _word_stem(word)
        pattern = rf"(?<!\w){re.escape(stem)}\w*"
        if not re.search(pattern, hint_n):
            continue
        if re.search(pattern, question_n):
            continue
        if any(re.search(pattern, normalize_for_match(other)) for i, other in enumerate(options) if i != answer):
            continue
        leaks.append(word)
    return leaks


def check_index_matches_module(entry: dict, data: dict, mod_path: Path, rep: Report) -> None:
    """`index.json` eilutė ir modulio JSON turi skelbti TĄ PATĮ modulį (#16892).

    Klasės sąrašo kortelė (`assets/js/app.js`) rašo `title`, `subtitle` ir
    `minutes` iš `index.json`, o modulio puslapis tuos pačius tris laukus ima
    iš modulio JSON. Tai dvi to paties teiginio kopijos, kurių iki šiol niekas
    nesulygino: `validate_content.py` tikrino tik `id` ir `strand`, o
    `check_published.py` lygina failus su gyva svetaine, ne failus tarpusavyje.

    2026-11-14 (kai pasiūlymas #16892 užregistruotas) skirtumo nebuvo — 82
    moduliai, 0 nesutapimų. Bet jei kas nors pataisys trukmę ar pavadinimą tik
    modulio faile, vaikas sąraše matys „8 min.“, o atidaręs modulį — „10 min.“,
    ir nė vieni vartai to nepasakys. Tai LL-21 klasė (skaičius, kurio niekas
    neperskaičiuoja), tik ne dokumente, o dviejuose turinio failuose.

    Nesutapimas yra KLAIDA, o ne įspėjimas: tai ne stilius, o du skirtingi
    teiginiai tam pačiam vaikui. `sim` lyginamas atsargiai — indekse jis yra
    komponento ID (tekstas), modulyje — `sim.component`.
    """
    rel = mod_path.relative_to(ROOT)
    for key in ("title", "subtitle", "minutes"):
        if key not in entry or key not in data:
            continue
        if entry.get(key) != data.get(key):
            rep.err(
                f"{rel}: „{key}“ nesutampa su klasės indeksu "
                f"(indeksas: {entry.get(key)!r}, modulis: {data.get(key)!r}) — "
                "vaikas sąraše ir modulyje matytų skirtingą teiginį (#16892)"
            )
    sim_entry = entry.get("sim")
    sim_component = (data.get("sim") or {}).get("component") if isinstance(data.get("sim"), dict) else None
    if sim_entry and sim_component and sim_entry != sim_component:
        rep.err(
            f"{rel}: „sim“ nesutampa su klasės indeksu "
            f"(indeksas: {sim_entry!r}, modulis: {sim_component!r}) — "
            "registro patikra ir sąrašas rodytų skirtingą simuliaciją (#16892)"
        )


def standard_field_limits() -> dict[str, int] | None:
    """Iš standarto §2 lentelės išskaito simbolių ribas (None — nepavyko).

    Lentelės eilutė atrodo taip::

        | `title` | string | ✔ | iki 42 simbolių, be taško gale |
        | `concept.steps` | string[] | ✔ | 2–4 žingsniai, kiekvienas iki 200 simbolių |

    Imama pirmoji „iki N simbolių“ toje eilutėje. Jei kuri nors eilutė
    dingsta, grąžinamas `None`, o ne dalinė lentelė: dalinė lentelė reikštų,
    kad vartas tyliai nustojo tikrinti tą lauką (LL-37).
    """
    try:
        text = STANDARD_DOC.read_text(encoding="utf-8")
    except OSError:
        return None
    found: dict[str, int] = {}
    for key in FIELD_LIMITS:
        row = re.search(rf"^\|\s*`{re.escape(key)}`\s*\|[^\n]*$", text, re.M)
        if not row:
            return None
        num = re.search(r"iki\s+(\d+)\s+simbol", row.group(0))
        if not num:
            return None
        found[key] = int(num.group(1))
    return found


def check_field_limits_against_standard(rep: Report) -> None:
    """Saugiklis nuo dviejų normų: FIELD_LIMITS turi sutapti su standartu.

    Būtent taip `concept.big_idea` riba nuslinko nuo 240 iki 260 ir liko
    nepastebėta: dokumentas ir įrankis buvo du egzemplioriai, kurių niekas
    nelygino (LL-38).
    """
    limits = standard_field_limits()
    if limits is None:
        rep.err(
            f"{STANDARD_DOC.relative_to(ROOT)}: nerasta visų §2 laukų simbolių ribų "
            f"({', '.join(sorted(FIELD_LIMITS))}) — simbolių vartai liktų be normos"
        )
        return
    if limits != FIELD_LIMITS:
        diff = ", ".join(
            f"{k}: {FIELD_LIMITS.get(k)}≠{limits.get(k)}"
            for k in sorted(set(FIELD_LIMITS) | set(limits))
            if FIELD_LIMITS.get(k) != limits.get(k)
        )
        rep.err(
            "scripts/validate_content.py:FIELD_LIMITS — ribos nesutampa su standartu §2 "
            f"(lentelėje {FIELD_LIMITS}, standarte {limits}; {diff})"
        )


def guideline_step_numbers(text: str) -> set[int]:
    """Žingsniai, kuriems `docs/SVIETIMAS-1-GAIRES.md` turi skyrių (LL-283).

    `svietimas1` eilutė yra **citata**: ji nurodo, kurį „Švietimo kelrodžio“
    žingsnį modulis vykdo, ir rodoma mokytojui kaip „Švietimas #1 sąsaja“.
    Citata gali remtis tik tuo žingsniu, apie kurį gairės ką nors sako.
    4 žingsnis („Profesionalūs ir autonomiškai veikiantys mokyklų vadovai“)
    ir 7 žingsnis (6+3+3 tinklas) turinio gairėse skyriaus neturi — būtent
    todėl `11-ikraunama-ar-vienkartine` galėjo rašyti „4 žingsnis — skirtingi
    keliai prie to paties“, nors Kelrodyje 4 žingsnis yra apie vadovus, o
    žodžių „skirtingi keliai“ visuose trijuose `sources/*.txt` nėra nė karto.

    Skaičiai imami iš dokumento, o ne iš kietos lentelės: jei gairės kada
    pridės 4 žingsnio skyrių, vartas atsileis pats (LL-38 — viena norma).
    """
    steps: set[int] = set()
    for m in re.finditer(
        r"^###\s+3\.\d+\.\s+Žingsni(?:s|ai)\s+(\d{1,2})(?:\s*[–—-]\s*(\d{1,2}))?",
        text,
        re.M,
    ):
        first = int(m.group(1))
        last = int(m.group(2)) if m.group(2) else first
        if 1 <= first <= last <= 10:
            steps.update(range(first, last + 1))
    return steps


SVIETIMAS_STEP_RE = re.compile(r"^\s*(\d{1,2})\s*žingsnis\b")
T_CODE_RE = re.compile(r"\bT(\d{1,2})\.\d+\b")
SVIETIMAS_DOC = ROOT / "docs" / "SVIETIMAS-1-GAIRES.md"


def svietimas_steps() -> set[int]:
    """Leidžiami žingsniai, perskaityti iš gairių dokumento (vienas šaltinis)."""
    try:
        return guideline_step_numbers(SVIETIMAS_DOC.read_text(encoding="utf-8"))
    except OSError:
        return set()



def svietimas_step_problems(lines: list[str], allowed: set[int]) -> list[tuple[int, str]]:
    """`svietimas1` citatos, kurios nurodo ne tą žingsnį (LL-283).

    Du sluoksniai, abu be spėjimo apie prasmę:

    1. **Žingsnis turi egzistuoti gairėse.** Jei eilutė sako „4 žingsnis“, o
       gairės 4 žingsnio neaprašo (platforma mokyklų vadovų nevertina), tai
       ne sąsaja, o išgalvota citata.
    2. **Jei eilutė cituoja taisyklės kodą (T5.1, T3.4), jo numeris turi
       sutapti su žingsniu.** „4 žingsnis — … (T3.1)“ yra du skirtingi
       teiginiai viename sakinyje; skaitytojas negali žinoti, kuriuo tikėti.

    Ko šis vartas NEMATO: eilutės su teisingu numeriu, bet svetimu turiniu
    („2 žingsnis — viena didelė idėja“). Tai lieka žmogaus darbui; vartas
    gaudo tik tai, ką galima palyginti su dokumentu, o ne su nuomone.
    """
    problems: list[tuple[int, str]] = []
    for i, line in enumerate(lines, 1):
        if not isinstance(line, str):
            continue
        m = SVIETIMAS_STEP_RE.match(line)
        if not m:
            continue
        n = int(m.group(1))
        if n not in allowed:
            listed = ", ".join(str(x) for x in sorted(allowed))
            problems.append((
                i,
                f"„{n} žingsnis“ — gairėse šio žingsnio skyriaus nėra "
                f"(sąsają galima sieti tik su: {listed})",
            ))
            continue
        codes = {int(c) for c in T_CODE_RE.findall(line)}
        if codes and n not in codes:
            bad = ", ".join(f"T{c}.x" for c in sorted(codes))
            problems.append((
                i,
                f"„{n} žingsnis“ cituoja {bad} — taisyklės kodas priklauso kitam žingsniui",
            ))
    return problems


def check_svietimas1(rel, data: dict, rep: Report, allowed: set[int]) -> None:
    lines = data.get("svietimas1")
    if not isinstance(lines, list):
        return
    for i, why in svietimas_step_problems(lines, allowed):
        rep.err(f"{rel}: svietimas1[{i}] {why}")


def check_field_limits(rel, data: dict, rep: Report) -> None:
    """Standarto §2 simbolių ribos — iki šiol netikrintos nė vienu vartu.

    `validate_content.py` tikrino `big_idea` prie 260 (ne 240) ir **nieko**
    apie `title` (42), `subtitle` (80), `concept.title` (40) bei `concept.steps`
    elementus (200). Modulis su 90 simbolių `subtitle` praeidavo visus vartus,
    nors standartas jį atmeta, o `.subtitle` yra tai, ką vaikas skaito klasės
    sąraše. Pažeidimas yra `error`, nes standartas jį įvardija kaip reikalavimą.
    """
    concept = data.get("concept") or {}
    values = {
        "title": data.get("title"),
        "subtitle": data.get("subtitle"),
        "concept.title": concept.get("title"),
        "concept.big_idea": concept.get("big_idea"),
    }
    for key, limit in FIELD_LIMITS.items():
        if key == "concept.steps":
            continue
        text = values.get(key)
        if not isinstance(text, str):
            continue
        if len(text) > limit:
            rep.err(
                f"{rel}: „{key}“ {len(text)} simbolių, standartas §2 leidžia {limit}"
            )
    for i, step in enumerate(concept.get("steps") or [], 1):
        if isinstance(step, str) and len(step) > FIELD_LIMITS["concept.steps"]:
            rep.err(
                f"{rel}: „concept.steps[{i}]“ {len(step)} simbolių, "
                f"standartas §2 leidžia {FIELD_LIMITS['concept.steps']}"
            )
    title = data.get("title")
    if isinstance(title, str) and title.rstrip().endswith("."):
        rep.err(f"{rel}: „title“ baigiasi tašku — standartas §2 sako „be taško gale“")


def check_module(path: Path, data: dict, rep: Report, sims: set[str], grades_meta: dict) -> None:
    rel = path.relative_to(ROOT)
    # Ankstyvas grįžimas galimas TIK tada, kai trūksta privalomo lauko: be jo
    # tolesnės patikros neturi ką skaityti. Anksčiau sąlyga buvo
    # `any(str(rel) in e for e in rep.errors[-len(REQUIRED_MODULE):])`, t. y.
    # **bet kokia** ką tik įrašyta šio failo klaida — įskaitant
    # `check_index_matches_module()` nesutapimą — nutraukdavo visą modulio
    # patikrą. Matuota #572: modulis su nesutapusiu `subtitle` indekse ir
    # papildomai 90 simbolių `subtitle`, 30 min. trukme bei 2 užduotimis davė
    # **1** klaidą, o ne 4 — likusios liko nematomos. Tai LL-37 šeima: vartas
    # tyliai nutrūksta, o rezultatas pranešamas kaip pilnas.
    before = len(rep.errors)
    for field in REQUIRED_MODULE:
        if field not in data or data[field] in (None, "", [], {}):
            rep.err(f"{rel}: trūksta privalomo lauko „{field}“")
    if len(rep.errors) > before:
        return

    grade = data.get("grade")
    if not isinstance(grade, int) or not 1 <= grade <= 12:
        rep.err(f"{rel}: „grade“ turi būti 1–12")

    if not re.fullmatch(r"\d{2}-[a-z0-9-]+", str(data.get("id", ""))):
        rep.err(f"{rel}: „id“ turi atitikti NN-slug formatą")

    minutes = data.get("minutes")
    if not isinstance(minutes, int) or not 8 <= minutes <= 12:
        rep.warn(f"{rel}: „minutes“ rekomenduojama 8–12 (dabar {minutes})")

    outcomes = data.get("outcomes") or []
    if not (1 <= len(outcomes) <= 3):
        rep.err(f"{rel}: „outcomes“ turi būti 1–3 (dabar {len(outcomes)})")
    for o in outcomes:
        if not re.match(r"^[A-ZĄČĘĖĮŠŲŪŽ]", str(o)):
            rep.warn(f"{rel}: rezultatas turėtų prasidėti didžiąja raide")
        if len(o) > 160:
            rep.warn(f"{rel}: rezultatas ilgesnis nei 160 simbolių")

    concept = data.get("concept") or {}
    for key in ("title", "big_idea", "steps"):
        if not concept.get(key):
            rep.err(f"{rel}: trūksta „concept.{key}“")
    # Simbolių ribos — §2; čia tik vienas kvietimas, kad riba būtų viena.
    check_field_limits(rel, data, rep)
    steps = concept.get("steps") or []
    if not (2 <= len(steps) <= 4):
        rep.warn(f"{rel}: „concept.steps“ rekomenduojama 2–4 (dabar {len(steps)})")

    sim = data.get("sim")
    if sim:
        comp = sim.get("component")
        if comp not in sims:
            rep.err(f"{rel}: simuliacija „{comp}“ neegzistuoja registre (yra: {', '.join(sorted(sims))})")
        elif sim.get("config") is not None:
            check_sim_config(rel, comp, sim.get("config"), rep)

    tasks = data.get("tasks") or []
    if not (3 <= len(tasks) <= 5):
        rep.err(f"{rel}: užduočių turi būti 3–5 (dabar {len(tasks)})")
    answers = []
    transfer = False
    for i, t in enumerate(tasks, 1):
        for key in ("q", "options", "answer", "hint", "why"):
            if key not in t:
                rep.err(f"{rel}: {i} užduotis neturi „{key}“")
        opts = t.get("options") or []
        if len(opts) < 3:
            rep.err(f"{rel}: {i} užduotis turi mažiau nei 3 atsakymo variantus")
        ans = t.get("answer")
        if not isinstance(ans, int) or not 0 <= ans < max(len(opts), 1):
            rep.err(f"{rel}: {i} užduoties „answer“ už ribų")
        else:
            answers.append(ans)
        if not str(t.get("hint", "")).strip():
            rep.err(f"{rel}: {i} užduotis neturi užuominos")
        if len(str(t.get("hint", ""))) > 200:
            rep.warn(f"{rel}: {i} užduoties užuomina ilga (>200)")
        hint_norm = normalize_for_match(t.get("hint", ""))
        if isinstance(ans, int) and 0 <= ans < len(opts):
            correct = normalize_for_match(opts[ans])
            leaked = hint_leaks_option(opts, ans, t.get("hint", ""), t.get("q", ""))
            if len(correct) >= 2 and re.search(rf"(?<!\w){re.escape(correct)}(?!\w)", hint_norm):
                rep.err(
                    f"{rel}: {i} užduoties užuomina pasako teisingą atsakymą („{opts[ans]}“) — "
                    "nukreipk į klaidą, ne į atsakymą (gairės T3.1)"
                )
            elif leaked:
                rep.warn(
                    f"{rel}: {i} užduoties užuomina kartoja teisingo varianto žodį kitu linksniu "
                    f"(„{leaked[0]}“ iš „{opts[ans]}“) — vaikas perskaito atsakymą, o ne sprendžia (LL-22)"
                )

        if t.get("optional"):
            transfer = True
        q = str(t.get("q", "")).lower()
        if "kuris teiginys teisingas" in q or "ką atsimeni" in q or "įsimink" in q:
            rep.err(f"{rel}: {i} užduotis tikrina įsiminimą, ne supratimą")

    if answers and len(set(answers)) == 1 and len(answers) >= 3:
        rep.err(f"{rel}: visi teisingi atsakymai tame pačiame indekse ({answers[0]}) — perrašyk variantus")

    if isinstance(grade, int) and grade >= 1 and not transfer:
        rep.err(f"{rel}: trūksta praplėtimo užduoties („optional“) — reikalinga kiekviename modulyje")

    teacher = data.get("teacher") or {}
    for key in REQUIRED_TEACHER:
        if not teacher.get(key):
            rep.err(f"{rel}: trūksta „teacher.{key}“")
    if not isinstance(teacher.get("misconceptions"), list) or len(teacher.get("misconceptions", [])) < 2:
        rep.warn(f"{rel}: rekomenduojamos bent 2 dažnos klaidos")

    if not data.get("sources"):
        rep.err(f"{rel}: trūksta šaltinių")
    if not data.get("svietimas1"):
        rep.err(f"{rel}: trūksta sąsajos su Švietimas #1")
    check_svietimas1(rel, data, rep, svietimas_steps())

    # teksto kiekis pagal klasę
    limit = SIMPLIFIED_MAX.get(grade, 10**6)
    body = " ".join([str(data.get("subtitle", ""))] + list(concept.get("steps") or []) + [str(concept.get("big_idea", ""))])
    if word_count(body) > limit * 3:
        rep.warn(f"{rel}: teksto kiekis ({word_count(body)} ž.) didokas {grade} klasei")

    # kalba
    blob = json.dumps(data, ensure_ascii=False).lower()
    for w in FORBIDDEN_UI_WORDS:
        if re.search(rf"\b{w}\b", blob):
            rep.err(f"{rel}: vartotojo sąsajoje rastas anglicizmas „{w}“")

    # failo vieta turi atitikti klasę ir kryptį
    expected_dir = CONTENT / f"grade-{grade:02d}" / str(data.get("strand"))
    if path.parent != expected_dir:
        rep.err(f"{rel}: failas turi būti {expected_dir.relative_to(ROOT)}/{path.name}")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--grade", type=int, default=None)
    ap.add_argument("--strict", action="store_true", help="įspėjimai laikomi klaidomis")
    args = ap.parse_args()

    rep = Report()
    sims = registered_sims()
    if not sims:
        rep.err("Nerasta nė viena simuliacija (assets/js/sims/*.js)")
    # Norma turi vieną egzempliorių: jei standarte kas pakeis §2 ribą, o
    # FIELD_LIMITS liks sena, tai turi būti klaida, ne tyli žalia (LL-38).
    check_field_limits_against_standard(rep)

    # `svietimas1` yra citata iš `docs/SVIETIMAS-1-GAIRES.md`, todėl leidžiami
    # žingsniai imami iš to paties dokumento (LL-283).
    allowed_steps = svietimas_steps()
    if not allowed_steps:
        rep.err(
            "docs/SVIETIMAS-1-GAIRES.md: nerasta nė vieno „Žingsnis N“ skyriaus — "
            "svietimas1 citatos liktų be normos"
        )

    grades_file = CONTENT / "grades.json"
    if not grades_file.exists():
        rep.err("Trūksta content/lt/grades.json")
        print_report(rep, args)
        return 1

    try:
        grades_meta = json.loads(grades_file.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        rep.err(f"grades.json: neteisingas JSON: {e}")
        print_report(rep, args)
        return 1

    meta_by_grade = {g["grade"]: g for g in grades_meta.get("grades", [])}
    if len(meta_by_grade) != 12:
        rep.err(f"grades.json: turi būti 12 klasių (dabar {len(meta_by_grade)})")

    # grades.json turi rodyti TIKRĄ modulių skaičių, kitaip dashboard ir
    # svetainė rodo pasenusius skaičius (taip jau buvo: 16, kai buvo 18).
    for g, m in meta_by_grade.items():
        gdir = CONTENT / f"grade-{g:02d}"
        real = len(list(gdir.glob("*/*.json"))) if gdir.exists() else 0
        declared = m.get("modules")
        if declared is not None and int(declared) != real:
            rep.err(f"grades.json: {g} klasė skelbia {declared} modulių, o yra {real}")

    total_modules = 0
    live_grades = [g for g, m in meta_by_grade.items() if m.get("status") == "live"]

    # Visi platformos modulių ID su klase. Reikia `renamed_from` patikrai:
    # senas ID negali likti gyvas NEI kitoje klasėje, kitaip naršyklė perkeltų
    # vienos klasės žymą į kitos klasės modulį.
    global_ids: dict[str, int] = {}
    for idx_path in sorted(CONTENT.glob("grade-*/index.json")):
        try:
            idx_doc = json.loads(idx_path.read_text(encoding="utf-8"))
            idx_grade = int(idx_doc.get("grade"))
        except (json.JSONDecodeError, TypeError, ValueError):
            continue
        for strand in idx_doc.get("strands", []):
            for entry in strand.get("modules", []) or []:
                mid = entry.get("id")
                if isinstance(mid, str):
                    global_ids.setdefault(mid, idx_grade)

    for grade in (live_grades if args.grade is None else [args.grade]):
        index_path = CONTENT / f"grade-{grade:02d}" / "index.json"
        if not index_path.exists():
            rep.err(f"{index_path.relative_to(ROOT)}: nėra klasės indekso")
            continue
        try:
            index = json.loads(index_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            rep.err(f"{index_path.relative_to(ROOT)}: neteisingas JSON: {e}")
            continue

        seen_ids: set[str] = set()
        renames: list[tuple[str, list[str]]] = []
        for strand in index.get("strands", []):
            for key in ("id", "title", "emoji", "modules"):
                if not strand.get(key):
                    rep.err(f"{index_path.relative_to(ROOT)}: krypčiai trūksta „{key}“")
            for m in strand.get("modules", []):
                total_modules += 1
                mid = m.get("id")
                if mid in seen_ids:
                    rep.err(f"{index_path.relative_to(ROOT)}: pasikartojantis modulio ID „{mid}“")
                seen_ids.add(mid)
                rf = m.get("renamed_from")
                if rf is not None:
                    if not isinstance(rf, list) or not rf:
                        rep.err(
                            f"{index_path.relative_to(ROOT)}: „{mid}“ laukas „renamed_from“ "
                            "turi būti netuščias senų ID sąrašas"
                        )
                    else:
                        for old in rf:
                            if not isinstance(old, str) or not re.fullmatch(r"\d{2}-[a-z0-9-]+", old):
                                rep.err(
                                    f"{index_path.relative_to(ROOT)}: „{mid}“ renamed_from "
                                    f"turi NN-slug formato ID (dabar {old!r})"
                                )
                            elif old == mid:
                                rep.err(
                                    f"{index_path.relative_to(ROOT)}: „{mid}“ renamed_from "
                                    "nurodo patį save — senas ID turi būti kitas"
                                )
                        if len({str(x) for x in rf}) != len(rf):
                            rep.err(
                                f"{index_path.relative_to(ROOT)}: „{mid}“ renamed_from "
                                "kartoja tą patį seną ID"
                            )
                        renames.append((mid, [x for x in rf if isinstance(x, str)]))
                mod_path = CONTENT / str(m.get("file", ""))
                if not mod_path.exists():
                    rep.err(f"{index_path.relative_to(ROOT)}: modulio failas nerastas: {m.get('file')}")
                    continue
                try:
                    data = json.loads(mod_path.read_text(encoding="utf-8"))
                except json.JSONDecodeError as e:
                    rep.err(f"{mod_path.relative_to(ROOT)}: neteisingas JSON: {e}")
                    continue
                if data.get("id") != mid:
                    rep.err(f"{mod_path.relative_to(ROOT)}: „id“ ({data.get('id')}) nesutampa su indeksu ({mid})")
                if data.get("strand") != strand.get("id"):
                    rep.err(f"{mod_path.relative_to(ROOT)}: „strand“ nesutampa su katalogo kryptimi")
                check_index_matches_module(m, data, mod_path, rep)
                check_module(mod_path, data, rep, sims, meta_by_grade)

        # `renamed_from` yra ne komentaras, o duomenys, kuriuos skaito naršyklė
        # (`assets/js/progress.js` → `renameMap`). Todėl jis turi būti
        # vienareikšmis: senas ID negyvas, grandinė baigtinė, o įrašas
        # `scripts/known_renames.json` negali likti be atitikmens čia — kitaip
        # vartai žali, o vaiko žyma vis tiek prarandama (LL-89 šeima).
        alias: dict[str, str] = {}
        for mid, olds in renames:
            for old in olds:
                if old in global_ids and global_ids[old] != grade:
                    rep.err(
                        f"{index_path.relative_to(ROOT)}: „{mid}“ renamed_from nurodo „{old}“, "
                        f"kuris vis dar gyvas {global_ids[old]} klasėje — žyma nukeliautų ne į tą modulį"
                    )
                elif old in seen_ids:
                    rep.err(
                        f"{index_path.relative_to(ROOT)}: „{mid}“ renamed_from nurodo „{old}“, "
                        "bet toks modulis vis dar gyvas — senas ID turi būti nebegyvas"
                    )
                if old in alias and alias[old] != mid:
                    rep.err(
                        f"{index_path.relative_to(ROOT)}: senas ID „{old}“ priskirtas dviem "
                        "moduliams — nežinia, kur kelti vaiko žymą"
                    )
                else:
                    alias[old] = mid
        for mid, _ in renames:
            chain = {mid}
            cur = mid
            while cur in alias:
                if cur in chain:
                    rep.err(
                        f"{index_path.relative_to(ROOT)}: renamed_from grandinė uždara "
                        f"(ciklas ties „{cur}“) — pažangos migracija negalėtų baigtis"
                    )
                    break
                chain.add(cur)
                cur = alias[cur]

        renames_file = ROOT / "scripts" / "known_renames.json"
        if renames_file.exists():
            try:
                known = json.loads(renames_file.read_text(encoding="utf-8")).get("renames") or []
            except json.JSONDecodeError:
                known = []
                rep.err(f"{renames_file.relative_to(ROOT)}: neteisingas JSON")
            declared = {old for _, olds in renames for old in olds}
            for r in known:
                if not isinstance(r, dict) or r.get("grade") != grade:
                    continue
                old, new = r.get("from"), r.get("to")
                if old and old not in declared:
                    rep.err(
                        f"{index_path.relative_to(ROOT)}: „{old}“ registruotas "
                        f"{renames_file.relative_to(ROOT)}, bet nė vienas modulis neturi "
                        f"renamed_from su šiuo ID — naršyklė seno ID nepažįsta, vaiko žyma liktų našlaite"
                    )
                if new and new not in seen_ids:
                    rep.err(
                        f"{renames_file.relative_to(ROOT)}: „{old}“ įpėdinis „{new}“ "
                        "klasės indekse neegzistuoja"
                    )

        # rekomenduojamas kelias (path.json) — neprivalomas, bet jei yra, turi būti nuoseklus
        path_file = index_path.parent / "path.json"
        if path_file.exists():
            try:
                path_doc = json.loads(path_file.read_text(encoding="utf-8"))
            except json.JSONDecodeError as e:
                rep.err(f"{path_file.relative_to(ROOT)}: neteisingas JSON: {e}")
                path_doc = {}
            seq = path_doc.get("sequence") or []
            if not isinstance(seq, list):
                rep.err(f"{path_file.relative_to(ROOT)}: „sequence“ turi būti sąrašas")
            else:
                unknown = [s for s in seq if s not in seen_ids]
                if unknown:
                    rep.err(f"{path_file.relative_to(ROOT)}: nežinomi moduliai: {', '.join(unknown)}")
                if len(seq) != len(set(seq)):
                    rep.err(f"{path_file.relative_to(ROOT)}: pasikartojantys moduliai sekoje")
                missing = [m for m in seen_ids if m not in seq]
                if missing:
                    rep.warn(f"{path_file.relative_to(ROOT)}: sekoje nėra {len(missing)} modulių: {', '.join(sorted(missing))}")

    print_report(rep, args)
    if rep.errors:
        return 1
    if args.strict and rep.warnings:
        return 1
    return 0


def print_report(rep: Report, args) -> None:
    for e in rep.errors:
        print(f"KLAIDA: {e}")
    if not args.strict:
        for w in rep.warnings:
            print(f"ĮSPĖJIMAS: {w}")
    print(f"\nRezultatas: {len(rep.errors)} klaidų, {len(rep.warnings)} įspėjimų")
    if not rep.errors:
        print("✔ Turinys atitinka standartą.")


if __name__ == "__main__":
    sys.exit(main())
