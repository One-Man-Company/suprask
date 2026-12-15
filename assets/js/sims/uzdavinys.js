/**
 * Uždavinio simuliacijos (1 klasė): klausimas renka veiksmą.
 *
 * Modelio idėja: paveikslėlis ir skaičiai NESIKEIČIA — keičiasi tik klausimas.
 * Vaikas pasirenka klausimą („Kiek liko?“, „Kiek iš viso?“, „Kiek nuskrido?“),
 * tada pasirenka veiksmą (sudėti, atimti, nereikia), ir pamato, ar jo spėjimas
 * atitinka klausimą. Spėjimas lieka matomas greta rezultato (LL-15): jo
 * nepakeičia nei kitas klausimas, nei naujas bandymas, kol vaikas nepasirenka
 * pats.
 *
 * Klaidinga nuostata (LL-28): „veiksmą pasako skaičiai“ — vaikas, išgirdęs
 * 8 ir 3, visada atima arba suda, taip pat ir tada, kai klausiama apie tai, kas
 * sąlygoje jau pasakyta. Trečiasis klausimas („Kiek nuskrido?“) yra tas
 * prieštaraujantis pavyzdys: teisingas veiksmas — jokio.
 *
 * Scena surenkama iš `art.js` dalių (LL-13): art.defs/sun/cloud/hills/plank/
 * grass ir art.bird — atpažįstamas paukštis, kurį galima suskaičiuoti.
 */

import { art } from "./art.js";

const QUESTION_KEYS = ["liko", "viso", "nuskrido"];
const ACTION_KEYS = ["sudeti", "atimti", "pasakyta"];

const ACTION_LABEL = {
  sudeti: "Sudėti (+)",
  atimti: "Atimti (−)",
  pasakyta: "Jau pasakyta",
};

/* Kuris veiksmas atsako į kurį klausimą. Tai vienintelė taisyklė, kurią
   modelis moko: klausimas, o ne skaičiai, pasirenka veiksmą. */
const CORRECT = {
  liko: "atimti",
  viso: "sudeti",
  nuskrido: "pasakyta",
};

const CHIP_LABEL = { liko: "Liko", viso: "Iš viso", nuskrido: "Nuskrido" };

const klausimasRenkaVeiksma = {
  mount({ stage, controls, api, config }) {
    const S = config.sentences || {};
    const TOTAL = Number(config.total) || 8;
    const STAY = Number(config.stay) || 5;
    const FLY = Number(config.fly) || 3;
    const ANSWER = { liko: STAY, viso: TOTAL, nuskrido: FLY };

    let q = null;        // pasirinktas klausimas
    let a = null;        // paskutinis pasirinktas veiksmas
    const solved = new Set();  // kuriems klausimams jau rastas teisingas veiksmas
    let reported = false;

    stage.innerHTML = `
      <div style="width:100%;max-width:30rem;margin:0 auto;min-width:0">
        <p id="uk-story" class="sim-note"
           style="margin:0 0 .35rem;text-align:center;font-weight:800;line-height:1.3"></p>
        <svg id="uk-scene" viewBox="0 0 360 240" width="100%" role="img"
             style="display:block;width:100%;height:auto"></svg>
        <p id="uk-eq"
           style="margin:.55rem 0 .1rem;text-align:center;font-family:var(--font-head);font-weight:900;font-size:1.35rem;line-height:1.15;min-height:1.6rem"></p>
        <p id="uk-guess" class="sim-note" style="margin:0;text-align:center;min-height:1.3rem"></p>
        <div id="uk-chips" style="display:flex;gap:.35rem;justify-content:center;flex-wrap:wrap;margin-top:.45rem"></div>
      </div>`;

    controls.innerHTML = `
      <div style="width:100%;max-width:30rem;margin:0 auto;display:grid;gap:.55rem;min-width:0">
        <div style="min-width:0">
          <span class="sim-note" style="display:block;font-weight:800;margin-bottom:.2rem">1. Pasirink klausimą</span>
          <div id="uk-qs" role="group" aria-label="Klausimas" style="display:grid;gap:.35rem;min-width:0"></div>
        </div>
        <div style="min-width:0">
          <span class="sim-note" style="display:block;font-weight:800;margin-bottom:.2rem">2. Ką darysi?</span>
          <div id="uk-as" role="group" aria-label="Veiksmas"
               style="display:grid;grid-template-columns:repeat(auto-fit,minmax(7.5rem,1fr));gap:.35rem;min-width:0"></div>
        </div>
        <button type="button" class="btn ghost" id="uk-reset" style="min-height:48px">Iš naujo</button>
      </div>`;

    const svgEl = stage.querySelector("#uk-scene");
    const storyEl = stage.querySelector("#uk-story");
    const eqEl = stage.querySelector("#uk-eq");
    const guessEl = stage.querySelector("#uk-guess");
    const chipsEl = stage.querySelector("#uk-chips");
    const qBox = controls.querySelector("#uk-qs");
    const aBox = controls.querySelector("#uk-as");

    storyEl.textContent = S.story || "";

    /* --- klausimų ir veiksmų mygtukai --------------------------------- */
    qBox.innerHTML = QUESTION_KEYS.map((key) => `
      <button type="button" class="btn secondary uk-q" data-key="${key}" aria-pressed="false"
              aria-label="${S[`q-${key}`] || key}"
              style="min-height:48px;width:100%;text-align:left;line-height:1.2">
        ${S[`q-${key}`] || key}
      </button>`).join("");

    aBox.innerHTML = ACTION_KEYS.map((key) => `
      <button type="button" class="btn secondary uk-a" data-key="${key}" aria-pressed="false"
              style="min-height:48px;width:100%;min-width:0;padding:.3rem .4rem;font-size:.95rem">
        ${ACTION_LABEL[key]}
      </button>`).join("");

    /* --- piešimas ------------------------------------------------------ */
    function focusKey() {
      if (!q || !a) return "both";
      if (CORRECT[q] !== a) return "both";
      if (q === "liko") return "sit";
      if (q === "nuskrido") return "fly";
      return "both";
    }

    function scene() {
      const focus = focusKey();
      const sitOp = focus === "fly" ? 0.32 : 1;
      const flyOp = focus === "sit" ? 0.32 : 1;
      svgEl.setAttribute("aria-label",
        `Ant tvoros sėdi ${STAY} paukščiai, virš jos skrenda ${FLY}.`);
      svgEl.innerHTML = `
        ${art.defs("uk")}
        <rect x="0" y="0" width="360" height="240" rx="16" fill="url(#uk-sky)"/>
        ${art.sun(308, 42, 16, "uk")}
        ${art.cloud(70, 44, 1)}
        ${art.cloud(178, 26, 0.7, 0.85)}
        ${art.hills(360, 176)}
        ${art.grass(34, 232, 1.1)}
        ${art.grass(330, 236, 0.95)}
        ${art.grass(190, 238, 0.8)}
        <g opacity="${sitOp}">
          ${art.plank(52, 234, 56, 11, 90)}
          ${art.plank(308, 234, 56, 11, 90)}
          ${art.plank(18, 196, 324, 12)}
          ${[92, 146, 200, 254, 300].map((x) => art.bird(x, 184, 0.95, "sedi")).join("")}
        </g>
        <g opacity="${flyOp}">
          ${art.bird(148, 96, 0.8, "skrenda")}
          ${art.bird(212, 66, 0.72, "skrenda")}
          ${art.bird(284, 104, 0.66, "skrenda")}
        </g>`;
    }

    function numbersFor(actionKey) {
      if (actionKey === "sudeti") return `${STAY} + ${FLY} = ${TOTAL}`;
      if (actionKey === "atimti") return `${TOTAL} − ${FLY} = ${STAY}`;
      return "—";
    }

    function paintChips() {
      chipsEl.innerHTML = QUESTION_KEYS.map((key) => {
        const known = solved.has(key);
        const value = known ? String(ANSWER[key]) : "?";
        const on = known ? "background:var(--paper-2);border-color:var(--line)" : "";
        return `<span style="display:inline-flex;align-items:center;gap:.3rem;padding:.2rem .55rem;
          border:2px solid var(--line);border-radius:999px;font-size:.85rem;font-weight:700;${on}">
          ${CHIP_LABEL[key]}: <strong>${value}</strong></span>`;
      }).join("");
    }

    function markButtons() {
      controls.querySelectorAll(".uk-q").forEach((btn) => {
        const on = btn.dataset.key === q;
        btn.setAttribute("aria-pressed", String(on));
        btn.className = on ? "btn uk-q" : "btn secondary uk-q";
      });
      controls.querySelectorAll(".uk-a").forEach((btn) => {
        const on = btn.dataset.key === a;
        btn.setAttribute("aria-pressed", String(on));
        btn.className = on ? "btn uk-a" : "btn secondary uk-a";
      });
    }

    function paint() {
      scene();
      markButtons();
      paintChips();
      eqEl.textContent = a ? numbersFor(a) : "";
      guessEl.textContent = a ? `${S.guess || ""} ${ACTION_LABEL[a]}`.trim() : "";
      if (q && a) {
        api.readout(`Klausimas: ${S[`q-${q}`] || ""} Tavo spėjimas: ${ACTION_LABEL[a]}.`);
      } else {
        api.readout(S.ask || "");
      }
    }

    /* --- veiksmai ------------------------------------------------------ */
    function evaluate() {
      const line = S[`${q}-${a}`] || "";
      if (CORRECT[q] === a) solved.add(q);
      paint();
      if (line) {
        api.note(line);
        api.speak(line);
      }
      if (solved.size === QUESTION_KEYS.length && !reported) {
        reported = true;
        api.progress({ correct: true });
        if (S.done) {
          api.note(`${line} ${S.done}`.trim());
          api.speak(S.done);
        }
      }
    }

    qBox.querySelectorAll(".uk-q").forEach((btn) => {
      btn.addEventListener("click", () => {
        q = btn.dataset.key;
        a = null;
        paint();
        api.note(S.ask || "");
      });
    });

    aBox.querySelectorAll(".uk-a").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!q) {
          /* Niekas neužrakinta (LL-04): pasakome, ko trūksta, o ne tyliai
             nieko neįvykdome. */
          if (S.pickQuestion) {
            api.note(S.pickQuestion);
            api.speak(S.pickQuestion);
          }
          return;
        }
        a = btn.dataset.key;
        evaluate();
      });
    });

    controls.querySelector("#uk-reset").addEventListener("click", () => {
      q = null;
      a = null;
      solved.clear();
      reported = false;   /* antras ciklas vėl sulauks baigties sakinio (LL-32) */
      paint();
      if (S.reset) {
        api.note(S.reset);
        api.speak(S.reset);
      }
    });

    paint();
    api.note(S.ask || "");
    api.speak(S.story || "");
    return null;
  },
};

/**
 * Poros ir skirtumas (1 klasė): kiek vienu daugiau, kiek vienu mažiau.
 *
 * Modelio idėja: dvi eilės stovi viena priešais kitą (šeši vaikai ir keturi
 * kamuoliai). Kol poros nesudėtos, skirtumo nesimato — matomi tik du
 * skaičiai. Vaikas spaudžia „Sujunk porą“: poros susidaro po vieną, o likę
 * be poros vaikai pažymimi. Būtent jie ir yra skirtumas.
 *
 * Klaidinga nuostata (LL-28): „jei klausia, kiek daugiau, atsakymas yra
 * didesnis skaičius arba reikia sudėti abi eiles“. Spėjimo mygtukai
 * sąmoningai siūlo būtent šiuos du skaičius (6 ir 10), o modelis parodo
 * trečią — porų trūkumą (2). Spėjimas įrašomas ir palyginamas, o ne
 * pametamas (LL-15, LL-33): palyginimas skaitomas iš įrašytos reikšmės,
 * ne iš pirmo pavyzdžio.
 *
 * Antra dalis — tas pats skirtumas klausiamas atvirkščiai („kiek mažiau“):
 * vaikas mato, kad abu klausimai rodo į tą patį skaičių, o ne į du
 * skirtingus. Pažanga žymima tik po atvirkštinio palyginimo (LL-29), o
 * didysis tekstas visada sako, kas dabar matoma, o ne ką jau įvykdė
 * (LL-264).
 *
 * Scena surenkama iš `art.js` dalių (LL-13): `art.defs`, `art.kid`,
 * `art.ball`, `art.grass`. Vaikas ir kamuolys yra atpažįstami daiktai, o ne
 * dėmės — porą turi būti galima suskaičiuoti akimis.
 */

/* Vaikų marškinėlių spalvos. Spalva čia nieko nereiškia (standartas §4.4):
   porą rodo jungtis, o likusį be poros — brūkšniuotas rėmelis. Geometrija
   surašyta vienoje vietoje: kolonos, eilutės ir jungties galai skaičiuojami
   iš tų pačių skaičių, kad jungtis nesibaigtų ore, o rėmelis neužkliūtų
   kaimyninės kolonos (LL-03, LL-13). */
const PS_KID_COLORS = ["#ff8a3d", "#4f7fbf", "#8a63b8", "#3f9a6d", "#c85c4a", "#b8862f"];
const PS_VIEW_W = 360;
const PS_VIEW_H = 320;
const PS_X0 = 44;         // pirmos kolonos centras
const PS_STEP = 54.4;     // (360 − 2 × 44) / 5 = 54,4 — šešios kolonos telpa
const PS_KID_SCALE = 1.9; /* `art.kid` yra 16 vienetų pločio ir 40 aukščio
                             brėžinys, todėl 1,9 leidžia figūrėlę atpažinti
                             360 px ekrane (apie 30 vienetų pločio), o tarpas
                             tarp kolonų lieka 24 vienetai. */
const PS_KID_H = 44.2;    // `art.kid` tikrasis aukštis (getBBox: −44,1 … 0), ne 40
const PS_KID_HALF_W = 8;  // `art.kid` pusė pločio brėžinio vienetais
const PS_HILL_Y = 118;    // pievos horizontas — nuo čia žemė
const PS_KID_FEET = 168;  // vaikų pėdos ant pievos
const PS_BALL_CY = 248;   // kamuoliai guli priekyje, tose pačiose kolonose
const PS_BALL_R = 20;

const porosIrSkirtumas = {
  mount({ stage, controls, api, config }) {
    const S = config.sentences || {};
    const L = config.label || {};
    /* Proza — tik iš `config.sentences` (LL-42): kiekvienas sakinys turi
       garso įrašą, o ne kietai įrašytą eilutę kode. */
    const line = (key) => (typeof S[key] === "string" ? S[key].trim() : "");
    const lab = (key, fallback) => {
      const v = typeof L[key] === "string" ? L[key].trim() : "";
      return v || fallback || "";
    };

    const KIDS = Math.round(Number(config.kids) || 6);
    const BALLS = Math.round(Number(config.balls) || 4);
    /* Scena turi likti įskaitoma 360 px ekrane. Šešios kolonos yra didžiausia,
       kai vaiko figūrėlė dar aukštesnė už 30 px ir tarpai tarp jų lieka. */
    if (!(KIDS >= 2 && BALLS >= 1 && KIDS <= 6 && BALLS < KIDS)) {
      console.error("poros-ir-skirtumas: netinkamas eilių skaičius", { KIDS, BALLS });
      stage.innerHTML = `<p class="sim-note" style="margin:0">${line("broken")}</p>`;
      controls.innerHTML = "";
      api.readout(line("broken"));
      return null;
    }
    const PAIRS = Math.min(KIDS, BALLS);
    const DIFF = KIDS - BALLS;

    /* Komponentas prašo sakinių per `line(...)` — visų jų sąrašas yra čia.
       Jei modulis vieno neturi, `line()` grąžina "", o `readout` tampa
       tuščias: vaikas po veiksmo negauna nei teksto, nei balso, ir klaida
       niekur nepranešama (LL-33, LL-307). Todėl raktai lyginami įkeliant. */
    const REQUIRED = [
      "start", "guessAsk", "guessTaken", "pairAsk", "pairFirst", "pairOne",
      "pairDone", "noMorePairs", "guessBig", "guessSum", "guessDiff",
      "reverseFirst", "reverseAnswer", "done", "reset", "broken",
    ];
    const missing = REQUIRED.filter((k) => !line(k));
    if (missing.length) {
      console.error(`poros-ir-skirtumas: trūksta sakinių „${missing.join("“, „")}“`, config);
      const fallback = "Scena nesuderinta su eilėmis.";
      stage.innerHTML = `<p class="sim-note" style="margin:0">${line("broken") || fallback}</p>`;
      controls.innerHTML = "";
      api.readout(line("broken") || fallback);
      return null;
    }

    const state = { guess: null, pairs: 0, reversed: false, reported: false };

    stage.innerHTML = `
      <div style="width:100%;max-width:30rem;margin:0 auto;min-width:0">
        <p style="margin:0 0 4px;font-size:16px;font-weight:800;line-height:1.2;text-align:center">
          ${lab("rows", "Vaikai viršuje, kamuoliai apačioje")}
        </p>
        <svg id="ps-scene" viewBox="0 0 ${PS_VIEW_W} ${PS_VIEW_H}" width="100%" role="img"
             aria-label="" style="display:block;width:100%;height:auto"></svg>
      </div>`;

    controls.innerHTML = `
      <div style="width:100%;max-width:30rem;margin:0 auto;display:grid;gap:8px;min-width:0">
        <div role="group" aria-label="${lab("guessGroup", "Spėk, kiek vaikų daugiau")}"
             style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;min-width:0">
          <button type="button" class="btn secondary ps-guess" data-v="big" aria-pressed="false"
                  style="min-height:52px;min-width:0;padding:.35rem .3rem;font-size:20px;line-height:1.1">${KIDS}</button>
          <button type="button" class="btn secondary ps-guess" data-v="sum" aria-pressed="false"
                  style="min-height:52px;min-width:0;padding:.35rem .3rem;font-size:20px;line-height:1.1">${KIDS + BALLS}</button>
          <button type="button" class="btn secondary ps-guess" data-v="diff" aria-pressed="false"
                  style="min-height:52px;min-width:0;padding:.35rem .3rem;font-size:20px;line-height:1.1">${DIFF}</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(8.5rem,1fr));gap:8px;min-width:0">
          <button type="button" class="btn" id="ps-pair"
                  style="min-height:52px;min-width:0;padding:.35rem .5rem;line-height:1.15">${lab("pair", "Sujunk porą")}</button>
          <button type="button" class="btn secondary" id="ps-reverse"
                  style="min-height:52px;min-width:0;padding:.35rem .5rem;line-height:1.15">${lab("reverse", "Klausk atvirkščiai")}</button>
          <button type="button" class="btn ghost" id="ps-reset"
                  style="min-height:52px;min-width:0;padding:.35rem .5rem;line-height:1.15">${lab("reset", "Iš naujo")}</button>
        </div>
      </div>`;

    const svgEl = stage.querySelector("#ps-scene");
    const pairBtn = controls.querySelector("#ps-pair");
    const reverseBtn = controls.querySelector("#ps-reverse");
    const guessBtns = [...controls.querySelectorAll(".ps-guess")];

    /* --- scena statoma VIENĄ kartą -------------------------------- */
    /* Dvi eilės viena po kitos tose pačiose kolonose: priekyje (aukščiau)
       vaikai, žemiau — kamuoliai. Porą rodo vertikali jungtis toje pačioje
       kolonoje, o ne skaičius šalia. Jungtis eina nuo vaiko pėdų iki kamuolio
       viršaus, todėl nesibaigia ore ir neužkloja nei vieno, nei kito
       (LL-03, LL-24). Kolonų centrai skaičiuojami vienoje vietoje, kad
       vaikas, kamuolys ir jungtis visada būtų toje pačioje x. */
    const colX = (i) => PS_X0 + i * PS_STEP;
    const linkTop = PS_KID_FEET - 4;
    const linkBottom = PS_BALL_CY - PS_BALL_R;
    let markup = `${art.defs("ps")}
      <rect x="0" y="0" width="${PS_VIEW_W}" height="${PS_VIEW_H}" rx="16" fill="url(#ps-sky)"/>
      ${art.sun(316, 40, 15, "ps")}
      ${art.cloud(60, 46, 0.9)}${art.cloud(232, 28, 0.7, 0.85)}
      ${art.hills(PS_VIEW_W, PS_HILL_Y)}
      ${art.grass(18, PS_HILL_Y + 16, 1.2)}${art.grass(342, PS_HILL_Y + 18, 1)}
      ${art.grass(176, PS_VIEW_H - 8, 1)}`;
    for (let i = 0; i < KIDS; i += 1) {
      const x = colX(i);
      const hasBall = i < BALLS;
      markup += `
        <g data-col="${i}">
          <path class="ps-link" d="M${x} ${linkTop} L${x} ${linkBottom}"
                fill="none" stroke="#2f7fa8" stroke-width="4" stroke-linecap="round"
                stroke-dasharray="7 7" opacity="0"/>
          ${art.kid(x, PS_KID_FEET, PS_KID_SCALE, PS_KID_COLORS[i % PS_KID_COLORS.length])}
          ${hasBall ? `<g class="ps-ball">${art.ball(x, PS_BALL_CY, PS_BALL_R,
                             "#f2cf94", "#a9793f")}</g>` : ""}
          <g class="ps-mark" opacity="0">
            <rect x="${x - PS_KID_HALF_W * PS_KID_SCALE - 4}"
                  y="${PS_KID_FEET - PS_KID_H * PS_KID_SCALE - 4}"
                  width="${PS_KID_HALF_W * 2 * PS_KID_SCALE + 8}"
                  height="${PS_KID_H * PS_KID_SCALE + 8}" rx="14"
                  fill="#ffd976" fill-opacity=".28" stroke="#a9650f" stroke-width="3"
                  stroke-dasharray="8 6"/>
          </g>
          ${hasBall ? "" : `<circle class="ps-gap" cx="${x}" cy="${PS_BALL_CY}" r="${PS_BALL_R + 6}"
                fill="none" stroke="#a9650f" stroke-width="3" stroke-dasharray="7 6" opacity="0"/>`}
        </g>`;
    }
    svgEl.innerHTML = markup;

    const links = [...svgEl.querySelectorAll(".ps-link")];
    const marks = [...svgEl.querySelectorAll(".ps-mark")];
    const gaps = [...svgEl.querySelectorAll(".ps-gap")];

    /* --- būsena --------------------------------------------------- */
    const finished = () => state.pairs >= PAIRS;

    function guessLine() {
      /* Palyginimas skaitomas iš ĮRAŠYTOS reikšmės, o ne rašomas pagal
         pirmą variantą (LL-33). */
      if (state.guess === KIDS) return line("guessBig");
      if (state.guess === KIDS + BALLS) return line("guessSum");
      if (state.guess === DIFF) return line("guessDiff");
      return "";
    }

    function paintScene() {
      links.forEach((el, i) => { el.style.opacity = i < state.pairs ? "1" : "0"; });
      marks.forEach((el, i) => {
        /* Rėmelis rodomas TIK po to, kai poros sudėtos: anksčiau jis
           parodytų „be poros“ dar nesujungtą eilutę ir klaidintų. */
        el.style.opacity = finished() && i >= state.pairs ? "1" : "0";
      });
      /* Tuščia vieta po vaiku be kamuolio žymima TIK pasibaigus poroms:
         prieš tai ji atrodytų kaip praleistas kamuolys, o ne kaip skirtumas
         (LL-17 — būsena rodo ne tai, kas jau įvyko). */
      gaps.forEach((el) => { el.style.opacity = finished() ? "1" : "0"; });
      /* Lietuvių kalboje skaičius keičia daiktavardžio formą (1 pora, 2 poros,
       10 porų) — ekrano skaitytuvas skaito būtent šį sakinį, todėl forma
       parenkama, o ne priklijuojama bendra (LL-31 šeima). */
      const pairPhrase = state.pairs === 0
        ? "Porų dar nėra"
        : (state.pairs === 1 ? "Sudėta 1 pora" : `Sudėtos ${state.pairs} poros`);
      svgEl.setAttribute("aria-label",
        `${KIDS} vaikai viršuje, ${BALLS} kamuoliai apačioje. ${pairPhrase}.`);
    }

    function readoutLine() {
      if (!state.guess) return line("guessAsk");
      if (!finished()) return line("pairAsk");
      if (!state.reversed) return line("pairDone");
      return line("reverseAnswer");
    }

    function paint() {
      paintScene();
      guessBtns.forEach((btn) => {
        const own = btn.dataset.v === "big" ? KIDS
          : btn.dataset.v === "sum" ? KIDS + BALLS : DIFF;
        const on = state.guess === own;
        btn.setAttribute("aria-pressed", String(on));
        btn.className = on ? "btn ps-guess" : "btn secondary ps-guess";
      });
      api.readout(readoutLine());
    }

    function note(text) {
      if (!text) return;
      api.note(text);
      api.speak(text);
    }

    /* --- veiksmai -------------------------------------------------- */
    guessBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.guess = btn.dataset.v === "big" ? KIDS
          : btn.dataset.v === "sum" ? KIDS + BALLS : DIFF;
        paint();
        if (finished()) {
          note(`${line("pairDone")} ${guessLine()}`.trim());
        } else {
          note(line("guessTaken"));
        }
      });
    });

    pairBtn.addEventListener("click", () => {
      if (!state.guess) {
        /* Niekas neužrakinta tyliai (LL-04): pasakome, ko trūksta. */
        note(line("pairFirst"));
        return;
      }
      if (finished()) {
        note(line("noMorePairs"));
        return;
      }
      state.pairs += 1;
      paint();
      if (finished()) {
        note(`${line("pairDone")} ${guessLine()}`.trim());
      } else {
        note(line("pairOne"));
      }
    });

    reverseBtn.addEventListener("click", () => {
      if (!finished()) {
        note(line("reverseFirst"));
        return;
      }
      if (state.reversed) {
        note(line("reverseAnswer"));
        return;
      }
      state.reversed = true;
      paint();
      note(line("reverseAnswer"));
      if (!state.reported) {
        state.reported = true;
        /* Pažanga — tik po atvirkštinio palyginimo (LL-29): dvi poros
           mažiau už visą ciklą negali reikšti „atlikta“. */
        api.progress({ correct: true });
        api.note(line("done"));
        api.speak(line("done"));
      }
    });

    controls.querySelector("#ps-reset").addEventListener("click", () => {
      state.guess = null;
      state.pairs = 0;
      state.reversed = false;
      state.reported = false;   /* antras ciklas vėl sulauks baigties sakinio */
      paint();
      note(line("reset"));
    });

    paint();
    api.note(line("start"));
    api.speak(line("start"));
    return null;
  },
};

export const SIMS = {
  "klausimas-renka-veiksma": klausimasRenkaVeiksma,
  "poros-ir-skirtumas": porosIrSkirtumas,
};
