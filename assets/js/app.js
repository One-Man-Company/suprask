import { loadGrades, loadGradeIndex, loadModule, loadPath, getSim, makeSimApi, renameMap } from "./registry.js";
import * as progress from "./progress.js";

/* Garso modulis kraunamas atskirai ir NEPRIVALOMAI.
 * Jei naršyklė blokuoja ką nors, ko jam reikia (Brave skydai, plėtiniai,
 * pasenęs kešas), puslapis vis tiek turi atsiverti — tik be garso.
 * Statinis `import` šiuo atveju sugriautų visą programą, todėl jis dinaminis.
 */
const SILENT = {
  speak() {}, prime() {}, stop() {}, toggle() {},
  isEnabled: () => false, setEnabled: () => false, bindHeaderToggle() {},
};
let speechApi = null;
function speechLoad() {
  if (!speechApi) {
    speechApi = import("./speech.js").catch((err) => {
      console.warn("Garso modulis neįkeltas — puslapis veikia be garso:", err);
      return SILENT;
    });
  }
  return speechApi;
}
const speak = (text, opts) => { speechLoad().then((m) => { try { m.speak(text, opts); } catch { /* tyliai */ } }); };
const prime = (texts) => { speechLoad().then((m) => { try { m.prime(texts); } catch { /* tyliai */ } }); };

const collectStrings = (obj, out = []) => {
  if (typeof obj === "string") { out.push(obj); return out; }
  if (Array.isArray(obj)) { obj.forEach((v) => collectStrings(v, out)); return out; }
  if (obj && typeof obj === "object") Object.values(obj).forEach((v) => collectStrings(v, out));
  return out;
};

const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const SITE_TITLE = "Suprask! — interaktyvus mokymasis";

/* Kelio tvarka. `path.json` yra vienintelis tvarkos šaltinis — ir tam, kur
 * vaikas eina paspaudęs „Toliau“, ir tam, kokia eile rodomi moduliai.
 * Anksčiau sąrašai ėjo `index.json` tvarka, todėl tame pačiame puslapyje
 * buvo dvi skirtingos sekos ir numeris „4 iš 18“ nieko nesutikdavo.
 * Moduliai, kurių kelyje dar nėra (naujas), pridedami gale indekso tvarka:
 * jie lieka pasiekiami ir turi savo numerį, o ne iškrenta iš sąrašo.
 */
function pathSequence(gradeIndex, pathDoc) {
  const all = gradeIndex.strands.flatMap((s) => s.modules.map((m) => ({ ...m, strand: s })));
  const byId = new Map(all.map((m) => [m.id, m]));
  const seq = pathDoc && Array.isArray(pathDoc.sequence)
    ? pathDoc.sequence.filter((id) => byId.has(id))
    : [];
  for (const m of all) if (!seq.includes(m.id)) seq.push(m.id);
  return { all, byId, seq };
}

let cleanupSim = null;
let currentRoute = null;

/* ------------------------------------------------------------------ */
/*  Maršrutizatorius                                                   */
/* ------------------------------------------------------------------ */
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  return raw.split("/").filter(Boolean);
}

/* Kur prasideda naujas puslapis.
 *
 * Naršyklė slinkties NENUSTATO: `#/modulis/…` → `#/modulis/…` yra to paties
 * dokumento fragmentas, todėl dokumentas lieka toje slinkties vietoje, kur
 * buvo senojo puslapio pabaiga. Matuota Chromium (žr. `check_navigation.py`):
 * 61 iš 92 perėjimų atsidarė ne viršuje (2280–3251 px), o kartojant TĄ PATĮ
 * paspaudimą rezultatas šokinėjo (0 px, 2375 px, 2281 px @1440) — vaikas matė
 * vidurį puslapio, kurio dar neskaitė, o naujo modulio antraštė likdavo už
 * ekrano. Tai ne CSS geometrija, o būsena, kuri atkeliauja iš ankstesnio
 * puslapio.
 *
 * `history.scrollRestoration = "manual"` čia nepadeda: ji valdo tik
 * persikrovimą, o fragmento navigacija vyksta tame pačiame dokumente.
 * Naršyklės atkurtos slinkties irgi negalima palikti: ji grąžina SENO
 * puslapio likutį ir dar nukerpa jį pagal naujo puslapio aukštį (matuota:
 * 4045 px modulio apačioje 3201 px → grįžus į 1391 px sąrašą 547 px, t. y.
 * sąrašo apačioje; @1440: 2534 px → 157 px). Todėl slinktis nustatoma
 * vienodai visais keliais — kiekvienas puslapis prasideda nuo savo viršaus,
 * ten, kur yra „Tęsk nuo čia“ ir krypties žyma.
 */
function resetScroll() {
  window.scrollTo(0, 0);
}

async function route() {
  const parts = parseHash();
  const key = parts.join("/");
  if (key === currentRoute) return;
  currentRoute = key;
  teardown();
  document.title = SITE_TITLE;
  app.innerHTML = `<div class="loading">Kraunama…</div>`;
  /* Slinktis nustatoma PRIEŠ piešiant: kitaip naršyklė trumpam parodo
   * puslapį senoje vietoje, o tada jį peršoka. Fokuso NEjudiname —
   * pelės naudotojui tai būtų nematomas, bet trikdantis rėmelis, o
   * klaviatūros naudotojas po Enter ir taip pradeda nuo dokumento pradžios. */
  resetScroll();
  try {
    if (parts.length === 0) return viewHome();
    if (parts[0] === "apie") return viewAbout();
    if (parts[0] === "metodika") return viewMethod();
    if (parts[0] === "mokytojui") return viewTeacher();
    if (parts[0] === "klase" && parts[1]) {
      const g = Number(parts[1]);
      if (parts[2]) return viewStrand(g, parts[2]);
      return viewGrade(g);
    }
    if (parts[0] === "modulis" && parts[1] && parts[2] && parts[3]) {
      return viewModule(Number(parts[1]), parts[2], parts[3]);
    }
    return notFound();
  } catch (err) {
    app.innerHTML = `<div class="error-box"><strong>Įvyko klaida.</strong><br>${esc(err.message)}</div>`;
  }
}

function teardown() {
  if (typeof cleanupSim === "function") { try { cleanupSim(); } catch {} }
  cleanupSim = null;
}

/* Kur vaikas baigė. `Tęsk nuo čia` iki #555 rodė PIRMĄ neatliktą kelią
 * modulį, o ne tą, kuriame vaikas tikrai buvo: jei jis atsidarė 40-ą modulį
 * (nes mokytojas taip pasakė, arba 3-ias pasirodė per sunkus), grįžęs
 * namo jis vis tiek matė „Tęsk nuo čia · Skiemenų jungimas“ ir turėjo pats
 * ieškoti savo vietos 82 eilučių sąraše. Tai prieštarauja gairių T3.6
 * (perėjimas niekada nepraranda konteksto) ir vaidmens prioritetui
 * „grįžimas prie mokymosi per 2 paspaudimus“.
 *
 * Šaltinis — ta pati `localStorage` žyma, kurią `markVisited()` rašo kiekvieną
 * atidarymą (`last` ISO laikas). Skaitoma VIENĄ kartą: `progress.isDone()`
 * kiekvieną kvietimą leidžia per `get()` → `read()`, t. y. 82 moduliams
 * 82 `JSON.parse` to paties įrašo. Todėl atliktumas sprendžiamas iš to paties
 * užrakto, ta pačia taisykle kaip `progress.js:isDone()` (jei `total > 0` —
 * `solved.length >= total`, kitaip `solved.length > 0`).
 *
 * Tvarka: (1) neseniai lankytas NEATLIKTAS modulis; (2) jei tokio nėra —
 * pirmas neatliktas kelyje (vaikas baigė tai, ką žymėjo); (3) jei visi
 * atlikti — `null`. Klaidingo bandymo žyma nieko nekeičia (P3).
 */
function resumeTarget(seq) {
  const mods = (progress.read() || {}).modules || {};
  const done = (m) => !!m && (m.total > 0 ? m.solved.length >= m.total : m.solved.length > 0);
  let bestId = null;
  let bestAt = "";
  for (const id of seq) {
    const m = mods[id];
    if (!m || !m.last || typeof m.last !== "string" || done(m)) continue;
    if (m.last > bestAt) { bestAt = m.last; bestId = id; }
  }
  if (bestId) return bestId;
  return seq.find((id) => !done(mods[id])) || null;
}

/* ------------------------------------------------------------------ */
/*  Pradžia                                                            */
/* ------------------------------------------------------------------ */
async function viewHome() {
  const grades = await loadGrades();
  const g1 = await loadGradeIndex(1);
  const { all, byId, seq } = pathSequence(g1, await loadPath(1));
  const p = progress.count(all.map((m) => m.id));
  const nextId = resumeTarget(seq);
  const next = nextId ? byId.get(nextId) : null;

  const strip = grades.grades.map((g) => {
    if (g.status === "live") {
      return `<a class="grade-pill active" href="#/klase/${g.grade}"><span>${g.grade}</span><small>klasė</small></a>`;
    }
    return `<span class="grade-pill locked" title="Rengiama"><span>${g.grade}</span><small>netrukus</small></span>`;
  }).join("");

  const strands = g1.strands.map((s) => {
    const done = progress.count(s.modules.map((m) => m.id));
    return `
      <a class="card strand-card" href="#/klase/1/${s.id}">
        <span class="strand-emoji" aria-hidden="true">${s.emoji}</span>
        <h3>${esc(s.title)}</h3>
        <p class="strand-meta">${esc(s.intro || "")}</p>
        <p class="strand-meta"><strong>${done.done} iš ${done.total}</strong> modulių atlikta</p>
      </a>`;
  }).join("");

  app.innerHTML = `
    <section class="hero">
      <p class="eyebrow">1 klasė · 6–7 metai</p>
      <h1>Suprask, o ne įsimink.</h1>
      <p class="lede">Simuliacijos, modeliai ir žaidimai, kurie paaiškina pasaulį taip, kad vaikas pats prieitų prie atsakymo. Be registracijos, be skubėjimo, be pažymių.</p>
      <div class="hero-art" aria-hidden="true">${heroArt()}</div>
    </section>

    ${resumeCard(1, next, p)}

    <section aria-labelledby="klases-h">
      <h2 id="klases-h" class="sr-only">Klasės</h2>
      <div class="grade-strip">${strip}</div>
    </section>

    <section aria-labelledby="kryptys-h" style="margin-top:1.5rem">
      <h2 id="kryptys-h" style="margin:0">Kryptys</h2>
      <div class="grid grid-2" style="margin-top:1rem">${strands}</div>
    </section>

    <section class="card" style="margin-top:2rem">
      <h2 style="font-size:1.3rem">Kaip čia mokomasi</h2>
      <ol class="steps">
        <li><div><strong>Pamatai.</strong> Trumpas paaiškinimas — viena idėja, trys žingsniai, jokio pertekliaus.</div></li>
        <li><div><strong>Pabandai.</strong> Simuliacija, kurioje keiti, spaudi, stebi, klysti ir bandai dar kartą.</div></li>
        <li><div><strong>Patikrini.</strong> Trys–keturi klausimai, kurie parodo, ar tikrai supratai — ne ar įsiminei.</div></li>
        <li><div><strong>Pasakoji.</strong> Vienas klausimas, į kurį atsakai savais žodžiais.</div></li>
      </ol>
    </section>
  `;
}

/* „Tęsk nuo čia“ — tas pats veiksmas pradžioje ir klasės puslapyje.
 * Pradžioje jis sutrumpina kelią iki mokymosi vienu paspaudimu: anksčiau
 * reikėjo pirmiau rasti ir atsidaryti klasę. Kai nieko neatlikta, užrašas
 * sako „Pradėk nuo čia“ — pirmą kartą atėjusiam vaikui „tęsk“ būtų netiesa.
 */
function resumeCard(grade, next, { done = 0, total = 0 } = {}) {
  if (!next) {
    return `<div class="card continue-card done">
      <div>
        <span class="continue-label">Kelias įveiktas</span>
        <strong>Visi ${total} moduliai atlikti 🎉</strong>
        <span class="strand-meta">Gali kartoti bet kurią temą — kartojimas padeda atsiminti.</span>
      </div>
    </div>`;
  }
  const started = done > 0;
  return `<a class="card continue-card" href="#/modulis/${grade}/${next.strand.id}/${next.id}">
      <div>
        <span class="continue-label">${started ? "Tęsk nuo čia" : "Pradėk nuo čia"}</span>
        <strong>${esc(next.title)}</strong>
        <span class="strand-meta"><span>${esc(next.strand.title)}</span> <span class="nowrap">· ${next.minutes || 8} min.</span> · ${done} iš ${total} atlikta</span>
      </div>
      <span class="btn">${started ? "Tęsti →" : "Pradėti →"}</span>
    </a>`;
}

/* ------------------------------------------------------------------ */
/*  Klasė                                                              */
/* ------------------------------------------------------------------ */
async function viewGrade(grade) {
  const grades = await loadGrades();
  const meta = grades.grades.find((g) => g.grade === grade);
  if (!meta || meta.status !== "live") return comingSoon(meta);
  const g = await loadGradeIndex(grade);
  const { all, byId, seq } = pathSequence(g, await loadPath(grade));

  /* Vienas perskaitymas visam puslapiui. Anksčiau `progress.isDone()` buvo
   * kviečiama `all.filter` ir dar po kartą kiekvienai eilutei — 116 modulių
   * reikšdavo 232 `JSON.parse` to paties `localStorage` įrašo. Taisyklė ta
   * pati kaip `progress.js:isDone()` ir `resumeTarget()`: jei `total > 0` —
   * `solved.length >= total`, kitaip `solved.length > 0`.
   */
  const savedMods = (progress.read() || {}).modules || {};
  const doneOf = (m) => {
    const r = savedMods[m.id];
    return !!r && (r.total > 0 ? r.solved.length >= r.total : r.solved.length > 0);
  };

  const nextId = resumeTarget(seq);
  const next = nextId ? byId.get(nextId) : null;
  const doneCount = all.filter(doneOf).length;
  const continueCard = resumeCard(grade, next, { done: doneCount, total: all.length });

  /* Vienas sąrašas — gryna kelio eilė.
   * Anksčiau moduliai buvo skirstomi į krypčių korteles, o rikiuojami tik
   * kortelės viduje. Tai eilės nepakeitė: krypties viduje kelias ir indeksas
   * sutampa, todėl numeriai puslapyje bėgo 1, 2, 5, 3, 6, 8, 9, 10, 12… —
   * trys skirtingos vietos viename sąraše. Dabar seka viena, o kryptis
   * pažymima tik ten, kur ji pasikeičia, kad vaikas neprarastų konteksto.
   */
  const renderRows = (ids) => {
    let last = null;
    return ids.map((id) => {
      const m = byId.get(id);
      const s = m.strand;
      const label = s.id === last
        ? ""
        : `<p class="path-strand"><span aria-hidden="true">${esc(s.emoji || "")}</span> ${esc(s.title)}</p>`;
      last = s.id;
      return label + moduleRow(s, m, seq.indexOf(id) + 1, seq.length, {
        current: id === nextId,
        started: doneCount > 0,
        done: doneOf(m),
      });
    }).join("");
  };

  /* Jau atlikta — sulankstyta, o ne 116 eilučių sąrašas.
   * Kai platformoje buvo 19 modulių, visas kelias tilpo į 2 ekranus. Su 116
   * modulių (matuota 2026-12-15) klasės puslapis išaugo iki 13 058 px
   * @1440 ir 18 575 px @360 — 14,5 ir 23,8 ekrano. Vaikas, atlikęs 6
   * modulius, dabartinę eilutę rasdavo tik ties 1 257 px @1440 ir 1 731 px
   * @360 — už pirmo ekrano. Todėl atlikti moduliai sudedami po vienu
   * `<summary>` viršuje (jie lieka pasiekiami vienu paspaudimu ir jų numeriai
   * nekinta — tai tie patys „Žingsnis N iš 116“), o kelias prasideda nuo to,
   * kuris dar neatliktas. Tai P-011 tęsinys: sąrašo eilė ta pati, tik
   * užbaigta dalis neatstumia to, kas dar priešais.
   */
  const doneIds = seq.filter((id) => doneOf(byId.get(id)));
  const aheadIds = seq.filter((id) => !doneOf(byId.get(id)));
  const doneBlock = doneIds.length
    ? `<details class="path-done">
         <summary><span aria-hidden="true">✓</span> Jau atlikta: ${doneIds.length} iš ${seq.length}</summary>
         <div class="path-list path-done-list">${renderRows(doneIds)}</div>
       </details>`
    : "";
  const aheadBlock = aheadIds.length
    ? `<div class="path-list">${renderRows(aheadIds)}</div>`
    : `<p class="strand-meta">Visi moduliai jau atlikti. Atidaryk „Jau atlikta“ sąrašą ir gali kartoti bet kurį.</p>`;

  /* Kryptys lieka kaip atskiras įėjimas (pvz., mokytojui reikia tik
   * matematikos), bet jos nebekartoja modulių eilių — tik pažangą.
   *
   * Nuo 2026-11-24 (#507) tai sulankstytas sąrašas VIRŠ kelio, o ne kortelių
   * tinklelis po juo. Matuota @360 px: „Kryptys“ kortelės prasidėjo 11 878 px
   * nuo viršaus (15,2 ekrano), todėl mokytojas, ieškantis vieno dalyko, turėjo
   * pereiti beveik visą vaiko kelią. Sąrašas užima vieną eilutę, kol jo
   * neprašoma (atviras 9 eilučių sąrašas telefone kainuotų 489 px — 0,6 ekrano
   * prieš vaiko kelią), o aprašomieji `.intro` sakiniai lieka krypties
   * puslapyje, kur jie ir skirti skaityti prieš pradedant.
   */
  const subjects = g.strands.map((s) => {
    const done = progress.count(s.modules.map((m) => m.id));
    const here = s.modules.some((m) => m.id === nextId);
    return `
      <a class="subject-pill${here ? " is-here" : ""}" href="#/klase/${grade}/${s.id}">
        <span aria-hidden="true">${esc(s.emoji || "")}</span>
        <span class="subject-name">${esc(s.title)}</span>
        ${here ? '<span class="subject-here">čia tęsi</span>' : ""}
        <span class="subject-count"><span class="sr-only">atlikta </span>${done.done}/${done.total}</span>
      </a>`;
  }).join("");

  app.innerHTML = `
    <div class="crumbs"><a href="#/">Pradžia</a> / ${grade} klasė</div>
    <h1>${grade} klasė</h1>
    <p class="lede" style="color:var(--ink-soft)">${esc(g.age || "")} · ${esc(g.note || "")}</p>
    ${continueCard}

    <details class="subject-box" style="margin-top:1.2rem">
      <summary>Kryptys · ${g.strands.length} dalykai</summary>
      <div class="subject-strip">${subjects}</div>
    </details>

    <section aria-labelledby="kelias-h" style="margin-top:1.5rem">
      <h2 id="kelias-h" style="font-size:1.3rem">Mokymosi kelias</h2>
      <p class="strand-meta" style="margin:.2rem 0 .6rem">Eik iš viršaus į apačią. Skaičius rodo tą pačią vietą kaip „Kitas žingsnis“ modulio apačioje.</p>
      ${doneBlock}
      ${aheadBlock}
    </section>
  `;
}

/* Eilutėje — to paties kelio numeris kaip modulio puslapyje („Kitas žingsnis ·
 * N iš 19“). Skaičius yra tas pats abiejuose puslapiuose, todėl vaikas gali
 * atpažinti, kur yra, o ne spėlioti, kuri tvarka galioja.
 *
 * Žymos rodomos TIK ten, kur jos ką nors sako (2026-11-14, paleidimas #286):
 *   „atlikta“ — modulis baigtas (vienintelė busena, kurios vaikas negali
 *               atpažinti iš nieko kito);
 *   „tęsk“ / „pradėk“ — VIENA vieta, į kurią veda „Tęsk nuo čia“ kortelė
 *               viršuje. Anksčiau sąraše buvo 39 vienodos „bandyk“ žymos, t. y.
 *               žyma ant kiekvienos eilutės, kuri nieko neskiria, ir telefone
 *               ji kiekvienai eilutei pridėdavo trečią eilutę (matuota
 *               @390 px: eilutė 153 px → 116 px, sąrašas 7062 → 5614 px).
 *               Ne žymė, o numeris ir pavadinimas pasako, kad modulis dar
 *               neatliktas.
 */
function moduleRow(strand, m, step = 0, stepTotal = 0, state = {}) {
  const done = state.done !== undefined ? state.done === true : progress.isDone(m.id);
  const current = !done && state.current === true;
  const chip = done
    ? `<span class="chip mint">atlikta</span>`
    : current
      ? `<span class="chip">${state.started ? "tęsk" : "pradėk"}</span>`
      : "";
  return `
    <a class="card mod-row${current ? " is-current" : ""}"${current ? ' aria-current="step"' : ""}
       href="#/modulis/${strand.grade || 1}/${strand.id}/${m.id}">
      ${step ? `<span class="step-badge${done ? " done" : ""}${current ? " current" : ""}"><span class="sr-only">Žingsnis </span>${step}<span class="sr-only"> iš ${stepTotal}</span></span>` : ""}
      <span class="mod-row-body">
        <strong>${esc(m.title)}</strong>
        <span class="strand-meta"><span>${esc(m.subtitle || "")}</span> <span class="nowrap">· ${m.minutes || 8} min.</span></span>
      </span>
      ${chip}
      <span class="mod-row-go" aria-hidden="true">›</span>
    </a>`;
}

function comingSoon(meta) {
  app.innerHTML = `
    <div class="crumbs"><a href="#/">Pradžia</a></div>
    <h1>${meta ? meta.grade : ""} klasė — rengiama</h1>
    <div class="card">
      <p>Šiuo metu platformoje pilnai parengta <strong>1 klasė</strong>. Kitos klasės kuriamos nuosekliai: kiekvienai klasei rengiamas atskiras turinio ir metodų rinkinys, atitinkantis to amžiaus vaiko galimybes ir oficialią programą.</p>
      <p class="strand-meta">Norite prisidėti? Turinys atviras — žr. <a href="#/mokytojui">Mokytojui ir tėvams</a>.</p>
      <a class="btn" href="#/klase/1">Atidaryti 1 klasę</a>
    </div>`;
}

/* ------------------------------------------------------------------ */
/*  Kryptis                                                            */
/* ------------------------------------------------------------------ */
async function viewStrand(grade, strandId) {
  const g = await loadGradeIndex(grade);
  const s = g.strands.find((x) => x.id === strandId);
  if (!s) return notFound();
  const { seq } = pathSequence(g, await loadPath(grade));

  /* Krypties puslapis rodo TĄ PATĮ numerį kaip klasės puslapis. Anksčiau
   * čia buvo atskiras kortelių tinklelis be numerių ir be vietos žymos:
   * tas pats modulis klasėje buvo „4“, o kryptyje — „ketvirta kortelė iš
   * 20“ be jokio skaičiaus, todėl vaikas negalėjo atpažinti, kur jis yra
   * (matuota #424: 20 kortelių, 0 numerių, 0 `aria-current`). Dabar
   * sąrašas sudėtas iš tų pačių `moduleRow` eilučių, tik iš vienos
   * krypties modulių — numeris lieka viso kelio numeris, o ne eilės
   * krypties viduje, nes būtent jį vaikas mato modulio apačioje
   * („Kitas žingsnis · N iš 51“). */
  const nextId = resumeTarget(seq);
  const started = seq.some((id) => progress.isDone(id));
  const own = s.modules.slice().sort((a, b) => seq.indexOf(a.id) - seq.indexOf(b.id));
  const steps = own.map((m) => moduleRow(s, m, seq.indexOf(m.id) + 1, seq.length, {
    current: m.id === nextId,
    started,
  })).join("");

  /* Krypties puslapis iki #507 neturėjo „Tęsk nuo čia“ kortelės, nors klasės
   * puslapyje ji yra: vaikas, įėjęs per kryptį grįžęs po pertraukos, turėjo
   * 12–24 eilučių sąraše rasti tą, kurioje yra žyma „tęsk“ (matuota @360 px:
   * dabartinė eilutė y=815, t. y. 1,0 ekrano slinkties ir skaitymo; @1440 px —
   * y=653). Kortelė
   * rodoma TIK tada, kai dabartinis modulis yra šioje kryptyje — kitu atveju
   * ji siūlytų palikti puslapį, kuriame vaikas ką tik apsisprendė. */
  const here = nextId ? own.find((m) => m.id === nextId) : null;
  const resume = here
    ? resumeCard(grade, { ...here, strand: s }, progress.count(seq))
    : "";

  app.innerHTML = `
    <div class="crumbs"><a href="#/">Pradžia</a> / <a href="#/klase/${grade}">${grade} klasė</a> / ${esc(s.title)}</div>
    <h1><span aria-hidden="true">${s.emoji}</span> ${esc(s.title)}</h1>
    <p class="lede" style="color:var(--ink-soft)">${esc(s.intro || "")}</p>
    ${resume}
    <p class="strand-meta" style="margin:.2rem 0 .6rem">Skaičius rodo vietą visame kelyje — todėl jie eina ne iš eilės. <a href="#/klase/${grade}">Visas kelias</a></p>
    <div class="path-list">${steps}</div>
  `;
}

/* ------------------------------------------------------------------ */
/*  Modulis                                                            */
/* ------------------------------------------------------------------ */
/* Mokytojo bloko eilutė apie simuliacijos tikslą. Tekstas imamas iš tos
 * pačios būsenos, kurią vaikas mato kaip `.sim-goal` žymą (progress.js),
 * todėl suaugusiojo ir vaiko tekstai negali pasakyti skirtingo dalyko
 * (LL-42), o mokytojas pamato, ar modelis įveiktas, jo neliesdamas.
 */
function modelStatusText(moduleId) {
  const saved = progress.get(moduleId);
  return saved && saved.simDone === true
    ? "Įveiktas šioje naršyklėje."
    : "Dar neįveiktas šioje naršyklėje.";
}

/** Atnaujina mokytojo eilutę be puslapio perkrovimo; rašo tik pasikeitus būsenai (LL-14). */
function syncTeacherModel(moduleId) {
  const line = document.getElementById("teacher-model");
  if (!line) return;
  const text = modelStatusText(moduleId);
  if (line.textContent !== text) line.textContent = text;
}

/* Pervadinto modulio adresas. `renamed_from` saugo vaiko žymą (`progress.js`),
 * bet senas ID gyvena ir numatytoje mokytojo nuorodoje, atidarytoje kortelėje,
 * naršyklės istorijoje. Maršrutizatorius modulį randa **tik** pagal
 * `index.json` `id`, todėl be šios grandinės senas adresas atvesdavo į
 * „Nerasta“, nors pamoka svetainėje yra (#523: 03-sakinio-tvarka →
 * 03-sakinio-zodziai). Grandinė A→B→C sprendžiama iki galo, ciklas
 * sustabdomas, o įpėdinis ieškomas visose klasės kryptyse — pervadinimas
 * gali perkelti modulį ir į kitą kryptį.
 */
function successorOf(gradeIndex, moduleId) {
  const map = renameMap();
  let id = moduleId;
  for (let hop = 0; hop < 8; hop += 1) {
    const next = map.get(id);
    if (!next || next === id) break;
    id = next;
  }
  if (id === moduleId) return null;
  for (const strand of gradeIndex.strands) {
    const m = (strand.modules || []).find((x) => x.id === id);
    if (m) return { strandId: strand.id, id: m.id };
  }
  return null;
}

async function viewModule(grade, strandId, moduleId) {
  const g = await loadGradeIndex(grade);
  const strand = g.strands.find((x) => x.id === strandId);
  const entry = strand && strand.modules.find((m) => m.id === moduleId);
  if (!entry) {
    const successor = successorOf(g, moduleId);
    if (successor) {
      // `replaceState`, o ne `location.hash`: adresas iškart tampa dabartiniu,
      // bet vaiko „atgal“ neveda atgal į numirusią nuorodą. `currentRoute`
      // atnaujinamas, kad maršrutizatoriaus apsauga nuo pakartotinio
      // piešimo liktų susieta su tuo adresu, kuris dabar matomas.
      history.replaceState(null, "", `#/modulis/${grade}/${successor.strandId}/${successor.id}`);
      currentRoute = ["modulis", grade, successor.strandId, successor.id].join("/");
      return viewModule(grade, successor.strandId, successor.id);
    }
    return notFound();
  }

  const mod = await loadModule(entry.file);
  document.title = `${mod.title} — Suprask!`;
  const tasks = Array.isArray(mod.tasks) ? mod.tasks : [];
  // `optional: true` — praplėtimo užduotis greitesniam vaikui (standartas §3,
  // gairės T1.3), ne būtinoji branduolio dalis. Todėl į atlikimo sąlygą ji
  // neįskaitoma: kitaip vaikas, įveikęs viską, ko mokomasi, likdavo „pradėk“
  // vien todėl, kad neatsakė praplėtimo (LL-20 atvirkštinė pusė: modulis
  // atrodė trumpesnis, nei yra iš tikrųjų). Užduočių numeriai ekrane
  // nesikeičia, bet pažangoje branduolys numeruojamas 0…n-1.
  progress.markVisited(mod.id, coreTasks(tasks).total);

  /* Kur toliau — imama iš `path.json`, kad vaikas eitų tuo pačiu keliu,
   * kurį rodo „Tęsk nuo čia" ir numeriai klasės puslapyje. Sąrašo tvarka ir
   * „Kitas žingsnis“ naudoja tą patį skaičiavimą (`pathSequence`), todėl
   * „žingsnis 7“ reiškia tą patį modulį abiejuose puslapiuose.
   */
  const { byId, seq } = pathSequence(g, await loadPath(grade));
  const pos = seq.indexOf(moduleId);
  const next = pos >= 0 && pos + 1 < seq.length ? byId.get(seq[pos + 1]) : null;

  const nextCard = next
    ? `<a class="card continue-card" data-next-module href="#/modulis/${grade}/${next.strand.id}/${next.id}">
         <div>
           <span class="continue-label">Kitas žingsnis · ${pos + 2} iš ${seq.length}</span>
           <strong>${esc(next.title)}</strong>
           <span class="strand-meta"><span>${esc(next.strand.title)}</span> <span class="nowrap">· ${next.minutes || 8} min.</span></span>
         </div>
         <span class="btn">Toliau →</span>
       </a>`
    : `<div class="card continue-card done">
         <div>
           <span class="continue-label">Kelio pabaiga</span>
           <strong>Tai paskutinis žingsnis kelyje</strong>
           <span class="strand-meta">Gali kartoti bet kurią temą — kartojimas padeda atsiminti.</span>
         </div>
         <a class="btn" href="#/klase/${grade}">Į temų sąrašą</a>
       </div>`;

  const outcomes = (mod.outcomes || []).map((o) => `<li><span>${esc(o)}</span></li>`).join("");
  const steps = (mod.concept && mod.concept.steps ? mod.concept.steps : []).map((s) => `<li><div>${esc(s)}</div></li>`).join("");

  app.innerHTML = `
    <div class="crumbs"><a href="#/">Pradžia</a> / <a href="#/klase/${grade}">${grade} klasė</a> /
      <a href="#/klase/${grade}/${strand.id}">${esc(strand.title)}</a></div>

    <header class="module-head">
      <p class="eyebrow"><span>${esc(strand.title)}</span><span class="dot" aria-hidden="true">·</span><span class="nowrap">${mod.minutes || 8} min.</span></p>
      <h1>${esc(mod.title)}</h1>
      <p class="lede" style="color:var(--ink-soft)">${esc(mod.subtitle || "")}</p>
    </header>

    ${mod.sim ? `
    <section class="sim-shell" aria-label="Interaktyvi simuliacija">
      <div class="eyebrow" style="text-align:center">Pabandyk pats</div>
      <div class="sim-readout" id="sim-readout" aria-live="polite"></div>
      <div class="sim-stage" id="sim-stage"></div>
      <div class="sim-controls" id="sim-controls"></div>
      <p class="sim-note" id="sim-note"></p>
    </section>` : ""}

    <section class="card" style="margin-top:1.2rem">
      <h2 style="font-size:1.2rem">${esc((mod.concept && mod.concept.title) || "Kaip tai veikia")}</h2>
      ${mod.concept && mod.concept.big_idea ? `<p class="big-idea">${esc(mod.concept.big_idea)}</p>` : ""}
      <ol class="steps">${steps}</ol>
      ${mod.concept && mod.concept.example ? `<p style="margin:1rem 0 0;padding:.8rem 1rem;border-left:4px solid var(--sun);background:color-mix(in srgb,var(--sun) 10%, var(--paper-2));border-radius:var(--r-s)">${esc(mod.concept.example)}</p>` : ""}
    </section>

    <section style="margin-top:1.5rem">
      <h2 style="font-size:1.3rem">Pasitikrink</h2>
      <div id="tasks"></div>
    </section>

    ${mod.reflect ? `
    <section class="card" style="margin-top:1.5rem">
      <h2 style="font-size:1.15rem">Pagalvok ir pasakyk</h2>
      <p style="margin:0">${esc(mod.reflect)}</p>
      <p class="strand-meta" style="margin:.6rem 0 0">Atsakyk garsiai savais žodžiais — taip žinios tampa tavo.</p>
    </section>` : ""}

    ${nextCard}

    <details class="card" style="margin-top:1.5rem">
      <summary>Ką suprasi (mokymosi rezultatai)</summary>
      <ul class="outcomes" style="margin-top:.8rem">${outcomes}</ul>
    </details>

    <details class="teacher">
      <summary>Mokytojui ir tėvams</summary>
      <div style="color:var(--ink-soft);font-size:var(--fs-s)">
        ${mod.teacher ? `
          ${mod.teacher.goal ? `<p><strong>Tikslas.</strong> ${esc(mod.teacher.goal)}</p>` : ""}
          ${mod.teacher.prompt ? `<p><strong>Klausimas vaikui.</strong> ${esc(mod.teacher.prompt)}</p>` : ""}
          ${mod.teacher.offline ? `<p><strong>Be ekrano.</strong> ${esc(mod.teacher.offline)}</p>` : ""}
          ${Array.isArray(mod.teacher.misconceptions) && mod.teacher.misconceptions.length
            ? `<p><strong>Dažnos klaidos.</strong></p><ul>${mod.teacher.misconceptions.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        ` : "<p>Papildoma medžiaga ruošiama.</p>"}
        ${mod.sim ? `<p><strong>Modelis.</strong> <span id="teacher-model">${esc(modelStatusText(mod.id))}</span></p>` : ""}
        ${Array.isArray(mod.sources) && mod.sources.length ? `<p><strong>Šaltiniai.</strong> ${mod.sources.map((x) => esc(x)).join("; ")}</p>` : ""}
        ${Array.isArray(mod.svietimas1) && mod.svietimas1.length ? `<p><strong>Švietimas #1 sąsaja.</strong> ${mod.svietimas1.map((x) => esc(x)).join(", ")}</p>` : ""}
      </div>
    </details>

    <div class="module-foot">
      <a class="btn secondary" href="#/klase/${grade}/${strand.id}">← ${esc(strand.title)}</a>
    </div>
  `;

  mountSim(mod);
  mountTasks(mod);
}

function mountSim(mod) {
  const stage = document.getElementById("sim-stage");
  const controls = document.getElementById("sim-controls");
  const readout = document.getElementById("sim-readout");
  const note = document.getElementById("sim-note");
  if (!stage || !mod.sim) return;

  const component = getSim(mod.sim.component);
  if (!component) {
    stage.innerHTML = `<p class="error-box">Simuliacija „${esc(mod.sim.component)}“ dar neįdiegta.</p>`;
    return;
  }

  const api = makeSimApi({
    controls,
    speak,
    readout,
    note,
    moduleId: mod.id,
    onProgress: () => {
      progress.markSimDone(mod.id);
      syncTeacherModel(mod.id);
    },
  });

  try {
    const result = component.mount({ stage, controls, api, config: mod.sim.config || {} });
    if (typeof result === "function") cleanupSim = result;
    else if (result && typeof result.destroy === "function") cleanupSim = () => result.destroy();
    // Įkeliam garsą iš anksto, kad pirmas paspaudimas negrotų tuščiai.
    prime(collectStrings(mod.sim.config || {}).filter((s) => s.length <= 120));
  } catch (err) {
    stage.innerHTML = `<p class="error-box">Simuliacijos klaida: ${esc(err.message)}</p>`;
  }
}

/* Branduolio užduotys ir jų tvarka pažangoje. Grąžina:
 *   total   — kiek būtinųjų užduočių (be `optional`);
 *   ordinal — žemėlapis „užduoties indeksas masyve → eilės numeris branduolyje“.
 * Praplėtimo užduoties žemėlapyje nėra, todėl ji niekada neįrašoma į `solved`:
 * `progress.js` saugo indeksus 0…total-1 ir ilgesnius išmeta (`tidySolved`),
 * o jei praplėtimas stovi masyvo viduryje, be šio žemėlapio po jo einančios
 * branduolio užduotys gautų indeksą ≥ total ir dingtų.
 */
function coreTasks(tasks) {
  const ordinal = new Map();
  let total = 0;
  tasks.forEach((t, i) => {
    if (t && t.optional === true) return;
    ordinal.set(i, total);
    total += 1;
  });
  return { total, ordinal };
}

/* Užduočių blokas „Pasitikrink“.
 *
 * 1–2 klasei gairės skaitymo naštą vadina „labai maža, garsas + vaizdas“
 * (`docs/SVIETIMAS-1-GAIRES.md:89`), o simuliacijose kiekvienas žodis turi
 * įrašą. Užduotys iki šiol buvo vienintelė sąsajos dalis be balso: vaikas,
 * dar neskaitantis, negalėjo atsakyti nė į vieną klausimą — nors tai vienintelė
 * modulio atlikimo sąlyga (`progress.isDone()` skaito tik `solved`).
 * Todėl kiekvienas užduoties tekstas turi savo garsiakalbio mygtuką, o
 * grįžtamasis ryšys („why“ / „hint“) perskaitomas iškart po atsakymo.
 * Garsas lieka PASIRINKIMAS: `speak()` tyliai nieko nedaro, kai garsas
 * išjungtas, o tekstas ekrane lieka visavertis (T5.5).
 */
const TASK_RATE = 0.85; // ≤ 0.85 → `speech.js` ima lėtesnį „s“ variantą

function mountTasks(mod) {
  const host = document.getElementById("tasks");
  const tasks = Array.isArray(mod.tasks) ? mod.tasks : [];
  if (!host || !tasks.length) { if (host) host.innerHTML = "<p class='strand-meta'>Užduotys ruošiamos.</p>"; return; }

  const core = coreTasks(tasks);

  host.innerHTML = tasks.map((t, i) => {
    const extra = t && t.optional === true;
    const qid = `task-q-${i}`;
    return `
    <div class="task${extra ? " task-optional" : ""}" data-task="${i}"${extra ? ' data-optional="true"' : ""}>
      ${extra ? `<p class="task-tag"><span aria-hidden="true">★</span> Papildoma užduotis — gali rinktis</p>` : ""}
      <div class="task-q">
        <span class="task-num">${i + 1}.</span>
        <span id="${qid}">${esc(t.q)}</span>
        <button class="listen" type="button" data-listen="q" data-i="${i}"
          aria-label="Paklausyk klausimo" aria-describedby="${qid}"><span aria-hidden="true">🔊</span></button>
      </div>
      <div class="choices">
        ${t.options.map((o, j) => `
          <div class="choice-row">
            <button class="choice" data-i="${i}" data-j="${j}" aria-describedby="${qid}">${esc(o)}</button>
            <button class="listen" type="button" data-listen="o" data-i="${i}" data-j="${j}"
              aria-label="Paklausyk varianto ${j + 1}"><span aria-hidden="true">🔊</span></button>
          </div>`).join("")}
      </div>
      <p class="task-feedback" aria-live="polite" tabindex="-1"></p>
    </div>`;
  }).join("");

  // Klausimai ir paaiškinimai įkeliami iš anksto, kad pirmas palietimas
  // negrotų tuščiai (tas pats principas kaip simuliacijoje).
  prime(tasks.flatMap((t) => [t.q, t.why, t.hint]).filter((s) => typeof s === "string"));

  host.querySelectorAll(".listen").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      const task = tasks[i];
      if (!task) return;
      const text = btn.dataset.listen === "q" ? task.q : (task.options || [])[Number(btn.dataset.j)];
      if (text) speak(text, { rate: TASK_RATE });
    });
  });

  host.querySelectorAll(".choice").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      const task = tasks[i];
      const j = Number(btn.dataset.j);
      const wrap = btn.closest(".task");
      const fb = wrap.querySelector(".task-feedback");
      const correct = j === task.answer;
      // Praplėtimo užduotis grįžtamąjį ryšį duoda, bet branduolio atlikimo
      // nekeičia ir į `solved` nepatenka (jos indekso `core.ordinal` neturi).
      const ord = core.ordinal.get(i);

      if (correct) {
        wrap.querySelectorAll(".choice").forEach((b) => { b.disabled = true; b.classList.remove("wrong"); });
        btn.classList.add("correct");
        fb.className = "task-feedback ok";
        fb.textContent = task.why ? `Teisingai! ${task.why}` : "Teisingai! Puiku, kad pabandei.";
        if (ord !== undefined) progress.markTask(mod.id, true, { index: ord, total: core.total });
      } else {
        btn.classList.add("wrong");
        btn.disabled = true;
        fb.className = "task-feedback try";
        fb.textContent = task.hint || "Ne visai. Pagalvok dar ir pabandyk kitą atsakymą — klysti yra dalis mokymosi.";
        if (ord !== undefined) progress.markTask(mod.id, false, { index: ord, total: core.total });
      }

      // Paspaustas variantas išsijungia, o naršyklė išjungtam mygtukui fokuso
      // nepalieka (LL-32). Todėl fokusas perkeliamas į grįžtamąjį ryšį, kuris
      // perskaitomas ir balsu — klaviatūra naudojantis vaikas nepasimeta.
      speak(fb.textContent, { rate: TASK_RATE });
      fb.focus({ preventScroll: true });
    });
  });
}

/* ------------------------------------------------------------------ */
/*  Statiniai puslapiai                                                */
/* ------------------------------------------------------------------ */
function viewAbout() {
  app.innerHTML = `
    <div class="crumbs"><a href="#/">Pradžia</a> / Apie</div>
    <h1>Apie Suprask!</h1>
    <div class="card stack">
      <p><strong>Suprask!</strong> — nemokama, atvira, interaktyvi vizualinio mokymosi platforma Lietuvos mokiniams nuo 1 iki 12 klasės. Jos tikslas paprastas: kad vaikas ne įsimintų taisyklę, o suprastų, kodėl ji veikia.</p>
      <p>Platforma remiasi oficialiomis Lietuvos bendrosiomis ugdymo programomis ir „Švietimo kelrodžio 2035“ (Švietimas #1) dešimties žingsnių kryptimi: mažiau temų, daugiau gylio; aiškūs mokymosi rezultatai; pagalba laiku; augimo mąstysena.</p>
      <p>Nereikia registracijos, nereikia el. pašto, nerenkami jokie duomenys. Pažanga saugoma tik tavo naršyklėje.</p>
      <p>Turinys platinamas pagal CC BY-SA 4.0, kodas — MIT licencija. Projektą kuria ir prižiūri atvira bendruomenė bei automatizuoti agentai, kurie nuolat tikrina, tyrinėja ir papildo medžiagą.</p>
      <p><strong>Apie balsą.</strong> Žodžius taria mašininis lietuviškas balsas, sugeneruotas iš Vilniaus universiteto LIEPA studijinio korpuso (balsas <em>lt_LT-reginute1</em>, autorius Robertas Tarasevičius, CC BY 4.0). Kirtis imamas iš 189 262 žodžių formų kirčio žodyno, o ne spėliojamas — lietuvių kalboje kirtis keičia žodžio reikšmę. Visi garso įrašai yra mašininiai, ne žmogaus balso įrašai.</p>
      <p class="strand-meta">Pradėta 2026 m. lapkritį. Pirmoji pilna klasė — 1-oji.</p>
    </div>`;
}

function viewMethod() {
  app.innerHTML = `
    <div class="crumbs"><a href="#/">Pradžia</a> / Metodika</div>
    <h1>Kaip kuriamas turinys</h1>
    <div class="card stack">
      <p>Kiekvienas modulis atsiranda pagal tą patį šešių žingsnių šabloną, pagrįstą mokymosi mokslų tyrimais:</p>
      <ol class="steps">
        <li><div><strong>Viena didelė idėja.</strong> Modulyje aiškinama viena sąvoka, ne penkios.</div></li>
        <li><div><strong>Konkretu prieš abstraktu.</strong> Pradedama nuo daikto, kurį galima paliesti ar pamatyti, tada pereinama prie simbolio.</div></li>
        <li><div><strong>Veiksmas, ne animacija.</strong> Vaikas pats keičia parametrus ir mato pasekmes — tai, ką daro, o ne tai, ką žiūri.</div></li>
        <li><div><strong>Momentinis, paaiškinantis grįžtamasis ryšys.</strong> Klaida ne baudžiama — ji parodo, ką verta apžiūrėti iš naujo.</div></li>
        <li><div><strong>Perkėlimas.</strong> Užduotys tikrina supratimą naujoje situacijoje, ne įsimintą formuluotę.</div></li>
        <li><div><strong>Įskaitymas.</strong> Vaikas pasakoja savais žodžiais — mokytojui tai geriausias supratimo rodiklis.</div></li>
      </ol>
      <p class="strand-meta">Išsamios gairės: <a href="https://github.com/One-Man-Company/suprask/blob/main/docs/SVIETIMAS-1-GAIRES.md">Švietimas #1 gairės</a> ir <a href="https://github.com/One-Man-Company/suprask/blob/main/docs/KURINIO-STANDARTAS.md">kurinio standartas</a>.</p>
    </div>`;
}

function viewTeacher() {
  app.innerHTML = `
    <div class="crumbs"><a href="#/">Pradžia</a> / Mokytojui ir tėvams</div>
    <h1>Mokytojui ir tėvams</h1>
    <div class="card stack">
      <p><strong>Kaip naudoti pamokoje.</strong> Vienas modulis — 8–12 minučių: 2 min. pokalbis prie paveikslo, 4–5 min. simuliacija poromis, 3 min. užduotys, 2 min. pasakojimas savais žodžiais.</p>
      <p><strong>Ko platforma nepadarys.</strong> Ji nepakeis mokytojo aiškinimo, nevertins rašto darbų ir nespres už vaiką. Ji skirta tam, kad sunkiausias dalykas — pirmas susidūrimas su sąvoka — būtų vaizdus ir saugus klysti.</p>
      <p><strong>Be ekrano.</strong> Kiekviename modulyje yra „Be ekrano“ užduotis ta pačia tema, kurią galima atlikti su daiktais klasėje ar namuose.</p>
      <p><strong>Duomenų nėra.</strong> Neregistruojama, nesekama, nerenkama. Pažymėjimai lieka vaiko naršyklėje.</p>
      <p><strong>Pritaikymas.</strong> Padidinkite teksto dydį naršyklės nustatymuose; visi mygtukai ≥ 48 px, veikia klaviatūra, yra garso įjungimo/išjungimo mygtukas.</p>
      <p class="strand-meta">Turinio autoriams: žr. <a href="https://github.com/One-Man-Company/suprask/blob/main/docs/KURINIO-STANDARTAS.md">kurinio standartą</a> — JSON schema, pedagoginė kontrolė, vertinimo kriterijai.</p>
    </div>`;
}

function notFound() {
  app.innerHTML = `
    <div class="crumbs"><a href="#/">Pradžia</a></div>
    <h1>Nerasta</h1>
    <p>Šis puslapis neegzistuoja arba dar nesukurtas.</p>
    <a class="btn" href="#/">Į pradžią</a>`;
}

/* ------------------------------------------------------------------ */
function heroArt() {
  return `<svg viewBox="0 0 240 240" role="presentation">
    <circle cx="120" cy="120" r="104" fill="none" stroke="#e7ddcd" stroke-width="3" stroke-dasharray="6 10"/>
    <circle cx="120" cy="120" r="78" fill="#ffc94d" opacity=".35"/>
    <g fill="none" stroke="#23201c" stroke-width="5" stroke-linecap="round">
      <path d="M60 150 L110 100 L150 130 L186 84"/>
    </g>
    <circle cx="60" cy="150" r="10" fill="#ff8a3d"/>
    <circle cx="110" cy="100" r="10" fill="#4fc3a1"/>
    <circle cx="150" cy="130" r="10" fill="#5aa9e6"/>
    <circle cx="186" cy="84" r="12" fill="#f2708a"/>
    <text x="120" y="205" text-anchor="middle" font-family="system-ui" font-size="15" font-weight="700" fill="#8b8175">bandai · klysti · supranti</text>
  </svg>`;
}

/* ------------------------------------------------------------------ */
speechLoad().then((m) => m.bindHeaderToggle(document.getElementById("sound-toggle"), document.getElementById("sound-icon")));

/* Jei naršyklė blokuoja garsą, pasakome tai žodžiais — o ne tyla. */
let soundHintShown = false;
window.addEventListener("suprask:sound-blocked", () => {
  if (soundHintShown) return;
  soundHintShown = true;
  const hint = document.createElement("div");
  hint.className = "sound-hint";
  hint.setAttribute("role", "status");
  hint.textContent = "Garsas neįsijungė. Paliesk ekraną dar kartą.";
  document.body.appendChild(hint);
  setTimeout(() => hint.classList.add("sound-hint--out"), 5000);
  setTimeout(() => hint.remove(), 5600);
});

/* ---------- apsauga nuo amžino „Kraunama…" ----------
 * Jei naršyklė blokuoja API (Brave Shields: localStorage, crypto) arba
 * scenarijus nulūžta, vaikas neturi matyti tuščio ekrano.
 */
function showFatal(message) {
  if (!app) return;
  app.innerHTML = `
    <div class="card" style="max-width:36rem;margin:2rem auto">
      <h1 style="font-size:1.4rem">Nepavyko įkelti</h1>
      <p>${esc(message)}</p>
      <p class="strand-meta">Pabandyk atnaujinti puslapį. Jei naudoji Brave su įjungtais skydais,
      leisk šiam puslapiui veikti (skydų ikona → „Shields down for this site").</p>
      <button class="btn" onclick="location.reload()">Atnaujinti</button>
    </div>`;
}

window.addEventListener("error", (e) => {
  if (app.querySelector(".loading")) showFatal("Įvyko scenarijaus klaida. " + (e.message || ""));
}, { once: true });

window.addEventListener("unhandledrejection", () => {
  if (app.querySelector(".loading")) showFatal("Įvyko klaida įkeliant turinį.");
}, { once: true });

setTimeout(() => {
  if (app.querySelector(".loading")) showFatal("Turinys neįsikėlė per 8 sekundes.");
}, 8000);

/* „Pereiti prie turinio“ — pirma klaviatūros vartotojo sustojimo vieta.
 *
 * Nuoroda ėjo į `#app`, o `#app` maršrutizatoriui yra maršrutas „app“:
 * paspaudus ją vaikas pamatydavo „Nerasta“ vietoj savo puslapio (matuota
 * Chromium @1440 ir @390: `hash=#app`, `h1=Nerasta`). Pirmoji puslapio
 * nuoroda negali sugriauti puslapio, tad fokusas perkeliamas tiesiogiai,
 * o adresas nekeičiamas — jis ir taip žymi tą patį puslapį.
 */
const skipLink = document.querySelector(".skip-link");
if (skipLink) {
  skipLink.addEventListener("click", (e) => {
    e.preventDefault();
    try { app.focus({ preventScroll: true }); } catch { app.focus(); }
    resetScroll();
  });
}

/* „Atgal“ ir „į priekį“: naršyklė atkuria slinktį, bet ji yra SENO puslapio
 * likutis (matuota: grįžus į 4045 px ilgio modulį dokumentas liko 3201 px
 * apačioje). Todėl ir šiame kelyje `route()` pradeda nuo viršaus. */
window.addEventListener("hashchange", route);
route();
