/**
 * Dailės simuliacijos (1 klasė).
 *
 * Modelis: kompozicija (didelė dėmė, maža dėmė, potėpis) įterpiama VIENĄ kartą,
 * o keičiasi tik didelės dėmės `fill`. Todėl vaikas pamato, kad pasikeitė
 * spalva, o ne piešinys — ir tai galima patikrinti, o ne tik perskaityti.
 *
 * Kodėl abstrakti dėmė, o ne peizažas: peizaže spalva turi antrą reikšmę
 * (metų laiką ar paros laiką) ir daiktas kviečia jį pavadinti („saulė negali
 * būti mėlyna“). Dėmė neturi pavadinimo, todėl klausimas lieka apie spalvą.
 *
 * Kodėl grįžimas į jau matytą spalvą yra būtinas: dviejų paveikslų palyginimas
 * neįrodo, kad formos liko tos pačios; grįžimas grąžina LYGIAI tą patį vaizdą.
 *
 * Geometrija (viewBox 328×250) fiksuota: keičiamas tik `fill` atributas, joks
 * `innerHTML` perpiešimas, joks `transform`. Skaitoma būsena (`aria-label`,
 * `aria-pressed`, užrašai) — ne vien spalva (prieinamumas, LL-24).
 */

import { art } from "./art.js";

const DARK = "#3a342b";

/* Fiksuota kompozicija 328×250 srityje. Skaičiai nekeičiami bėgant laikui. */
const BIG = { x: 26, y: 38, w: 168, h: 136 };
const SMALL = { x: 248, y: 40, w: 46, h: 42 };
const STROKE = { x: 170, y: 196, w: 146, h: 9 };

/* Atsarginės reikšmės — TIK jei modulio `sim.config` ko nors neturi. Kiekvienas
   vaikui rodomas ir tariamas sakinys turi ateiti iš config, kitaip pakeitus
   JSON'ą pasikeistų garso įrašas, o ekranas liktų senas (LL-42, LL-34). */
const DEFAULTS = {
  colors: [],
  start: "",
  warmth: {},
  guess: [],
  sentences: {},
};

const demeIrSpalvos = {
  mount({ stage, controls, api, config = {} }) {
    const COLORS = Array.isArray(config.colors) && config.colors.length ? config.colors : [];
    if (!COLORS.length) {
      stage.innerHTML = `<p class="strand-meta">Spalvos dar nesukonfigūruotos.</p>`;
      return () => {};
    }

    const byId = new Map(COLORS.map((c) => [c.id, c]));
    const SENT = config.sentences || {};
    const startColor = byId.get(config.start) || COLORS[0];

    /* SPĖJIMAS — TRYS mygtukai, o ne vienas „Sakau“.
       Iki šiol žingsnis „Kas pasikeis?“ prašė ATSAKYMO, bet neturėjo nei
       pasirinkimo, nei teksto lauko: vaikas turėjo pasakyti balsu, o modelis
       to net neįrašydavo — `answered` virsdavo `true` ir niekas su ja
       nebuvo lyginama (LL-11, LL-15). Dabar spėjimas yra pasirinkimas, o po
       palyginimo modelis į jį atsako iš `sim.config` (LL-22: atsakymas
       neperskaitomas iš užrašo). */
    const GUESS = Array.isArray(config.guess)
      ? config.guess.filter((g) => g && g.id && g.label)
      : [];

    /* KURIS SPĖJIMAS YRA TEISINGAS — iš `sim.config`, ne iš kodo.
       Iki šiol palyginimas buvo kietai įrašytas (`guess === "spalva"`), tad
       config galėjo pakeisti spėjimo variantus, o modelis tebelygintų su
       senu žodžiu. Dabar teisingą variantą įvardija pats modulis (`truth`),
       o jei jis nerastas tarp `guess[]` — tai config defektas, ne tyli
       klaida: rašoma į konsolę, o vartai (`0 konsolės klaidų`) jį pagaus. */
    const TRUTH = typeof config.truth === "string" ? config.truth.trim() : "";
    if (GUESS.length && !GUESS.some((g) => g.id === TRUTH)) {
      console.error(`deme-ir-spalvos: „sim.config.truth“ (${JSON.stringify(TRUTH)}) `
        + `nera tarp guess[] (${GUESS.map((g) => g.id).join(", ")}) — spėjimas liktų nepalygintas`);
    }

    let guess = "";            // vaiko pasirinkimas: "" | GUESS[].id
    let current = startColor.id;
    const seen = new Set([startColor.id]);
    let returned = false;      // ar vaikas grįžo į jau matytą spalvą
    let reported = false;
    let timer = 0;
    let said = "";

    stage.innerHTML = `
      <div style="display:grid;gap:.7rem;justify-items:center;width:100%;min-width:0">
        <svg id="deme-scene" viewBox="0 0 328 250" width="100%"
             style="display:block;max-width:328px;height:auto" role="img">
          <g id="deme-didele">${art.spot(BIG.x, BIG.y, BIG.w, BIG.h, startColor.hex, "apvali")}</g>
          <g id="deme-maza">${art.spot(SMALL.x, SMALL.y, SMALL.w, SMALL.h, DARK, "apvali")}</g>
          ${art.spot(STROKE.x, STROKE.y, STROKE.w, STROKE.h, DARK, "juosta")}
        </svg>

        <p style="display:flex;gap:1.2rem;align-items:center;justify-content:center;flex-wrap:wrap;margin:0;font-size:var(--fs-s);font-weight:800;color:var(--ink-soft)">
          <span style="display:inline-flex;align-items:center;gap:.45rem">
            <svg viewBox="0 0 62 26" width="62" height="26" aria-hidden="true" focusable="false">
              ${art.spot(2, 3, 32, 20, DARK, "apvali", 1.6)}
              ${art.spot(40, 5, 16, 14, DARK, "kampuota", 1.6)}
            </svg>
            <span>${SENT.forma || "Forma"}</span>
          </span>
          <span style="display:inline-flex;align-items:center;gap:.45rem">
            <span id="deme-swatch" aria-hidden="true"
                  style="display:inline-block;width:1.15rem;height:1.15rem;border-radius:5px;border:1px solid rgba(0,0,0,.3);background:${startColor.hex}"></span>
            <span>${SENT.spalva || "Spalva"}</span>
          </span>
        </p>
      </div>`;

    /* Spalvos etiketė buvo 11,5 px, o legenda — 12,8 px: 1 klasei per mažas
       (LL-06, matuota `check_view.py --sim-font-strict`). Dabar abi ima
       `var(--fs-s)` (15,2 px), o mygtukas lieka ≥ 48 px abiem ašimis. */
    controls.innerHTML = `
      <div role="group" aria-label="${SENT.guessGroup || "Spėk, kas pasikeis"}"
           id="deme-guess"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${GUESS.map((g) => `
          <button class="btn secondary" type="button" data-guess="${g.id}" aria-pressed="false"
            style="min-width:min(8.5rem,100%);min-height:48px;font-size:var(--fs-s);line-height:1.2">${g.label}</button>`).join("")}
      </div>
      <div role="group" aria-label="${SENT.dyes || "Dažai"}" id="deme-colors"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${COLORS.map((c) => `
          <button class="btn secondary" type="button" data-color="${c.id}"
            aria-label="${c.name}" aria-pressed="false" aria-disabled="true"
            style="display:grid;justify-items:center;align-content:center;gap:.2rem;
                   min-width:4.6rem;min-height:3.6rem;padding:.3rem .4rem;opacity:.55">
            <span aria-hidden="true" style="width:1.8rem;height:1.8rem;border-radius:50%;
                  background:${c.hex};border:2px solid rgba(0,0,0,.28)"></span>
            <span style="font-size:var(--fs-s);font-weight:800;overflow-wrap:anywhere">${c.name}</span>
          </button>`).join("")}
      </div>
      <button class="btn secondary" type="button" id="deme-reset"
        aria-label="${SENT.resetAria || "Pradėti iš naujo"}"
        style="min-width:6rem;min-height:48px;font-size:var(--fs-s)">${SENT.reset || "Iš naujo"}</button>`;

    const scene = stage.querySelector("#deme-scene");
    const bigPath = stage.querySelector("#deme-didele path");
    const swatch = stage.querySelector("#deme-swatch");
    const colorBtns = Array.from(controls.querySelectorAll("[data-color]"));
    const guessBtns = Array.from(controls.querySelectorAll("[data-guess]"));
    const resetBtn = controls.querySelector("#deme-reset");

    const lower = (c) => c.name.toLowerCase();

    /* Vienas šaltinis visiems kanalams — paveikslui, `aria-label`, readout ir
       balsui. Sakiniai imami iš config pagal TĄ PATĮ raktą, kuriuo groja
       balsas, kad ekranas ir balsas negalėtų išsiskirti (LL-42, LL-247). */
    function setSpot(id) {
      bigPath.setAttribute("fill", byId.get(id).hex);
      if (swatch) swatch.style.background = byId.get(id).hex;
    }

    function say(text) {
      if (!text || text === said) return;
      said = text;
      api.readout(text);
      api.speak(text, { rate: 0.95 });
    }

    function updateSceneLabel(id) {
      scene.setAttribute("aria-label",
        `Didelė dėmė ${lower(byId.get(id))}, maža dėmė ir linija tamsios. `
        + "Dėmės forma ir vieta nepakito.");
    }

    function updatePressed(id) {
      colorBtns.forEach((b) => {
        const on = b.dataset.color === id;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.style.borderColor = on ? "var(--ink)" : "var(--line)";
      });
    }

    /* Spalvos atrakinamos ir užrakinamos per `aria-disabled` + `opacity`, o NE
       per `hidden`. `.btn` turi autorinę `display`, kuri laimi prieš
       naršyklės `[hidden]` — todėl paslėptas mygtukas likdavo matomas ir
       paspaudžiamas (LL-32; tą pačią spąstą fiksuoja `muzika.js`). Čia
       atvirkštinė pusė tos pačios klaidos: užrakintas „Sakau“ po paspaudimo
       likdavo ekrane ir antrą kartą nustatydavo readout į pradžią. */
    function lockColors(locked) {
      colorBtns.forEach((b) => {
        if (locked) b.setAttribute("aria-disabled", "true");
        else b.removeAttribute("aria-disabled");
        b.style.opacity = locked ? ".55" : "1";
      });
    }

    const compared = () => seen.size >= 2 && returned;

    function clearTimer() {
      if (timer) {
        clearTimeout(timer);
        timer = 0;
      }
    }

    function chooseColor(id) {
      clearTimer();

      /* LL-04: užraktas paaiškinamas, o fokusas perkeliamas į tai, ko trūksta,
         ne paliekamas vaikui spėlioti, kodėl nieko neįvyko. */
      if (!guess) {
        api.note(SENT.needGuess || "Pirma spėk, tada rinkis spalvą.");
        guessBtns[0]?.focus();
        return;
      }

      if (id === current) {
        api.note(SENT.sameDye || "Ši spalva jau rodoma. Pasirink kitą.");
        return;
      }

      const c = byId.get(id);
      const wasSeen = seen.has(id);

      setSpot(id);
      updateSceneLabel(id);
      updatePressed(id);
      current = id;

      if (wasSeen) {
        returned = true;
        say(SENT[`vel-${id}`] || SENT.back || `${c.name} dėmė vėl. Paveikslas toks pat.`);
        api.note(SENT.backNote || "Forma nepakito nė vienu tašku.");
      } else {
        seen.add(id);
        say(SENT[id] || `${c.name} dėmė. Formos tos pačios.`);
        api.note(SENT.colorNote || "Pasikeitė tik užpildas.");
      }

      /* Spėjimas lyginamas TIK dabar ir TIK vieną kartą (LL-15, LL-17):
         palyginimas įmanomas tik tada, kai vaikas pamatė dvi spalvas toje
         pačioje formoje ir grįžo į pirmą. */
      if (compared() && !reported) {
        timer = setTimeout(() => {
          timer = 0;
          /* Lyginama su `sim.config.truth`, o ne su kietu žodžiu: config
             keičia spėjimo variantus, o modelis turi lyginti su tuo, kurį
             modulis paskelbė teisingu. Kiekviena šaka turi SAVO eilutę, ir
             neteisingoji įvardija vaiko pasirinkimą (LL-258, T2.3): kitaip
             vaikas, spėjęs „Formą“, išgirstų tą patį sakinį kaip teisingai
             atspėjęs. Jei eilutės trūksta, sakoma bendra, bet niekada
             netylima — tylus grįžtamasis ryšys yra ta pati klaida. */
          const right = guess === TRUTH;
          const line = right
            ? (SENT.verdictRight || "Taip. Pasikeitė spalva, o forma liko ta pati.")
            : (SENT.verdictWrong || "Tu spėjai kitaip. Forma liko ta pati, o spalva pasikeitė.");
          say(line);
          api.note(SENT.doneNote || "Ta pati forma, kita spalva — kitas įspūdis.");
          if (!reported) {
            reported = true;
            api.progress({ correct: true });
          }
        }, 900);
      }
    }

    function reset() {
      clearTimer();
      guess = "";
      returned = false;
      /* `reported` TURI būti išvalytas kartu su viskuo kitu: kitaip antras
         žaidimas po „Iš naujo“ baigiasi tyliai — spėjimas vėl palyginamas
         (`compared()`), bet sprendimo sakinys nebesakomas, nes vėliava liko
         nuo pirmo karto. Vaikas antrą kartą renkasi spalvas ir išgirsta tik
         „Vėl geltona. Paveikslas toks pat.“ (matuota: L9 zondas). */
      reported = false;
      current = startColor.id;
      seen.clear();
      seen.add(startColor.id);
      said = "";
      setSpot(current);
      updateSceneLabel(current);
      updatePressed(current);
      guessBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
      lockColors(true);
      say(SENT.start || "Kas pasikeis: forma ar spalva? Pirma spėk.");
      api.note(SENT.guessNote || "Pirma spėk, tada rinkis spalvą.");
      guessBtns[0]?.focus();
    }

    colorBtns.forEach((btn) => {
      btn.addEventListener("click", () => chooseColor(btn.dataset.color));
    });

    guessBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        guess = btn.dataset.guess;
        guessBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        lockColors(false);
        say(SENT.guessDone || "Spėjimas įrašytas. Dabar rinkis spalvą.");
        api.note(SENT.pickDye || "Spausk spalvą ir žiūrėk į dėmę.");
        colorBtns[0]?.focus();
      });
    });

    resetBtn.addEventListener("click", reset);

    /* Rodyklės juda TIK toje grupėje, kuri šiuo metu aktyvi. Kai spalvos
       užrakintos, fokusas lieka spėjime — kitaip rodyklė nieko nedarytų ir
       vaikas manytų, kad klaviatūra sugedo (LL-32 šeima). */
    controls.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const pool = guess ? colorBtns : guessBtns;
        const i = pool.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        const step = e.key === "ArrowRight" ? 1 : -1;
        pool[(i + step + pool.length) % pool.length].focus();
      } else if (e.key === "r" || e.key === "R") {
        reset();
      }
    });

    setSpot(current);
    updateSceneLabel(current);
    updatePressed(current);
    lockColors(true);
    guessBtns[0]?.focus();
    say(SENT.start || "Kas pasikeis: forma ar spalva? Pirma spėk.");
    api.note(SENT.guessNote || "Pirma spėk, tada rinkis spalvą.");

    return () => clearTimer();
  },
};

/* ------------------------------------------------------------------ */
/* Ta pati linija, trys priemonės                                       */
/*                                                                     */
/* Modelis: TRYS tie patys piešiniai (raidė o, akis, saga), tik juos     */
/* brėžia skirtinga priemonė. Linijos plotį nustato priemonė (`w`), o   */
/* vidaus dydis skaičiuojamas iš geometrijos: r − w/2. Todėl teiginys    */
/* „kreidelė užkloja sagos vidų“ yra ne tekstas, o ta pati SVG kreivė,    */
/* kurios stroke-width didesnis už skersmenį (LL-33, LL-25).            */
/*                                                                     */
/* Antras valdiklis — spaudimas. Jis keičia TIK `stroke-opacity`, t. y.  */
/* tamsumą, o `stroke-width` lieka toks pat. Klaidinga nuostata           */
/* „kuo stipriau spaudi, tuo storesnė linija“ tampa patikrinama, o ne    */
/* perskaitoma (LL-17: būsena rodoma dabar, ne praeityje).              */
/*                                                                     */
/* Kodėl trys skirtingo dydžio formos: tas pats plotis didelėje formoje  */
/* telpa, o mažoje — užkloja vidų. Vaikas pamato, kad storis priklauso   */
/* priemonei, o ar ji tinka — formos dydžiui.                            */
/* ------------------------------------------------------------------ */

const INK = "#3a342b";

const linijosStoris = {
  mount({ stage, controls, api, config }) {
    const OBJECTS = Array.isArray(config.objects) ? config.objects : [];
    const TOOLS = Array.isArray(config.tools) ? config.tools : [];
    if (!OBJECTS.length || !TOOLS.length) {
      stage.innerHTML = `<p class="strand-meta">Piešiniai dar nesukonfigūruoti.</p>`;
      return () => {};
    }

    const SENT = config.sentences || {};
    const NOTES = config.notes || {};

    let tool = TOOLS.find((t) => t.id === config.start) || TOOLS[0];
    let strong = true;
    let reported = false;
    let pressSwitched = false;
    let nudged = false;
    let lastNote = "";
    const used = new Set([tool.id]);

    stage.innerHTML = `
      <div style="display:grid;gap:.7rem;width:100%;min-width:0">
        <div role="group" aria-label="Trys piešiniai"
             style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem;align-items:end">
          ${OBJECTS.map((o, i) => `
            <figure style="margin:0;display:grid;justify-items:center;gap:.3rem;min-width:0">
              <svg data-fig="${i}" viewBox="0 0 96 96" width="100%" role="img"
                   aria-label="${o.label}"
                   style="display:block;width:100%;max-width:96px;height:auto">
                <g data-ring="${i}">${art.spot(48 - o.r, 48 - o.r, o.r * 2, o.r * 2, INK, "apvali", tool.w)}</g>
              </svg>
              <figcaption style="font-size:.95rem;font-weight:800;text-align:center;color:var(--ink-soft)">${o.label}</figcaption>
            </figure>`).join("")}
        </div>
      </div>`;

    controls.innerHTML = `
      <div role="group" aria-label="Piešimo priemonės"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${TOOLS.map((t) => `
          <button class="btn secondary" type="button" data-tool="${t.id}"
            aria-label="${t.name}: ${t.say}" aria-pressed="false"
            style="display:grid;justify-items:center;align-content:center;gap:.2rem;
                   min-width:4.6rem;padding:.35rem .5rem">
            <svg viewBox="0 0 46 40" width="46" height="40" aria-hidden="true"
                 style="display:block">${art.spot(4, (40 - t.w) / 2, 38, t.w, INK, "juosta")}</svg>
            <span style="font-size:.95rem;font-weight:800">${t.name}</span>
          </button>`).join("")}
      </div>
      <div role="group" aria-label="Spaudimas"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        <button class="btn secondary" type="button" data-press="weak"
          aria-label="Spausti silpnai" aria-pressed="false" style="min-width:6rem;font-size:.95rem">Silpnai</button>
        <button class="btn secondary" type="button" data-press="strong"
          aria-label="Spausti stipriai" aria-pressed="true" style="min-width:6rem;font-size:.95rem">Stipriai</button>
        <button class="btn secondary" type="button" id="lp-reset"
          aria-label="Pradėti iš naujo" style="min-width:6rem;font-size:.95rem">Iš naujo</button>
      </div>`;

    const figs = OBJECTS.map((_, i) => stage.querySelector(`[data-fig="${i}"]`));
    const rings = OBJECTS.map((_, i) => stage.querySelector(`[data-ring="${i}"] path`));
    const toolBtns = Array.from(controls.querySelectorAll("[data-tool]"));
    const pressBtns = Array.from(controls.querySelectorAll("[data-press]"));
    const resetBtn = controls.querySelector("#lp-reset");

    /* Vidaus spindulys — ta pati formule, iš kurios piešiama kreivė.
       Jei tekstas ir geometrija imtų skirtingus skaičius, sakinys galėtų
       teigti viena, o paveikslas rodyti kita (LL-03). */
    const holeOf = (o) => o.r - tool.w / 2;

    function stateWord(o) {
      const hole = holeOf(o);
      if (hole < 1) return "vidus užsipildė";
      if (hole < o.r * 0.6) return "vidus susiaurėjo";
      return "vidus matosi";
    }

    function render() {
      OBJECTS.forEach((o, i) => {
        const path = rings[i];
        if (path) {
          path.setAttribute("stroke-width", String(tool.w));
          path.setAttribute("stroke-opacity", strong ? "1" : "0.5");
        }
        const fig = figs[i];
        if (fig) fig.setAttribute("aria-label", `${o.label}, nupiešta ${tool.ins}: ${stateWord(o)}`);
      });

      toolBtns.forEach((b) => {
        const on = b.dataset.tool === tool.id;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.style.borderColor = on ? "var(--ink)" : "var(--line)";
      });
      pressBtns.forEach((b) => {
        const on = (b.dataset.press === "strong") === strong;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.style.borderColor = on ? "var(--ink)" : "var(--line)";
      });
    }

    function say(key) {
      const text = SENT[key] || "";
      if (text) api.speak(text, { rate: 0.95 });
      return text;
    }

    /* Vienas vartas pastebėjimui: `lastNote` laiko tai, ką vaikas dabar
       mato, kad vėlesnis sakinys galėtų jį PRIDĖTI, o ne pakeisti. */
    function setNote(text) {
      lastNote = String(text || "").replace(/\s+/g, " ").trim();
      api.note(lastNote);
    }

    function nudge() {
      if (pressSwitched || nudged || used.size < 2) return "";
      nudged = true;
      return SENT.pressHint ? ` ${SENT.pressHint}` : "";
    }

    /* Pažanga žymima tik įveikus ABU žingsnius: palyginti bent tris
       priemones IR tos pačios priemonės spaudimą. Vienas priemonės
       pasirinkimas nėra „baigta“ (LL-29).

       Išvada PRIDEDAMA prie pastebėjimo, o ne pakeičia jį: jei baigimo
       sakinys užrašytų „Sagos vidus liko siauras“, vaikas nebegalėtų
       perskaityti to, ką ką tik pamatė (LL-14, LL-33). */
    function checkDone() {
      if (reported || used.size < 3 || !pressSwitched) return;
      reported = true;
      api.readout(say("done"));
      setNote(`${lastNote} ${SENT.noteDone || ""}`);
      api.progress({ correct: true });
    }

    function chooseTool(id) {
      if (id === tool.id) {
        setNote(SENT.sameTool || "Ši priemonė jau rankoje.");
        return;
      }
      tool = TOOLS.find((t) => t.id === id) || tool;
      used.add(tool.id);
      render();
      api.readout(say(tool.id));
      setNote((NOTES[tool.id] || "") + nudge());
      checkDone();
    }

    function choosePress(value) {
      const wantStrong = value === "strong";
      if (wantStrong === strong) {
        setNote(SENT.samePress || "Spaudimas toks pat. Rink kitą.");
        return;
      }
      strong = wantStrong;
      pressSwitched = true;
      render();
      api.readout(say(strong ? "stipriai" : "silpnai"));
      setNote(SENT[strong ? "noteStrong" : "noteWeak"] || "");
      checkDone();
    }

    function reset() {
      tool = TOOLS.find((t) => t.id === config.start) || TOOLS[0];
      strong = true;
      render();
      api.readout(SENT.start || "Rink priemonę ir žiūrėk.");
      setNote(NOTES[tool.id] || "");
    }

    toolBtns.forEach((b) => b.addEventListener("click", () => chooseTool(b.dataset.tool)));
    pressBtns.forEach((b) => b.addEventListener("click", () => choosePress(b.dataset.press)));
    if (resetBtn) resetBtn.addEventListener("click", reset);

    controls.addEventListener("keydown", (e) => {
      const active = document.activeElement;
      const inTools = toolBtns.indexOf(active);
      const inPress = pressBtns.indexOf(active);
      if (inTools >= 0 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        const step = e.key === "ArrowRight" ? 1 : -1;
        toolBtns[(inTools + step + toolBtns.length) % toolBtns.length].focus();
      } else if (inPress >= 0 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        pressBtns[(inPress + 1) % pressBtns.length].focus();
      } else if (e.key === "r" || e.key === "R") {
        reset();
      }
    });

    render();
    api.readout(SENT.start || "Rink priemonę ir žiūrėk.");
    setNote(NOTES[tool.id] || "");

    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* Raidė iš dalių                                                       */
/*                                                                     */
/* Modelis: raidę sudaro DALYS, o ne potėpių visuma. Kiekviena dalis    */
/* turi savo vietą lentoje, o raidės tapatybę nustato dalių rinkinys:   */
/* lazdelė — I, lazdelė ir kilpa — P, visos trys — R. Todėl klausimas    */
/* „kuo P skiriasi nuo R“ turi atsakymą, į kurį galima parodyti pirštu.  */
/*                                                                     */
/* Antra ašis — puošyba (taškeliai, spiralė). Ji piešiama ATSKIRAME     */
/* sluoksnyje, o skaitytojo kortelė skaičiuojama tik iš dalių. Todėl     */
/* klaidinga nuostata „papuošta raidė yra kita raidė“ tampa             */
/* patikrinama: paveikslas keičiasi, kortelė — ne.                      */
/*                                                                     */
/* Geometrija fiksuota (viewBox 260×250), kiekviena dalis — savas       */
/* `<g>`; įjungimas tik rodo/slepia tą patį kelią, nieko neperpiešia.    */
/* Skaitoma būsena (kortelės tekstas, `aria-label`, `aria-pressed`) —    */
/* ne vien spalva ar padėtis (prieinamumas, LL-24).                    */
/*                                                                     */
/* Kodėl trys raidės, o ne dvi: pora P/R skiriasi VIENA dalimi, o I     */
/* parodo, kad paprasčiausia dalis jau yra raidė. Kitos kombinacijos    */
/* sąžiningai skaitomos „dar ne raidė“ (LL-28: modelis turi ir          */
/* prieštaraujančių pavyzdžių).                                         */
/* ------------------------------------------------------------------ */

const LR_INK = "#3a342b";
const LR_DECO = "#d9534f";
const LR_STEM_D = "M96 36 V206";
const LR_BOWL_D = "M96 44 C196 44 214 122 96 122";
const LR_LEG_D = "M168 108 L206 206";
/* Taškeliai ir spiralė telpa į kilpos vidų ir į laisvą kairę pusę —
   nė vienas jų neliečia lazdelės, kilpos ar kojelės brėžinio (LL-24). */
const LR_DOTS = [[124, 66], [146, 70], [134, 96], [62, 120], [64, 152]];

function spiralPath(cx, cy, rMax, turns) {
  const steps = 44;
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const r = 1.5 + t * (rMax - 1.5);
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts[0]}${pts.slice(1).map((p) => ` L${p}`).join("")}`;
}

const raideIsDaliu = {
  mount({ stage, controls, api, config }) {
    const PARTS = Array.isArray(config.parts) ? config.parts : [];
    const DECOS = Array.isArray(config.decorations) ? config.decorations : [];
    if (PARTS.length < 3 || DECOS.length < 2) {
      stage.innerHTML = `<p class="strand-meta">Raidės dalių dar nesukonfigūruota.</p>`;
      return () => {};
    }

    const SENT = config.sentences || {};
    const NOTES = config.notes || {};

    /* Raidė skaičiuojama TIK iš dalių. Puošyba į šią lentelę nepatenka —
       todėl „kortelė nepasikeitė“ yra modelio savybė, ne teksto pažadas. */
    const LETTERS = { lazdele: "I", "lazdele-kilpa": "P", visos: "R" };

    const on = new Set(config.start ? [config.start] : []);
    /* „Be puošybos“ atpažįstama iš ID, o ne iš pirmos pozicijos: jei turinys
       perdėliotų puošybos mygtukus, pažanga tylėtų, nes be puošybos raidė
       būtų skaičiuojama kaip papuošta (LL-38). */
    const NO_DECO = DECOS.some((d) => d.id === "be") ? "be" : DECOS[0].id;
    let deco = NO_DECO;
    let partToggles = 0;
    let reported = false;
    let compareAsked = false;

    const seen = new Set();
    const withDeco = new Set();
    const withoutDeco = new Set();

    function stateId() {
      const s = on.has("lazdele");
      const b = on.has("kilpa");
      const k = on.has("kojele");
      if (s && b && k) return "visos";
      if (s && b) return "lazdele-kilpa";
      if (s && k) return "lazdele-kojele";
      if (b && k) return "kilpa-kojele";
      if (s) return "lazdele";
      if (b) return "kilpa";
      if (k) return "kojele";
      return "tuscia";
    }

    const letterNow = () => LETTERS[stateId()] || "";

    function partsWord() {
      const list = PARTS.filter((p) => on.has(p.id)).map((p) => String(p.name || p.id).toLowerCase());
      return list.length ? list.join(", ") : "nieko";
    }

    function boardLabel() {
      const letter = letterNow();
      return letter
        ? `Raidė ${letter}. Dalys: ${partsWord()}.`
        : `Dar ne raidė. Dalys: ${partsWord()}.`;
    }

    const partIcon = (id) => {
      if (id === "lazdele") return art.stroke("M30 6 V42", 6, LR_INK);
      if (id === "kilpa") return art.stroke("M18 10 C48 10 52 34 18 34", 6, LR_INK);
      return art.stroke("M18 12 L42 42", 6, LR_INK);
    };

    stage.innerHTML = `
      <div style="display:grid;gap:.55rem;justify-items:center;width:100%;min-width:0">
        <svg id="lr-board" viewBox="0 0 260 250" width="100%" role="img"
             aria-label="${boardLabel()}"
             style="display:block;max-width:250px;height:auto">
          <g id="lr-leg">${art.stroke(LR_LEG_D, 16, LR_INK)}</g>
          <g id="lr-bowl">${art.stroke(LR_BOWL_D, 16, LR_INK)}</g>
          <g id="lr-stem">${art.stroke(LR_STEM_D, 16, LR_INK)}</g>
          <g id="lr-taskai">${LR_DOTS.map(([x, y]) => art.spot(x - 4.5, y - 4.5, 9, 9, LR_DECO, "apvali")).join("")}</g>
          <g id="lr-spirale">${art.stroke(spiralPath(135, 82, 16, 2.6), 3.4, LR_DECO)}</g>
        </svg>

        <div id="lr-card" role="img" aria-label="Lenta tuščia."
             style="display:grid;justify-items:center;gap:.1rem;padding:.35rem 1.1rem;
                    border:2px solid var(--line);border-radius:14px;background:#fdfbf3;min-width:8rem">
          <span id="lr-glyph" aria-hidden="true"
                style="font-size:2.5rem;line-height:1.05;font-weight:800;color:${LR_INK}">—</span>
          <span id="lr-word" style="font-size:.95rem;font-weight:800;color:var(--ink-soft);text-align:center">lenta tuščia</span>
        </div>
      </div>`;

    controls.innerHTML = `
      <div role="group" aria-label="Raidės dalys"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${PARTS.map((p) => `
          <button class="btn secondary" type="button" data-part="${p.id}" aria-pressed="false"
            aria-label="${p.name}: ${p.say || "raidės dalis"}"
            style="display:grid;justify-items:center;align-content:center;gap:.15rem;
                   min-width:4.6rem;min-height:3rem;padding:.3rem .45rem">
            <svg viewBox="0 0 60 48" width="34" height="26" aria-hidden="true"
                 style="display:block">${partIcon(p.id)}</svg>
            <span style="font-size:.95rem;font-weight:800">${p.name}</span>
          </button>`).join("")}
      </div>
      <div role="group" aria-label="Puošyba"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${DECOS.map((d) => `
          <button class="btn secondary" type="button" data-deco="${d.id}" aria-pressed="false"
            aria-label="Puošyba: ${d.name}"
            style="min-width:5.6rem;min-height:3rem;font-size:.95rem;font-weight:800">${d.name}</button>`).join("")}
      </div>
      <button class="btn secondary" type="button" id="lr-reset"
        aria-label="Pradėti iš naujo" style="min-width:6rem;font-size:.95rem">Iš naujo</button>`;

    const board = stage.querySelector("#lr-board");
    const card = stage.querySelector("#lr-card");
    const glyph = stage.querySelector("#lr-glyph");
    const word = stage.querySelector("#lr-word");
    const groups = {
      lazdele: stage.querySelector("#lr-stem"),
      kilpa: stage.querySelector("#lr-bowl"),
      kojele: stage.querySelector("#lr-leg"),
    };
    const dots = stage.querySelector("#lr-taskai");
    const spiral = stage.querySelector("#lr-spirale");
    const partBtns = Array.from(controls.querySelectorAll("[data-part]"));
    const decoBtns = Array.from(controls.querySelectorAll("[data-deco]"));
    const resetBtn = controls.querySelector("#lr-reset");

    function render() {
      const letter = letterNow();
      const st = stateId();

      Object.entries(groups).forEach(([id, g]) => {
        if (g) g.style.display = on.has(id) ? "" : "none";
      });
      if (dots) dots.style.display = deco === "taskai" ? "" : "none";
      if (spiral) spiral.style.display = deco === "spirale" ? "" : "none";

      if (glyph) glyph.textContent = letter || "—";
      if (word) {
        word.textContent = letter
          ? `raidė ${letter}`
          : (st === "tuscia" ? "lenta tuščia" : "dar ne raidė");
      }
      if (card) {
        card.setAttribute(
          "aria-label",
          letter ? `Skaitoma raidė ${letter}.` : (st === "tuscia" ? "Lenta tuščia." : "Dar ne raidė.")
        );
      }
      if (board) board.setAttribute("aria-label", boardLabel());

      partBtns.forEach((b) => {
        const isOn = on.has(b.dataset.part);
        b.setAttribute("aria-pressed", isOn ? "true" : "false");
        b.style.borderColor = isOn ? "var(--ink)" : "var(--line)";
      });
      decoBtns.forEach((b) => {
        const isOn = b.dataset.deco === deco;
        b.setAttribute("aria-pressed", isOn ? "true" : "false");
        b.style.borderColor = isOn ? "var(--ink)" : "var(--line)";
      });
    }

    function noteSeen() {
      const letter = letterNow();
      if (!letter) return;
      seen.add(letter);
      if (deco === NO_DECO) withoutDeco.add(letter);
      else withDeco.add(letter);
    }

    const compared = () => [...withDeco].some((l) => withoutDeco.has(l));

    /* Pažanga: dvi raidės iš skirtingų dalių rinkinių IR ta pati raidė
       matyta ir papuošta, ir be puošybos. Vienas žingsnis nėra „baigta“
       (LL-29). Išvada PRIDEDAMA prie pastebėjimo, o ne pakeičia jį: kitaip
       didysis sakinys užgožtų tai, ką vaikas ką tik pamatė (LL-33), o
       didelis ekrano tekstas nustotų rodęs dabartinę būseną (LL-17). */
    function finish(baseNote) {
      let text = String(baseNote || "").trim();
      if (!reported && seen.size >= 2 && compared()) {
        reported = true;
        text = `${text} ${SENT.done || "Dalys keičia raidę. Puošyba nekeičia."}`.trim();
        api.progress({ correct: true });
      }
      if (text) api.note(text);
    }

    function togglePart(id) {
      const part = PARTS.find((p) => p.id === id);
      if (!part) return;
      if (on.has(id)) on.delete(id); else on.add(id);
      partToggles += 1;
      noteSeen();
      const st = stateId();
      const letter = LETTERS[st] || "";
      render();
      api.readout(SENT[st] || "");
      api.speak(SENT[st] || part.name || "");
      let note = NOTES[st] || "";
      if (!reported && !letter && partToggles >= 2 && SENT["hint-dalis"]) {
        note = `${note} ${SENT["hint-dalis"]}`.trim();
      }
      if (!reported && seen.size >= 2 && !compared() && !compareAsked && SENT["hint-palygink"]) {
        compareAsked = true;
        note = `${note} ${SENT["hint-palygink"]}`.trim();
      }
      finish(note);
    }

    function chooseDeco(id) {
      if (id === deco) {
        api.note(SENT.sameDeco || "Ši puošyba jau įjungta.");
        return;
      }
      deco = id;
      noteSeen();
      render();
      const letter = letterNow();
      const key = letter ? id : `${id}-ne`;
      api.readout(SENT[key] || SENT[id] || "");
      api.speak(SENT[key] || SENT[id] || "");
      let note = NOTES[letter ? "deco-letter" : "deco-none"] || "";
      if (!letter && SENT["hint-puosyba"]) note = `${note} ${SENT["hint-puosyba"]}`.trim();
      finish(note);
    }

    function reset() {
      on.clear();
      if (config.start) on.add(config.start);
      deco = NO_DECO;
      partToggles = 0;
      /* „Iš naujo“ atstato VISĄ ciklą, ne tik mygtukus: kitaip antras
         ciklas nebesulauktų nei palyginimo užuominos (`compareAsked`),
         nei išvados sakinio (`reported`), nors vaikas matytų tą patį
         (LL-17, LL-280). Rinkiniai grįžta į pradinę būseną kaip `mount`. */
      seen.clear();
      withDeco.clear();
      withoutDeco.clear();
      compareAsked = false;
      reported = false;
      noteSeen();
      render();
      api.readout(SENT.start || "Sudėk raidę iš dalių.");
      api.note(NOTES.tuscia || "");
    }

    partBtns.forEach((b) => b.addEventListener("click", () => togglePart(b.dataset.part)));
    decoBtns.forEach((b) => b.addEventListener("click", () => chooseDeco(b.dataset.deco)));
    if (resetBtn) resetBtn.addEventListener("click", reset);

    controls.addEventListener("keydown", (e) => {
      const active = document.activeElement;
      const inParts = partBtns.indexOf(active);
      const inDeco = decoBtns.indexOf(active);
      if (inParts >= 0 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        const step = e.key === "ArrowRight" ? 1 : -1;
        partBtns[(inParts + step + partBtns.length) % partBtns.length].focus();
      } else if (inDeco >= 0 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        const step = e.key === "ArrowRight" ? 1 : -1;
        decoBtns[(inDeco + step + decoBtns.length) % decoBtns.length].focus();
      } else if (e.key === "r" || e.key === "R") {
        reset();
      }
    });

    noteSeen();
    render();
    api.readout(SENT.start || "Sudėk raidę iš dalių.");
    api.note(NOTES.tuscia || "");

    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* Ta pati dėmė, trys lapai                                             */
/*                                                                     */
/* Modelis: VIENA dėmė (4 × 3 langeliai tame pačiame lape) nekeičiama nė */
/* karto. Keičiasi tik tai, kas ją liečia: niekas (4 matomos pusės),     */
/* juostos viršuje ir apačioje (2), lopai prie trijų pusių (1).          */
/*                                                                     */
/* Kodėl skaičiuojamos pusės, o ne „atspalvis“: simultaninio kontrasto   */
/* jautrumas su amžiumi DIDĖJA (Rosetti ir kt., 2025), tad 6–7 metų      */
/* vaikas efekto gali nemanyti matyti — modelis jam meluotų. Pusių       */
/* skaičius yra fizinis faktas: jį vaikas suskaičiuoja pirštais.          */
/*                                                                     */
/* Kodėl lopas NIEKADA nedengia dėmės langelio: dėmė ir fonas yra TAS     */
/* PATS dažų sluoksnis ant lapo. Lopas dedamas ŠALIA ir susilieja tik su  */
/* bendra riba (LL-27, LL-33). Komponentas tai tikrina pats: jei config  */
/* langelis kristų ant dėmės, modelis sustoja ir pasako „broken“.        */
/*                                                                     */
/* Matomos pusės NESURĄŠytos config'e — išvedamos iš `grounds[].same`,    */
/* nes sakinys ir paveikslas turi imti tuos pačius skaičius (LL-21).      */
/* Config'e esantis `sides` tėra sutarties patikra: jeigu jis nesutampa   */
/* su išvestu skaičiumi, tai defektas, o ne tekstas.                     */
/* ------------------------------------------------------------------ */

/* Sakinio raktai — tikslūs, o ne surinkti iš dalių: kiekvieną jų turi
   rasti ir `scripts/generate_audio.py`, ir `validate_content.py` (LL-42).
   `SHOWN_*` įvardija, kas ekrane pasikeitė, ir pusių skaičiaus NESAKO —
   jį vaikas turi suskaičiuoti pats (LL-22, P2 veiksmas prieš paaiškinimą).
   `NOTE_*` paaiškina mechanizmą ir sakomas tik PO vaiko skaičiaus. */
const SHOWN_KEY = { sviesus: "shownSviesus", juostos: "shownJuostos", lopai: "shownLopai" };
const NOTE_KEY = { sviesus: "noteSviesus", juostos: "noteJuostos", lopai: "noteLopai" };

const DF_SIDES = ["virsus", "apacia", "kaire", "desine"];
const DF_SIDE_LT = { virsus: "viršus", apacia: "apačia", kaire: "kairė", desine: "dešinė" };

const demeIrFonas = {
  mount({ stage, controls, api, config }) {
    const SENT = config.sentences || {};
    const L = config.labels || {};
    const GROUNDS = Array.isArray(config.grounds) ? config.grounds : [];
    const SHEET = config.sheet || {};
    const SC = config.spotCells || {};
    const SPOT = config.spot || {};

    const line = (key) => (typeof SENT[key] === "string" ? SENT[key] : "");
    const lab = (key, fallback) => {
      const v = typeof L[key] === "string" ? L[key].trim() : "";
      return v || fallback || "";
    };
    const say = (key) => { const t = line(key); if (t) api.speak(t, { rate: 0.95 }); return t; };

    /* --- langeliai už dėmės pusės (ta pati taisyklė kaip zonde) ---- */
    const outside = (side) => {
      const { col, row, cols, rows } = SC;
      if (side === "virsus") return Array.from({ length: cols }, (_, i) => [col + i, row - 1]);
      if (side === "apacia") return Array.from({ length: cols }, (_, i) => [col + i, row + rows]);
      if (side === "kaire") return Array.from({ length: rows }, (_, i) => [col - 1, row + i]);
      return Array.from({ length: rows }, (_, i) => [col + cols, row + i]);
    };

    const visibleSides = (g) => {
      const same = new Set((g.same || []).map(([c, r]) => `${c},${r}`));
      return DF_SIDES.filter((s) => !outside(s).every(([c, r]) => same.has(`${c},${r}`)));
    };

    /* --- duomenų vientisumas -------------------------------------- */
    function integrity() {
      if (!GROUNDS.length) return "nėra nė vieno lapo";
      if (typeof SPOT.hex !== "string" || typeof config.paper !== "string") return "trūksta spalvų";
      if (!(SHEET.cols > 0 && SHEET.rows > 0 && SHEET.cell > 0)) return "neteisinga lapo geometrija";
      if (!(SC.cols > 0 && SC.rows > 0)) return "neteisinga dėmės geometrija";
      if (SC.col < 1 || SC.row < 1 || SC.col + SC.cols > SHEET.cols - 1 || SC.row + SC.rows > SHEET.rows - 1) {
        return "dėmė turi likti bent vieno langelio atstumu nuo lapo krašto";
      }
      for (const g of GROUNDS) {
        if (!g || !g.id || !line(g.id)) return `lapui „${g && g.id}“ trūksta sakinio`;
        const same = g.same || [];
        for (const [c, r] of same) {
          if (!(c >= 0 && c < SHEET.cols && r >= 0 && r < SHEET.rows)) return `${g.id}: langelis už lapo`;
          /* Fonas dedamas ŠALIA — jei langelis uždengtų dėmę, modelis
             mokytų, kad „fonas padedamas ant piešinio“. */
          if (c >= SC.col && c < SC.col + SC.cols && r >= SC.row && r < SC.row + SC.rows) {
            return `${g.id}: langelis (${c}, ${r}) dengia pačią dėmę`;
          }
        }
        for (const side of DF_SIDES) {
          const hits = outside(side).map(([c, r]) => same.some(([a, b]) => a === c && b === r));
          if (hits.some(Boolean) && !hits.every(Boolean)) {
            return `${g.id}: ${DF_SIDE_LT[side]} pusė dengiama dalinai — vaikas nesuskaičiuotų pusių`;
          }
        }
        const derived = visibleSides(g).length;
        if (g.sides !== derived) {
          return `${g.id}: config skelbia ${g.sides} pusių, o geometrija duoda ${derived}`;
        }
      }
      return "";
    }

    const problem = integrity();
    if (problem) {
      console.error(`deme-ir-fonas: ${problem}`);
      stage.innerHTML = `<p class="sim-note" style="margin:0">${line("broken")}</p>`;
      controls.innerHTML = "";
      api.readout(line("broken"));
      return () => {};
    }

    const byId = new Map(GROUNDS.map((g) => [g.id, g]));
    const actual = new Map(GROUNDS.map((g) => [g.id, visibleSides(g).length]));
    const start = byId.has(config.start) ? config.start : GROUNDS[0].id;

    const state = { guess: null, sheet: start, seen: new Set(), marks: new Map(), reported: false, dashed: false };

    const VB_W = 328;
    const VB_H = SHEET.y * 2 + SHEET.rows * SHEET.cell;

    stage.innerHTML = `
      <div style="display:grid;gap:.55rem;justify-items:center;width:100%;min-width:0">
        <svg id="df-scene" viewBox="0 0 ${VB_W} ${VB_H}" width="100%" role="img" aria-label=""
             style="display:block;max-width:${VB_W}px;height:auto"></svg>
        <div id="df-marks" role="list" aria-label="${lab("marks", "Lapų žymos")}"
             style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%;min-height:0"></div>
      </div>`;

    controls.innerHTML = `
      <div role="group" id="df-guess" aria-label="Pirma spėk"
           style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.4rem;width:100%">
        ${["1", "2", "3", "4"].map((n, i) => `
          <button class="btn secondary" type="button" data-count="${i + 1}"
            aria-label="Spėju ${n} pusių" aria-pressed="false"
            style="min-height:48px;min-width:0;font-size:var(--fs-m);font-weight:800">${n}</button>`).join("")}
      </div>
      <div role="group" aria-label="${lab("ground", "Lapas")}"
           style="display:flex;gap:.45rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${GROUNDS.map((g) => `
          <button class="btn secondary" type="button" data-sheet="${g.id}"
            aria-label="Lapas ${g.name}. Pirma pasakyk skaičių." aria-pressed="false"
            style="flex:1 1 6.2rem;min-height:48px;font-size:var(--fs-s);font-weight:800">${g.name}</button>`).join("")}
      </div>
      <div style="display:flex;gap:.45rem;justify-content:center;flex-wrap:wrap;width:100%">
        <button class="btn secondary" type="button" id="df-edge" aria-pressed="false"
          style="flex:1 1 8rem;min-height:48px;font-size:var(--fs-s)">${lab("edge", "Parodyk kraštą")}</button>
        <button class="btn ghost" type="button" id="df-reset"
          style="flex:1 1 6rem;min-height:48px;font-size:var(--fs-s)">${lab("reset", "Iš naujo")}</button>
      </div>`;

    const scene = stage.querySelector("#df-scene");
    const marksEl = stage.querySelector("#df-marks");
    const guessEl = controls.querySelector("#df-guess");
    const countBtns = Array.from(controls.querySelectorAll("[data-count]"));
    const sheetBtns = Array.from(controls.querySelectorAll("[data-sheet]"));
    const edgeBtn = controls.querySelector("#df-edge");
    const resetBtn = controls.querySelector("#df-reset");

    function paintScene() {
      const g = byId.get(state.sheet);
      scene.innerHTML = art.sheetGrid({
        x: SHEET.x, y: SHEET.y, cell: SHEET.cell,
        cols: SHEET.cols, rows: SHEET.rows,
        paper: config.paper, ink: config.outline,
        spot: SPOT.hex, spotCells: SC, sameCells: g.same || [], dashed: state.dashed,
      });
      /* `aria-label` NESAKO pusių skaičiaus: ekrano skaitytuvas persakytų
         tą patį, ką vaikas turi suskaičiuoti (LL-213). Jis įvardija tik
         lapą ir dėmės vietą. */
      scene.setAttribute("aria-label", `Lapas ${g.name}. Dėmė lapo viduryje.`);
    }

    /* Žyma: 3 × 3 langeliai, kurių keturi kraštiniai reiškia keturias
       dėmės puses (matoma — nudažyta, paslėpta — tuščia). Skaičius rašomas
       ir žodžiu, tad spalva nėra vienintelis informacijos nešėjas (T5.5). */
    function paintMarks() {
      const list = GROUNDS.filter((g) => state.marks.has(g.id));
      marksEl.hidden = list.length === 0;
      marksEl.innerHTML = list.map((g) => {
        const mine = state.marks.get(g.id);
        const vis = new Set(visibleSides(g));
        const cells = ["1,0", "0,1", "2,1", "1,2"].map((pos) => {
          const side = { "1,0": "virsus", "0,1": "kaire", "2,1": "desine", "1,2": "apacia" }[pos];
          const on = vis.has(side);
          const [x, y] = pos.split(",").map(Number);
          return `<span aria-hidden="true" style="grid-column:${x + 1};grid-row:${y + 1};width:1rem;height:1rem;`
            + `border-radius:3px;box-sizing:border-box;border:1.5px solid ${on ? SPOT.hex : "var(--line)"};`
            + `background:${on ? SPOT.hex : "transparent"}"></span>`;
        }).join("");
        return `
          <div role="listitem" style="display:grid;justify-items:center;gap:.15rem;min-width:5rem">
            <span style="font-size:var(--fs-s);font-weight:800;line-height:1.15">${g.name}</span>
            <span style="display:grid;grid-template-columns:repeat(3,1rem);gap:2px" aria-hidden="true">${cells}</span>
            <span style="font-size:var(--fs-s);font-weight:800;color:var(--ink-soft)">${mine}</span>
          </div>`;
      }).join("");
      if (list.length) {
        marksEl.setAttribute(
          "aria-label",
          `${lab("marks", "Lapų žymos")}: ${list.map((g) => `${g.name} — ${state.marks.get(g.id)}`).join(", ")}`
        );
      }
    }

    function paintControls() {
      countBtns.forEach((b) => {
        const n = Number(b.dataset.count);
        const on = state.marks.get(state.sheet) === n && n > 0;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
        b.style.opacity = state.guess === null ? "1" : "0.95";
      });
      guessEl.setAttribute("aria-label", state.guess === null
        ? lab("guessTitle", "Pirma pasakyk, kiek pusių matysi")
        : lab("countTitle", "Kiek pusių matai?"));
      sheetBtns.forEach((b) => {
        /* Lapas NĖRA `disabled` ir NĖRA `aria-disabled`: jis paspaudžiamas,
           o modelis paaiškina, ko dar trūksta (LL-04). Užrašas sako tą
           patį, ką pasakytų atsakymas, tad būsena aiški ir be spalvos. */
        const g = byId.get(b.dataset.sheet);
        const on = b.dataset.sheet === state.sheet;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
        b.setAttribute(
          "aria-label",
          state.guess === null
            ? `Lapas ${g.name}. Pirma pasakyk skaičių.`
            : `Lapas ${g.name}${on ? ", rodomas" : ""}`
        );
        b.style.opacity = state.guess === null && !on ? "0.7" : "1";
      });
      edgeBtn.setAttribute("aria-pressed", String(state.dashed));
    }

    const paint = () => { paintScene(); paintMarks(); paintControls(); };

    const allCounted = () => GROUNDS.every((g) => state.marks.get(g.id) === actual.get(g.id));

    function chooseSheet(id) {
      if (state.guess === null) {
        /* Ne „negalima“, o ką daryti toliau (LL-04, LL-15): vaikas turi
           žinoti, kad pirma spėjama, ir kur spaudžiama. */
        api.readout(line("locked"));
        api.note(line("locked"));
        say("locked");
        countBtns[0].focus();
        return;
      }
      if (id === state.sheet) {
        api.note(line("sameSheet"));
        return;
      }
      state.sheet = id;
      state.dashed = false;
      state.seen.add(id);
      paint();
      /* Sakinys įvardija TIK tai, kas pasikeitė ekrane, o pusių skaičiaus
         nesako: jį vaikas turi suskaičiuoti pats (LL-22). */
      api.readout(say(SHOWN_KEY[id] || ""));
      api.note(line("countPrompt"));
    }

    /* Vienas spaudimas — vienas skaičius. PIRMAS skaičius yra ir spėjimas
       (jis palyginamas su tuo, kas iškart matoma), o ne atskiras žingsnis:
       6–7 metų vaikui du kartus spausti tą patį skaičių tame pačiame lape
       būtų ta pati užduotis du kartus. Spėjimas lieka šalia rezultato —
       žymoje matosi vaiko skaičius, o greta jo — tikros pusės (LL-15). */
    function recordCount(n) {
      state.marks.set(state.sheet, n);
      state.seen.add(state.sheet);
      paint();
      const truth = actual.get(state.sheet);

      if (state.guess === null) {
        state.guess = n;
        api.readout(line(n === truth ? "cmpYes" : "cmpNo"));
        api.note(line(n === truth ? "cmpYesNote" : "cmpNoNote"));
        say(n === truth ? "cmpYes" : "cmpNo");
        sheetBtns[0].focus();
        return;
      }

      const fact = line(state.sheet);
      if (n === truth) {
        api.readout(fact);
        api.note(line("countOk"));
        say(state.sheet);
      } else {
        /* Klaida nebaudžiama, bet IR nepaliekama be tiesos: sakinys iškart
           pasako, kiek pusių iš tikrųjų matosi, todėl vaiko skaičių galima
           palyginti tame pačiame kadre (T2.3, T5.1). */
        api.readout(`${line("countNo")} ${fact}`.trim());
        api.note(line(NOTE_KEY[state.sheet] || ""));
        say(NOTE_KEY[state.sheet] || "");
      }
      /* Baigimo sakinys PRIDEDAMAS prie rezultato, o ne jį pakeičia: kitaip
         vaikas nebegalėtų perskaityti to, ką ką tik pamatė (LL-14). */
      if (!state.reported && state.seen.size === GROUNDS.length && allCounted()) {
        state.reported = true;
        api.readout(`${n === truth ? fact : line("countNo")} ${line("all")}`.trim());
        api.note(line("all"));
        say("all");
        api.progress({ correct: true });
        edgeBtn.focus();
      }
    }

    function toggleEdge() {
      state.dashed = !state.dashed;
      paint();
      api.readout(say(state.dashed ? "edgeOn" : "edgeOff"));
      api.note(line(state.dashed ? "edgeOn" : "edgeOff"));
    }

    function reset() {
      state.guess = null;
      state.sheet = start;
      state.seen.clear();
      state.dashed = false;
      /* Žymos LIEKA (LL-16): tai, ką vaikas jau suskaičiavo, neturi
         išgaruoti po „Iš naujo“ (LL-20). */
      paint();
      api.readout(say("vel"));
      api.note(line("velNote"));
      countBtns[0].focus();
    }

    countBtns.forEach((b) => b.addEventListener("click", () => recordCount(Number(b.dataset.count))));
    sheetBtns.forEach((b) => b.addEventListener("click", () => chooseSheet(b.dataset.sheet)));
    edgeBtn.addEventListener("click", toggleEdge);
    resetBtn.addEventListener("click", reset);

    controls.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") {
        if (e.key === "r" || e.key === "R") reset();
        return;
      }
      const active = document.activeElement;
      const inCount = countBtns.indexOf(active);
      const inSheet = sheetBtns.indexOf(active);
      const step = e.key === "ArrowRight" ? 1 : -1;
      if (inCount >= 0) {
        e.preventDefault();
        countBtns[(inCount + step + countBtns.length) % countBtns.length].focus();
      } else if (inSheet >= 0) {
        e.preventDefault();
        sheetBtns[(inSheet + step + sheetBtns.length) % sheetBtns.length].focus();
      }
    });

    paint();
    api.readout(say("start"));
    api.note(line("guessNote"));

    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* Raštas iš žingsnio (1 klasės dailė)                                 */
/*                                                                    */
/* Modelis: juostoje guli KETURI skirtingi motyvai, o vaikas keičia    */
/* TIK jų žingsnį. Todėl pamatoma, kad juostą laiko atstumas, o ne     */
/* motyvo grožis ar vienodumas: keturi skirtingi motyvai tolygiu       */
/* žingsniu skaitosi kaip vienas raštas, o tas pats rinkinys su        */
/* pastumtu motyvu subyra.                                            */
/*                                                                    */
/* Sprendimas „raštas / subyra“ NĖRA įrašytas kode: jis apskaičiuoja-  */
/* mas iš tikrų tarpų tarp nupieštų motyvų (LL-17 — sąlyga skaitoma iš */
/* tos pačios būsenos, kuri matoma ekrane). Todėl ir ateities redakci- */
/* ja, pakeitusi motyvų vietas, negalės palikti žalio teiginio apie     */
/* būseną, kurios nebėra.                                             */
/*                                                                    */
/* Klaidinga nuostata turi priešingą pavyzdį tame pačiame modelyje     */
/* (LL-28): perjungus „Vienodi motyvai“ atstumai NEPASIKeičia — taigi   */
/* vienodumas nebuvo priežastis, dėl kurios juosta skaitėsi.            */
/* ------------------------------------------------------------------ */

const RZ_PAPER = { x: 12, y: 40, w: 304, h: 132 };
const RZ_CY = 106;
/* Žymeklis brėžiamas JUOSTOS viduje, po motyvais (150), o ne virš jos:
   virš juostos kabantis brūkšnelis atrodė kaip atskira legenda ir vertė
   vaiką spėti, ką jis žymi. Po motyvais jis skaitosi kaip to paties
   piešinio dalis (LL-13 — iliustracija, ne dekoracija). */
const RZ_GAP_Y = 150;
/* Trys juostos būsenos, surištos su `sim.config.steps[]` ID, o NE su eilės
   numeriu: jei JSON'e žingsniai bus perstatyti, geometrija vis tiek liks
   prie savo vardo (LL-33 — paaiškinimas negali likti pririštas prie pirmo
   pavyzdžio). `null` — motyvo toje vietoje nėra.
   Tarpai: 72/72/72 · 72/40/104 · 72/144. */
const RZ_PLACE = {
  tolygus: [48, 120, 192, 264],
  perstumtas: [48, 120, 160, 264],
  tarpas: [48, 120, null, 264],
};

/** Motyvo piešinys. Forma (ne spalva) skiria motyvus, o mastelis parinktas
 *  taip, kad VISI keturi užimtų panašų plotį (~26 px). Tai ne puošmena:
 *  jei paukštis būtų dvigubai platesnis už lapą, tuščia vieta tarp jų
 *  atrodytų mažesnė, nors centrų atstumas lygus — ir paveikslas prieštarautų
 *  sakiniui „tarpai vienodi“ (LL-13, LL-33).
 */
function rzMotif(shape, cx, cy) {
  if (shape === "lapas") return art.leaf(cx - 12.3, cy, 12, 1, false, "#4c9a45");
  if (shape === "paukštis") return art.bird(cx, cy + 7, 0.47);
  if (shape === "drugelis") return art.butterfly(cx, cy, 0.37);
  return art.flower(cx, cy, 1.1);
}

/* Žingsnio matuoklis: brūkšnelis nuo vieno motyvo centro iki kito, juostos
   apačioje. Motyvų neuždengia ir nuo jų neatsiskiria (LL-24, LL-13). Vienodo
   ilgio brūkšneliai ir yra tai, ką vaikas palygina be skaičių. */
function rzBrackets(xs) {
  const y = RZ_GAP_Y;
  return xs.slice(1).map((x, i) => {
    const a = xs[i];
    const b = x;
    return `<g class="rz-gap" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".85">`
      + `<line x1="${a}" y1="${y}" x2="${b}" y2="${y}"/>`
      + `<line x1="${a}" y1="${y - 6}" x2="${a}" y2="${y + 6}"/>`
      + `<line x1="${b}" y1="${y - 6}" x2="${b}" y2="${y + 6}"/></g>`;
  }).join("");
}

const rastoZingsnis = {
  mount({ stage, controls, api, config = {} }) {
    const SENT = config.sentences || {};
    const NOTES = config.notes || {};
    const MOTIFS = Array.isArray(config.motifs) ? config.motifs.filter((m) => m && m.id) : [];
    const STEPS = Array.isArray(config.steps) ? config.steps.filter((s) => s && s.id) : [];
    const SETS = Array.isArray(config.sets) ? config.sets.filter((s) => s && s.id) : [];
    const GUESS = Array.isArray(config.guess) ? config.guess.filter((g) => g && g.id && g.label) : [];
    const TRUTH = String(config.truth || "").trim();

    if (!MOTIFS.length || !STEPS.length || !SETS.length) {
      stage.innerHTML = `<p class="strand-meta">Juosta dar nesukonfigūruota.</p>`;
      return () => {};
    }

    const startStep = (STEPS.find((s) => s.id === config.start) || STEPS[0]).id;

    let guess = "";          // "" | spėjimo id — kol tuščias, žingsnis nekeičiamas
    /* `step` ir `set` laiko ID, ne eilės numerį: jei modulio JSON'e
       žingsniai bus perstatyti, geometrija ir sakiniai liks prie savo
       vardo, o ne prie pirmos eilutės (LL-33). */
    let step = startStep;
    let set = SETS[0].id;
    /* „Ar vaikas kada nors matė, kaip juosta subyra“ — SĄMONINGAI praeitis,
       ir tik ji. Pavadinimas sako, kad tai istorija, o ne dabartis (LL-17):
       dabartinė būsena tikrinama atskirai, iš nupieštų tarpų. Be šios
       vėliavėlės vaikas, įsitikinęs „raštas = vienodi motyvai“, galėtų
       laimėti nueidamas vienodi → skirtingi ir nė karto nepamatęs
       prieštaraujančio pavyzdžio (LL-28). */
    let everSawBroken = false;
    let reported = false;
    let said = "";

    stage.innerHTML = `
      <div style="display:grid;gap:.5rem;justify-items:center;width:100%;min-width:0">
        <svg id="rz-scene" viewBox="0 0 328 200" width="100%" role="img"
             style="display:block;max-width:328px;height:auto" aria-label=""></svg>
        <p style="margin:0;font-size:var(--fs-s);font-weight:800;color:var(--ink-soft);text-align:center">${config.legend || ""}</p>
      </div>`;

    const scene = stage.querySelector("#rz-scene");

    let stepBtns = [];
    let setBtns = [];

    /* Valdikliai perstatomi po „Iš naujo“: spėjimo mygtukai grąžinami į
       vietą, o ne tik atlaisvinami. `hidden` nenaudojamas — `.btn` turi
       autorinę `display`, kuri naršyklės `[hidden]` nuslopina (LL-32). */
    function buildControls() {
      controls.innerHTML = `
        <div id="rz-guess" role="group" aria-label="${SENT.guessGroup || "Spėk"}"
             style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
          ${GUESS.map((g) => `
            <button class="btn secondary" type="button" data-guess="${g.id}" aria-pressed="false"
              style="min-width:min(9.5rem,100%);min-height:48px;font-size:var(--fs-s);line-height:1.2">${g.label}</button>`).join("")}
        </div>
        <div role="group" aria-label="${SENT.stepGroup || "Žingsnis"}"
             style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
          ${STEPS.map((s) => `
            <button class="btn secondary" type="button" data-step="${s.id}" aria-pressed="false"
              style="min-width:min(9rem,100%);min-height:48px;font-size:var(--fs-s);line-height:1.2">${s.label}</button>`).join("")}
        </div>
        <div role="group" aria-label="${SENT.setGroup || "Motyvai"}"
             style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
          ${SETS.map((s) => `
            <button class="btn secondary" type="button" data-set="${s.id}" aria-pressed="false"
              style="min-width:min(9rem,100%);min-height:48px;font-size:var(--fs-s);line-height:1.2">${s.label}</button>`).join("")}
        </div>
        <button class="btn secondary" type="button" id="rz-reset"
          style="min-width:7rem;min-height:48px;font-size:var(--fs-s)">${SENT.reset || "Iš naujo"}</button>`;
      stepBtns = Array.from(controls.querySelectorAll("[data-step]"));
      setBtns = Array.from(controls.querySelectorAll("[data-set]"));
    }

    const placed = () => (RZ_PLACE[step] || RZ_PLACE[STEPS[0].id] || [])
      .map((x, i) => (typeof x === "number" && MOTIFS[i] ? { x, i } : null))
      .filter(Boolean);
    const gapsOf = (list) => list.slice(1).map((p, k) => p.x - list[k].x);
    /* Tolygus žingsnis — visi tarpai vienodi. Skaičiuojama iš piešinyje
       naudojamų koordinačių, o ne iš mygtuko, kurį vaikas paspaudė. */
    const isEven = (gaps) => gaps.length > 0 && gaps.every((g) => Math.abs(g - gaps[0]) < 0.51);

    function sceneLabel(even) {
      /* Vardai imami iš TŲ motyvų, kurie tikrai nupiešti: būsenoje
         „Vienas išimtas“ trečias motyvas yra drugelis, o ne paukštis —
         jei vardai būtų imami iš eilės, ekrano skaitytuvas pasakytų
         paveikslą, kurio juostoje nėra (LL-03, LL-34). „Vienodi motyvai“
         atpažįstami iš to, kad tas pats vardas kartojasi, o ne iš atskiro
         sakinio — todėl nereikia nė vieno naujo teksto. */
      const list = placed();
      const names = list
        .map(({ i }) => (MOTIFS[set === SETS[0].id ? i : 0].label || "").toLowerCase())
        .join(", ");
      const verdict = even ? SENT.rastas : SENT.suyra;
      return `${names}. ${verdict}`;
    }

    function render() {
      const list = placed();
      const gaps = gapsOf(list);
      const even = isEven(gaps);
      scene.innerHTML = art.strip("popierius", RZ_PAPER.x, RZ_PAPER.y, RZ_PAPER.w, RZ_PAPER.h)
        + list.map(({ x, i }) => {
          /* „Vienodi motyvai“ — ta pati forma visose vietose; kuri forma,
             sprendžia `motifs[0]`, o ne atskira kodo konstanta. */
          const shape = set === SETS[0].id ? MOTIFS[i].shape : MOTIFS[0].shape;
          return `<g class="rz-motif" data-cx="${x}">${rzMotif(shape, x, RZ_CY)}</g>`;
        }).join("")
        + rzBrackets(list.map((p) => p.x));
      /* Motyvo rašalas dažnai ne centre savo brėžinio langelio (gėlės
         žiedas platesnis į dešinę, paukščio uodega — į kairę). Todėl
         paveikslas centruojamas pagal IŠMATUOTĄ rašalo centrą, o ne pagal
         tą `x`, kuriuo buvo iškviesta. Be šio žingsnio sakinys „tarpai
         vienodi“ būtų teisingas apie centrus ir neteisingas apie tai, ką
         vaikas mato (matuota: tarpai 44,1 / 46,5 / 45,9 px) — tai ta pati
         šeima, kaip LL-13 (iliustracija turi sutarti su užrašu), bet
         pjūvis kitas: sutaria paveikslo TURINYS, o nesutaria MATAS. */
      scene.querySelectorAll("g.rz-motif").forEach((g) => {
        const box = g.getBBox();
        const shift = Number(g.dataset.cx) - (box.x + box.width / 2);
        g.setAttribute("transform", `translate(${shift.toFixed(2)} 0)`);
      });
      scene.setAttribute("aria-label", sceneLabel(even));
      return even;
    }

    function renderBlank() {
      scene.innerHTML = art.strip("popierius", RZ_PAPER.x, RZ_PAPER.y, RZ_PAPER.w, RZ_PAPER.h);
      scene.setAttribute("aria-label", SENT.empty || "");
    }

    function say(text) {
      if (!text || text === said) return;
      said = text;
      api.speak(text, { rate: 0.95 });
    }

    function paintPressed() {
      stepBtns.forEach((b) => {
        const on = b.dataset.step === step;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
      });
      setBtns.forEach((b) => {
        const on = b.dataset.set === set;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
      });
    }

    function showGuessChip() {
      const group = controls.querySelector("#rz-guess");
      const picked = GUESS.find((g) => g.id === guess);
      if (!group || !picked) return;
      const chip = document.createElement("p");
      chip.id = "rz-picked";
      chip.style.cssText = "margin:0;font-size:var(--fs-s);font-weight:800;color:var(--ink-soft);text-align:center";
      chip.textContent = `${SENT.guessGroup || "Spėjimas"}: ${picked.label}`;
      group.replaceWith(chip);
    }

    /* Spėjimas yra SĄLYGA, o ne pasirinkimas (LL-110): kol jo nėra, nei
       žingsnis, nei motyvai nekeičiami — ir tai pasakoma, o ne tylima.
       Fokusas perkeliamas į spėjimo mygtukus (LL-04). */
    function lockedNote() {
      api.readout(SENT.locked || "");
      api.note(NOTES.guess || "");
      say(SENT.locked || "");
      const first = controls.querySelector("[data-guess]");
      if (first) first.focus();
    }

    function checkDone() {
      if (reported || !guess || !everSawBroken) return;
      /* Tikroji sąlyga — DABARTINĖ būsena: motyvai skirtingi ir tarpai
         vienodi. Praeities vėliavėlė (`everSawBroken`) tik įrodo, kad vaikas
         matė ir priešingą atvejį, todėl yra su kuo palyginti (LL-17). */
      if (set !== SETS[0].id) return;
      if (!isEven(gapsOf(placed()))) return;
      reported = true;
      /* Readout papildomas atradimu, o `note` NEKARTOJA to paties sakinio:
         po paaiškinimo eina tai, ką vaikas gali daryti toliau (T2.3 trečias
         žingsnis — „ką daryti toliau“). Dvigubas tekstas dviejuose
         kanaluose atrodo kaip viena mintis, pasakyta du kartus, ir vaikas
         nustoja skirti, kuris kanalas ką sako. */
      api.readout(`${SENT.rastas} ${SENT.done || ""}`.trim());
      api.note(SENT.doneNext || SENT.done || "");
      say(SENT.done || "");
      api.progress({ correct: true });
    }

    function chooseGuess(id) {
      if (guess) return;
      guess = id;
      showGuessChip();
      const even = render();
      paintPressed();
      const line = id === TRUTH ? SENT.guessRight : SENT.guessWrong;
      api.readout(line);
      api.note(NOTES.after || "");
      say(line);
      if (!even) everSawBroken = true;
      if (stepBtns[0]) stepBtns[0].focus();
    }

    function chooseStep(id) {
      if (!guess) { lockedNote(); return; }
      if (!STEPS.some((s) => s.id === id)) return;
      if (id === step) { api.note(SENT.same || ""); return; }
      step = id;
      const even = render();
      paintPressed();
      /* Sakinys įvardija POKYTĮ (kas nutiko tarpams), o po jo ateina tai,
         ką juosta dabar daro. Be pirmos dalies du skirtingi veiksmai
         („pastumtas“ ir „išimtas“) skambėtų kaip vienas sakinys, ir vaikas
         negirdėtų, ką jis pats pakeitė (T5.1 — grįžtamasis ryšys apie
         veiksmą). */
      const changed = SENT[`${id}Line`] || "";
      const line = `${changed} ${even ? SENT.rastas : SENT.suyra}`.trim();
      api.readout(line);
      api.note(NOTES[id] || "");
      say(line);
      if (!even) everSawBroken = true;
      checkDone();
    }

    function chooseSet(id) {
      if (!guess) { lockedNote(); return; }
      if (id === set) { api.note(SENT.sameSet || ""); return; }
      set = id;
      const even = render();
      paintPressed();
      /* Sakinys įvardija TIK tai, kas pasikeitė (motyvai), o tarpų
         sprendimas pridedamas toks, koks jis dabar yra. Būtent todėl
         vaikas mato, kad vienodumas nieko nepakeitė. */
      const which = id === SETS[0].id ? SENT.skirtingi : SENT.vienodi;
      const line = `${which || ""} ${even ? SENT.rastas : SENT.suyra}`.trim();
      api.readout(line);
      api.note(NOTES.setChanged || "");
      say(line);
      checkDone();
    }

    function reset() {
      guess = "";
      step = startStep;
      set = SETS[0].id;
      everSawBroken = false;
      reported = false;
      said = "";
      buildControls();
      renderBlank();
      paintPressed();
      const first = controls.querySelector("[data-guess]");
      api.readout(SENT.start || "");
      api.note(NOTES.guess || "");
      say(SENT.start || "");
      if (first) first.focus();
    }

    controls.addEventListener("click", (e) => {
      const g = e.target.closest("[data-guess]");
      const s = e.target.closest("[data-step]");
      const m = e.target.closest("[data-set]");
      if (g) { chooseGuess(g.dataset.guess); return; }
      if (s) { chooseStep(s.dataset.step); return; }
      if (m) { chooseSet(m.dataset.set); return; }
      if (e.target.closest("#rz-reset")) reset();
    });

    controls.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const active = document.activeElement;
      const inSteps = stepBtns.indexOf(active);
      const inSets = setBtns.indexOf(active);
      const list = inSteps >= 0 ? stepBtns : inSets >= 0 ? setBtns : null;
      const from = inSteps >= 0 ? inSteps : inSets;
      if (!list) return;
      e.preventDefault();
      list[(from + (e.key === "ArrowRight" ? 1 : -1) + list.length) % list.length].focus();
    });

    buildControls();
    renderBlank();
    paintPressed();
    api.readout(SENT.start || "");
    api.note(NOTES.guess || "");
    say(SENT.start || "");

    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* Monotipija: atspaudas per klostę (1 klasės dailė)                  */
/*                                                                    */
/* Modelis: vaikas keičia TIK dažų atstumą iki klostės (0–3 žings-     */
/* nius). Spaudimas yra žingsnis, o ne antra reikšmė: forma, lapas,    */
/* klostė ir dažų kiekis nekeičiami nė karto. Todėl pasekmė — atspaudas*/
/* kitoje pusėje TAME PAČIAME atstume, o tuščia juosta tarp pusių      */
/* padvigubėja — priklauso nuo vienintelio kintamojo, kurį vaikas      */
/* pats nustatė. Grįžimas į jau matytą atstumą grąžina lygiai tą patį  */
/* paveikslą: tai kontrolinis bandymas, kurio du paveikslai greta       */
/* neduoda (ta pati sąlyga kaip M-06 ir M-18).                        */
/*                                                                    */
/* Kodėl atstumas, o ne veidrodiškumas: atspaudas tikrai veidrodinis,  */
/* ir modelis to neslepia — jis piešia atspaudą kaip apverstą tą patį  */
/* kelio fragmentą (`scale(-1 1)`), todėl sakinys ir paveikslas negali  */
/* išsiskirti. Bet kriterijumi veidrodiškumas 1 klasei netinka:          */
/* Uehara (2013) rado, kad iki 8–9 m. vaikai painioja kairės–dešinės   */
/* veidrodinius atvaizdus, o simetrija 1 kl. matematikos programoje     */
/* nemokoma (`grep -i simetrij research/wiki/curriculum/matematika-1-  */
/* klase.md` → 0). Todėl matuojamas dydis yra atstumas, o apvertimas    */
/* pasakomas vienu sakiniu ir nė viena užduotis jo neklausia.          */
/*                                                                    */
/* Kodėl pusė širdies, o ne dėmė: dėmė neturi tiesaus krašto, todėl    */
/* „arti“ ir „toliau“ būtų suaugusiojo sprendimas. Pusė širdies turi   */
/* tiesų kraštą, kuris stovi ties kloste arba per 1–3 žingsnius nuo     */
/* jos, o atvėrus matosi, ar kraštai susijungė, ar liko tuščia juosta   */
/* (LL-21: atstumas išvedamas, o ne įrašytas config'e).                */
/*                                                                    */
/* Spėjimas yra SĄLYGA, o ne puošmena (LL-15, LL-110): kol vaikas      */
/* nepasirinko, „Spausk ir atverk“ ne tyli — ji pasako, kad pirma       */
/* spėjama, ir perkelia fokusą į spėjimo mygtukus (LL-04). Spėjimas    */
/* palyginamas vieną kartą ir niekada nevadinamas klaida (T5.1).       */
/*                                                                    */
/* Pažanga žymima TIK tada, kai atverstas atspaudas atstumu > 0 IR     */
/* atstumu 0, t. y. po palyginimo, o ne po pirmo spaudimo (LL-17,       */
/* LL-29). „Iš naujo“ pažangos netrina (LL-16).                        */
/* ------------------------------------------------------------------ */

const MT_INK = "#3a342b";
/* Lapas 328×250 srityje: 320 × 200, po 4 px iš abiejų pusių. Klostė —
   lapo vidurys, todėl `config.fold` yra ne atskiras sprendimas, o
   geometrijos išvada (netikrinta reikšmė yra defektas, ne tekstas). */
const MT_PAPER = { x: 4, y: 25, w: 320, h: 200 };

/** Pusė širdies: tiesus kraštas per x = 0, forma atsukta į +x.
 *  Kelias brėžiamas vieną kartą ir tik perkeliamas (`translate`) arba
 *  apverčiamas (`scale(-1 1)`) — todėl formos `getBBox()` dydis nekinta,
 *  keičiasi tik vieta, ir sakinys „forma ta pati“ lieka teisingas. */
function mtHalfPath(w, h) {
  const sx = w / 44;
  const sy = h / 76;
  const p = (x, y) => `${(x * sx).toFixed(1)} ${(y * sy).toFixed(1)}`;
  return `M${p(0, -22)} C${p(2, -34)} ${p(12, -40)} ${p(22, -38)}`
    + ` C${p(36, -36)} ${p(44, -26)} ${p(44, -12)}`
    + ` C${p(44, 2)} ${p(30, 16)} ${p(0, 38)} Z`;
}

const monotipija = {
  mount({ stage, controls, api, config = {} }) {
    const SENT = config.sentences || {};
    const NOTES = config.notes || {};
    const L = config.labels || {};
    const DISTS = (Array.isArray(config.distances) ? config.distances : [])
      .filter((d) => d && typeof d.id === "string" && Number.isFinite(Number(d.steps)))
      .map((d) => ({ id: d.id, steps: Number(d.steps), label: String(d.label || "") }))
      .sort((a, b) => a.steps - b.steps);
    const GUESS = (Array.isArray(config.guess) ? config.guess : [])
      .filter((g) => g && g.id && g.label);
    const TRUTH = typeof config.truth === "string" ? config.truth.trim() : "";
    const FOLD = Number(config.fold);
    const STEP = Number(config.step);
    const SHAPE = { w: Number((config.shape || {}).w), h: Number((config.shape || {}).h) };
    const PAINT = typeof config.paint === "string" ? config.paint : "#b8465a";

    const CY = MT_PAPER.y + MT_PAPER.h / 2;
    const line = (key) => (typeof SENT[key] === "string" ? SENT[key] : "");
    const note = (key) => (typeof NOTES[key] === "string" ? NOTES[key] : "");

    /* Geometrija tikrinama, o ne tikima: jei `config` duotų tokią vietą,
       kurios lapas netelpa, modelis nepiešia klaidingos būsenos, o
       sustoja ir pasako, kad piešinys nesutvarkytas (LL-03, LL-21). */
    const maxSteps = DISTS.length ? Math.max(...DISTS.map((d) => d.steps)) : 0;
    const problems = [];
    if (DISTS.length < 2) problems.push("per mažai atstumų");
    if (GUESS.length < 2) problems.push("per mažai spėjimų");
    if (GUESS.length && !GUESS.some((g) => g.id === TRUTH)) problems.push("teisingas spėjimas nerastas");
    if (!Number.isFinite(FOLD) || Math.abs(FOLD - (MT_PAPER.x + MT_PAPER.w / 2)) > 0.5) {
      problems.push("klostė ne lapo viduryje");
    }
    if (!(STEP > 0) || !(SHAPE.w > 0) || !(SHAPE.h > 0)) problems.push("neteisinga forma ar žingsnis");
    if (DISTS.some((d) => d.steps < 0 || !Number.isInteger(d.steps))) problems.push("atstumas ne sveikas skaičius");
    if (Number.isFinite(FOLD) && DISTS.length
      && FOLD + maxSteps * STEP + SHAPE.w > MT_PAPER.x + MT_PAPER.w - 4) {
      problems.push("didžiausias atstumas netelpa į lapą");
    }

    if (problems.length) {
      console.error(`monotipija: ${problems.join("; ")}`);
      stage.innerHTML = `<p class="sim-note" style="margin:0">${line("broken")}</p>`;
      controls.innerHTML = "";
      api.readout(line("broken"));
      return () => {};
    }

    const startDist = DISTS.find((d) => d.id === config.start)
      || DISTS.find((d) => d.steps === 2) || DISTS[DISTS.length - 1];

    const state = {
      dist: startDist.id,
      phase: "ready",      // ready | pressed | revealed
      guess: "",
      compared: false,     // spėjimas palygintas vieną kartą
      reported: false,
      said: "",
      timer: 0,
    };
    const seen = new Set();   // atversti atstumai (žingsniai)

    const distNow = () => DISTS.find((d) => d.id === state.dist) || DISTS[0];
    /* Atspaudo vieta IŠVEDAMA iš klostės, o ne įrašyta: `printFlat` yra
       veidrodis per klostę (`2 * fold − paintFlat`). Jei kas nors kada
       parašytų atspaudo vietą atskirai, sakinys „atstumas nepakinta“
       galėtų išsiskirti su paveikslu (LL-21, LL-33). */
    const paintFlat = (steps) => FOLD + steps * STEP;
    const printFlat = (steps) => 2 * FOLD - paintFlat(steps);

    const phrase = (n) => (n === 0
      ? (L.atFold || "ties kloste")
      : `${n} ${n === 1 ? (L.one || "žingsnis") : (L.many || "žingsniai")}`);

    function halfMarkup(x, mirror = false) {
      return `<g${mirror ? ` class="mt-print"` : ""} transform="translate(${x} ${CY})${mirror ? " scale(-1 1)" : ""}">`
        + `<path d="${mtHalfPath(SHAPE.w, SHAPE.h)}" fill="${PAINT}"`
        + ` stroke="${MT_INK}" stroke-opacity=".35" stroke-width="2" stroke-linejoin="round"/></g>`;
    }

    function foldDash() {
      return art.stroke(`M${FOLD} ${MT_PAPER.y + 8} V ${MT_PAPER.y + MT_PAPER.h - 8}`,
        2.4, MT_INK, { dash: "9 7", opacity: 0.55 });
    }

    function sceneMarkup() {
      const steps = distNow().steps;
      if (state.phase === "pressed") {
        /* Sulenktas lapas: matosi tik viršutinė pusė, dažai — viduje.
           Todėl paveiksle dažų NĖRA, o ne „blankesni“: modelis nemoko,
           kad spaudimas juos ištrina. */
        return art.strip("popierius", MT_PAPER.x, MT_PAPER.y, FOLD - MT_PAPER.x, MT_PAPER.h)
          + art.stroke(`M${FOLD} ${MT_PAPER.y} V ${MT_PAPER.y + MT_PAPER.h}`,
            2.6, MT_INK, { opacity: 0.6 });
      }
      const paper = art.strip("popierius", MT_PAPER.x, MT_PAPER.y, MT_PAPER.w, MT_PAPER.h);
      /* Ties kloste atverstame lape klostės brūkšnio nėra: pusės liečiasi,
         ir brūkšnys per ištisą širdį atrodytų kaip ją perkertanti linija. */
      const fold = (state.phase === "ready" || steps > 0) ? foldDash() : "";
      if (state.phase === "ready") return paper + fold + halfMarkup(paintFlat(steps));
      return paper + fold
        + halfMarkup(paintFlat(steps))
        + halfMarkup(printFlat(steps), true);
    }

    function sceneLabel() {
      const steps = distNow().steps;
      if (state.phase === "pressed") return "Lapas sulenktas ir prispaustas. Dažai yra viduje.";
      if (state.phase === "ready") {
        return `Lapas išskleistas, klostė per vidurį. Dažai ${phrase(steps)} nuo klostės.`;
      }
      return steps > 0
        ? `Dvi pusės širdies: dažai ir atspaudas. Tarp jų tuščia juosta.`
        : "Viena ištisa širdis per klostę.";
    }

    function legendMarkup() {
      const icon = (isPrint) => {
        const path = mtHalfPath(18, 26);
        const place = isPrint ? `translate(20 13) scale(-1 1)` : `translate(2 13)`;
        return `<svg viewBox="0 0 22 26" width="20" height="24" aria-hidden="true" focusable="false">`
          + `<g transform="${place}"><path d="${path}" fill="${PAINT}" stroke="${MT_INK}"`
          + ` stroke-opacity=".35" stroke-width="1.8" stroke-linejoin="round"/></g></svg>`;
      };
      const chip = (label, isPrint, on) =>
        `<span style="display:inline-flex;align-items:center;gap:.35rem;font-size:var(--fs-s);`
        + `font-weight:800;color:var(--ink-soft);opacity:${on ? 1 : 0.4}">${icon(isPrint)}<span>${label}</span></span>`;
      const shown = state.phase === "revealed";
      /* Sulenktame lape dažų nesimato, todėl ir legendos „Tavo dažai“ nėra:
         užrašas negali vadinti to, ko paveiksle nėra (LL-13, LL-34). */
      if (state.phase === "pressed") return "";
      return `${chip(L.paint || "Tavo dažai", false, true)}`
        + (shown ? chip(L.print || "Atspaudas", true, true) : "");
    }

    function numbersMarkup() {
      const steps = distNow().steps;
      const from = ` ${L.fromFold || "nuo klostės"}`;
      return `<p style="margin:0;font-size:var(--fs-s);font-weight:800;color:var(--ink-soft);text-align:center">`
        + `${L.paint || "Tavo dažai"}: ${phrase(steps)}${from}</p>`
        + `<p style="margin:0;font-size:var(--fs-s);font-weight:800;color:var(--ink-soft);text-align:center">`
        + `${L.print || "Atspaudas"}: ${phrase(steps)}${from}</p>`;
    }

    stage.innerHTML = `
      <div style="display:grid;gap:.45rem;justify-items:center;width:100%;min-width:0">
        <svg id="mt-scene" viewBox="0 0 328 250" width="100%" role="img" aria-label=""
             style="display:block;max-width:328px;height:auto"></svg>
        <div id="mt-legend" style="display:flex;gap:1.1rem;align-items:center;justify-content:center;flex-wrap:wrap"></div>
        <div id="mt-nums" style="display:grid;gap:.1rem;justify-items:center"></div>
      </div>`;

    controls.innerHTML = `
      <div role="group" id="mt-guess" aria-label="${L.guessGroup || "Pirma spėk"}"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${GUESS.map((g) => `
          <button class="btn secondary" type="button" data-guess="${g.id}" aria-pressed="false"
            style="flex:1 1 9rem;min-height:48px;font-size:var(--fs-s);line-height:1.2">${g.label}</button>`).join("")}
      </div>
      <div role="group" id="mt-distgroup" aria-label="${L.distances || "Atstumas nuo klostės"}"
           style="display:grid;grid-template-columns:repeat(${DISTS.length},minmax(0,1fr));gap:.35rem;width:100%">
        ${DISTS.map((d) => `
          <button class="btn secondary" type="button" data-dist="${d.id}" aria-pressed="false"
            style="min-width:0;min-height:48px;padding:.3rem .2rem;font-size:var(--fs-s);line-height:1.15">${d.label}</button>`).join("")}
      </div>
      <button class="btn" type="button" id="mt-press"
        style="width:100%;min-height:56px;font-size:var(--fs-m)">${L.press || "Spausk ir atverk"}</button>
      <button class="btn ghost" type="button" id="mt-reset"
        style="min-width:7rem;min-height:48px;font-size:var(--fs-s)">${L.reset || "Iš naujo"}</button>`;

    const scene = stage.querySelector("#mt-scene");
    const legendEl = stage.querySelector("#mt-legend");
    const numsEl = stage.querySelector("#mt-nums");
    const guessBtns = Array.from(controls.querySelectorAll("[data-guess]"));
    const distBtns = Array.from(controls.querySelectorAll("[data-dist]"));
    const pressBtn = controls.querySelector("#mt-press");
    const resetBtn = controls.querySelector("#mt-reset");

    function say(text) {
      if (!text) return "";
      if (text !== state.said) {
        state.said = text;
        api.readout(text);
        api.speak(text, { rate: 0.95 });
      }
      return text;
    }

    function paint() {
      scene.innerHTML = sceneMarkup();
      scene.setAttribute("aria-label", sceneLabel());
      legendEl.innerHTML = legendMarkup();
      numsEl.innerHTML = state.phase === "revealed" ? numbersMarkup() : "";
      guessBtns.forEach((b) => {
        const on = b.dataset.guess === state.guess;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
      });
      distBtns.forEach((b) => {
        const on = b.dataset.dist === state.dist;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
      });
    }

    function clearTimer() {
      if (state.timer) {
        clearTimeout(state.timer);
        state.timer = 0;
      }
    }

    /* LL-04: užraktas paaiškinamas ir fokusas perkeliamas ten, ko trūksta,
       o ne paliekamas vaikui spėlioti, kodėl nieko neįvyko. */
    function needGuess() {
      api.readout(say(line("locked")));
      api.note(note("locked"));
      if (guessBtns[0]) guessBtns[0].focus();
    }

    function reveal() {
      state.phase = "revealed";
      const steps = distNow().steps;
      const repeat = seen.has(steps);
      paint();

      /* Vienas `api.readout` vienam veiksmui — būsenos sakinys ir
         palyginimas nesakomi du kartus iš eilės (LL-145). */
      let text;
      if (!state.compared) {
        state.compared = true;
        const verdict = line(`verdict-${state.guess}`)
          || (state.guess === TRUTH ? line("away") : line("atFold"));
        text = verdict;
        api.note(steps > 0 ? note("firstAway") : note("firstFold"));
      } else if (repeat) {
        text = line("same");
        api.note(note("same"));
      } else {
        text = line(steps > 0 ? "away" : "atFold");
        api.note(note(steps > 0 ? "away" : "atFold"));
      }

      seen.add(steps);

      /* Abu atvejai — atstumas ir klostė — matyti TIK DABAR, todėl
         pažanga žymima čia, o ne po pirmo spaudimo (LL-17, LL-29).

         Sakinys su išvada imamas iš config atskirai (`awayDone` /
         `atFoldDone`), o ne suklijuojamas kode: `assets/js/speech.js`
         įrašo ieško PAGAL VISĄ tekstą, todėl suklijuota eilutė manifeste
         nerasta ir būtų tariama naršyklės balsu arba tyla (LL-145). */
      if (!state.reported && seen.has(0) && [...seen].some((s) => s > 0)) {
        state.reported = true;
        text = line(steps > 0 ? "awayDone" : "atFoldDone") || text;
        api.note(`${note("done")} ${note("doneNext")}`.trim());
        api.progress({ correct: true });
        if (resetBtn) resetBtn.focus();
      }

      api.readout(say(text));
    }

    function press() {
      if (!state.guess) { needGuess(); return; }
      clearTimer();
      state.phase = "pressed";
      paint();
      api.readout(say(line("press")));
      api.note(note("press"));
      /* Prispaudimas matomas, o atvėrimas ateina po jo: taip vaikas pamato
         du atskirus žingsnius, o ne vieną šuolį į rezultatą. */
      state.timer = setTimeout(() => {
        state.timer = 0;
        reveal();
      }, 850);
    }

    function chooseGuess(id) {
      if (state.compared) {
        api.note(note("guessed") || "Spėjimas jau palygintas.");
        return;
      }
      if (id === state.guess) {
        api.note(note("sameGuess") || "Šis spėjimas jau pasirinktas.");
        return;
      }
      state.guess = id;
      paint();
      api.readout(say(line("ready")));
      api.note(note("afterGuess"));
      if (pressBtn) pressBtn.focus();
    }

    function chooseDist(id) {
      if (!DISTS.some((d) => d.id === id)) return;
      if (id === state.dist) {
        api.note(note("sameDist") || "Šis atstumas jau rodomas.");
        return;
      }
      clearTimer();
      state.dist = id;
      state.phase = "ready";   // keičiant atstumą lapas vėl išskleistas
      paint();
      api.readout(say(state.guess ? line("ready") : line("guess")));
      api.note(note("changed"));
    }

    function reset() {
      clearTimer();
      state.dist = startDist.id;
      state.phase = "ready";
      state.guess = "";
      state.compared = false;
      state.said = "";
      paint();
      api.readout(say(line("again")));
      api.note(note("again"));
      if (guessBtns[0]) guessBtns[0].focus();
    }

    guessBtns.forEach((b) => b.addEventListener("click", () => chooseGuess(b.dataset.guess)));
    distBtns.forEach((b) => b.addEventListener("click", () => chooseDist(b.dataset.dist)));
    pressBtn?.addEventListener("click", press);
    resetBtn?.addEventListener("click", reset);

    controls.addEventListener("keydown", (e) => {
      if (e.key === "r" || e.key === "R") {
        reset();
        return;
      }
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const active = document.activeElement;
      const inGuess = guessBtns.indexOf(active);
      const inDist = distBtns.indexOf(active);
      const pool = inGuess >= 0 ? guessBtns : inDist >= 0 ? distBtns : null;
      const from = inGuess >= 0 ? inGuess : inDist;
      if (!pool) return;
      e.preventDefault();
      const step = e.key === "ArrowRight" ? 1 : -1;
      pool[(from + step + pool.length) % pool.length].focus();
    });

    paint();
    api.readout(say(line("guess")));
    api.note(note("guess"));
    if (guessBtns[0]) guessBtns[0].focus();

    return () => clearTimer();
  },
};

/* ------------------------------------------------------------------ */
/* Skulptūra: ta pati molio katė, kita pusė (1 klasės dailė)          */
/*                                                                    */
/* Modelis: viena molio katė ant sukamo padėklo, keičiamas TIK vienas  */
/* kintamasis — kuri pusė rodoma (priekis / šonas / nugara). Katė,     */
/* padėklas, molio spalva ir etiketė nekinta nė karto; grįžimas į      */
/* priekį atkuria lygiai tą patį vaizdą (kontrolinis bandymas kaip M-06, */
/* M-18, M-21).                                                         */
/*                                                                    */
/* Ką vaikas mato, išvedama iš tų pačių kelių `views[]`: `eyes` (0/1/2)*/
/* lemia akių skaičių ir žodį, `ears` — ausų skaičių, `tail` — uodegą.  */
/* Jei `words` su jais nesutampa, komponentas rašo console.error ir    */
/* rodo `broken`, o ne klaidingą būseną (LL-03, LL-33).               */
/*                                                                    */
/* Spėjimas (kiek akių matysi šonu) yra sąlyga: kol jis nepasirinktas, */
/* pusių mygtukai `aria-disabled` (ne `disabled`, kad fokusas nebūtų   */
/* numestas — LL-32), paspaudus paaiškinama ir fokusas perkeliamas į   */
/* spėjimą (LL-04). Po palyginimo spėjimas užrakinamas, kad jo nebūtų  */
/* galima pataisyti pamatytam rezultatui (LL-331); teisingas spėjimas  */
/* išvedamas iš šono `eyes`, ne iš atskiro `truth` lauko.              */
/*                                                                    */
/* Pažanga žymima tik pamačius visas tris puses (LL-17, LL-29), o      */
/* „Iš naujo“ jos netrina (LL-16).                                    */
/* ------------------------------------------------------------------ */

const SK_CLAY = "#b9795a";
const SK_EDGE = "#8a563e";
const SK_PED = "#d8c9b8";
const SK_INK = "#2c2620";
const SK_PAPER = "#fdfbf3";
const SK_TEXT = "#3a342b";
const SK_SOFT = "#5a5348";
const SK_VIEWS = ["priekis", "sonas", "nugara"];

const skulpturaIsPusiu = {
  mount({ stage, controls, api, config = {} }) {
    const SENT = config.sentences || {};
    const START = typeof config.start === "string" ? config.start : "priekis";
    const OBJECT_LABEL = typeof config.objectLabel === "string" ? config.objectLabel : "";
    const VIEWS = Array.isArray(config.views)
      ? config.views.filter((v) => v && typeof v === "object")
      : [];
    const PREDS = Array.isArray(config.predictions)
      ? config.predictions.filter((p) => p && p.id && p.label)
      : [];

    const esc = (s) => String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    const line = (key) => (typeof SENT[key] === "string" ? SENT[key] : "");

    const EYE_TERM = { 2: "Dvi akys", 1: "Viena akis", 0: "Nė viena akis" };
    const EAR_TERM = { 2: "Dvi ausys", 1: "Viena ausis" };

    /* `words` ir skaitlingi laukai turi sutarti: kortelė negali sakyti
       „Dvi ausys“, o paveikslas piešti vieną ausį (LL-33). */
    function sideBroken(v) {
      const words = Array.isArray(v.words) ? v.words.map(String) : [];
      const eyes = Number(v.eyes);
      const ears = Number(v.ears);
      const tail = !!v.tail;
      if (!Number.isInteger(eyes) || eyes < 0 || eyes > 2) return true;
      if (!Number.isInteger(ears) || ears < 0 || ears > 2) return true;
      if (!words.length) return true;
      if (eyes === 0) {
        if (words.some((w) => /ak[iy]/i.test(w))) return true;
      } else if (!words.includes(EYE_TERM[eyes])) return true;
      if (tail) {
        if (!words.includes("Uodega")) return true;
      } else if (words.some((w) => /uodeg/i.test(w))) return true;
      const earWord = words.find((w) => /aus/i.test(w));
      if (earWord && earWord !== EAR_TERM[ears]) return true;
      if (ears === 0 && earWord) return true;
      return false;
    }

    const bad = [];
    if (VIEWS.length !== 3 || !SK_VIEWS.every((id) => VIEWS.filter((v) => v.id === id).length === 1)) {
      bad.push("pusių sąrašas");
      console.error("skulptura-is-pusiu: turi būti lygiai trys pusės", { views: VIEWS.length });
    }
    for (const v of VIEWS) {
      if (sideBroken(v)) {
        console.error("skulptura-is-pusiu: pusė nesuderinta su žodžiais", { view: v.id });
        if (!bad.includes("žodžiai")) bad.push("žodžiai");
      }
    }
    const sonasView = VIEWS.find((v) => v.id === "sonas");
    const trueMatches = sonasView
      ? PREDS.filter((p) => Number(p.eyes) === Number(sonasView.eyes))
      : [];
    if (!sonasView || trueMatches.length !== 1) {
      console.error("skulptura-is-pusiu: spėjimas nesuderintas su šonu", { predictions: PREDS.length });
      bad.push("spėjimas");
    }
    if (PREDS.length < 2) bad.push("spėjimai");

    if (bad.length) {
      stage.innerHTML = `<p class="sim-note" style="margin:0">${esc(line("broken"))}</p>`;
      controls.innerHTML = "";
      api.readout(line("broken"));
      return () => {};
    }

    const startView = VIEWS.find((v) => v.id === START)
      || VIEWS.find((v) => v.id === "priekis") || VIEWS[0];
    const TRUTH_PRED = trueMatches[0];
    const PRED_BY_ID = new Map(PREDS.map((p) => [p.id, p]));
    const VIEW_BY_ID = new Map(VIEWS.map((v) => [v.id, v]));

    const state = { view: startView.id, guess: "", compared: false, reported: false, said: "" };
    let seen = new Set([startView.id]);

    function earsMarkup(count) {
      const one = (d) => `<path d="${d}" fill="${SK_CLAY}" stroke="${SK_EDGE}" stroke-width="2.5" stroke-linejoin="round"/>`;
      if (count >= 2) return one("M134 96 L142 66 L162 90 Z") + one("M194 96 L186 66 L166 90 Z");
      if (count === 1) return one("M146 94 L162 64 L180 88 Z");
      return "";
    }

    /* Geometrija 328×270: kortelė 10,8–318,52; katė centre x=164; padėklas
       cy=236; etiketė y=263. Viskas telpa į viewBox, kortelė neužkloja katės
       (LL-24). Spalva niekada nėra vienintelis informacijos nešėjas: akys,
       ausys ir uodega skaičiuojamos ir įvardijamos žodžiais. */
    function sceneMarkup(v) {
      const eyes = Number(v.eyes) || 0;
      const ears = Number(v.ears) || 0;
      const tail = v.tail
        ? (v.id === "sonas"
          ? art.stroke("M124 212 C96 212 90 188 94 168", 10, SK_EDGE)
          : art.stroke("M204 212 C232 212 238 188 234 168", 10, SK_EDGE))
        : "";
      const eyeAt = eyes === 2 ? [148, 180] : eyes === 1 ? [182] : [];
      const eyeMarkup = eyeAt.map((x) => `<circle cx="${x}" cy="128" r="5.5" fill="${SK_INK}"/>`).join("");
      const face = v.id === "priekis"
        ? `<path d="M164 143 L171 149 L157 149 Z" fill="#c9757a"/>`
          + art.stroke("M122 140 L94 134", 2.4, SK_EDGE)
          + art.stroke("M122 148 L94 149", 2.4, SK_EDGE)
          + art.stroke("M206 140 L234 134", 2.4, SK_EDGE)
          + art.stroke("M206 148 L234 149", 2.4, SK_EDGE)
        : "";
      const wordsLine = Array.isArray(v.words) ? v.words.join(" · ") : "";
      return `
        <rect x="10" y="8" width="308" height="44" rx="12" fill="${SK_PAPER}" stroke="${SK_PED}" stroke-width="2"/>
        <text x="164" y="26" text-anchor="middle" font-size="15.5" font-weight="800" fill="${SK_TEXT}">${esc(v.label)}</text>
        <text x="164" y="43" text-anchor="middle" font-size="15.5" font-weight="700" fill="${SK_SOFT}">${esc(wordsLine)}</text>
        <ellipse cx="164" cy="236" rx="96" ry="13" fill="${SK_PED}" stroke="${SK_EDGE}" stroke-width="2"/>
        ${tail}
        <ellipse cx="164" cy="198" rx="44" ry="38" fill="${SK_CLAY}" stroke="${SK_EDGE}" stroke-width="2.5"/>
        ${earsMarkup(ears)}
        <circle cx="164" cy="132" r="42" fill="${SK_CLAY}" stroke="${SK_EDGE}" stroke-width="2.5"/>
        ${eyeMarkup}
        ${face}
        <text x="164" y="263" text-anchor="middle" font-size="15.5" font-weight="800" fill="${SK_SOFT}">${esc(OBJECT_LABEL)}</text>`;
    }

    function sceneLabel(v) {
      const words = Array.isArray(v.words) ? v.words : [];
      return `${v.label}. ${words.join(", ")}. ${OBJECT_LABEL}.`;
    }

    function sideNote(id) {
      if (id === "priekis") return line("noteFront");
      if (id === "sonas") return line("noteSide");
      return line("noteBack");
    }

    stage.innerHTML = `
      <div style="display:grid;gap:.45rem;justify-items:center;width:100%;min-width:0">
        <svg id="sk-scene" viewBox="0 0 328 270" width="100%" role="img" aria-label=""
             style="display:block;max-width:328px;height:auto"></svg>
        <div id="sk-rule" style="display:none;border:2px solid var(--line);border-radius:14px;background:#fdfbf3;padding:.35rem 1rem;text-align:center">
          <div style="font-size:var(--fs-s);font-weight:800">${esc(line("ruleOne"))}</div>
          <div style="font-size:var(--fs-s);font-weight:800;color:var(--ink-soft)">${esc(line("ruleTwo"))}</div>
        </div>
      </div>`;

    controls.innerHTML = `
      <div role="group" aria-label="Spėjimas" id="sk-guess"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${PREDS.map((p) => `
          <button class="btn secondary" type="button" data-guess="${esc(p.id)}" aria-pressed="false"
            style="flex:1 1 6.5rem;min-height:48px;font-size:var(--fs-s);line-height:1.2">${esc(p.label)}</button>`).join("")}
      </div>
      <div role="group" aria-label="Katės pusė" id="sk-views"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${VIEWS.map((v) => `
          <button class="btn secondary" type="button" data-view="${esc(v.id)}" aria-pressed="false" aria-disabled="true"
            aria-label="${esc(`${v.label}: ${Array.isArray(v.words) ? v.words.join(", ") : ""}`)}"
            style="flex:1 1 6.5rem;min-height:48px;font-size:var(--fs-s);line-height:1.2;opacity:.55">${esc(v.label)}</button>`).join("")}
      </div>
      <button class="btn secondary" type="button" id="sk-reset"
        style="min-width:6rem;min-height:48px;font-size:var(--fs-s)">${esc(line("buttonReset"))}</button>`;

    const scene = stage.querySelector("#sk-scene");
    const ruleEl = stage.querySelector("#sk-rule");
    const guessBtns = Array.from(controls.querySelectorAll("[data-guess]"));
    const viewBtns = Array.from(controls.querySelectorAll("[data-view]"));
    const resetBtn = controls.querySelector("#sk-reset");

    function say(text) {
      if (!text) return "";
      if (text !== state.said) {
        state.said = text;
        api.readout(text);
        api.speak(text, { rate: 0.95 });
      }
      return text;
    }

    function paint() {
      const v = VIEW_BY_ID.get(state.view) || startView;
      scene.innerHTML = sceneMarkup(v);
      scene.setAttribute("aria-label", sceneLabel(v));
      ruleEl.style.display = SK_VIEWS.every((id) => seen.has(id)) ? "grid" : "none";
      guessBtns.forEach((b) => {
        const on = b.dataset.guess === state.guess;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
        if (state.compared) {
          b.setAttribute("aria-disabled", "true");
          b.style.opacity = ".55";
        } else {
          b.removeAttribute("aria-disabled");
          b.style.opacity = "1";
        }
      });
      viewBtns.forEach((b) => {
        const on = b.dataset.view === state.view;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
        if (!state.guess) {
          b.setAttribute("aria-disabled", "true");
          b.style.opacity = ".55";
        } else {
          b.removeAttribute("aria-disabled");
          b.style.opacity = "1";
        }
      });
    }

    function chooseGuess(id) {
      if (!PRED_BY_ID.has(id)) return;
      if (state.compared) {
        api.note(line("guessLocked"));
        return;
      }
      if (id === state.guess) return;
      state.guess = id;
      paint();
      api.readout(say(line("ready")));
      api.note(line("afterGuess"));
    }

    function chooseView(id) {
      if (!VIEW_BY_ID.has(id)) return;
      if (!state.guess) {
        api.readout(say(line("locked")));
        api.note(line("locked"));
        if (guessBtns[0]) guessBtns[0].focus();
        return;
      }
      if (id === state.view) {
        api.note(sideNote(id));
        return;
      }
      const firstSide = id === "sonas" && !state.compared;
      const g = PRED_BY_ID.get(state.guess) || {};
      state.view = id;
      if (firstSide) state.compared = true;
      seen.add(id);

      let text;
      let noteText;
      if (firstSide) {
        if (state.guess === TRUTH_PRED.id) text = line("guessRight");
        else if (Number(g.eyes) > Number(TRUTH_PRED.eyes)) text = line("guessWrongTwo");
        else text = line("guessWrongNone");
        noteText = line("noteSide");
      } else if (id === "priekis") {
        text = line("priekis");
        noteText = line("noteFront");
      } else if (id === "sonas") {
        text = line("sonas");
        noteText = line("noteSide");
      } else {
        text = line("nugara");
        noteText = line("noteBack");
      }

      /* Visos trys pusės pamatytos → viena pažangos žyma (LL-17, LL-29);
         taisyklės žodžiai ateina iš config, o ne iš kodo (LL-34). */
      if (!state.reported && SK_VIEWS.every((v) => seen.has(v))) {
        state.reported = true;
        api.progress({ correct: true });
        noteText = `${line("sameCat")} ${line("ruleOne")} ${line("ruleTwo")}`.trim();
      }

      paint();
      api.readout(say(text));
      api.note(noteText);
    }

    function reset() {
      state.view = startView.id;
      state.guess = "";
      state.compared = false;
      state.said = "";
      /* `reported` TURI būti išvalytas ir šiame modelyje: kitaip antras ciklas
         po „Iš naujo“ baigsis tyliai — vaikas vėl pamatys visas tris puses,
         bet baigties sakinys „Katė ta pati. Pasukai ją, o ne pakeitei.“ ir
         taisyklės tekstas bus praleisti, nes žymė liko nuo pirmo karto.
         Pažangos žymos „Iš naujo“ netrina (LL-16) — tik ši vėliava. */
      state.reported = false;
      seen = new Set([startView.id]);
      paint();
      api.readout(say(line("guess")));
      api.note(line("reset"));
      if (guessBtns[0]) guessBtns[0].focus();
    }

    guessBtns.forEach((b) => b.addEventListener("click", () => chooseGuess(b.dataset.guess)));
    viewBtns.forEach((b) => b.addEventListener("click", () => chooseView(b.dataset.view)));
    resetBtn?.addEventListener("click", reset);

    controls.addEventListener("keydown", (e) => {
      if (e.key === "r" || e.key === "R") {
        reset();
        return;
      }
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const active = document.activeElement;
      const inGuess = guessBtns.indexOf(active);
      const inView = viewBtns.indexOf(active);
      const pool = inGuess >= 0 ? guessBtns : inView >= 0 ? viewBtns : null;
      const from = inGuess >= 0 ? inGuess : inView;
      if (!pool) return;
      e.preventDefault();
      const step = e.key === "ArrowRight" ? 1 : -1;
      pool[(from + step + pool.length) % pool.length].focus();
    });

    paint();
    api.readout(say(line("guess")));
    api.note(line("locked"));
    if (guessBtns[0]) guessBtns[0].focus();

    return () => {};
  },
};

/* ------------------------------------------------------------------ *
 * M-27 — du dažai gimdo naują spalvą (08-du-dazai-gimdo-nauja-spalva).
 *
 * Paletėje tik trys dažai: geltoni, raudoni, mėlyni. Vaikas baksteli
 * du skirtingus dažus, lėkštėje pamato du atskirus taškus, pirma spėja
 * spalvą, tada spaudžia „Maišyti“ ir palygina spėjimą su rezultatu.
 * Modelis keičia tik dažų porą; lėkštė, dažų mygtukų vieta ir taškų
 * dydis nekinta. Rezultatas, spėjimo variantai ir žodžiai imami iš tų
 * pačių `mixes[]` įrašų — todėl spėjimo žymė ir rezultato žymė negali
 * išsiskirti (LL-33), o nesuderintas modelis rodo `broken` (LL-03).
 * ------------------------------------------------------------------ */

const DD_PLATE = "#fdfbf3";
const DD_PLATE_EDGE = "#b9a98c";
const DD_INK = "#2c2620";
const DD_TEXT = "#3a342b";

const DD_REQUIRED = [
  "start", "startNote", "pickSecond", "pickSecondNote", "samePaint",
  "guessPrompt", "guessNote", "locked", "guessDone", "guessDoneNote",
  "guessLocked", "sameMix", "nextPair", "allSeen", "ruleOne", "ruleTwo",
  "reset", "resetNote", "broken", "buttonMix", "buttonReset", "plateLabel",
];

function ddPairKey(a, b) {
  return [String(a), String(b)].sort().join("+");
}

const duDazaiNaujaSpalva = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    const cfg = config || {};
    const PAINTS = Array.isArray(cfg.paints) ? cfg.paints.map((p) => ({
      id: String((p && p.id) || ""),
      label: String((p && p.label) || ""),
      hex: String((p && p.hex) || ""),
    })) : [];
    const MIXES = Array.isArray(cfg.mixes) ? cfg.mixes.map((m) => ({
      pair: Array.isArray(m && m.pair) ? m.pair.map(String) : [],
      result: String((m && m.result) || ""),
      label: String((m && m.label) || ""),
      hex: String((m && m.hex) || ""),
    })) : [];
    const SENT = cfg.sentences && typeof cfg.sentences === "object" ? cfg.sentences : {};
    const line = (key) => (typeof SENT[key] === "string" ? SENT[key] : "");

    const bad = [];
    const fail = (msg, extra) => {
      console.error("du-dazai-nauja-spalva: " + msg, extra || {});
      if (!bad.includes(msg)) bad.push(msg);
    };

    const HEX = /^#[0-9a-f]{6}$/i;
    if (PAINTS.length !== 3) fail("turi būti lygiai trys dažai", { paints: PAINTS.length });
    const paintIds = PAINTS.map((p) => p.id);
    if (paintIds.some((id) => !id) || new Set(paintIds).size !== paintIds.length) {
      fail("dažų ID netinkami", { paintIds });
    }
    for (const p of PAINTS) {
      if (!p.label.trim()) fail("dažas be vardo", { paint: p.id });
      if (!HEX.test(p.hex)) fail("dažo spalva netinkama", { paint: p.id, hex: p.hex });
    }

    const wantPairs = [];
    for (let i = 0; i < PAINTS.length; i += 1) {
      for (let j = i + 1; j < PAINTS.length; j += 1) {
        wantPairs.push(ddPairKey(PAINTS[i].id, PAINTS[j].id));
      }
    }
    const mixByKey = new Map();
    for (const m of MIXES) {
      if (m.pair.length !== 2) {
        fail("maišymo pora neturi dviejų dažų", { pair: m.pair });
        continue;
      }
      const k = ddPairKey(m.pair[0], m.pair[1]);
      if (!wantPairs.includes(k)) {
        fail("pora nėra tarp trijų dažų", { pair: m.pair });
        continue;
      }
      if (mixByKey.has(k)) {
        fail("pora kartojasi", { pair: m.pair });
        continue;
      }
      mixByKey.set(k, m);
    }
    if (wantPairs.length === 3) {
      for (const k of wantPairs) {
        if (!mixByKey.has(k)) fail("trūksta dažų poros", { pair: k });
      }
    }
    const results = MIXES.map((m) => m.result);
    if (results.some((r) => !r) || new Set(results).size !== results.length) {
      fail("rezultatai kartojasi", { results });
    }
    const mixByResult = new Map(MIXES.map((m) => [m.result, m]));
    for (const m of MIXES) {
      if (!m.label.trim()) fail("maišymo įrašas be rezultato vardo", { result: m.result });
      if (!HEX.test(m.hex)) fail("rezultato spalva netinkama", { result: m.result, hex: m.hex });
      const a = PAINTS.find((p) => p.id === m.pair[0]);
      const b = PAINTS.find((p) => p.id === m.pair[1]);
      if (a && b && (m.hex.toLowerCase() === a.hex.toLowerCase()
        || m.hex.toLowerCase() === b.hex.toLowerCase())) {
        fail("rezultatas sutampa su vienu dažu", { result: m.result });
      }
    }
    if (MIXES.length === 3 && new Set(MIXES.map((m) => m.hex.toLowerCase())).size !== 3) {
      fail("rezultatų spalvos nesiskiria", {});
    }

    for (const key of DD_REQUIRED) {
      if (typeof SENT[key] !== "string" || !SENT[key].trim()) fail("trūksta sakinio", { key });
    }
    for (const m of MIXES) {
      for (const key of [
        `result_${m.result}`, `note_${m.result}`,
        `symbol_${m.result}`, `guessRight_${m.result}`,
      ]) {
        if (typeof SENT[key] !== "string" || !SENT[key].trim()) fail("trūksta sakinio", { key });
      }
      for (const other of MIXES) {
        if (other.result === m.result) continue;
        const key = `guessWrong_${other.result}_${m.result}`;
        if (typeof SENT[key] !== "string" || !SENT[key].trim()) fail("trūksta sakinio", { key });
      }
    }

    if (bad.length) {
      stage.innerHTML = `<p class="sim-note" style="margin:0">${esc(line("broken"))}</p>`;
      controls.innerHTML = "";
      api.readout(line("broken"));
      return () => {};
    }

    const state = {
      first: "", second: "", guess: "", mixed: false,
      result: "", reported: false, said: "",
    };
    let seen = new Set();

    /* Geometrija 328×260: etiketė y=22, lėkštė ellipse cx=164 cy=132
       rx=96 ry=56, du taškai cx=136 ir cx=192 (r=24), po maišymo vienas
       taškas cx=164 (r=32), po lėkšte eilutė y=226. Viskas telpa į
       viewBox. Lėkštė yra modelio indas, ne lapas (LL-13 draudimas
       elipsei lapui čia netaikomas). Spalva niekada nėra vienintelis
       informacijos nešėjas: dažai ir rezultatas turi vardus, žodžius ir
       aria-label. */
    stage.innerHTML = `
      <div style="display:grid;gap:.45rem;justify-items:center;width:100%;min-width:0">
        <svg id="dd-scene" viewBox="0 0 328 260" width="100%" role="img" aria-label=""
             style="display:block;max-width:328px;height:auto"></svg>
        <div id="dd-rule" style="display:none;border:2px solid var(--line);border-radius:14px;background:#fdfbf3;padding:.35rem 1rem;text-align:center">
          <div style="font-size:var(--fs-s);font-weight:800">${esc(line("ruleOne"))}</div>
          <div style="font-size:var(--fs-s);font-weight:800;color:var(--ink-soft)">${esc(line("ruleTwo"))}</div>
        </div>
      </div>`;

    controls.innerHTML = `
      <div role="group" aria-label="${esc(line("start"))}" id="dd-paints"
           style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${PAINTS.map((p) => `
          <button class="btn secondary" type="button" data-paint="${esc(p.id)}" aria-pressed="false"
            style="flex:1 1 6.5rem;min-height:56px;min-width:64px;font-size:var(--fs-s);line-height:1.2;display:flex;align-items:center;justify-content:center;gap:.4rem">
            <span aria-hidden="true" style="display:inline-block;width:1.15rem;height:1.15rem;flex:none;border-radius:4px;border:2px solid #2c2620;background:${esc(p.hex)}"></span>${esc(p.label)}</button>`).join("")}
      </div>
      <div role="group" aria-label="${esc(line("guessPrompt"))}" id="dd-guess"
           style="display:none;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        ${MIXES.map((m) => `
          <button class="btn secondary" type="button" data-guess="${esc(m.result)}" aria-pressed="false"
            style="flex:1 1 6rem;min-height:48px;font-size:var(--fs-s);line-height:1.2">${esc(m.label)}</button>`).join("")}
      </div>
      <div style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;width:100%">
        <button class="btn" type="button" id="dd-mix" aria-disabled="true"
          style="min-height:48px;min-width:6rem;font-size:var(--fs-s);opacity:.55">${esc(line("buttonMix"))}</button>
        <button class="btn secondary" type="button" id="dd-reset"
          style="min-height:48px;min-width:6rem;font-size:var(--fs-s)">${esc(line("buttonReset"))}</button>
      </div>`;

    const scene = stage.querySelector("#dd-scene");
    const ruleEl = stage.querySelector("#dd-rule");
    const paintBtns = Array.from(controls.querySelectorAll("[data-paint]"));
    const guessBtns = Array.from(controls.querySelectorAll("[data-guess]"));
    const guessGroup = controls.querySelector("#dd-guess");
    const mixBtn = controls.querySelector("#dd-mix");
    const resetBtn = controls.querySelector("#dd-reset");

    function pairReady() {
      return !!(state.first && state.second && !state.mixed);
    }

    function sceneMarkup() {
      const label = `<text x="164" y="22" text-anchor="middle" font-size="16" font-weight="800" fill="${DD_TEXT}">${esc(line("plateLabel"))}</text>`;
      const plate = `<ellipse cx="164" cy="132" rx="96" ry="56" fill="${DD_PLATE}" stroke="${DD_PLATE_EDGE}" stroke-width="3"/>`;
      let dots = "";
      let symbol = "";
      if (state.mixed) {
        const m = mixByResult.get(state.result);
        if (m) {
          dots = `<circle cx="164" cy="132" r="32" fill="${esc(m.hex)}" stroke="${DD_INK}" stroke-width="2"/>`;
          symbol = `<text x="164" y="226" text-anchor="middle" font-size="16" font-weight="800" fill="${DD_TEXT}">${esc(line("symbol_" + m.result))}</text>`;
        }
      } else {
        const a = PAINTS.find((p) => p.id === state.first);
        const b = PAINTS.find((p) => p.id === state.second);
        if (a && b) {
          dots = `<circle cx="136" cy="132" r="24" fill="${esc(a.hex)}" stroke="${DD_INK}" stroke-width="2"/>`
            + `<circle cx="192" cy="132" r="24" fill="${esc(b.hex)}" stroke="${DD_INK}" stroke-width="2"/>`;
        } else if (a) {
          dots = `<circle cx="136" cy="132" r="24" fill="${esc(a.hex)}" stroke="${DD_INK}" stroke-width="2"/>`;
        }
      }
      return `${label}${plate}${dots}${symbol}`;
    }

    function sceneLabel() {
      const base = line("plateLabel");
      if (state.mixed) {
        const m = mixByResult.get(state.result);
        return m ? `${base}. ${line("result_" + m.result)}` : base;
      }
      const a = PAINTS.find((p) => p.id === state.first);
      const b = PAINTS.find((p) => p.id === state.second);
      if (a && b) return `${base}. ${a.label}, ${b.label}`;
      if (a) return `${base}. ${a.label}`;
      return base;
    }

    function paint() {
      scene.innerHTML = sceneMarkup();
      scene.setAttribute("aria-label", sceneLabel());
      ruleEl.style.display = seen.size >= 3 ? "grid" : "none";
      paintBtns.forEach((b) => {
        const id = b.dataset.paint;
        const on = !state.mixed && (id === state.first || id === state.second);
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
        /* Kai spėjimas užrakinytas, pora irgi užrakinama (LL-331): kitaip
           trečio dažo paspaudimas tyliai išvalydavo spėjimą ir vaikas galėjo
           spėti iš naujo net nepaspausdamas „Iš naujo“. */
        const pairLocked = Boolean(state.guess) && !state.mixed;
        if (pairLocked) b.setAttribute("aria-disabled", "true");
        else b.removeAttribute("aria-disabled");
        b.style.opacity = pairLocked ? ".55" : "1";
      });
      guessGroup.style.display = pairReady() ? "flex" : "none";
      guessBtns.forEach((b) => {
        const on = b.dataset.guess === state.guess;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn" : "btn secondary";
        if (state.guess) {
          b.setAttribute("aria-disabled", "true");
          b.style.opacity = ".55";
        } else {
          b.removeAttribute("aria-disabled");
          b.style.opacity = "1";
        }
      });
      const mixOn = pairReady() && !!state.guess;
      mixBtn.setAttribute("aria-disabled", String(!mixOn));
      mixBtn.style.opacity = mixOn ? "1" : ".55";
    }

    function say(text) {
      if (!text) return "";
      if (text !== state.said) {
        state.said = text;
        api.readout(text);
        api.speak(text, { rate: 0.95 });
      }
      return text;
    }

    function choosePaint(id) {
      if (!PAINTS.some((p) => p.id === id)) return;
      /* Užrakinus spėjimą, dažų poros keitimas išvalytų spėjimą ir jo
         palyginimas su rezultatu netektų prasmės (LL-331). Porą keisti
         galima tik prieš spėjimą, po maišymo arba paspaudus „Iš naujo“. */
      if (state.guess && !state.mixed) {
        api.note(line("guessLocked"));
        return;
      }
      if (state.mixed) {
        state.first = id;
        state.second = "";
        state.guess = "";
        state.mixed = false;
        state.result = "";
        paint();
        say(line("pickSecond"));
        api.note(line("pickSecondNote"));
        return;
      }
      if (!state.first) {
        state.first = id;
        paint();
        say(line("pickSecond"));
        api.note(line("pickSecondNote"));
        return;
      }
      if (state.first === id || state.second === id) {
        api.note(line("samePaint"));
        return;
      }
      if (!state.second) {
        state.second = id;
        state.guess = "";
      } else {
        state.second = id;
        state.guess = "";
      }
      paint();
      say(line("guessPrompt"));
      api.note(line("guessNote"));
    }

    function chooseGuess(id) {
      if (!pairReady() || !mixByResult.has(id)) return;
      if (state.guess) {
        api.note(line("guessLocked"));
        return;
      }
      state.guess = id;
      paint();
      say(line("guessDone"));
      api.note(line("guessDoneNote"));
    }

    function doMix() {
      if (state.mixed) {
        api.note(line("sameMix"));
        return;
      }
      if (!state.first) {
        say(line("start"));
        api.note(line("startNote"));
        if (paintBtns[0]) paintBtns[0].focus();
        return;
      }
      if (!state.second) {
        say(line("pickSecond"));
        api.note(line("pickSecondNote"));
        if (paintBtns[0]) paintBtns[0].focus();
        return;
      }
      if (!state.guess) {
        api.note(line("locked"));
        if (guessBtns[0]) guessBtns[0].focus();
        return;
      }
      const m = mixByKey.get(ddPairKey(state.first, state.second));
      if (!m) {
        api.note(line("broken"));
        return;
      }
      const g = state.guess;
      const wasSeen = seen.has(m.result);
      seen.add(m.result);
      state.mixed = true;
      state.result = m.result;

      const text = g === m.result
        ? line("guessRight_" + m.result)
        : line("guessWrong_" + g + "_" + m.result);
      const finished = seen.size >= 3;
      let noteText;
      if (wasSeen) noteText = line("sameMix");
      else if (finished) noteText = `${line("note_" + m.result)} ${line("allSeen")}`;
      else noteText = `${line("note_" + m.result)} ${line("nextPair")}`;

      if (finished && !state.reported) {
        state.reported = true;
        api.progress({ correct: true });
      }

      paint();
      say(text);
      api.note(noteText);
    }

    function reset() {
      state.first = "";
      state.second = "";
      state.guess = "";
      state.mixed = false;
      state.result = "";
      state.reported = false;
      state.said = "";
      /* Pažangos žyma „Iš naujo“ netrinama (LL-16) — tik vėliava,
         kad antrą kartą po „Iš naujo“ taisyklė vėl būtų pasakyta. */
      seen = new Set();
      paint();
      say(line("reset"));
      api.note(line("resetNote"));
      if (paintBtns[0]) paintBtns[0].focus();
    }

    paintBtns.forEach((b) => b.addEventListener("click", () => choosePaint(b.dataset.paint)));
    guessBtns.forEach((b) => b.addEventListener("click", () => chooseGuess(b.dataset.guess)));
    mixBtn.addEventListener("click", doMix);
    resetBtn.addEventListener("click", reset);

    controls.addEventListener("keydown", (e) => {
      if (e.key === "r" || e.key === "R") {
        reset();
        return;
      }
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const active = document.activeElement;
      const inPaint = paintBtns.indexOf(active);
      const inGuess = guessBtns.indexOf(active);
      const pool = inPaint >= 0
        ? paintBtns
        : (inGuess >= 0 && pairReady() ? guessBtns : null);
      const from = inPaint >= 0 ? inPaint : inGuess;
      if (!pool) return;
      e.preventDefault();
      const step = e.key === "ArrowRight" ? 1 : -1;
      pool[(from + step + pool.length) % pool.length].focus();
    });

    paint();
    say(line("start"));
    api.note(line("startNote"));

    return () => {};
  },
};

export const SIMS = {
  "deme-ir-spalvos": demeIrSpalvos,
  "linijos-storis": linijosStoris,
  "raide-is-daliu": raideIsDaliu,
  "deme-ir-fonas": demeIrFonas,
  "rasto-zingsnis": rastoZingsnis,
  monotipija,
  "skulptura-is-pusiu": skulpturaIsPusiu,
  "du-dazai-nauja-spalva": duDazaiNaujaSpalva,
};
