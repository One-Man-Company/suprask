import { art } from "./art.js";
/**
 * Žaidimų teorijos simuliacijos (1 klasė).
 * Principas: sąvoka „sąžininga“, „bendradarbiauti“, „tikimybė“ parodoma kaip žaidimas,
 * kuriame vaikas pats priima sprendimus ir mato jų pasekmes abiem pusėms.
 */

/* ------------------------------------------------------------------ */
/* 1. Sąžiningas dalijimasis (dalink ir rinkis)                        */
/* ------------------------------------------------------------------ */
const saziningasDalijimasis = {
  mount({ stage, controls, api }) {
    const SLICES = 8;
    const R = 92;
    const CX = 110;
    const CY = 110;
    const FILL = { a: "#5aa9e6", b: "#ffc94d", "": "#f7e6cf" };

    /* Modelis: dalija VAIKAS, o renkasi DRAUGAS pirmas. Todėl krūvos
       vadinamos „pirma“ ir „antra“, ne „tu“ ir „draugas“: dalintojas nežino,
       kurią gaus — būtent todėl verta dalinti lygiai.
       Senoji versija krūvas vadino „Tu / Draugas“, o žodį „Sąžininga!“ ir
       pažangą skelbė TIK tada, kai po 4. Taip ji mokė priešingai tam, ką
       žada pats modulis: antras rezultatas — „Pastebiu, kad sąžininga ne
       visada reiškia po lygiai“, trečias žingsnis ir pavyzdys — „vienas
       dalija, kitas renkasi pirmas“. Simuliacijoje taisyklės nebuvo nė
       viename etape, o nelygus padalijimas buvo tik moralizuojamas
       („Kaip jaustųsi draugas?“), neužleidžiant pasekmei kalbėti. */
    const owners = new Array(SLICES).fill(null); // null | "a" | "b"
    const seen = { equal: false, unequal: false };
    let choice = null; // { friend: "a"|"b", friendN, mineN, equal } | null
    let reported = false;

    stage.innerHTML = `
      <div style="text-align:center;min-width:0;max-width:100%;box-sizing:border-box">
        <svg id="sd-cake" viewBox="0 0 220 220" role="img"
             style="display:block;width:100%;max-width:min(78vw,300px);height:auto;margin:0 auto"></svg>
        <p id="sd-count" style="font-family:var(--font-head);font-weight:900;font-size:1.05rem;margin:.45rem 0 0"></p>
        <div id="sd-result" style="display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;margin-top:.55rem"></div>
      </div>`;
    controls.innerHTML = `
      <button class="btn" id="sd-choose">Draugas renkasi pirmas</button>
      <button class="btn ghost" id="sd-reset">Iš naujo</button>`;
    const svg = stage.querySelector("#sd-cake");
    const countEl = stage.querySelector("#sd-count");
    const resultEl = stage.querySelector("#sd-result");

    const pileN = (k) => owners.filter((o) => o === k).length;
    const gab = (n) => (n % 10 === 1 && n % 100 !== 11 ? "gabaliukas" : "gabaliukai");
    const pt = (angle) => {
      const rad = (angle * Math.PI) / 180;
      return [CX + R * Math.cos(rad), CY + R * Math.sin(rad)];
    };
    const angleOf = (i) => (360 / SLICES) * i - 90;

    function segPath(i) {
      const a0 = angleOf(i);
      const a1 = a0 + 360 / SLICES;
      const [x0, y0] = pt(a0);
      const [x1, y1] = pt(a1);
      return `M${CX},${CY} L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z`;
    }

    /* Skiriamoji žymė yra FORMA, ne spalva: pirma krūva — taškas, antra —
       tuščias žiedas. Ji turi `pointer-events:none`, nes kitaip žymė
       uždengtų gabaliuko vidurį ir dalis paspaudimų dingtų (LL-03). */
    function mark(i, owner) {
      if (!owner) return "";
      const rad = ((angleOf(i) + 360 / SLICES / 2) * Math.PI) / 180;
      const x = (CX + R * 0.58 * Math.cos(rad)).toFixed(1);
      const y = (CY + R * 0.58 * Math.sin(rad)).toFixed(1);
      return owner === "a"
        ? `<circle cx="${x}" cy="${y}" r="6.5" fill="#2a3442" style="pointer-events:none"/>`
        : `<circle cx="${x}" cy="${y}" r="5.4" fill="none" stroke="#2a3442" stroke-width="3" style="pointer-events:none"/>`;
    }

    const cardMark = (k) => (k === "a"
      ? `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" style="flex:0 0 auto"><circle cx="10" cy="10" r="6" fill="#2a3442"/></svg>`
      : `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" style="flex:0 0 auto"><circle cx="10" cy="10" r="5.4" fill="none" stroke="#2a3442" stroke-width="2.6"/></svg>`);

    const sliceName = (i) => owners[i] === "a" ? "pirma krūva" : owners[i] === "b" ? "antra krūva" : "be krūvos";

    function draw() {
      const a = pileN("a");
      const b = pileN("b");
      const left = SLICES - a - b;

      let shapes = `<circle cx="${CX}" cy="${CY}" r="${R + 8}" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="4 6" style="pointer-events:none"/>`;
      for (let i = 0; i < SLICES; i += 1) {
        shapes += `
          <path d="${segPath(i)}" fill="${FILL[owners[i] || ""]}" stroke="var(--paper-2)" stroke-width="3" style="pointer-events:none"/>
          ${mark(i, owners[i])}
          <path class="piece" data-i="${i}" d="${segPath(i)}" fill="transparent" role="button" tabindex="0"
                aria-label="Gabaliukas ${i + 1}: ${sliceName(i)}" style="cursor:pointer"/>`;
      }
      shapes += `<circle cx="${CX}" cy="${CY}" r="6" fill="var(--ink-faint)" style="pointer-events:none"/>`;
      svg.innerHTML = shapes;

      countEl.textContent = `Pirma krūva ${a} · Antra krūva ${b} · Be krūvos ${left}`;

      if (choice) {
        resultEl.innerHTML = `
          <div style="flex:1 1 7rem;min-width:0;border:2px solid var(--line);border-radius:.8rem;padding:.45rem .4rem;background:var(--paper);display:grid;justify-items:center;gap:.1rem">
            <div style="display:flex;align-items:center;gap:.35rem;font-size:.9rem;font-weight:800;color:var(--ink-soft)">${cardMark(choice.friend)} Draugas paėmė</div>
            <div style="font-family:var(--font-head);font-size:1.6rem;font-weight:900">${choice.friendN}</div>
          </div>
          <div style="flex:1 1 7rem;min-width:0;border:2px solid var(--line);border-radius:.8rem;padding:.45rem .4rem;background:var(--paper-2);display:grid;justify-items:center;gap:.1rem">
            <div style="display:flex;align-items:center;gap:.35rem;font-size:.9rem;font-weight:800;color:var(--ink-soft)">${cardMark(choice.friend === "a" ? "b" : "a")} Tau liko</div>
            <div style="font-family:var(--font-head);font-size:1.6rem;font-weight:900">${choice.mineN}</div>
          </div>`;
      } else {
        resultEl.innerHTML = "";
      }

      let text;
      let note;
      if (choice) {
        text = `Draugas paėmė ${choice.friendN}. Tau liko ${choice.mineN}.`;
        note = choice.equal
          ? (seen.unequal ? "Po lygiai tau liko tiek pat. Abu atvejus jau matei." : "Po lygiai tau liko tiek pat. Pabandyk nelygias krūvas.")
          : (seen.equal ? "Kas dalija, tas nepasirenka pirmas. Dabar žinai." : "Kas dalija, tas nepasirenka pirmas.");
      } else if (left > 0) {
        text = `Vienoje ${a}, kitoje ${b}. Liko ${left} ${gab(left)}.`;
        note = "Bakstelėk gabaliuką: pirma krūva, antra, paskui atgal.";
      } else {
        text = `Vienoje ${a}, kitoje ${b}.`;
        note = "Dabar spausk „Draugas renkasi pirmas“.";
      }

      svg.setAttribute(
        "aria-label",
        choice
          ? `Tortas padalintas į dvi krūvas. Draugas paėmė ${choice.friendN}, tau liko ${choice.mineN}.`
          : `Tortas padalintas: pirma krūva ${a}, antra ${b}, be krūvos ${left}.`
      );
      api.readout(text);
      api.note(note);

      if (seen.equal && seen.unequal && !reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function flip(i) {
      const cur = owners[i];
      owners[i] = cur === null ? "a" : cur === "a" ? "b" : null;
      /* Pakeitus padalijimą, ankstesnis draugo pasirinkimas nebegalioja:
         kitaip ekrane liktų skaičiai, kurių tortas nebeatitinka (LL-15). */
      choice = null;
      draw();
    }

    function choose() {
      const a = pileN("a");
      const b = pileN("b");
      const left = SLICES - a - b;
      if (left > 0) {
        api.note(`Dar ${left} ${gab(left)} nepadėta. Padalink visą tortą.`);
        return;
      }
      if (a === b) {
        choice = { friend: "a", friendN: a, mineN: b, equal: true };
        seen.equal = true;
      } else {
        const friend = a > b ? "a" : "b";
        choice = { friend, friendN: Math.max(a, b), mineN: Math.min(a, b), equal: false };
        seen.unequal = true;
      }
      draw();
    }

    svg.addEventListener("click", (e) => {
      const el = e.target.closest("[data-i]");
      if (el) flip(Number(el.dataset.i));
    });
    svg.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const el = e.target.closest("[data-i]");
      if (!el) return;
      e.preventDefault();
      flip(Number(el.dataset.i));
    });
    controls.querySelector("#sd-choose").addEventListener("click", choose);
    controls.querySelector("#sd-reset").addEventListener("click", () => {
      owners.fill(null);
      choice = null;
      seen.equal = false;
      seen.unequal = false;
      reported = false;
      draw();
    });

    draw();
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 2. Bendradarbiavimo tiltas                                          */
/* ------------------------------------------------------------------ */
/* Modelis: draugas duoda SAVO blokus visada, o vaikas sprendžia, kiek  */
/* duos savų. Tiltui reikia 6 blokų, todėl vienam (4 blokai) nepakanka, */
/* o dviem — pakanka. Pasekmė matoma tiesiogiai: tiltas surenkamas iš   */
/* abiejų kranto blokų, o trūkstamos vietos lieka tuščios.               */
/*                                                                     */
/* Ką šis perrašymas taiso (matuota 360 px ekrane, 2026-12-13):          */
/*                                                                     */
/* 1. LL-06 — sakiniai scenoje buvo 8,6–10 px („Tu“, „Draugas“,         */
/*    „tiltui reikia 6 blokų“, „Surinkta 4 iš 6“, „Tiltas pastatytas“).  */
/*    Šešių–septynių metų vaikas tokio dydžio telefone neperskaito.      */
/*    Dabar scenoje nėra nė vieno `<text>`: vardai, kiekis ir taisyklė   */
/*    yra HTML (rem), o scena neša prasmę forma — 6 lizdai tilte,       */
/*    užpildyti blokai ir tuščios vietos.                                */
/*                                                                     */
/* 2. LL-17 / LL-29 — pažanga buvo įrašoma po PIRMO sėkmingo statymo,    */
/*    nors modulio rezultatas yra „pastebiu, kad kai kurie tikslai        */
/*    nepasiekiami vienam“. Vaikas, iš karto davęs 2 blokus, matydavo    */
/*    „atlikta“, nė karto nepamatęs, kad vienam nepakanka. Dabar žyma    */
/*    rašoma tik tada, kai pamatyti ABU atvejai: nepakako IR pavyko.      */
/*                                                                     */
/* 3. `api.progress` buvo iškviestas piešimo funkcijoje `draw()`, todėl  */
/*    kartodavosi su kiekvienu perpiešimu (LL-16). Dabar jis kviečiamas   */
/*    vieną kartą, veiksmo apdorojime, su `reported` apsauga.            */
/*                                                                     */
/* 4. Visi vaikui rodomi sakiniai buvo kode (`sim.config` buvo tuščias), */
/*    todėl jų nematė nei garso vartai, nei vertimo sluoksnis, ir vaikas  */
/*    negirdėjo nė vieno. Dabar tekstai — `config.sentences` /           */
/*    `config.labels` / `config.notes` (LL-34, LL-42).                   */
/*                                                                     */
/* 5. Rezultatas nebuvo pasakomas `readout` kanalu: jis visada rodė      */
/*    „2 + 4 = 6 blokų“, o tai, ar tiltas pastatytas, buvo tik mažame    */
/*    pastraipoje, kurią slankiklis ištrindavo. Dabar `readout` sako       */
/*    baigtį, o skaičius — modelio.                                      */
/*                                                                     */
/* 6. Vietoj slankiklio — du 56 px mygtukai. Slankiklio rankenėlė yra     */
/*    ~20 px, tad 48 px taisyklė buvo tenkinama tik formaliai; vaikui     */
/*    pirštu nutempti rankenėlę 360 px ekrane sunku.                      */
/* ------------------------------------------------------------------ */
const bendradarbiavimoTiltas = {
  mount({ stage, controls, api, config = {} }) {
    const S = config.sentences || {};
    const L = config.labels || {};
    const N = config.notes || {};
    const line = (key, fallback = "") => (typeof S[key] === "string" ? S[key] : fallback);
    const lab = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);
    const note = (key, fallback = "") => (typeof N[key] === "string" ? N[key] : fallback);

    /* Sunkūs skaičiai — modelio, ne prozos. Todėl nė viename `config`
       sakinyje nėra skaičiaus: pakeitus `NEED`, tekstas netaptų netiesa
       (LL-21). Vaikui skaičius rodo `readout` ir HTML eilutės. */
    const NEED = 6;
    const MINE = 4;
    const THEIRS = 4;

    /* Lietuviškos formos. 0–8 blokų pakanka, bet funkcijos parašytos
       taisyklingai, kad modelio pakeitimas nesugadintų kalbos. */
    const blok = (n) => {
      const d = n % 10;
      const h = n % 100;
      if (d === 1 && h !== 11) return "blokas";
      if (d >= 2 && d <= 9 && !(h >= 11 && h <= 19)) return "blokai";
      return "blokų";
    };
    const blokGen = (n) => (n % 10 === 1 && n % 100 !== 11 ? "bloko" : "blokų");
    /* Galininkas: „duosi 1 bloką“, „duosi 2 blokus“, „duosi 0 blokų“. */
    const blokAcc = (n) => {
      if (n === 0) return "blokų";
      if (n % 10 === 1 && n % 100 !== 11) return "bloką";
      if (n % 10 >= 2 && n % 10 <= 9 && !(n % 100 >= 11 && n % 100 <= 19)) return "blokus";
      return "blokų";
    };

    const SLOT = 26;
    const SLOT_GAP = 6;
    const DECK_W = NEED * SLOT + (NEED - 1) * SLOT_GAP;
    const DECK_X = 92 + Math.round((236 - DECK_W) / 2);
    const DECK_Y = 132;

    let give = 0;          // kiek vaikas duoda (0..MINE)
    let attempt = null;    // paskutinis statymas: { total, built } | null
    let weakSeen = false;  // matė, kad neužteko
    let builtSeen = false; // matė, kad užteko
    let reported = false;
    let said = "";

    stage.innerHTML = `
      <div id="bt-wrap" style="width:100%;max-width:44rem;min-width:0;text-align:center;box-sizing:border-box">
        <svg id="bt-scene" viewBox="0 0 420 220" width="100%"
             style="display:block;width:100%;max-width:420px;height:auto;margin:0 auto"
             role="img" aria-label=""></svg>
        <div id="bt-who" style="display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;align-items:stretch;margin:.55rem 0 0"></div>
        <p id="bt-sum" style="margin:.4rem 0 0;font-family:var(--font-head);font-weight:900;font-size:1.05rem"></p>
        <p class="sim-note" id="bt-msg" style="margin:.3rem 0 0"></p>
      </div>`;

    controls.innerHTML = `
      <div style="display:grid;gap:.5rem;width:100%;max-width:30rem;margin:0 auto;min-width:0">
        <p id="bt-ask" style="margin:0;font-weight:800;text-align:center">${lab("give", "Kiek blokų duosi?")}</p>
        <div role="group" aria-label="${lab("give", "Kiek blokų duosi?")}"
             style="display:flex;gap:.6rem;justify-content:center;align-items:center;min-width:0">
          <button class="btn secondary" type="button" id="bt-minus" aria-label="${lab("minus", "Vienu mažiau")}"
                  style="min-width:56px;min-height:56px;padding:0;font-size:1.7rem;font-weight:900;line-height:1">−</button>
          <span id="bt-count" aria-hidden="true"
                style="min-width:2.6rem;font-family:var(--font-head);font-size:1.7rem;font-weight:900">0</span>
          <button class="btn secondary" type="button" id="bt-plus" aria-label="${lab("plus", "Vienu daugiau")}"
                  style="min-width:56px;min-height:56px;padding:0;font-size:1.7rem;font-weight:900;line-height:1">+</button>
        </div>
        <button class="btn" type="button" id="bt-build" style="min-height:56px">${lab("build", "Statyti tiltą")}</button>
        <button class="btn ghost" type="button" id="bt-reset" style="min-height:48px">${lab("reset", "Iš naujo")}</button>
      </div>`;

    const svg = stage.querySelector("#bt-scene");
    const whoEl = stage.querySelector("#bt-who");
    const sumEl = stage.querySelector("#bt-sum");
    const msgEl = stage.querySelector("#bt-msg");
    const countEl = controls.querySelector("#bt-count");
    const minusBtn = controls.querySelector("#bt-minus");
    const plusBtn = controls.querySelector("#bt-plus");
    const buildBtn = controls.querySelector("#bt-build");
    const resetBtn = controls.querySelector("#bt-reset");

    /* Užpildyti lizdai — VIENA vieta, iš kurios ima ir piešinys, ir
       skaičiai. Prieš statymą lizdai tušti: blokai dar guli krantuose. */
    function deckFilled() {
      if (!attempt) return 0;
      return Math.min(attempt.total, NEED);
    }
    function mineInDeck() {
      /* Prieš statymą blokai dar guli krante, todėl tilte jų nėra: lizdai
         tušti, kol vaikas nepaspaus „Statyti tiltą“. */
      if (!attempt) return 0;
      return Math.max(0, Math.min(give, NEED - THEIRS));
    }
    function theirsInDeck() {
      return Math.min(THEIRS, Math.max(0, deckFilled() - mineInDeck()));
    }
    const built = () => Boolean(attempt && attempt.built);

    function pile(x0, n, color, dark) {
      return Array.from({ length: n })
        .map((_, i) => art.block(x0 + i * 19, 58, 17, color, "", dark))
        .join("");
    }

    function deckMarkup() {
      const mine = mineInDeck();
      const theirs = theirsInDeck();
      let out = "";
      for (let i = 0; i < NEED; i += 1) {
        const x = DECK_X + i * (SLOT + SLOT_GAP);
        if (i < mine + theirs) {
          const color = i < mine ? "#ff8a3d" : "#4fc3a1";
          const dark = i < mine ? "#a04d17" : "#2f8a72";
          out += art.block(x, DECK_Y, SLOT, color, "", dark);
        } else {
          /* Tuščia vieta — ne spalva, o forma: brūkšniuotas lizdas rodo,
             kiek blokų dar trūksta (LL-13, „spalva nėra vienintelis
             informacijos nešėjas“). */
          out += `<rect x="${x}" y="${DECK_Y}" width="${SLOT}" height="${SLOT}" rx="${(SLOT * 0.22).toFixed(1)}"
                    fill="none" stroke="#1d5e8c" stroke-opacity=".55" stroke-width="2"
                    stroke-dasharray="4 4"/>`;
        }
      }
      if (built()) {
        /* Turėklai atsiranda tik pastačius: tiltas yra ne tik blokai, bet
           ir kelias. Vaikai stovi tilto galuose — jie jau eina. */
        out += `<path d="M${DECK_X} ${DECK_Y - 12} H${DECK_X + DECK_W}" stroke="#8a5c33"
                  stroke-width="3" stroke-linecap="round"/>`;
        [0.04, 0.5, 0.96].forEach((t) => {
          const px = DECK_X + DECK_W * t;
          out += `<line x1="${px.toFixed(1)}" y1="${DECK_Y - 12}" x2="${px.toFixed(1)}" y2="${DECK_Y}"
                    stroke="#8a5c33" stroke-width="3" stroke-linecap="round"/>`;
        });
        out += art.kid(DECK_X + 8, DECK_Y, 0.75, "#ff8a3d");
        out += art.kid(DECK_X + DECK_W - 8, DECK_Y, 0.75, "#4fc3a1");
      }
      return out;
    }

    function sceneMarkup() {
      /* Prieš statymą visi blokai guli krantuose, po statymo — panaudotieji
         yra tilte, o pasilikusius vaikas mato savo krante. */
      const leftPile = attempt ? Math.max(0, MINE - mineInDeck()) : MINE;
      const rightPile = attempt ? Math.max(0, THEIRS - theirsInDeck()) : THEIRS;
      const waiting = built()
        ? ""
        : `${art.kid(56, 196, 0.85, "#ff8a3d")}${art.kid(364, 196, 0.85, "#4fc3a1")}`;
      return `
        ${art.defs("bt")}
        <rect x="0" y="0" width="420" height="220" rx="14" fill="url(#bt-sky)"/>
        ${art.hills(420, 82, "#b6d9a4", "#9cc78a")}
        <rect x="0" y="88" width="92" height="132" fill="#c9a96e"/>
        <rect x="328" y="88" width="92" height="132" fill="#c9a96e"/>
        <rect x="0" y="88" width="92" height="12" fill="#a9d98a"/>
        <rect x="328" y="88" width="92" height="12" fill="#a9d98a"/>
        ${art.grass(18, 100, 1)}${art.grass(66, 101, 0.9)}
        ${art.grass(352, 100, 1)}${art.grass(398, 101, 0.9)}
        ${art.river(92, 96, 236, 124, "bt")}
        ${pile(14, leftPile, "#ff8a3d", "#a04d17")}
        ${pile(336, rightPile, "#4fc3a1", "#2f8a72")}
        ${deckMarkup()}
        ${waiting}`;
    }

    function sceneLabel() {
      const filled = deckFilled();
      const head = `Upė. Kairiajame krante vaikas, dešiniajame — draugas.`
        + ` Tiltui reikia ${NEED} blokų.`;
      if (!attempt) return `${head} Ant tilto dar nėra blokų. Duosi ${give} ${blokAcc(give)}.`;
      if (attempt.built) return `${head} Ant tilto ${filled} ${blok(filled)}. Abu gali pereiti.`;
      return `${head} Ant tilto ${filled} ${blok(filled)}, dar trūksta ${NEED - filled} ${blokGen(NEED - filled)}.`;
    }

    function chip(text, on) {
      return `<span style="display:inline-flex;align-items:center;gap:.35rem;border:2px solid ${on ? "var(--ink-soft)" : "var(--line)"};`
        + `border-radius:999px;padding:.2rem .6rem;background:var(--paper-2);font-weight:800;font-size:.95rem;line-height:1.25">`
        + `${text}</span>`;
    }

    function render() {
      svg.innerHTML = sceneMarkup();
      svg.setAttribute("aria-label", sceneLabel());
      countEl.textContent = String(give);
      const mineLeft = MINE - (attempt ? mineInDeck() : 0);
      const theirsLeft = THEIRS - (attempt ? theirsInDeck() : 0);
      whoEl.innerHTML = [
        chip(`Tu · ${mineLeft} ${blok(mineLeft)}`, false),
        attempt
          ? chip(`Įdėjai ${mineInDeck()} ${blokAcc(mineInDeck())}`, mineInDeck() > 0)
          : chip(`Duosi ${give} ${blokAcc(give)}`, give > 0),
        chip(`Draugas · ${theirsLeft} ${blok(theirsLeft)}`, false),
      ].join("");
      const filled = deckFilled();
      sumEl.textContent = !attempt
        ? `Tiltui reikia ${NEED} blokų. Duosi ${give}, draugas ${THEIRS}. Iš viso ${give + THEIRS}.`
        : attempt.built
          ? `Tiltui reikia ${NEED} blokų. Ant tilto ${filled} iš ${NEED}.`
          : `Tiltui reikia ${NEED} blokų. Ant tilto ${filled} iš ${NEED}. Trūksta ${NEED - filled} ${blokGen(NEED - filled)}.`;
    }

    /* Balsas — tik pasikeitus sakiniai (LL-14): kiekviena būsena tariama
       vieną kartą, o ne kiekvieną perpiešimą. Skaičių netariame, nes
       dinaminiam tekstui manifestinio įrašo nebūna (LL-145). */
    function say(text) {
      if (!text || text === said) return;
      said = text;
      api.speak(text);
    }

    function setGive(n) {
      const next = Math.max(0, Math.min(MINE, n));
      if (next === give) {
        /* Riba nėra tyli (LL-04): sakoma, kuri pusė baigėsi. Anksčiau abiem
           kryptims būtų tekęs tas pats sakinys „Daugiau blokų neturi“, o
           vaikas, spaudęs „−“ ties nuliu, būtų išgirdęs netiesą. */
        const over = n > give;
        const key = over ? "riba" : "maziau";
        const fallback = over ? "Daugiau blokų neturi." : "Mažiau negu nulį blokų duoti negalima.";
        msgEl.textContent = note(key, fallback);
        api.readout(`${give} ${blok(give)}. ${fallback}`);
        say(line(key, fallback));
        return;
      }
      give = next;
      attempt = null;   // pakeitus planą, senas statymas nebegalioja
      said = "";
      render();
      const total = give + THEIRS;
      api.readout(`Duosi ${give} ${blokAcc(give)}. Su draugo blokais bus ${total}.`);
      msgEl.textContent = note("pradzia", "Draugas visada duoda savo blokus. Tu sprendi, kiek duosi.");
      say(line("pradzia", "Draugas duoda savo blokus. Tu sprendi, kiek duosi."));
    }

    function build() {
      const total = give + THEIRS;
      attempt = { total, built: total >= NEED };
      said = "";
      render();

      if (attempt.built) {
        builtSeen = true;
        const surplus = total - NEED;
        api.readout(`Ant tilto ${NEED} iš ${NEED}. Tiltas pastatytas. Perėjo abu.`);
        say(line("pastatyta", "Tiltas pastatytas. Perėjo abu."));
        msgEl.textContent = surplus > 0
          ? `Užteko blokų. Dar ${surplus} ${blok(surplus)} liko tau.`
          : note("pastatyta", "Tiltas iš tavo ir draugo blokų.");
        api.note(note("pastatyta", "Tiltas iš tavo ir draugo blokų."));
        /* Abu atvejai — nepakako ir pavyko — turi būti pamatyti, todėl
           pažanga žymima TIK dabar (LL-17, LL-29). */
        if (weakSeen && builtSeen && !reported) {
          reported = true;
          api.progress({ correct: true });
          api.note(note("abu", "Matei abu atvejus: vienam blokų nepakako, dviese pavyko."));
          say(line("kartu", "Kai dalijamės, kelias atsiranda abiem."));
        }
      } else {
        weakSeen = true;
        const missing = NEED - total;
        api.readout(`Ant tilto ${total} iš ${NEED}. Tiltas nepastatytas. Trūksta ${missing} ${blokGen(missing)}.`);
        say(line("mazai", "Dar per mažai. Tiltas nepastatytas."));
        msgEl.textContent = note("mazai", "Jei pasiliksi visus blokus sau, tiltas liks nepastatytas.");
        api.note(note("mazai", "Jei pasiliksi visus blokus sau, tiltas liks nepastatytas."));
      }
    }

    function reset() {
      give = 0;
      attempt = null;
      said = "";
      render();
      api.readout(`Naujas bandymas. Duosi 0 blokų, draugas ${THEIRS}. Iš viso ${THEIRS}.`);
      msgEl.textContent = note("is-naujo", "Vėl 0 blokų. Pabandyk kitaip.");
      say(line("is-naujo", "Pradedam iš naujo."));
      plusBtn.focus({ preventScroll: true });
    }

    plusBtn.addEventListener("click", () => setGive(give + 1));
    minusBtn.addEventListener("click", () => setGive(give - 1));
    buildBtn.addEventListener("click", build);
    resetBtn.addEventListener("click", reset);

    /* Klaviatūra: rodyklės keičia blokų skaičių taip pat, kaip mygtukai —
       valdikliai lieka pasiekiami ir be pelės. */
    controls.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        setGive(give + 1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        setGive(give - 1);
      }
    });

    render();
    api.readout(`Tiltui reikia ${NEED} blokų. Tu turi ${MINE}, draugas ${THEIRS}.`);
    msgEl.textContent = note("pradzia", "Draugas visada duoda savo 4 blokus.");
    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 3. Akmenėlis, žirklės, popierius — tikimybė                         */
/* ------------------------------------------------------------------ */
const akmenelisPopierius = {
  mount({ stage, controls, api }) {
    const moves = [
      { id: "akmenelis", emoji: "✊", label: "Akmenėlis", acc: "akmenėlį", beats: "zirkles" },
      { id: "zirkles", emoji: "✌️", label: "Žirklės", acc: "žirkles", beats: "popierius" },
      { id: "popierius", emoji: "✋", label: "Popierius", acc: "popierių", beats: "akmenelis" },
    ];
    const ROWS = [
      { k: "win", label: "Laimėjimai", gen: "Laimėjimų", c: "#4fc3a1" },
      { k: "lose", label: "Pralaimėjimai", gen: "Pralaimėjimų", c: "#f2708a" },
      { k: "draw", label: "Lygiosios", gen: "Lygiųjų", c: "#ffc94d" },
    ];
    /* Modulio rezultatas žada „skaičiuoju rezultatus ir lyginu, kurio buvo
       daugiausia“, o simuliacija anksčiau skelbė, jog visi trys rezultatai
       pasitaiko po lygiai — t. y. mokė trupmeną, kurios 1 klasės programoje
       nėra (#55709). Dabar rodomas tik skaičius ir palyginimas: ilgiausia
       juosta ir skaičius, kuris ją padaro ilgiausia. */
    const GOAL_AT = 9;
    const DUEL = "Akmenėlis nugali žirkles. Žirklės nugali popierių. Popierius nugali akmenėlį.";
    const ejimai = (n) => (n % 10 === 1 && n % 100 !== 11 ? "ėjimas" : "ėjimai");
    const score = { win: 0, lose: 0, draw: 0 };
    let streak = { id: null, n: 0 };
    let announced = false;

    /* Kortelė yra `#sim-stage` tinklelio vaikas: be `min-width:0` jos
       mažiausias plotis lygus turinio min-content, todėl prie 200 % teksto
       (32 px šaknis) žaidimo eilutė išstūmė puslapį 24 px, o 360 px ekrane —
       78 px (#4741). Dydžiai rišami prie TIKRO kortelės pločio (`cqw`), nes
       `rem` seka šaknies šriftu ir auga kartu su juo. */
    stage.innerHTML = `
      <div style="text-align:center;width:100%;max-width:40rem;min-width:0;box-sizing:border-box;container-type:inline-size">
        <div id="ap-play" style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:min(1.2rem,6cqw);font-size:min(clamp(2.6rem,10vw,4rem),22cqw);min-height:6rem">
          <span id="ap-you">❔</span><span style="font-size:min(1.2rem,9cqw);color:var(--ink-faint)">prieš</span><span id="ap-pc">❔</span>
        </div>
        <p id="ap-msg" style="font-family:var(--font-head);font-weight:800;min-height:1.6rem"></p>
        <div id="ap-bars" style="display:flex;flex-direction:column;gap:.4rem;max-width:26rem;margin:0 auto"></div>
        <p id="ap-most" style="font-size:.95rem;font-weight:700;margin:.6rem 0 0"></p>
      </div>`;
    controls.innerHTML = `
      <div style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;min-width:0">
        ${moves.map((m) => `<button class="btn secondary" data-move="${m.id}" style="font-size:min(2rem,10vw);min-width:min(4.4rem,22vw);min-height:48px" aria-label="${m.label}">${m.emoji}</button>`).join("")}
      </div>
      <button class="btn ghost" id="ap-reset">Nuo nulio</button>`;
    const youEl = stage.querySelector("#ap-you");
    const pcEl = stage.querySelector("#ap-pc");
    const msgEl = stage.querySelector("#ap-msg");
    const barsEl = stage.querySelector("#ap-bars");
    const mostEl = stage.querySelector("#ap-most");

    function bars() {
      const total = score.win + score.lose + score.draw || 1;
      /* Fiksuotos `7rem`/`3rem` kolonos prie 200 % teksto (32 px šaknis) užėmė
         336 px ir stulpelis nebetilpo į 294,8 px kortelę (#4741). Dabar tai
         lanksti eilutė: įprastu šriftu pločiai tie patys, o padidinus tekstą
         eilutė persirikiuoja (LL-41, LL-51), o ne išstumia puslapį. */
      barsEl.innerHTML = ROWS.map((r) => `
        <div style="display:flex;flex-wrap:wrap;gap:.35rem .5rem;align-items:center;font-size:.9rem;font-weight:700;min-width:0">
          <span style="flex:0 0 auto">${r.label}</span>
          <span style="flex:1 1 5rem;min-width:2.5rem;height:1.2rem;background:var(--line);border-radius:999px;overflow:hidden">
            <span style="display:block;height:100%;width:${(score[r.k] / total) * 100}%;background:${r.c}"></span>
          </span>
          <span style="flex:0 0 auto;min-width:1.2rem;text-align:right">${score[r.k]}</span>
        </div>`).join("");
      /* Palyginimas imamas iš TIKRŲ ėjimų: sakoma, kurio rezultato juosta
         ilgiausia ir kiek ji rodo. Lygumas sprendžiamas PAGAL TIKRĄ lygiųjų
         skaičių: dvi lygios juodos nėra „visos trys“ (LL-18, LL-40 — sakinys
         turi galioti kiekvienai būsenai, ne tik tai, kurią matė autorius).
         Trupmenos nėra: tai 2 klasės sąvoka, o modulis — 1 klasei (#55709).
         Vardas „juosta“ — toks, koks daiktas nupieštas (horizontali juosta),
         ir toks pat kaip modulio užduotyse: vienas daiktas — vienas vardas.
         „1 ėjimas“ / „2 ėjimai“ — skaičiaus forma, ne daugiskaita visada. */
      const played = score.win + score.lose + score.draw;
      if (played === 0) {
        mostEl.textContent = "Iš viso 0 ėjimų.";
        return;
      }
      const best = Math.max(score.win, score.lose, score.draw);
      const top = ROWS.filter((r) => score[r.k] === best);
      const longest = top.length === 1
        ? `${top[0].gen} juosta ilgiausia`
        : top.length === 2
          ? `${top[0].gen} ir ${top[1].gen.toLowerCase()} juostos lygios`
          : "Visos trys juostos vienodos";
      mostEl.textContent = `${played} ${ejimai(played)}. ${longest}: ${best}.`;
    }

    /* Trys paaiškinimo eilės, visos trumpesnės už 10 žodžių. Serija rodoma
       TIK jai prasidėjus, o ne po devinto ėjimo: kitaip vaikas „karštą ranką“
       jau spėja įsidėmėti, o neigimą išgirsta kaip pamokymą, ne pastebėjimą. */
    function explain(played) {
      if (streak.n >= 3) return `Jau ${streak.n} tokie patys rezultatai iš eilės. Kitas ėjimas gali būti bet kuris.`;
      if (played >= GOAL_AT) return "Palygink juostas. Kitą kartą ilgiausia gali būti kita.";
      return DUEL;
    }

    function play(id) {
      const me = moves.find((m) => m.id === id);
      const pc = moves[Math.floor(Math.random() * moves.length)];
      youEl.textContent = me.emoji;
      pcEl.textContent = pc.emoji;
      let out;
      if (me.id === pc.id) {
        out = "draw"; score.draw += 1;
        msgEl.textContent = "Lygiosios — abu parodėte tą patį.";
      } else if (me.beats === pc.id) {
        out = "win"; score.win += 1;
        msgEl.textContent = `${me.label} nugali ${pc.acc}!`;
      } else {
        out = "lose"; score.lose += 1;
        msgEl.textContent = `${pc.label} nugali ${me.acc}.`;
      }
      streak = streak.id === out ? { id: out, n: streak.n + 1 } : { id: out, n: 1 };

      const played = score.win + score.lose + score.draw;
      bars();
      api.readout(`Laimėjimai ${score.win}, pralaimėjimai ${score.lose}, lygiosios ${score.draw}. Ėjimų ${played}.`);
      api.note(explain(played));
      /* Pažanga žymima tik įveikus VISĄ ciklą: devyni ėjimai (po tris
         kiekvienam pasirinkimui) IR visi trys rezultatai jau matyti — kitaip
         palyginti nėra ko, o žyma „atlikta“ pasirodytų po pirmo bandymo
         (LL-29). */
      const allSeen = score.win > 0 && score.lose > 0 && score.draw > 0;
      if (played >= GOAL_AT && allSeen && !announced) {
        announced = true;
        api.progress({ correct: true });
      }
    }

    controls.querySelectorAll("[data-move]").forEach((b) => b.addEventListener("click", () => play(b.dataset.move)));
    controls.querySelector("#ap-reset").addEventListener("click", () => {
      score.win = 0; score.lose = 0; score.draw = 0;
      streak = { id: null, n: 0 };
      youEl.textContent = "❔"; pcEl.textContent = "❔";
      msgEl.textContent = "";
      bars();
      api.readout("Laimėjimai 0, pralaimėjimai 0, lygiosios 0. Ėjimų 0.");
      api.note(DUEL);
    });

    bars();
    api.readout("Laimėjimai 0, pralaimėjimai 0, lygiosios 0. Ėjimų 0.");
    api.note(DUEL);
    return null;
  },
};

export const SIMS = {
  "saziningas-dalijimasis": saziningasDalijimasis,
  "bendradarbiavimo-tiltas": bendradarbiavimoTiltas,
  "akmenelis-popierius": akmenelisPopierius,
};
