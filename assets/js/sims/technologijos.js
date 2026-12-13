/**
 * Technologijų simuliacijos (1 klasė).
 *
 * Principas: elektros srovės nepiešiame ir neanimuojame. Tyrimai (Chiu & Lin,
 * 2005; Lin, 2017) rodo, kad maži vaikai dažniausiai laikosi „vienpolio“
 * modelio — elektra vienu laidu nueina nuo baterijos iki lemputės, todėl
 * antrasis laidas atrodo nereikalingas. Judantis „srautas“ ekrane tik
 * sustiprintų nuostatą, kad elektra yra matoma medžiaga. Todėl grįžtamąjį ryšį
 * duoda lemputė, o kelio vientisumą — pati linija: ištisa arba su pertrauka.
 */

import { art } from "./art.js";

const STYLE_ID = "cc-elektros-style";

const CSS = `
.cc-board {
  position: relative;
  width: 100%;
  max-width: 420px;
  height: 214px;
  margin: 0 auto;
  border-radius: var(--r-m);
  background: var(--paper);
  background: color-mix(in srgb, var(--sky) 7%, var(--paper-2));
}
.cc-part {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 76px;
  height: 96px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 6px 4px;
  border: 3px solid var(--ink);
  border-radius: 12px;
  background: var(--paper-2);
  text-align: center;
}
.cc-battery { left: 0; }
.cc-lamp { right: 0; }
.cc-sign { font-size: 1.15rem; font-weight: 900; line-height: 1; color: var(--ink); }
.cc-name { font-size: .8rem; font-weight: 800; line-height: 1.15; color: var(--ink-soft); }
.cc-bulb {
  display: block;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 3px solid var(--ink);
  background: var(--paper);
}
.cc-lamp.is-on .cc-bulb {
  background: var(--sun);
  box-shadow: 0 0 0 6px color-mix(in srgb, var(--sun) 38%, transparent),
              0 0 18px 6px color-mix(in srgb, var(--sun) 45%, transparent);
}
.cc-wire {
  position: absolute;
  left: 64px;
  right: 64px;
  height: 48px;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 10px;
  cursor: pointer;
}
.cc-wire:focus-visible,
.cc-switch:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
#cc-top { top: 35px; }
#cc-bottom { top: 131px; }
/*
 * Gnybtai. Keturi kontaktai ten, kur laidas susitinka su baterija ir lempute:
 * viršuje prie baterijos pliuso, apačioje prie minuso, ir abu lemputės šone.
 * Prijungtas gnybtas užpildytas, neprijungtas — tuščias žiedas. Todėl vaikas
 * mato NE TIK kad laido nėra, bet ir KURIOJE VIETOJE kelias atviras, o
 * informaciją neša ir forma, ir tekstas, ne vien spalva.
 */
.cc-term {
  position: absolute;
  width: 14px;
  height: 14px;
  box-sizing: border-box;
  border: 2px solid var(--ink);
  border-radius: 50%;
  background: var(--paper);
  pointer-events: none;
  transition: background-color .18s ease;
}
.cc-term.is-on { background: var(--ink); }
.cc-term.t-bat { left: 69px; }
.cc-term.t-lamp { right: 69px; }
.cc-term.t-top { top: 52px; }
.cc-term.t-bot { top: 148px; }
.cc-bar {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  height: 9px;
  border-radius: 5px;
  background: var(--ink);
  transition: left .18s ease, right .18s ease;
}
/*
 * Prijungtas laidas baigiasi ties gnybtu (18 px nuo laido dėžės krašto).
 * Neprijungtas atsitraukia iki 34 px, todėl tarpas tarp gnybto ir laido yra
 * 15 px — matoma pertrauka, o ne 10 px „beveik liečia“ (kritiko radinys #41:
 * laidas liečia lemputę, o tekstas sako „neateina“).
 */
.cc-whole { left: 18px; right: 18px; }
.cc-half-l { left: 18px; right: calc(50% + 28px); }
.cc-half-r { left: calc(50% + 28px); right: 18px; }
.cc-wire.is-off .cc-whole { left: 34px; right: 34px; }
.cc-wire.is-off .cc-half-l { left: 34px; }
.cc-wire.is-off .cc-half-r { right: 34px; }
.cc-wire.is-off .cc-bar {
  background: repeating-linear-gradient(90deg, var(--ink-faint) 0 9px, transparent 9px 15px);
}
.cc-switch {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  top: 131px;
  width: 56px;
  height: 48px;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: 10px;
  cursor: pointer;
}
.cc-pivot {
  position: absolute;
  left: 0;
  top: 50%;
  width: 12px;
  height: 12px;
  margin-top: -6px;
  border-radius: 50%;
  background: var(--ink);
}
.cc-lever {
  position: absolute;
  left: 6px;
  right: 6px;
  top: 50%;
  height: 9px;
  border-radius: 5px;
  background: var(--accent);
  transform-origin: 0 50%;
  transform: translateY(-50%);
  transition: transform .18s ease;
}
.cc-switch.is-open .cc-lever { transform: translateY(-50%) rotate(-34deg); }
/* Jungiklis yra apatiniame laide. Kai tas laidas neprijungtas, svirtis
   braižoma ta pačia brūkšniuota linija kaip trūkstamas laidas — kitaip
   valdiklis atrodo esąs kelyje, kurio nėra. */
.cc-switch.is-off .cc-lever {
  background: repeating-linear-gradient(90deg, var(--ink-faint) 0 6px, transparent 6px 11px);
}
.cc-switch-name {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  top: 184px;
  font-size: .8rem;
  font-weight: 800;
  color: var(--ink-soft);
  white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .cc-bar, .cc-lever, .cc-term { transition: none; }
}
`;

const DEFAULT_SAY = {
  pradzia: "Pradedam. Prijunk laidus ir pažiūrėk, ar lemputė šviečia.",
  "nera-laido": "Nė vieno laido. Kelias visai nutrūkęs.",
  // Sakinys turi atitikti paveikslą (LL-13): su vienu laidu jis TIKRAI liečia
  // ir bateriją, ir lemputę, todėl „iki lemputės neateina“ buvo netiesa.
  // Tiesą pasako tai, ko trūksta: kito laido nėra, todėl kelias neužsidaro.
  "vienas-virsutinis": "Viršutinis laidas yra. Apatinio nėra, todėl kelias neužsidaro.",
  "vienas-apatinis": "Apatinis laidas yra. Viršutinio nėra, todėl kelias neužsidaro.",
  jungiklis: "Abu laidai prijungti. Jungiklis atidarytas, todėl kelias nutrūkęs.",
  sviecia: "Kelias vientisas. Lemputė šviečia.",
  "is-naujo": "Pradedam iš naujo. Prijunk laidus.",
};

const NOTES = {
  "nera-laido": "Bakstelėk laidą — jis prisijungs prie baterijos ir lemputės.",
  "vienas-virsutinis": "Kelias turi sugrįžti. Prijunk apatinį laidą.",
  "vienas-apatinis": "Kelias turi sugrįžti. Prijunk viršutinį laidą.",
  jungiklis: "Jungiklis yra tame pačiame kelyje. Uždaryk jį ir lemputė vėl švies.",
  sviecia: "Dabar atidaryk jungiklį ir pažiūrėk, kas nutiks keliui.",
};

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

const elektrosGrandine = {
  mount({ stage, controls, api, config }) {
    ensureStyle();

    const say = config.sentences || {};
    const line = (key) => say[key] || DEFAULT_SAY[key] || "";

    stage.innerHTML = `
      <div class="cc-board" id="cc-board" role="group" aria-label="Baterija ir lemputė, sujungtos dviem laidais">
        <div class="cc-part cc-battery" role="img" aria-label="Baterija su pliuso ir minuso galais">
          <span class="cc-sign" aria-hidden="true">+</span>
          <span class="cc-name">Baterija</span>
          <span class="cc-sign" aria-hidden="true">−</span>
        </div>
        <div class="cc-part cc-lamp" id="cc-lamp" role="img" aria-label="Lemputė nešviečia">
          <span class="cc-bulb" aria-hidden="true"></span>
          <span class="cc-name">Lemputė</span>
        </div>
        <span class="cc-term t-bat t-top" id="cc-t-bat-top" aria-hidden="true"></span>
        <span class="cc-term t-bat t-bot" id="cc-t-bat-bot" aria-hidden="true"></span>
        <span class="cc-term t-lamp t-top" id="cc-t-lamp-top" aria-hidden="true"></span>
        <span class="cc-term t-lamp t-bot" id="cc-t-lamp-bot" aria-hidden="true"></span>
        <button type="button" class="cc-wire is-off" id="cc-top" aria-pressed="false">
          <span class="cc-bar cc-whole" aria-hidden="true"></span>
        </button>
        <button type="button" class="cc-wire is-off" id="cc-bottom" aria-pressed="false">
          <span class="cc-bar cc-half-l" aria-hidden="true"></span>
          <span class="cc-bar cc-half-r" aria-hidden="true"></span>
        </button>
        <button type="button" class="cc-switch" id="cc-switch" aria-pressed="true">
          <span class="cc-pivot" aria-hidden="true"></span>
          <span class="cc-lever" aria-hidden="true"></span>
        </button>
        <span class="cc-switch-name" aria-hidden="true">Jungiklis</span>
      </div>`;

    controls.innerHTML = `<button type="button" class="btn ghost" id="cc-reset">Iš naujo</button>`;

    const topBtn = stage.querySelector("#cc-top");
    const bottomBtn = stage.querySelector("#cc-bottom");
    const switchBtn = stage.querySelector("#cc-switch");
    const lamp = stage.querySelector("#cc-lamp");
    const board = stage.querySelector("#cc-board");
    const terms = {
      topBat: stage.querySelector("#cc-t-bat-top"),
      topLamp: stage.querySelector("#cc-t-lamp-top"),
      botBat: stage.querySelector("#cc-t-bat-bot"),
      botLamp: stage.querySelector("#cc-t-lamp-bot"),
    };

    // Būsena: du laidai (prijungtas / nuimtas) ir jungiklis (uždarytas / atidarytas).
    let top = false;
    let bottom = false;
    let closed = true;
    let litOnce = false;
    let lastSpoken = "";

    function stateKey() {
      if (!top && !bottom) return "nera-laido";
      if (top !== bottom) return top ? "vienas-virsutinis" : "vienas-apatinis";
      return closed ? "sviecia" : "jungiklis";
    }

    function label(btn, name, on, onWord, offWord) {
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute(
        "aria-label",
        `${name}. ${on ? onWord : offWord}. Bakstelėk, kad ${on ? "nuimtum" : "prijungtum"}.`,
      );
    }

    function render() {
      const key = stateKey();
      const lit = key === "sviecia";

      topBtn.classList.toggle("is-off", !top);
      bottomBtn.classList.toggle("is-off", !bottom);
      switchBtn.classList.toggle("is-open", !closed);
      // Jungiklis guli apatiniame laide: kai laido nėra, jo svirtis irgi
      // braižoma kaip trūkstama, kad valdiklis nekviestų spausti kelio,
      // kurio nėra (LL-04, LL-13). Tokiu metu jis ir negaudo paspaudimų —
      // kitaip vidurinė apatinio laido dalis būtų akla zona: vaikas nori
      // prijungti laidą, o paliečia jungiklį ir nieko neįvyksta.
      switchBtn.classList.toggle("is-off", !bottom);
      switchBtn.style.pointerEvents = bottom ? "" : "none";
      lamp.classList.toggle("is-on", lit);

      terms.topBat.classList.toggle("is-on", top);
      terms.topLamp.classList.toggle("is-on", top);
      terms.botBat.classList.toggle("is-on", bottom);
      terms.botLamp.classList.toggle("is-on", bottom);

      label(topBtn, "Viršutinis laidas", top, "Prijungtas", "Neprijungtas");
      label(bottomBtn, "Apatinis laidas", bottom, "Prijungtas", "Neprijungtas");
      switchBtn.setAttribute("aria-pressed", String(closed));
      switchBtn.setAttribute(
        "aria-label",
        !bottom
          ? "Jungiklis. Apatinis laidas neprijungtas, todėl jungiklis kelyje nedalyvauja."
          : closed
            ? "Jungiklis. Uždarytas: kelias vientisas. Bakstelėk, kad atidarytum."
            : "Jungiklis. Atidarytas: kelias nutrūkęs. Bakstelėk, kad uždarytum.",
      );
      lamp.setAttribute("aria-label", lit ? "Lemputė šviečia" : "Lemputė nešviečia");
      board.setAttribute(
        "aria-label",
        `Baterija kairėje, lemputė dešinėje. Viršutinis laidas ${top ? "prijungtas" : "neprijungtas"}. `
          + `Apatinis laidas ${bottom ? "prijungtas" : "neprijungtas"}. `
          + `Jungiklis ${closed ? "uždarytas" : "atidarytas"}. Lemputė ${lit ? "šviečia" : "nešviečia"}.`,
      );

      api.readout(line(key));
      api.note(NOTES[key] || "");

      if (key !== lastSpoken) {
        lastSpoken = key;
        api.speak(line(key));
      }

      // Rezultatas — užsidegusi lemputė, o ne kiekvienas prisilietimas.
      if (lit && !litOnce) {
        litOnce = true;
        api.progress({ correct: true });
      }
    }

    function touch(fn) {
      fn();
      lastSpoken = "";
      render();
    }

    topBtn.addEventListener("click", () => touch(() => { top = !top; }));
    bottomBtn.addEventListener("click", () => touch(() => { bottom = !bottom; }));
    switchBtn.addEventListener("click", () => touch(() => { closed = !closed; }));

    controls.querySelector("#cc-reset").addEventListener("click", () => {
      top = false;
      bottom = false;
      closed = true;
      lastSpoken = "nera-laido";
      render();
      const text = line("is-naujo");
      lastSpoken = "is-naujo";
      api.readout(text);
      api.note(NOTES["nera-laido"]);
      api.speak(text);
    });

    // Pirmas ekrano tekstas kviečia veikti, o ne aprašo būseną.
    // Garsas paleidžiamas tik po pirmo vaiko prisilietimo, ne įkeliant modulį.
    lastSpoken = stateKey();
    render();
    api.readout(line("pradzia"));
    api.note(NOTES["nera-laido"]);

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Medžiagų bandymas: kuri kaladėlė plauks?                            */
/*                                                                     */
/* Kodėl toks modelis: tyrimai rodo, kad 6–8 m. vaikas plaukimą       */
/* aiškina svoriu („plaukia, nes lengva“), o tankio idėja susiformuoja */
/* tik apie 9 m. (Inhelder & Piaget; Schwichow & Zoupidis, 2024).      */
/* Todėl ekrane nėra nei tankio, nei žodžių „lengva/sunku“: pirma —     */
/* trys VIENODO dydžio kaladėlės, paskui — sunkesnė medinė ir lengvesnė */
/* metalinė. Abu kartus rezultatą parodo pats bandymas, o ne tekstas.   */
/* ------------------------------------------------------------------ */

const MB_STYLE_ID = "cc-medziagos-style";

const MB_CSS = `
.mb-scene {
  display: block;
  width: 100%;
  max-width: 420px;
  height: auto;
  margin: 0 auto;
  border-radius: var(--r-m);
  background: var(--paper-2);
}
.mb-shelf {
  flex: 1 1 100%;
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
  justify-content: center;
  margin: 0 0 .6rem;
}
.mb-block {
  flex: 1 1 6.2rem;
  min-width: 5.4rem;
  min-height: 88px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: .15rem;
  padding: .3rem .35rem .4rem;
  border: 2px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper-2);
  color: var(--ink);
  font: inherit;
  font-size: .92rem;
  font-weight: 800;
  line-height: 1.15;
  text-align: center;
  cursor: pointer;
}
.mb-block svg { width: 48px; height: 48px; }
.mb-block.is-picked {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 34%, transparent);
}
.mb-block.is-in { border-style: dashed; color: var(--ink-soft); }
.mb-block:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.mb-block[hidden] { display: none; }
.mb-actions {
  flex: 1 1 100%;
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
  justify-content: center;
}
.mb-actions .btn { min-height: 48px; }
`;

const MB_FLOOR = 236; // lovelio dugno vidus (kaladėlės apačia)

const MB_SAY = {
  pradzia: "Trys vienodo dydžio kaladėlės. Kuri plauks?",
  spejimas: "Spėjimas įrašytas. Spausk „Nuleisk į vandenį“.",
  "medis-plaukia": "Medis plaukia.",
  "akmuo-dugne": "Akmuo dugne.",
  "metalas-dugne": "Metalas dugne.",
  "visos-istirtos": "Visos trys vandenyje. Medis plaukia, akmuo ir metalas dugne.",
  "antra-dalis": "Dvi naujos kaladėlės. Didelė medinė ir maža metalinė.",
  pasverta: "Didelis medis sunkesnis už mažą metalą.",
  "didelis-medis-plaukia": "Didelis medis plaukia.",
  "mazas-metalas-dugne": "Mažas metalas dugne.",
  baigta: "Sunkesnis medis plaukia. Lengvesnis metalas dugne.",
  "is-naujo": "Pradedam iš naujo. Trys vienodo dydžio kaladėlės.",
};

function ensureMbStyle() {
  if (document.getElementById(MB_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = MB_STYLE_ID;
  style.textContent = MB_CSS;
  document.head.appendChild(style);
}

const medziaguBandymas = {
  mount({ stage, controls, api, config }) {
    ensureMbStyle();

    const say = config.sentences || {};
    const line = (key) => say[key] || MB_SAY[key] || "";

    // P1 — trys vienodo dydžio kaladėlės. P2 — didelė medinė ir maža metalinė.
    const P1 = [
      { id: "medis", kind: "medis", label: "Medis", s: 44, cx: 88, floats: true, key: "medis-plaukia" },
      { id: "akmuo", kind: "akmuo", label: "Akmuo", s: 44, cx: 170, floats: false, key: "akmuo-dugne" },
      { id: "metalas", kind: "metalas", label: "Metalas", s: 44, cx: 252, floats: false, key: "metalas-dugne" },
    ];
    const P2 = [
      { id: "didelis-medis", kind: "medis", label: "Didelis medis", s: 54, cx: 106, floats: true, key: "didelis-medis-plaukia" },
      { id: "mazas-metalas", kind: "metalas", label: "Mažas metalas", s: 32, cx: 234, floats: false, key: "mazas-metalas-dugne" },
    ];

    let phase = 1;
    let picked = null;
    let inWater = [];
    let weighed = false;
    let reported = false;

    stage.innerHTML = `<svg class="mb-scene" id="mb-scene" viewBox="0 0 340 280" role="img" aria-label="Lovelis su vandeniu"></svg>`;
    controls.innerHTML = `
      <div class="mb-shelf" id="mb-shelf"></div>
      <div class="mb-actions">
        <button type="button" class="btn secondary" id="mb-weigh" hidden>Pasverk</button>
        <button type="button" class="btn" id="mb-drop">Nuleisk į vandenį</button>
        <button type="button" class="btn ghost" id="mb-next" hidden>Kitos kaladėlės</button>
        <button type="button" class="btn ghost" id="mb-reset">Iš naujo</button>
      </div>`;

    const scene = stage.querySelector("#mb-scene");
    const shelf = controls.querySelector("#mb-shelf");
    const weighBtn = controls.querySelector("#mb-weigh");
    const nextBtn = controls.querySelector("#mb-next");
    const list = () => (phase === 1 ? P1 : P2);

    /* Kubo centras `cx` — visos silueto (su šonu) pločio vidurys. */
    const cube = (kind, cx, topY, s) => art.materialCube(kind, cx - s * 0.65, topY, s);

    function paintScene() {
      // Vandens paviršius: pirmoje dalyje lovelis pilnesnis, antroje — žemesnis,
      // kad virš jo tilptų svertas.
      const water = phase === 1 ? 188 : 196;
      const tilt = phase === 2 && weighed ? -6 : 0;
      const beamY = (x) => 104 + Math.tan((tilt * Math.PI) / 180) * (x - 170);

      const cubes = list().map((b) => {
        if (inWater.includes(b.id)) {
          const bottom = b.floats ? water + 2 : MB_FLOOR;
          return cube(b.kind, b.cx, bottom - b.s, b.s);
        }
        if (phase === 2) return cube(b.kind, b.cx, beamY(b.cx) - b.s, b.s);
        return "";
      }).join("");

      const seesaw = phase === 2
        ? `${art.flatShape("trikampis", 170, 125, 30)}
           <g transform="rotate(${tilt} 170 104)">${art.plank(40, 111, 260, 7)}</g>`
        : "";

      scene.innerHTML = `${art.defs("mb")}
        ${seesaw}
        ${art.plank(0, 262, 340, 14)}
        ${art.plank(18, 250, 312, 12)}
        ${art.plank(30, 250, 80, 12, 90)}
        ${art.plank(330, 250, 80, 12, 90)}
        ${art.river(30, water, 288, 238 - water, "mb")}
        ${cubes}`;

      const wet = list().filter((b) => inWater.includes(b.id))
        .map((b) => `${b.label} ${b.floats ? "plaukia" : "dugne"}`);
      const dry = list().filter((b) => !inWater.includes(b.id)).map((b) => b.label);
      const parts = [phase === 1 ? "Lovelis su vandeniu." : "Svertas ir lovelis su vandeniu."];
      if (dry.length) parts.push(`${phase === 1 ? "Ant stalo" : "Ant sverto"}: ${dry.join(", ")}.`);
      parts.push(wet.length ? `Vandenyje: ${wet.join(", ")}.` : "Vandenyje dar nieko.");
      scene.setAttribute("aria-label", parts.join(" "));
    }

    function buildShelf() {
      shelf.innerHTML = list().map((b) => `
        <button type="button" class="mb-block" id="mb-b-${b.id}">
          <svg viewBox="0 0 64 64" aria-hidden="true">${art.materialCube(b.kind, 3, 15, 44)}</svg>
          <span>${b.label}</span>
        </button>`).join("");
      list().forEach((b) => {
        shelf.querySelector(`#mb-b-${b.id}`).addEventListener("click", () => pickBlock(b.id));
      });
      paintShelf();
    }

    function paintShelf() {
      list().forEach((b) => {
        const btn = shelf.querySelector(`#mb-b-${b.id}`);
        if (!btn) return;
        const isPicked = picked === b.id;
        const isIn = inWater.includes(b.id);
        btn.classList.toggle("is-picked", isPicked);
        btn.classList.toggle("is-in", isIn);
        btn.setAttribute("aria-pressed", String(isPicked));
        btn.setAttribute("aria-label",
          isIn
            ? `${b.label}. Jau vandenyje. ${b.floats ? "Plaukia." : "Dugne."}`
            : `${b.label}. Bakstelėk, jei spėji, kad plauks.`);
      });
    }

    function focusWeigh() {
      weighBtn.hidden = false;
      weighBtn.focus();
    }

    function pickBlock(id) {
      const b = list().find((x) => x.id === id);
      if (!b) return;
      if (inWater.includes(id)) {
        api.readout(`${b.label}: ${b.floats ? "plaukia" : "dugne"}.`);
        api.note("Ši kaladėlė jau vandenyje. Pasirink kitą.");
        api.speak(line(b.key));
        return;
      }
      if (phase === 2 && !weighed) {
        api.readout("Pirma pasverk abi kaladėles.");
        api.note("Svertas parodys, kuri sunkesnė. Tada spėk.");
        focusWeigh();
        return;
      }
      picked = id;
      paintShelf();
      api.readout(`Spėji, kad ${b.label.toLowerCase()} plauks.`);
      api.note("Dabar spausk „Nuleisk į vandenį“.");
      api.speak(line("spejimas"));
    }

    function drop() {
      if (picked === null) {
        const left = list().filter((x) => !inWater.includes(x.id)).length;
        if (left === 0) {
          // Nuleisti nebėra ko: mygtukas lieka vietoje, bet pasako, kur eiti toliau
          // (LL-04 — užrakintas ar „tuščias“ valdiklis turi paaiškinti).
          api.readout(phase === 1 ? line("visos-istirtos") : line("baigta"));
          api.note(phase === 1
            ? "Spausk „Kitos kaladėlės“."
            : "Spausk „Iš naujo“, jei nori kartoti bandymą.");
          return;
        }
        api.readout("Pirma bakstelėk kaladėlę.");
        api.note("Pasirink tą, kuri, tavo manymu, plauks.");
        const any = shelf.querySelector(".mb-block");
        if (any) any.focus();
        return;
      }
      const b = list().find((x) => x.id === picked);
      picked = null;
      inWater.push(b.id);
      paintScene();
      paintShelf();

      const left = list().filter((x) => !inWater.includes(x.id)).length;
      const result = b.floats ? `${b.label} plaukia.` : `${b.label} nusileido į dugną.`;

      if (left > 0) {
        api.readout(`${result} Liko ${left === 1 ? "viena kaladėlė" : "dar dvi kaladėlės"}.`);
        api.note(b.floats
          ? "Spėjai teisingai. Bakstelėk kitą kaladėlę."
          : "Spėjai, kad plauks. Įvyko kitaip. Bakstelėk kitą.");
        api.speak(line(b.key));
        return;
      }

      if (phase === 1) {
        api.readout(line("visos-istirtos"));
        api.note("Visos trys vienodo dydžio, o plaukia viena. Pažiūrėk, kuri.");
        api.speak(line("visos-istirtos"));
        nextBtn.hidden = false;
        nextBtn.focus();
        return;
      }

      api.readout(line("baigta"));
      api.note("Svoris nepasakė, kuri plauks. Tai parodė bandymas.");
      api.speak(line("baigta"));
      // Rezultatas — abu bandymai, o ne pirmas nuleidimas (LL-29).
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function weigh() {
      weighed = true;
      paintScene();
      api.readout(line("pasverta"));
      api.note("Svertas nusviro į medinę pusę. Dabar spėk, kuri plauks.");
      api.speak(line("pasverta"));
    }

    function next() {
      phase = 2;
      picked = null;
      inWater = [];
      weighed = false;
      nextBtn.hidden = true;
      buildShelf();
      paintScene();
      api.readout(line("antra-dalis"));
      api.note("Pirma spausk „Pasverk“.");
      api.speak(line("antra-dalis"));
      focusWeigh();
    }

    function reset() {
      phase = 1;
      picked = null;
      inWater = [];
      weighed = false;
      nextBtn.hidden = true;
      weighBtn.hidden = true;
      buildShelf();
      paintScene();
      api.readout(line("is-naujo"));
      api.note("Bakstelėk kaladėlę, kurią nori nuleisti.");
      api.speak(line("is-naujo"));
    }

    controls.querySelector("#mb-drop").addEventListener("click", drop);
    weighBtn.addEventListener("click", weigh);
    nextBtn.addEventListener("click", next);
    controls.querySelector("#mb-reset").addEventListener("click", reset);

    buildShelf();
    paintScene();
    api.readout(line("pradzia"));
    api.note("Bakstelėk kaladėlę, kurią nori nuleisti.");

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Lankstymas ir karpiniai: vienas kirpimas, kelios skylės             */
/*                                                                     */
/* Kodėl toks modelis: 23.3.1 sritis praktinę veiklą įvardija          */
/* tiesiogiai („popieriaus plastikos gaminiai: karpiniai,              */
/* lankstiniai“), todėl ekrane kartojama ta pati veikla: lankstymas,    */
/* sluoksnių skaičiavimas, vienas kirpimas ir atvėrimas. Vaikas spėja   */
/* skylių skaičių PIRMA, o rezultatą pamato tik atvėręs lapą — taip     */
/* spėjimas nepametamas (LL-15), o klaida netampa nuosprendžiu (P3).    */
/* Simetrija ir jos ašis sąmoningai nemokoma: tai 2 klasės matematikos  */
/* tema (LL-23), todėl kriterijus — sluoksnių ir skylių skaičius.       */
/* Empson & Turner (2006) rodo, kad lankstymo uždaviniuose vaikai      */
/* spėja dalių skaičių, o produktyviausia yra dvigubinimo idėja.        */
/* ------------------------------------------------------------------ */

const LK_STYLE_ID = "cc-lankstymo-style";

const LK_CSS = `
.lk-wrap { display: flex; flex-direction: column; align-items: center; gap: .4rem; width: 100%; }
.lk-paper-box {
  display: flex; align-items: center; justify-content: center;
  width: 100%; min-height: 178px; padding: .3rem 0;
}
.lk-paper {
  position: relative;
  box-sizing: border-box;
  width: 240px; height: 168px;
  border: 2px solid #cbbda3;
  border-radius: 3px;
  background: linear-gradient(158deg, #fffdf6 0%, #f5edda 100%);
  box-shadow: 0 5px 0 #e4d9c2, 0 10px 16px rgba(64, 48, 20, .16);
  transition: width .22s ease, height .22s ease;
}
.lk-paper[data-fold="1"], .lk-paper[data-fold="2"] { width: 120px; }
.lk-paper[data-fold="2"] { height: 84px; }
.lk-crease { position: absolute; border: 0; }
.lk-crease.v { top: 0; bottom: 0; left: 50%; border-left: 2px dashed #d3c4a6; }
.lk-crease.h { left: 0; right: 0; top: 50%; border-top: 2px dashed #d3c4a6; }
.lk-hole {
  position: absolute;
  width: 22px; height: 22px; margin: -11px 0 0 -11px;
  border-radius: 50%;
  background: #d9cdb4;
  box-shadow: inset 0 2px 5px rgba(64, 48, 20, .5);
}
.lk-mark {
  position: absolute; left: 50%; top: 50%;
  width: 30px; height: 30px; margin: -15px 0 0 -15px;
  display: flex; align-items: center; justify-content: center;
  border: 2px dashed var(--accent); border-radius: 50%;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  font-size: 15px; line-height: 1;
}
.lk-edge { display: flex; flex-direction: column; align-items: center; gap: .2rem; }
.lk-edge[hidden] { display: none; }
.lk-cap { margin: 0; font-size: .8rem; font-weight: 800; color: var(--ink-soft); }
.lk-strips { display: flex; flex-direction: column; gap: 2px; width: 124px; }
.lk-strip {
  height: 7px; border: 1px solid #cbbda3; border-radius: 2px;
  background: linear-gradient(#fffdf6, #e8ddc6);
}
.lk-badge {
  margin: 0; padding: .2rem .7rem;
  border: 2px solid color-mix(in srgb, var(--accent) 50%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 14%, var(--paper-2));
  font-size: .85rem; font-weight: 800; color: var(--ink);
}
.lk-badge[hidden] { display: none; }
.lk-row, .lk-guess { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; width: 100%; }
.lk-row[hidden], .lk-guess[hidden] { display: none; }
.lk-row .btn { min-height: 48px; }
.lk-guess button { min-width: 56px; min-height: 56px; padding: 0 .4rem; font-size: 1.35rem; font-weight: 900; }
.lk-guess button[aria-pressed="true"] { outline: 3px solid var(--accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .lk-paper { transition: none; } }
`;

const LK_SAY = {
  pradzia: "Vienas lapas. Perlenk jį pusiau.",
  "perlenkta-1": "Lapas perlenktas pusiau. Perlenk dar kartą.",
  spek: "Spėk, kiek skylių bus, kai atversi lapą.",
  spejimas: "Spėjimas įrašytas. Įkerpk vieną skylę.",
  ikirpta: "Vienas kirpimas per visus sluoksnius.",
  "atverta-2": "Atvėrei lapą. Dvi skylės.",
  "atverta-4": "Atvėrei lapą. Keturios skylės.",
  "antra-dalis": "Naujas lapas. Perlenk jį du kartus.",
  "is-naujo": "Pradedam iš naujo. Vienas lapas.",
};

/* Skylės (mot. g.) ir sluoksniai (vyr. g.) — skirtingos formos, todėl
   atskiros lentelės: „radai keturias“, bet „kirto keturis“. */
const LK_HOLE_NOM = ["viena", "dvi", "trys", "keturios"];
const LK_HOLE_ACC = ["vieną", "dvi", "tris", "keturias"];
const LK_LAYER_ACC = ["vieną", "du", "tris", "keturis"];

/* Kur atsiranda skylės atvėrus lapą. Kirpimas visada yra sulenkto lapo
   viduryje, toli nuo klosčių, todėl skylių skaičius lygus sluoksnių
   skaičiui. Koordinatės — atversto lapo procentai. */
const LK_HOLES = {
  1: [[25, 50], [75, 50]],
  2: [[25, 25], [75, 25], [25, 75], [75, 75]],
};

function ensureLkStyle() {
  if (document.getElementById(LK_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = LK_STYLE_ID;
  style.textContent = LK_CSS;
  document.head.appendChild(style);
}

const lankstymasIrKarpiniai = {
  mount({ stage, controls, api, config }) {
    ensureLkStyle();

    const say = config.sentences || {};
    const line = (key) => say[key] || LK_SAY[key] || "";
    const holeName = (n) => `${LK_HOLE_NOM[n - 1]} ${n === 1 ? "skylė" : "skylės"}`;

    // 1 dalis — viena klostė (du sluoksniai). 2 dalis — dvi klostės (keturi).
    let phase = 1;
    let folds = 0;
    let cut = false;
    let open = false;
    let guess = 0;
    let reported = false;

    const maxFolds = () => (phase === 1 ? 1 : 2);
    const holeCount = () => (folds === 2 ? 4 : 2);

    stage.innerHTML = `
      <div class="lk-wrap">
        <div class="lk-paper-box">
          <div class="lk-paper" id="lk-paper" data-fold="0" role="img"></div>
        </div>
        <p class="lk-badge" id="lk-badge" hidden></p>
        <div class="lk-edge" id="lk-edge">
          <p class="lk-cap">Sulenkto lapo kraštas</p>
          <div class="lk-strips" id="lk-strips"></div>
        </div>
      </div>`;

    controls.innerHTML = `
      <div class="lk-row"><button type="button" class="btn" id="lk-fold">Perlenk pusiau</button></div>
      <div class="lk-guess" id="lk-guess" hidden></div>
      <div class="lk-row">
        <button type="button" class="btn secondary" id="lk-cut" hidden>Įkerpk skylę</button>
        <button type="button" class="btn secondary" id="lk-open" hidden>Atverk lapą</button>
        <button type="button" class="btn ghost" id="lk-next" hidden>Kitas lapas</button>
        <button type="button" class="btn ghost" id="lk-reset">Iš naujo</button>
      </div>`;

    const paper = stage.querySelector("#lk-paper");
    const edge = stage.querySelector("#lk-edge");
    const strips = stage.querySelector("#lk-strips");
    const badge = stage.querySelector("#lk-badge");
    const foldBtn = controls.querySelector("#lk-fold");
    const cutBtn = controls.querySelector("#lk-cut");
    const openBtn = controls.querySelector("#lk-open");
    const nextBtn = controls.querySelector("#lk-next");
    const guessBox = controls.querySelector("#lk-guess");

    // Spėjimas renkamas mygtukais, o ne žodžiu: 1 klasėje skaičius vaikas
    // atpažįsta greičiau, o ekrano skaitytuvas gauna pilną sakinį.
    guessBox.innerHTML = [1, 2, 3, 4]
      .map((n) => `<button type="button" class="btn ghost" data-guess="${n}" aria-pressed="false">${n}</button>`)
      .join("");
    const guessBtns = [...guessBox.querySelectorAll("button")];
    guessBtns.forEach((btn, i) => btn.setAttribute("aria-label", `Spėju, bus ${holeName(i + 1)}.`));

    function paint() {
      paper.dataset.fold = String(open ? 0 : folds);

      const holes = [];
      if (open) {
        LK_HOLES[folds === 2 ? 2 : 1].forEach(([x, y]) => {
          holes.push(`<span class="lk-hole" style="left:${x}%;top:${y}%"></span>`);
        });
      } else if (cut) {
        holes.push(`<span class="lk-hole" style="left:50%;top:50%"></span>`);
      }
      const creases = open && folds > 0
        ? `<span class="lk-crease v"></span>${folds === 2 ? `<span class="lk-crease h"></span>` : ""}`
        : "";
      // Žirklės rodo TIKSLIĄ būsimos skylės vietą — tą pačią, kurioje atsiras
      // skylė, todėl žymeklis neužkloja to, ką žymi (LL-24).
      const mark = !cut && !open ? `<span class="lk-mark" aria-hidden="true">✂</span>` : "";
      paper.innerHTML = creases + holes.join("") + mark;

      paper.setAttribute(
        "aria-label",
        open
          ? `Atvertas lapas. Skylių ${LK_HOLE_NOM[holeCount() - 1]}.`
          : folds === 0
            ? "Vienas lapas. Žirklės rodo, kur bus skylė."
            : `Sulenktas lapas. ${folds === 1 ? "Viena klostė" : "Dvi klostės"}.`
              + (cut ? " Skylė jau įkirpta." : " Žirklės rodo, kur bus skylė."),
      );

      // Sluoksnių juostelės — lapo kraštas iš šono. Jos lieka tol, kol lapas
      // sulenktas: būtent ten vaikas skaičiuoja ir pamato dvigubėjimą.
      edge.hidden = open;
      strips.innerHTML = Array.from({ length: Math.pow(2, folds) }, () => `<span class="lk-strip"></span>`).join("");

      guessBtns.forEach((btn, i) => btn.setAttribute("aria-pressed", String(guess === i + 1)));
      badge.hidden = !(open && guess > 0);
      if (!badge.hidden) {
        badge.textContent = `Spėjai ${LK_HOLE_ACC[guess - 1]} · radai ${LK_HOLE_ACC[holeCount() - 1]}`;
        badge.setAttribute(
          "aria-label",
          `Tavo spėjimas: ${holeName(guess)}. Radai: ${holeName(holeCount())}.`,
        );
      }

      foldBtn.hidden = open || folds >= maxFolds();
      guessBox.hidden = open || cut || folds < maxFolds();
      cutBtn.hidden = open || cut || guess === 0;
      openBtn.hidden = open || !cut;
      nextBtn.hidden = !(open && phase === 1);
    }

    function fold() {
      if (open || folds >= maxFolds()) return;
      folds += 1;
      const more = folds < maxFolds();
      paint();
      if (more) {
        api.readout(line("perlenkta-1"));
        api.speak(line("perlenkta-1"));
        api.note("Perlenk dar kartą pusiau.");
        return;
      }
      api.readout(line("spek"));
      api.speak(line("spek"));
      api.note("Suskaičiuok sluoksnius krašte. Tada spausk savo spėjimą.");
    }

    function pickGuess(n) {
      guess = n;
      paint();
      api.readout(`Spėji: ${holeName(n)}.`);
      api.speak(line("spejimas"));
      api.note("Dabar spausk „Įkerpk skylę“.");
      cutBtn.focus();
    }

    function cutHole() {
      if (cut || open) return;
      cut = true;
      paint();
      api.readout(line("ikirpta"));
      api.speak(line("ikirpta"));
      api.note("Dabar spausk „Atverk lapą“ ir skaičiuok.");
      openBtn.focus();
    }

    function unfold() {
      if (!cut || open) return;
      open = true;
      paint();
      const n = holeCount();
      const key = n === 4 ? "atverta-4" : "atverta-2";
      api.readout(`${line(key)} Spėjai ${LK_HOLE_ACC[guess - 1]}.`);
      api.speak(line(key));
      api.note(guess === n
        ? `Sutapo. Vienas kirpimas kirto ${LK_LAYER_ACC[n - 1]} sluoksnius.`
        : `Spėjai ${LK_HOLE_ACC[guess - 1]}, o radai ${LK_HOLE_ACC[n - 1]}. Lankstymas dvigubina sluoksnius.`);
      // Pažanga žymima tik įveikus antrą dalį — pirmoji yra pasiruošimas (LL-29).
      if (phase === 2 && !reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function next() {
      phase = 2;
      folds = 0;
      cut = false;
      open = false;
      guess = 0;
      paint();
      api.readout(line("antra-dalis"));
      api.speak(line("antra-dalis"));
      api.note("Spausk „Perlenk pusiau“ du kartus.");
    }

    function reset() {
      phase = 1;
      folds = 0;
      cut = false;
      open = false;
      guess = 0;
      paint();
      api.readout(line("is-naujo"));
      api.speak(line("is-naujo"));
      api.note("Spausk „Perlenk pusiau“.");
    }

    foldBtn.addEventListener("click", fold);
    guessBtns.forEach((btn, i) => btn.addEventListener("click", () => pickGuess(i + 1)));
    cutBtn.addEventListener("click", cutHole);
    openBtn.addEventListener("click", unfold);
    nextBtn.addEventListener("click", next);
    controls.querySelector("#lk-reset").addEventListener("click", reset);

    paint();
    // Pirmas ekrano tekstas kviečia veikti, o balsas įsijungia tik po pirmo
    // vaiko prisilietimo (kaip ir kitose technologijų simuliacijose).
    api.readout(line("pradzia"));
    api.note("Spausk „Perlenk pusiau“.");

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Drabužių priežiūra: balti atskirai, spalvoti atskirai              */
/*                                                                    */
/* Kodėl toks modelis: 23.2.2 sritis prašo praktiškai išbandyti        */
/* drabužių priežiūrą, o vaiko sprendimas skalbime yra RŪŠIAVIMAS, ne  */
/* seka „išskalbk–išdžiovink–išlygink“ (kuri kartotų komandų sekos     */
/* mechaniką). Klaidinga nuostata — „mašina viską išskalbia, todėl      */
/* spalva nesvarbi“ — parodoma tiesiogiai: balti marškiniai bendrame   */
/* skalbyne parausta, nes spalvotas audinys atiduoda dažus.            */
/* Prieš skalbimą visi drabužiai nešvarūs (matoma dėmė), po skalbimo    */
/* dėmės dingsta — todėl skalbimas veikia ir tada, kai vaikas sudėjo    */
/* teisingai, o ne tik tada, kai klydo (LL-15: rezultatas nepametamas). */
/* Progress žymimas tik pabaigus visą ciklą (visi keturi sudėti ir      */
/* išskalbti), o ne po pirmo įdėjimo (LL-29).                           */
/* ------------------------------------------------------------------ */

const DP_STYLE_ID = "cc-drabuziu-style";

const DP_CSS = `
.dp-scene {
  display: block;
  width: 100%;
  max-width: 420px;
  height: auto;
  margin: 0 auto;
  border-radius: var(--r-m);
  background: var(--paper-2);
}
.dp-items {
  display: flex;
  flex-wrap: wrap;
  gap: .45rem;
  justify-content: center;
  width: 100%;
}
.dp-item {
  flex: 1 1 6.4rem;
  min-width: 6.1rem;
  min-height: 104px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: .1rem;
  padding: .3rem .35rem .45rem;
  border: 2px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper-2);
  color: var(--ink);
  font: inherit;
  font-size: .86rem;
  font-weight: 800;
  line-height: 1.15;
  text-align: center;
  cursor: pointer;
}
.dp-item svg { width: 46px; height: 46px; }
.dp-where {
  font-size: .74rem;
  font-weight: 600;
  color: var(--ink-soft);
  line-height: 1.2;
}
.dp-item.is-picked {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 34%, transparent);
}
.dp-item:focus-visible, .dp-bin:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.dp-bins {
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
  width: 100%;
}
.dp-bin {
  flex: 1 1 6rem;
  min-width: 0;
  min-height: 56px;
  padding: .4rem .5rem;
  border: 2px dashed var(--line);
  border-radius: var(--r-s);
  background: transparent;
  color: var(--ink);
  font: inherit;
  font-size: .92rem;
  font-weight: 800;
  cursor: pointer;
}
.dp-bin:hover { border-style: solid; }
.dp-actions {
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
  justify-content: center;
  width: 100%;
}
.dp-actions .btn { min-height: 48px; }
`;

const DP_SAY = {
  pradzia: "Keturi drabužiai. Du balti, du spalvoti.",
  pasirinkta: "Pasirinkai drabužį. Dabar pasirink pintinę.",
  sudeta: "Visi drabužiai pintinėse. Spausk „Skalbti“.",
  nepilna: "Dar ne visi drabužiai pintinėse.",
  tvarkinga: "Balti liko balti. Spalvoti liko savo spalvos.",
  sumaisyta: "Balti drabužiai paraudo.",
  "is-naujo": "Pradedam iš naujo. Keturi drabužiai.",
};

const DP_PINK = "#efbccb";

function ensureDpStyle() {
  if (document.getElementById(DP_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = DP_STYLE_ID;
  style.textContent = DP_CSS;
  document.head.appendChild(style);
}

const drabuziuPrieziura = {
  mount({ stage, controls, api, config }) {
    ensureDpStyle();

    const say = config.sentences || {};
    const line = (key) => say[key] || DP_SAY[key] || "";

    const ITEMS = [
      { id: "marskiniai", kind: "marskiniai", label: "Balti marškiniai", color: "#f2f1e9", light: true },
      { id: "kojines", kind: "kojine", label: "Baltos kojinės", color: "#f2f1e9", light: true },
      { id: "suknele", kind: "suknele", label: "Raudona suknelė", color: "#d9534f", light: false },
      { id: "kelnes", kind: "kelnes", label: "Mėlynos kelnės", color: "#3f6fb5", light: false },
    ];
    const BINS = [
      { id: "balta", label: "Balti", where: "baltuose" },
      { id: "spalvota", label: "Spalvoti", where: "spalvotuose" },
    ];

    let place = {};
    let picked = null;
    let washed = false;
    let reported = false;

    stage.innerHTML = `<svg class="dp-scene" viewBox="0 0 340 320" role="img"
      aria-label="Drabužiai ant lentynos ir dvi pintinės"></svg>`;
    controls.innerHTML = `
      <div class="dp-items" id="dp-items"></div>
      <div class="dp-bins">
        <button type="button" class="dp-bin" id="dp-bin-balta">Į baltus</button>
        <button type="button" class="dp-bin" id="dp-bin-spalvota">Į spalvotus</button>
      </div>
      <div class="dp-actions">
        <button type="button" class="btn" id="dp-wash">Skalbti</button>
        <button type="button" class="btn ghost" id="dp-reset">Iš naujo</button>
      </div>`;

    const scene = stage.querySelector(".dp-scene");
    const chipBox = controls.querySelector("#dp-items");
    const washBtn = controls.querySelector("#dp-wash");

    const inBin = (binId) => ITEMS.filter((it) => place[it.id] === binId);
    const binHasColour = (binId) => inBin(binId).some((it) => !it.light);
    const colourNow = (it) => (washed && it.light && binHasColour(place[it.id]) ? DP_PINK : it.color);

    /* Purvo dėmė matoma tik prieš skalbimą: taip vaikas pamato, kad skalbimas
       ką nors padarė ir tada, kai spalvos liko savo vietose. */
    function garmentAt(it, x, y, s, col) {
      const dirt = washed
        ? ""
        : `<g opacity=".5">${art.spot(x + 12 * s, y + 30 * s, 20 * s, 14 * s, "#8a7357")}</g>`;
      return `${art.garment(it.kind, x, y, s, col)}${dirt}`;
    }

    function paintScene() {
      const onShelf = ITEMS.filter((it) => !place[it.id])
        .map((it) => garmentAt(it, 26 + ITEMS.indexOf(it) * 72, 100, 0.86, it.color))
        .join("");

      const bins = [
        { id: "balta", x: 12 },
        { id: "spalvota", x: 176 },
      ].map(({ id, x }) => {
        const list = inBin(id);
        const inner = list.map((it, i) => garmentAt(
          it,
          x + 34 + (i % 2) * 58,
          220 + Math.floor(i / 2) * 36,
          0.66,
          colourNow(it),
        )).join("");
        const name = BINS.find((b) => b.id === id).label;
        const label = `<text x="${x + 76}" y="216" text-anchor="middle"
          style="font-family:var(--font-head);font-size:12.5px;font-weight:800;fill:#5b3d18">${name}</text>`;
        return `${art.basket(x, 306, 152, 92)}${inner}${label}`;
      }).join("");

      scene.innerHTML = `${art.plank(10, 148, 320, 12)}
        <rect x="22" y="148" width="10" height="14" rx="3" fill="#8a5c33" opacity=".5"/>
        <rect x="308" y="148" width="10" height="14" rx="3" fill="#8a5c33" opacity=".5"/>
        ${onShelf}${bins}`;

      const shelfLeft = ITEMS.filter((it) => !place[it.id]).map((it) => it.label.toLowerCase());
      const parts = [shelfLeft.length ? `Ant lentynos: ${shelfLeft.join(", ")}.` : "Lentyna tuščia."];
      BINS.forEach((b) => {
        const list = inBin(b.id).map((it) => it.label.toLowerCase());
        parts.push(list.length
          ? `Pintinėje „${b.label}“: ${list.join(", ")}.`
          : `Pintinė „${b.label}“ tuščia.`);
      });
      if (washed) {
        const pink = ITEMS.filter((it) => it.light && binHasColour(place[it.id]))
          .map((it) => it.label);
        parts.push(pink.length
          ? `${pink.join(" ir ")} paraudo.`
          : "Balti liko balti, purvo dėmės dingo.");
      }
      scene.setAttribute("aria-label", parts.join(" "));
    }

    function paintChips() {
      ITEMS.forEach((it) => {
        const btn = chipBox.querySelector(`#dp-i-${it.id}`);
        if (!btn) return;
        const where = place[it.id];
        const binName = where ? BINS.find((b) => b.id === where).where : "";
        btn.classList.toggle("is-picked", picked === it.id);
        btn.setAttribute("aria-pressed", String(picked === it.id));
        btn.querySelector(".dp-where").textContent = where
          ? (washed ? `Išskalbti ${binName}` : `Jau ${binName}`)
          : "Dar ant lentynos";
        btn.setAttribute("aria-label", where
          ? `${it.label}. ${washed ? "Išskalbti" : "Jau"} ${binName}.`
          : `${it.label}. Dar ant lentynos. Bakstelėk ir pasirink pintinę.`);
      });
    }

    function paint() {
      paintScene();
      paintChips();
    }

    function buildChips() {
      chipBox.innerHTML = ITEMS.map((it) => `
        <button type="button" class="dp-item" id="dp-i-${it.id}">
          <svg viewBox="0 0 64 64" aria-hidden="true">${art.garment(it.kind, 4, 4, 0.88, it.color)}</svg>
          <span>${it.label}</span>
          <span class="dp-where">Dar ant lentynos</span>
        </button>`).join("");
      ITEMS.forEach((it) => {
        chipBox.querySelector(`#dp-i-${it.id}`).addEventListener("click", () => pick(it.id));
      });
    }

    const allPlaced = () => ITEMS.every((it) => place[it.id]);

    function pick(id) {
      if (washed) {
        api.readout("Skalbiniai jau išskalbti.");
        api.note("Spausk „Iš naujo“, jei nori paskirstyti kitaip.");
        return;
      }
      const it = ITEMS.find((x) => x.id === id);
      picked = id;
      paintChips();
      api.readout(`${it.label}. Į kurią pintinę dėsi?`);
      api.note("Spausk „Į baltus“ arba „Į spalvotus“.");
      api.speak(line("pasirinkta"));
    }

    function placeIn(binId) {
      if (washed) {
        api.readout("Skalbiniai jau išskalbti.");
        api.note("Spausk „Iš naujo“, jei nori paskirstyti kitaip.");
        return;
      }
      if (!picked) {
        const left = ITEMS.filter((it) => !place[it.id]);
        api.readout("Pirma bakstelėk drabužį.");
        api.note(left.length
          ? "Pasirink vieną iš drabužių ant lentynos."
          : "Visi drabužiai jau pintinėse. Spausk „Skalbti“.");
        const any = chipBox.querySelector(".dp-item");
        if (any) any.focus();
        return;
      }
      const it = ITEMS.find((x) => x.id === picked);
      const bin = BINS.find((b) => b.id === binId);
      place[it.id] = binId;
      picked = null;
      paint();
      api.readout(`${it.label} — ${bin.where}.`);

      if (allPlaced()) {
        api.readout(line("sudeta"));
        api.note("Pintinės pilnos. Spausk „Skalbti“ ir pažiūrėk, kas nutiks.");
        api.speak(line("sudeta"));
        washBtn.focus();
        return;
      }
      const left = ITEMS.filter((x) => !place[x.id]).length;
      api.note(left === 1 ? "Liko vienas drabužys." : `Liko dar ${left} drabužiai.`);
    }

    function wash() {
      if (!allPlaced()) {
        api.readout(line("nepilna"));
        api.note("Sudėk į pintines visus keturis drabužius.");
        api.speak(line("nepilna"));
        const next = ITEMS.find((it) => !place[it.id]);
        const chip = next && chipBox.querySelector(`#dp-i-${next.id}`);
        if (chip) chip.focus();
        return;
      }
      washed = true;
      paint();

      const pink = ITEMS.filter((it) => it.light && binHasColour(place[it.id]));
      if (!pink.length) {
        api.readout(line("tvarkinga"));
        api.note("Purvo dėmės dingo, o spalvos liko savo vietose. Taip baltus ir skalbiame — atskirai.");
        api.speak(line("tvarkinga"));
        // Pažanga žymima tik pabaigus visą ciklą: visi sudėti ir išskalbti (LL-29).
        if (!reported) {
          reported = true;
          api.progress({ correct: true });
        }
        return;
      }

      api.readout(line("sumaisyta"));
      api.note(`${pink.map((it) => it.label).join(" ir ")} nusidažė, `
        + "nes pintinėje buvo spalvotas audinys. Spausk „Iš naujo“ ir paskirstyk kitaip.");
      api.speak(line("sumaisyta"));
    }

    function reset() {
      place = {};
      picked = null;
      washed = false;
      paint();
      api.readout(line("is-naujo"));
      api.note("Bakstelėk drabužį, tada pasirink pintinę.");
      api.speak(line("is-naujo"));
    }

    washBtn.addEventListener("click", wash);
    controls.querySelector("#dp-bin-balta").addEventListener("click", () => placeIn("balta"));
    controls.querySelector("#dp-bin-spalvota").addEventListener("click", () => placeIn("spalvota"));
    controls.querySelector("#dp-reset").addEventListener("click", reset);

    buildChips();
    paint();
    api.readout(line("pradzia"));
    api.note("Bakstelėk drabužį, tada pasirink pintinę.");

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Batas: formą užfiksuoja džiūvimas (M-16)                            */
/*                                                                     */
/* Kodėl toks modelis: trys vienodi šlapi batai, o vienintelis          */
/* skirtumas — kas viduje. Kol batas drėgnas, forma dar kinta; kai      */
/* sausas — nebegrįžta. Komponente nėra mygtuko „ištiesinti“, nes       */
/* būtent to vaikas ir tikisi („forma grįš pati“). `sag` išvedamas iš    */
/* turinio ir padėties, o ne įrašomas: config neturi lauko „kas nutinka, */
/* kai viduje nieko“ (ta pati taisyklė kaip M-15).                      */
/* ------------------------------------------------------------------ */

const BT_STYLE_ID = "cc-batas-style";

const BT_CSS = `
.bt-guess {
  display: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: .4rem .5rem;
  width: 100%;
  max-width: 340px;
  margin: 0 auto .5rem;
  padding: .5rem .55rem;
  border: 2px dashed var(--line);
  border-radius: var(--r-s);
  background: var(--paper-2);
}
.bt-guess.is-on { display: flex; }
.bt-guess p {
  flex-basis: 100%;
  margin: 0;
  text-align: center;
  font-size: .95rem;
  font-weight: 800;
  line-height: 1.25;
  color: var(--ink);
}
.bt-guess button {
  min-width: 6.4rem;
  min-height: 48px;
  padding: .4rem .6rem;
  border: 2px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  font-size: .95rem;
  font-weight: 800;
  cursor: pointer;
  touch-action: manipulation;
}
.bt-guess button[aria-pressed="true"] {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 28%, transparent);
}
.bt-guess button:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.bt-made { flex-basis: 100%; margin: 0; text-align: center; font-size: .9rem; font-weight: 800; color: var(--ink-soft); }
.bt-wrap {
  position: relative;
  width: 100%;
  max-width: 340px;
  margin: 0 auto;
  border-radius: var(--r-m);
  background: color-mix(in srgb, var(--sky) 8%, var(--paper-2));
}
.bt-scene { display: block; width: 100%; height: auto; }
/* Batai patys yra mygtukai: taikinys 96 x 92 vienetų (>= 48 px ekrane),
   o ne atskiras sąrašas po paveikslu. Fonas permatomas, kad vaikas
   spaustų būtent batą, o ne jo dėžutę. */
.bt-hit {
  position: absolute;
  width: 28.235%;
  height: 31.945%;
  top: 50.694%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 16px;
  background: transparent;
  cursor: pointer;
  touch-action: manipulation;
}
.bt-hit:hover { background: color-mix(in srgb, var(--accent) 9%, transparent); }
.bt-hit:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.bt-actions { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; width: 100%; }
.bt-actions .btn { min-height: 48px; }
@media (prefers-reduced-motion: reduce) {
  .bt-hit { transition: none; }
}
`;

const BT_SAY = {
  start: "Trys šlapi batai. Bakstelėk batą ir pasirink, kas viduje.",
  nieko: "Bato viduje nieko.",
  laikrastis: "Bato viduje laikraštis.",
  idedas: "Bato viduje įdėklas.",
  guess: "Pirma spėk, kas bus batams.",
  dziusta: "Batai džiūsta. Nosis smunka ten, kur viduje nieko.",
  edit: "Dar drėgnas. Formą dar galima pakeisti.",
  // Raktas turi sutapti su `config.sentences` raktu (`sausas`), kitaip
  // atsarginis sakinys neatsiranda ir vaikas, paspaudęs sausą batą,
  // išgirsta tylą (LL-14 šeima).
  sausas: "Batas jau sausas. Forma nebegrįš.",
  mixed: "Batai išdžiūvo nevienodai: vienur nosis apvali, kitur susilinkusi.",
  round: "Visi liko apvalūs, nes viduje buvo laikraštis ar įdėklas.",
  bent: "Visi susilinko, nes nė viename nebuvo nieko.",
  reset: "Vėl trys šlapi batai.",
};

const BT_STAGES = ["slapias", "dziusta", "sausas"];
const BT_ORDINAL = ["Pirmas", "Antras", "Trečias"];

function ensureBtStyle() {
  if (document.getElementById(BT_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = BT_STYLE_ID;
  style.textContent = BT_CSS;
  document.head.appendChild(style);
}

const batas = {
  mount({ stage, controls, api, config }) {
    ensureBtStyle();

    const S = config.sentences || {};
    const L = config.labels || {};
    const line = (key) => (typeof S[key] === "string" ? S[key] : (BT_SAY[key] || ""));
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);

    const contents = Array.isArray(config.contents) ? config.contents.filter((c) => c && c.key) : [];
    const stageList = Array.isArray(config.stages)
      ? config.stages.filter((s) => s && s.key)
      : [];
    const keys = contents.map((c) => c.key);
    const stageKeys = stageList.map((s) => s.key);
    // Modelio sąlyga: turi būti „nieko“ atvejis (nuo jo priklauso `sag`) ir
    // trys padėtys. Nežinoma konfigūracija negali tyliai virsti „tvarkingu“.
    if (keys.length < 2 || !keys.includes("nieko") || BT_STAGES.some((k) => !stageKeys.includes(k))) {
      console.error("[batas] config nesuderintas:", config);
      stage.innerHTML = `<p class="error-box">Batas nesuderintas.</p>`;
      return null;
    }

    const labelOf = (key) => {
      const c = contents.find((x) => x.key === key);
      return c ? c.label : key;
    };
    const stageName = () => {
      const s = stageList.find((x) => x.key === st.stage);
      return s ? s.label : "";
    };

    const st = {
      contents: ["nieko", "nieko", "nieko"],
      stage: "slapias",     // slapias | dziusta | sausas
      guess: null,          // same | bent | split
      guessShown: false,
      reported: false,
    };

    // Viena taisyklė visam modeliui (M-16): formą fiksuoja pabaiga.
    const sagOf = (content) => {
      if (st.stage === "slapias") return 0;
      if (st.stage === "dziusta") return content === "nieko" ? 0.5 : 0;
      return content === "nieko" ? 1 : 0;
    };
    const outcomeOf = (content) => (content === "nieko" ? "crooked" : "round");
    const rounds = () => st.contents.filter((c) => outcomeOf(c) === "round").length;
    // Du atskiri žodynai, ir jų negalima maišyti: spėjimo raktai yra
    // `same|bent|split` (mygtukų etiketės), o rezultato sakiniai —
    // `round|bent|mixed`. Kai vienas buvo ieškomas kitame, pabaigos
    // paaiškinimas išeidavo tuščias: vaikas matydavo batus, bet
    // neišgirsdavo, kodėl (LL-33 šeima — tekstas įrašytas pagal vieną atvejį).
    const outcomeKey = () => {
      const r = rounds();
      return r === 3 ? "round" : r === 0 ? "bent" : "mixed";
    };
    const guessTruth = () => {
      const r = rounds();
      return r === 3 ? "same" : r === 0 ? "bent" : "split";
    };
    const guessLabel = (key) => {
      if (key === "same") return label("same", "Visi liks apvalūs");
      if (key === "bent") return label("bent", "Visi susilinks");
      return label("split", "Skirsis");
    };

    const VBW = 340;
    const VBH = 288;
    const GROUND = 231;
    const SCALE = 0.92;
    const CENTERS = [62, 170, 278];

    const guessQ = label("guess", "Kas bus batams?");

    stage.innerHTML = `
      <div class="bt-guess" id="bt-guess" role="group" aria-label="${guessQ}">
        <p id="bt-guess-q">${guessQ}</p>
        <button type="button" id="bt-g-same" aria-pressed="false">${guessLabel("same")}</button>
        <button type="button" id="bt-g-bent" aria-pressed="false">${guessLabel("bent")}</button>
        <button type="button" id="bt-g-split" aria-pressed="false">${guessLabel("split")}</button>
        <p class="bt-made" id="bt-made"></p>
      </div>
      <div class="bt-wrap" id="bt-wrap">
        <svg class="bt-scene" id="bt-scene" viewBox="0 0 ${VBW} ${VBH}" role="img" aria-label=""></svg>
        ${CENTERS.map((cx, i) => {
          const left = ((cx - 48) / VBW) * 100;
          return `<button type="button" class="bt-hit" id="bt-hit-${i}" style="left:${left.toFixed(3)}%"></button>`;
        }).join("")}
      </div>`;

    controls.innerHTML = `
      <div class="bt-actions">
        <button type="button" class="btn" id="bt-wait">${label("wait", "Palauk")}</button>
        <button type="button" class="btn ghost" id="bt-reset">${label("again", "Iš naujo")}</button>
      </div>`;

    const scene = stage.querySelector("#bt-scene");
    const guessBar = stage.querySelector("#bt-guess");
    const madeLine = stage.querySelector("#bt-made");
    const guessBtns = {
      same: stage.querySelector("#bt-g-same"),
      bent: stage.querySelector("#bt-g-bent"),
      split: stage.querySelector("#bt-g-split"),
    };
    const bootBtns = CENTERS.map((_, i) => stage.querySelector(`#bt-hit-${i}`));
    const waitBtn = controls.querySelector("#bt-wait");
    const resetBtn = controls.querySelector("#bt-reset");

    /* Tekstas po batu niekada nedingsta: jis arba sako turinį, arba rezultatą.
       Būtent todėl „Susilinko“ ir „Apvali“ turi savo vietą, o ne atsiranda
       virš paveikslo kaip bendras sakinys (LL-13, LL-24). */
    function paintScene() {
      const boots = CENTERS.map((cx, i) => art.boot(
        cx - 50 * SCALE, GROUND, SCALE, sagOf(st.contents[i]), st.contents[i],
      )).join("");

      // 17 px, o ne `var(--fs-s)`: SVG tekstą dar sumažina pats viewBox
      // (340 → 301 px telefone), todėl 15,2 px ekrane taptų 13,5 px. Vartai
      // matuoja CSS dydį, o vaikas mato galutinį — todėl bazė didinama
      // tiek, kad ir 360 px pločiui liktų ≥ 15 px (LL-06, LL-39).
      const caps = CENTERS.map((cx, i) => {
        const c = st.contents[i];
        const text = st.stage === "sausas"
          ? (outcomeOf(c) === "round" ? label("round", "Apvali") : label("crooked", "Susilinko"))
          : labelOf(c);
        return `<text x="${cx}" y="262" text-anchor="middle"
          style="font-family:var(--font-head);font-size:17px;font-weight:800;fill:#5b3d18">${text}</text>`;
      }).join("");

      // Vandens lašų sąmoningai nėra: vienintelis kintamasis šiame modelyje
      // yra tai, kas bato viduje, o ne drėgmė. Lašai pasakytų „šlapia /
      // sausa“ ir nukreiptų dėmesį nuo nosies linijos (T1.2, LL-13).
      scene.innerHTML = `${art.defs("bt")}${art.plank(6, 240, 328, 9)}${boots}${caps}`;

      const parts = CENTERS.map((cx, i) => {
        const c = st.contents[i];
        const nose = st.stage === "slapias"
          ? "nosis apvali"
          : st.stage === "dziusta"
            ? (outcomeOf(c) === "round" ? "nosis dar apvali" : "nosis jau įlinkusi per pusę")
            : (outcomeOf(c) === "round" ? "nosis liko apvali" : "nosis susilinkusi");
        return `${BT_ORDINAL[i]} batas, viduje ${labelOf(c).toLowerCase()}, ${nose}.`;
      });
      scene.setAttribute("aria-label", `${stageName()}. ${parts.join(" ")}`);
    }

    function paintButtons() {
      bootBtns.forEach((btn, i) => {
        const c = st.contents[i];
        const frozen = st.stage === "sausas";
        btn.setAttribute("aria-disabled", String(frozen));
        const state = frozen
          ? (outcomeOf(c) === "round" ? `${label("round", "Apvali")}.` : `${label("crooked", "Susilinko")}.`)
          : "Bakstelėk, kad pakeistum, kas viduje.";
        btn.setAttribute(
          "aria-label",
          `${BT_ORDINAL[i]} batas. Viduje ${labelOf(c).toLowerCase()}. ${state}`,
        );
      });

      const drying = st.stage === "dziusta";
      const dry = st.stage === "sausas";
      // Sausam batui „Palauk dar“ būtų netiesa: laukti nebereikia. Todėl
      // mygtukas tada sako būseną, o ne komandą, ir lieka toje pačioje
      // vietoje, kad išdėstymas nešokinėtų po pirštu (LL-32).
      waitBtn.textContent = dry
        ? label("dry", "Batai sausi")
        : drying
          ? label("waitMore", "Palauk dar")
          : label("wait", "Palauk");
      // Ne `disabled`, kad fokusas neprapultų (LL-32).
      waitBtn.setAttribute("aria-disabled", String(dry));

      const shown = st.guessShown;
      guessBar.classList.toggle("is-on", shown);
      guessBar.style.display = shown ? "flex" : "none";
      Object.entries(guessBtns).forEach(([k, btn]) => {
        btn.setAttribute("aria-pressed", String(st.guess === k));
        btn.setAttribute("aria-disabled", String(st.stage !== "slapias"));
      });

      let made = "";
      if (st.guess) {
        made = `Tavo spėjimas: ${guessLabel(st.guess).toLowerCase()}.`;
        if (st.stage === "sausas") {
          made += guessTruth() === st.guess ? " Taip ir gavosi." : " Gavosi kitaip.";
        }
      }
      madeLine.textContent = made;
    }

    function paint() {
      paintScene();
      paintButtons();
    }

    function say(text) {
      if (!text) return;
      api.speak(text);
    }

    function tapBoot(i) {
      if (st.stage === "sausas") {
        const text = line("sausas");
        api.readout(text);
        api.note(text);
        say(text);
        return;
      }
      const cur = keys.indexOf(st.contents[i]);
      const next = contents[(cur + 1) % contents.length];
      st.contents[i] = next.key;
      paint();

      const text = line(next.key);
      api.readout(text);
      // Džiūnant sakinys turi pasakyti, kad forma dar kinta — kitaip vaikas
      // gali pamanyti, kad turinys jau nieko nekeičia.
      const note = st.stage === "dziusta" ? line("edit") : text;
      api.note(note);
      say(st.stage === "dziusta" ? line("edit") : text);
    }

    function wait() {
      if (st.stage === "sausas") {
        const text = line("sausas");
        api.readout(text);
        api.note(`Spausk „${label("again", "Iš naujo")}“, jei nori pradėti iš naujo.`);
        say(text);
        resetBtn.focus();
        return;
      }
      if (st.stage === "slapias") {
        st.guessShown = true;
        paint();
        const text = line("guess");
        api.readout(text);
        api.note(text);
        say(text);
        guessBtns.same.focus();
        return;
      }
      finish();
    }

    function chooseGuess(key) {
      if (st.stage !== "slapias" || !st.guessShown) {
        // Paspaudimas po spėjimo negali likti tyliu tekstu: vaikas, kuris dar
        // neskaito, turi išgirsti, kas dabar vyksta. Todėl sakomas esamos
        // padėties sakinys, o ne nauja, garso neturinti eilutė.
        const text = line(st.stage === "sausas" ? "sausas" : "dziusta");
        api.readout(text);
        api.note(st.stage === "sausas"
          ? `Spausk „${label("again", "Iš naujo")}“, jei nori pradėti iš naujo.`
          : `Spėjimas jau užrašytas. Spausk „${label("waitMore", "Palauk dar")}“.`);
        say(text);
        return;
      }
      st.guess = key;
      st.stage = "dziusta";
      paint();
      const text = line("dziusta");
      api.readout(text);
      api.note(text);
      say(text);
      waitBtn.focus();
    }

    function finish() {
      st.stage = "sausas";
      const key = outcomeKey();
      paint();

      const text = line(key);
      api.readout(text);
      const hint = key === "mixed"
        ? ""
        : ` Spausk „${label("again", "Iš naujo")}“ ir į vieną batą įdėk laikraštį, į kitą nieko.`;
      api.note(text + hint);
      say(text);

      // Pažanga — tik kai tame pačiame kadre yra ir apvalus, ir sulinkęs
      // batas (LL-17). Vienodi trys batai nieko nepaneigia, todėl bandymas
      // kartojamas, bet klaida nevadinama (LL-15).
      if (key === "mixed" && !st.reported) {
        st.reported = true;
        api.progress({ correct: true });
      }
      resetBtn.focus();
    }

    function reset() {
      st.contents = ["nieko", "nieko", "nieko"];
      st.stage = "slapias";
      st.guess = null;
      st.guessShown = false;
      paint();
      const text = line("reset");
      api.readout(text);
      api.note("Bakstelėk batą ir pasirink, kas viduje.");
      say(text);
      bootBtns[0].focus();
    }

    bootBtns.forEach((btn, i) => btn.addEventListener("click", () => tapBoot(i)));
    guessBtns.same.addEventListener("click", () => chooseGuess("same"));
    guessBtns.bent.addEventListener("click", () => chooseGuess("bent"));
    guessBtns.split.addEventListener("click", () => chooseGuess("split"));
    waitBtn.addEventListener("click", wait);
    resetBtn.addEventListener("click", reset);

    paint();
    api.readout(line("start"));
    api.note("Bakstelėk batą ir pasirink, kas viduje.");

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Valdiklis: jungiklis lieka, mygtukas grįžta (M-15)                  */
/*                                                                     */
/* Kodėl toks modelis: 1 klasėje valdiklio skirtumą vaikas pamato po   */
/* paleidimo, o ne iš paveikslėlio. Abu valdikliai vienodo dydžio ir    */
/* viename aukštyje, veiksmas tas pats (paspaudimas ir paleidimas), o   */
/* keičiasi vienintelis dalykas — kuris valdiklis laiko šviesą. Šviesos */
/* būsena išvedama iš valdiklio elgsenos (`behaviour`), o ne įrašoma    */
/* atskirai: jungiklio atveju šviesą laiko jo padėtis, mygtuko — tik    */
/* pirštas. Todėl „paspaudžiau“ dar nepasako, kas bus atleidus.          */
/* Elektros srovės nepiešiame (žr. failo įžangą).                        */
/* ------------------------------------------------------------------ */

const VD_STYLE_ID = "cc-valdiklis-style";

const VD_CSS = `
.vd-guess {
  display: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: .4rem .5rem;
  width: 100%;
  max-width: 340px;
  margin: 0 auto .5rem;
  padding: .5rem .55rem;
  border: 2px dashed var(--line);
  border-radius: var(--r-s);
  background: var(--paper-2);
}
.vd-guess.is-on { display: flex; }
.vd-guess p {
  flex-basis: 100%;
  margin: 0;
  text-align: center;
  font-size: .95rem;
  font-weight: 800;
  line-height: 1.25;
  color: var(--ink);
}
.vd-guess button {
  min-width: 6rem;
  min-height: 48px;
  padding: .4rem .7rem;
  border: 2px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  font-size: 1rem;
  font-weight: 800;
  cursor: pointer;
  touch-action: manipulation;
}
.vd-guess button[aria-pressed="true"] {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 28%, transparent);
}
.vd-guess button:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.vd-made { font-weight: 800; color: var(--ink-soft); }
.vd-scene-wrap {
  max-width: 340px;
  margin: 0 auto;
  border-radius: var(--r-m);
  background: color-mix(in srgb, var(--sky) 8%, var(--paper-2));
}
.vd-scene { display: block; width: 100%; height: auto; }
.vd-row {
  display: grid;
  /* minmax(0, 1fr) ir min-width: 0 — kitaip ilgesnis būsenos žodis
     („Knopkė aukštyn“) išpučia stulpelį ir 200 % tekste atsiranda
     horizontali slinktis (WCAG 1.4.4, LL-39). */
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .55rem;
  width: 100%;
  max-width: 340px;
  margin: .55rem auto .5rem;
}
.vd-ctl {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .1rem;
  min-width: 0;
  min-height: 104px;
  padding: .35rem .25rem .45rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper-2);
  color: var(--ink);
  font: inherit;
  cursor: pointer;
  touch-action: manipulation;
}
.vd-ctl.is-active { border-color: var(--accent); }
.vd-ctl:not(.is-active) svg.vd-icon { opacity: .45; }
.vd-ctl:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.vd-ctl svg.vd-icon { display: block; width: 64px; height: 64px; }
.vd-name { max-width: 100%; font-size: .95rem; font-weight: 800; line-height: 1.1; overflow-wrap: break-word; }
.vd-state {
  max-width: 100%;
  /* Dvi eilutės rezervuotos iš anksto: kitaip būsenos žodis („Knopkė
     nuspausta“) perkelia dėžutę į antrą eilutę ir visos scenos aukštis
     šokinėja po pirštu (LL-151 šeima — išdėstymo poslinkis per būseną). */
  min-height: 2.3em;
  font-size: .8rem;
  font-weight: 700;
  line-height: 1.15;
  text-align: center;
  color: var(--ink-soft);
  overflow-wrap: break-word;
}
.vd-actions { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; width: 100%; }
.vd-table { width: 100%; max-width: 340px; margin: .6rem auto 0; padding: 0; list-style: none; }
.vd-table li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: .5rem;
  padding: .35rem .1rem;
  border-bottom: 1px dashed var(--line);
  font-size: .95rem;
  font-weight: 800;
  color: var(--ink);
}
.vd-table .vd-empty { border-bottom: 0; font-weight: 700; color: var(--ink-soft); }
`;

const VD_ARROW = { lieka: "↓", grizta: "↑" };
const VD_DONE = { lieka: "liko", grizta: "grįžta" };

function ensureVdStyle() {
  if (document.getElementById(VD_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = VD_STYLE_ID;
  style.textContent = VD_CSS;
  document.head.appendChild(style);
}

const valdiklis = {
  mount({ stage, controls, api, config }) {
    ensureVdStyle();

    const S = config.sentences || {};
    const L = config.labels || {};
    const LAMP = config.lamp || {};
    const valdikliai = Array.isArray(config.controls) ? config.controls.slice() : [];
    const line = (key) => (typeof S[key] === "string" ? S[key] : "");
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);

    // `behaviour` yra modelio šaltinis: iš jo išvedama, kas laiko šviesą.
    // Nežinoma reikšmė negali tyliai virsti „užgesusios lempos“ modeliu.
    const broken = valdikliai.filter((c) => !c || (c.behaviour !== "lieka" && c.behaviour !== "grizta"));
    if (valdikliai.length < 2 || broken.length) {
      console.error("[valdiklis] config.controls nesuderintas:", config.controls);
      stage.innerHTML = `<p class="error-box">Valdiklis nesuderintas.</p>`;
      return null;
    }

    const byKey = (key) => valdikliai.find((c) => c.key === key) || null;
    const lower = (key) => (byKey(key) ? byKey(key).label.toLowerCase() : "");

    const st = {
      active: valdikliai[0].key,
      holder: null,       // kuris valdiklis dabar laiko šviesą
      down: {},           // judanti dalis: svirtis žemyn / knopkė nuspausta
      pressed: {},        // ar pirštas dar laiko
      guess: {},          // spėjimas: "stay" | "goes"
      rows: {},           // lentelės eilutės (išlieka ir po „Iš naujo“)
      phase: "idle",      // idle | pressed
      spoken: "",
      reported: false,
    };

    // Viena taisyklė visam modeliui (M-15): šviesą laiko valdiklio padėtis.
    // Jungiklis po paleidimo lieka žemyn, todėl dega; mygtukas grįžta, todėl
    // šviesą laiko tik pirštas (`pressed`).
    function litBy(c) {
      if (!c) return false;
      return c.behaviour === "lieka" ? !!st.down[c.key] : !!st.pressed[c.key];
    }
    const lit = () => litBy(byKey(st.holder));

    function stateText(c) {
      const down = !!st.down[c.key];
      if (c.behaviour === "lieka") return down ? "Svirtis žemyn" : "Svirtis aukštyn";
      return down ? "Knopkė nuspausta" : "Knopkė aukštyn";
    }

    function iconOf(c) {
      const down = !!st.down[c.key];
      if (c.behaviour === "lieka") {
        return `${art.block(0, 0, 64, "#eef3f7", "", "#9aa4ae")}
          ${art.ball(24, 48, 4.5, "#5c6168", "#3a4046")}
          ${art.plank(24, 48, 24, 7, down ? -18 : 62)}`;
      }
      return `${art.block(0, 0, 64, "#eef3f7", "", "#9aa4ae")}
        ${art.spot(15, down ? 17 : 13, 34, 34, "#c3ccd5", "apvali", 2.5)}
        ${art.ball(32, down ? 38 : 32, 12, down ? "#f6c86e" : "#e6ebf0", "#8a8f96")}`;
    }

    const guessQ = label("guess", "Kas bus atleidus?");
    const tableTitle = label("tableTitle", "Ką paliko pirštas");

    stage.innerHTML = `
      <div class="vd-guess" id="vd-guess" role="group" aria-label="${guessQ}">
        <p id="vd-guess-q">${guessQ}</p>
        <button type="button" id="vd-guess-stay" aria-pressed="false">${label("stay", "Liks")}</button>
        <button type="button" id="vd-guess-goes" aria-pressed="false">${label("goes", "Užgęs")}</button>
        <p class="vd-made" id="vd-made"></p>
      </div>
      <div class="vd-scene-wrap">
        <svg class="vd-scene" id="vd-scene" viewBox="0 0 328 196" role="img" aria-label=""></svg>
      </div>`;

    controls.innerHTML = `
      <div class="vd-row" role="group" aria-label="Valdikliai">
        ${valdikliai.map((c) => `
          <button type="button" class="vd-ctl" id="vd-ctl-${c.key}" aria-pressed="false">
            <svg class="vd-icon" viewBox="0 0 64 64" aria-hidden="true" id="vd-icon-${c.key}"></svg>
            <span class="vd-name">${c.label}</span>
            <span class="vd-state" id="vd-state-${c.key}"></span>
          </button>`).join("")}
      </div>
      <div class="vd-actions">
        <button type="button" class="btn" id="vd-press">${label("press", "Paspausk")}</button>
        <button type="button" class="btn" id="vd-release">${label("release", "Atleisk")}</button>
        <button type="button" class="btn ghost" id="vd-reset">${label("again", "Iš naujo")}</button>
      </div>
      <ul class="vd-table" id="vd-table" aria-label="${tableTitle}"></ul>`;

    const scene = stage.querySelector("#vd-scene");
    const guessBar = stage.querySelector("#vd-guess");
    const guessStay = stage.querySelector("#vd-guess-stay");
    const guessGoes = stage.querySelector("#vd-guess-goes");
    const madeLine = stage.querySelector("#vd-made");
    const pressBtn = controls.querySelector("#vd-press");
    const releaseBtn = controls.querySelector("#vd-release");
    const resetBtn = controls.querySelector("#vd-reset");

    function paintScene() {
      const on = lit();
      const holder = byKey(st.holder);
      const lampSay = on ? (LAMP.on || "Šviesa dega.") : (LAMP.off || "Šviesa užgęsta.");
      const glow = on
        ? `<circle cx="166" cy="106" r="60" fill="url(#vd-glow)"/>
           ${art.spot(52, 176, 228, 12, "#ffe9a8")}`
        : "";
      scene.innerHTML = `${art.defs("vd")}${glow}
        ${art.plank(24, 188, 280, 14)}
        ${art.plank(170, 174, 66, 8, 90)}
        ${art.block(148, 144, 30, "#8a8f96", "", "#5c6168")}
        ${art.ball(166, 106, 24, on ? "#ffe08a" : "#cfd6dd", "#8a8f96")}
        <text x="166" y="62" text-anchor="middle"
          style="font-family:var(--font-head);font-size:13px;font-weight:800;fill:#5b4a2f">Lemputė</text>`;
      // Aprašas atsako į tą patį klausimą, kurį rodo paveikslas: dega ar ne.
      scene.setAttribute(
        "aria-label",
        `${lampSay} `
          + (holder ? `Šviesą laiko ${holder.label.toLowerCase()}.` : "Dabar nė vienas valdiklis nelaiko šviesos."),
      );
    }

    function paintTable() {
      const host = controls.querySelector("#vd-table");
      const keys = valdikliai.map((c) => c.key).filter((k) => st.rows[k]);
      if (!keys.length) {
        host.innerHTML = `<li class="vd-empty">Kol kas tuščia.</li>`;
        return;
      }
      host.innerHTML = keys.map((k) => {
        const c = byKey(k);
        return `<li><span>${c.label}</span><span><span aria-hidden="true">${VD_ARROW[c.behaviour]}</span> `
          + `${VD_DONE[c.behaviour]}</span></li>`;
      }).join("");
    }

    function paint() {
      valdikliai.forEach((c) => {
        const box = controls.querySelector(`#vd-ctl-${c.key}`);
        const isActive = c.key === st.active;
        box.classList.toggle("is-active", isActive);
        box.setAttribute("aria-pressed", String(isActive));
        box.setAttribute(
          "aria-label",
          `${c.label}. ${stateText(c)}. `
            + (isActive ? "Šis valdiklis pasirinktas." : "Bakstelėk, kad pasirinktum."),
        );
        controls.querySelector(`#vd-state-${c.key}`).textContent = stateText(c);
        controls.querySelector(`#vd-icon-${c.key}`).innerHTML = iconOf(c);
      });

      // Spėjimo eilutė lieka virš scenos iki paleidimo (M-15), o ne išnyksta
      // pasirinkus: vaikas turi matyti, ką spėjo, tada kai atleidžia.
      const guessing = st.phase === "pressed";
      guessBar.classList.toggle("is-on", guessing);
      // LL-154: slėpiama klasė, kuri tikrai keičia `display`, o ne `hidden`.
      guessBar.style.display = guessing ? "flex" : "none";
      madeLine.textContent = st.phase === "pressed" && st.guess[st.active]
        ? `Tavo spėjimas: ${st.guess[st.active] === "stay" ? label("stay", "Liks") : label("goes", "Užgęs")}.`
        : "";
      guessStay.setAttribute("aria-pressed", String(st.guess[st.active] === "stay"));
      guessGoes.setAttribute("aria-pressed", String(st.guess[st.active] === "goes"));

      // Neišjungiame (`disabled`), kad fokusas neprapultų (LL-32); būsena
      // pasakoma `aria-disabled`, o paaiškinimas — `readout` tekste.
      pressBtn.setAttribute("aria-disabled", String(st.phase === "pressed"));
      releaseBtn.setAttribute("aria-disabled", String(st.phase !== "pressed" || !st.guess[st.active]));

      paintScene();
      paintTable();
    }

    function announce(text) {
      if (!text || text === st.spoken) return;
      st.spoken = text;
      api.speak(text);
    }

    function press() {
      const c = byKey(st.active);
      if (st.phase === "pressed") {
        const msg = `Pirma atleisk ${lower(st.active)}.`;
        api.readout(msg);
        api.note("Kol valdiklis paspaustas, kito pasirinkti negalima.");
        releaseBtn.focus();
        return;
      }
      st.holder = c.key;
      st.pressed[c.key] = true;
      st.down[c.key] = true;
      st.phase = "pressed";
      paint();

      const text = line("press");
      api.readout(text);
      announce(text);
      if (!st.guess[c.key]) {
        api.note(line("guess") || "Pirma spėk, tada atleisk.");
        guessStay.focus();
      } else {
        api.note(`Spausk „${label("release", "Atleisk")}“.`);
        releaseBtn.focus();
      }
    }

    function chooseGuess(value) {
      if (st.phase !== "pressed") return;
      st.guess[st.active] = value;
      paint();
      api.note(`Spausk „${label("release", "Atleisk")}“.`);
      releaseBtn.focus();
    }

    function release() {
      const c = byKey(st.active);
      if (st.phase !== "pressed") {
        api.readout(`Pirma paspausk ${lower(st.active)}.`);
        api.note(`Spausk „${label("press", "Paspausk")}“.`);
        pressBtn.focus();
        return;
      }
      if (!st.guess[c.key]) {
        api.readout(line("guess") || "Pirma spėk, tada atleisk.");
        guessStay.focus();
        return;
      }

      st.pressed[c.key] = false;
      // Mygtukas grįžta atgal; jungiklis lieka ten, kur buvo nustumtas.
      if (c.behaviour !== "lieka") st.down[c.key] = false;
      st.phase = "idle";
      // Ar tai pirmas šio valdiklio paleidimas — nuo to priklauso, ar
      // sakome padarinį, ar jau visą išvadą. Po „Iš naujo“ lentelė lieka
      // pilna, bet vaikas vėl daro VIENĄ bandymą, todėl jam priklauso
      // padarinys, o ne santrauka (LL-17).
      const firstTime = !st.rows[c.key];
      st.rows[c.key] = true;

      const both = valdikliai.every((x) => st.rows[x.key]);
      const outcome = c.behaviour === "lieka" ? line("stay") : line("goes");
      paint();

      const text = firstTime && both ? line("table") : outcome;
      api.readout(text);
      announce(text);
      api.note(
        (c.behaviour === "lieka"
          ? "Svirtis liko žemyn, todėl šviesa dega be piršto."
          : "Knopkė grįžo aukštyn, todėl šviesa užgęsta.")
          + (firstTime && both
            ? " Abu valdikliai išbandyti."
            : (both ? "" : " Dabar pabandyk kitą valdiklį.")),
      );

      // Pažanga — tik kai abu valdikliai išbandyti ir abi eilutės lentelėje (LL-17).
      if (both && !st.reported) {
        st.reported = true;
        api.progress({ correct: true });
      }
      // Fokusas eina ten, kur vaikui toliau verta žiūrėti: į kito valdiklio
      // dėžutę, o kai abu išbandyti — į „Iš naujo“.
      const next = valdikliai.find((x) => !st.rows[x.key]);
      if (next) controls.querySelector(`#vd-ctl-${next.key}`).focus();
      else resetBtn.focus();
    }

    function selectControl(key) {
      if (st.phase === "pressed") {
        if (key === st.active) {
          releaseBtn.focus();
          return;
        }
        const msg = `Pirma atleisk ${lower(st.active)}.`;
        api.readout(msg);
        api.note("Kol valdiklis paspaustas, kito pasirinkti negalima.");
        releaseBtn.focus();
        return;
      }
      if (key === st.active) {
        press();
        return;
      }
      st.active = key;
      st.spoken = "";
      paint();
      api.readout(`${byKey(key).label} parinktas.`);
      api.note(`Dabar pasirinktas ${lower(key)}. Spausk „${label("press", "Paspausk")}“.`);
      pressBtn.focus();
    }

    function reset() {
      st.active = valdikliai[0].key;
      st.holder = null;
      st.down = {};
      st.pressed = {};
      st.guess = {};
      st.phase = "idle";
      st.spoken = "";
      paint();
      const text = line("reset");
      api.readout(text);
      announce(text);
      api.note(`Spausk „${label("press", "Paspausk")}“ ir pažiūrėk, kas bus atleidus.`);
      const first = controls.querySelector(`#vd-ctl-${valdikliai[0].key}`);
      if (first) first.focus();
    }

    valdikliai.forEach((c) => {
      controls.querySelector(`#vd-ctl-${c.key}`).addEventListener("click", () => selectControl(c.key));
    });
    pressBtn.addEventListener("click", press);
    releaseBtn.addEventListener("click", release);
    resetBtn.addEventListener("click", reset);
    guessStay.addEventListener("click", () => chooseGuess("stay"));
    guessGoes.addEventListener("click", () => chooseGuess("goes"));

    paint();
    api.readout(line("start"));
    api.note(`Spausk „${label("press", "Paspausk")}“ ir pažiūrėk, kas bus atleidus.`);

    // Garsas paleidžiamas tik po pirmo vaiko veiksmo: įkeliant modulį
    // skamba tik instrukcija, kuri jau parašyta `readout` lauke.
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Audinys: austas ir megztas (23.2.1, 1–2 klasė)                      */
/*                                                                     */
/* Kodėl toks modelis: audinio struktūros vaikas nepamato perbraukęs   */
/* pirštu — skirtumą parodo tik pasekmė. Todėl abu lopeliai rodomi      */
/* priartinti iki siūlų, o vienintelis veiksmas „Ištrauk siūlą“ duoda   */
/* SKIRTINGĄ rezultatą: austame siūlas išslysta, megztame kilputės     */
/* bėga viena po kitos. Nuostata „skiriasi tik raštu“ griūna be         */
/* paaiškinimo, nes raštas abiem atvejais lieka toks pat.              */
/*                                                                     */
/* Skalbimas, dėmės ir temperatūra sąmoningai neliesti — tai           */
/* 06-drabuziu-prieziura; šiame modelyje viena sąvoka ir viena pasekmė. */
/*                                                                     */
/* Abu lopeliai piešiami tame pačiame 140 × 140 lauke ir to paties      */
/* mastelio siūlais, todėl vaikas lygina struktūrą, o ne paveikslo      */
/* stilių (LL-13). Austame — ištisi horizontalūs ir vertikalūs siūlai,  */
/* persidengiantys kas antrą sankirtą; megztame — vertikalios V formos  */
/* kilputės, kurios ir sudaro „kopėčias“, kai viena nutrūksta.          */
/* ------------------------------------------------------------------ */

const AD_STYLE_ID = "cc-audinys-style";

const AD_CSS = `
.ad-wrap { width: 100%; max-width: 360px; margin: 0 auto; }
/* Pasirinkimas pasakomas žodžiu, ne vien rėmelio spalva (T5.5). Eilutė
   rezervuoja aukštį iš anksto, kad parinkus lopelį scena nešokinėtų. */
.ad-pick {
  margin: 0 0 .45rem;
  min-height: 1.4em;
  text-align: center;
  font-size: .95rem;
  font-weight: 800;
  line-height: 1.2;
  color: var(--ink-soft);
  overflow-wrap: break-word;
}
.ad-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; }
.ad-cell {
  min-width: 0;
  margin: 0;
  padding: .3rem .3rem .35rem;
  border: 3px solid transparent;
  border-radius: var(--r-s);
  background: color-mix(in srgb, var(--sky) 8%, var(--paper-2));
  text-align: center;
}
.ad-cell.is-on { border-color: var(--accent); }
.ad-cell svg { display: block; width: 100%; height: auto; }
.ad-cell figcaption {
  margin-top: .15rem;
  font-size: .95rem;
  font-weight: 800;
  line-height: 1.15;
  color: var(--ink);
  overflow-wrap: break-word;
}
.ad-choose {
  min-height: 48px;
  padding: .5rem .85rem;
  border: 2px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  font-size: 1rem;
  font-weight: 800;
  cursor: pointer;
  touch-action: manipulation;
}
.ad-choose[aria-pressed="true"] {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 26%, transparent);
}
.ad-choose:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.ad-actions { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; margin-top: .6rem; }
`;

function ensureAdStyle() {
  if (document.getElementById(AD_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = AD_STYLE_ID;
  style.textContent = AD_CSS;
  document.head.appendChild(style);
}

/* Austas audinys: ištisi siūlai skersai ir išilgai. Kai vienas ištrauktas,
   jis lieka kaboti prie krašto, o visi kiti siūlai — savo vietoje. */
function wovenScene(pulled) {
  const cell = 14;
  const n = 6;
  const x0 = (140 - n * cell) / 2;
  const y0 = (140 - n * cell) / 2;
  const half = cell / 2;
  const pullRow = 3;
  const edge = x0 + n * cell;

  let g = art.spot(x0 - 9, y0 - 9, n * cell + 18, n * cell + 18, "#f1e3c9", "kampuota");

  // Ataudas: horizontalūs siūlai.
  for (let j = 0; j < n; j += 1) {
    if (pulled && j === pullRow) continue;
    const y = y0 + half + j * cell;
    g += `<line x1="${x0 - 2}" y1="${y}" x2="${edge + 2}" y2="${y}"
      stroke="#9c6a3e" stroke-width="5" stroke-linecap="round"/>`;
  }

  // Metmenys: vertikalūs siūlai po horizontaliais.
  for (let i = 0; i < n; i += 1) {
    const x = x0 + half + i * cell;
    g += `<line x1="${x}" y1="${y0 - 2}" x2="${x}" y2="${y0 + n * cell + 2}"
      stroke="#c08a56" stroke-width="5" stroke-linecap="round"/>`;
  }

  // Kas antras susikirtimas — viršuje horizontalus siūlas, todėl matosi
  // pynimas: vienur viršuje metmenys, kitur ataudai.
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if ((i + j) % 2 === 0) continue;
      if (pulled && j === pullRow) continue;
      const x = x0 + half + i * cell;
      const y = y0 + half + j * cell;
      g += `<line x1="${x - 5}" y1="${y}" x2="${x + 5}" y2="${y}"
        stroke="#9c6a3e" stroke-width="5" stroke-linecap="round"/>`;
    }
  }

  // Ištrauktas siūlas kybo prie dešiniojo krašto.
  if (pulled) {
    const y = y0 + half + pullRow * cell;
    g += `<path d="M${edge + 2} ${y} C ${edge + 18} ${y + 3} ${edge + 14} ${y + 22} ${edge + 4} ${y + 27}"
      fill="none" stroke="#9c6a3e" stroke-width="4.5" stroke-linecap="round"/>`;
  }

  return g;
}

/* Megztas audinys: vertikalios V formos kilputės. Kai viena nutrūksta,
   visas stulpelis atsiveria iki krašto — skylutė bėga, o siūlas lieka
   kyboti apačioje. */
function knitScene(pulled) {
  const cw = 14;
  const ch = 12;
  const cols = 6;
  const rows = 6;
  const x0 = (140 - cols * cw) / 2;
  const y0 = (140 - rows * ch) / 2;
  const pullCol = 2;
  const bot = y0 + rows * ch + 2;
  const hx = x0 + cw / 2 + pullCol * cw;

  let g = art.spot(x0 - 10, y0 - 10, cols * cw + 20, rows * ch + 20, "#e6eef5", "kampuota");

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (pulled && c === pullCol) continue;
      const x = x0 + cw / 2 + c * cw;
      const y = y0 + 2 + r * ch;
      g += `<path d="M${x - 6} ${y} L${x} ${y + 11} L${x + 6} ${y}"
        fill="none" stroke="#7b9db8" stroke-width="4.4"
        stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  }

  if (pulled) {
    // Plyšys suplyšusio stulpelio vietoje.
    g += `<path d="M${hx - 6} ${y0 + 8} C ${hx - 11} ${y0 + 30} ${hx - 9} ${bot - 18} ${hx - 7} ${bot}
      L ${hx + 7} ${bot} C ${hx + 10} ${bot - 20} ${hx + 11} ${y0 + 28} ${hx + 5} ${y0 + 8} Z"
      fill="#41505c" opacity=".82"/>`;
    // Išsibėgusi gija, kabanti apačioje.
    g += `<path d="M${hx} ${bot} C ${hx + 3} ${bot + 12} ${hx + 17} ${bot + 8} ${hx + 19} ${bot + 21}"
      fill="none" stroke="#7b9db8" stroke-width="4.2" stroke-linecap="round"/>`;
  }

  return g;
}

const audinys = {
  mount({ stage, controls, api, config }) {
    ensureAdStyle();

    const S = config.sentences || {};
    const L = config.labels || {};
    const C = config.captions || {};
    const line = (key) => (typeof S[key] === "string" ? S[key] : "");
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);
    const cap = (key, fallback) => (typeof C[key] === "string" ? C[key] : fallback);

    const st = {
      pick: "woven",
      pulled: { woven: false, knit: false },
      reported: false,
      said: "",
    };

    stage.innerHTML = `
      <div class="ad-wrap">
        <p class="ad-pick" id="ad-pick"></p>
        <div class="ad-pair">
          <figure class="ad-cell" id="ad-woven">
            <svg viewBox="0 0 140 140" role="img" aria-label=""></svg>
            <figcaption>${cap("woven", "Austas")}</figcaption>
          </figure>
          <figure class="ad-cell" id="ad-knit">
            <svg viewBox="0 0 140 140" role="img" aria-label=""></svg>
            <figcaption>${cap("knit", "Megztas")}</figcaption>
          </figure>
        </div>
      </div>`;

    controls.innerHTML = `
      <div class="ad-actions" role="group" aria-label="Audinio pasirinkimas">
        <button type="button" class="ad-choose" id="ad-woven-btn" aria-pressed="false">${label("woven", "Austas audinys")}</button>
        <button type="button" class="ad-choose" id="ad-knit-btn" aria-pressed="false">${label("knit", "Megztas audinys")}</button>
      </div>
      <div class="ad-actions">
        <button type="button" class="btn" id="ad-pull">${label("pull", "Ištrauk siūlą")}</button>
        <button type="button" class="btn ghost" id="ad-again">${label("again", "Iš naujo")}</button>
      </div>`;

    const pickLine = stage.querySelector("#ad-pick");
    const wCell = stage.querySelector("#ad-woven");
    const kCell = stage.querySelector("#ad-knit");
    const wSvg = wCell.querySelector("svg");
    const kSvg = kCell.querySelector("svg");
    const wBtn = controls.querySelector("#ad-woven-btn");
    const kBtn = controls.querySelector("#ad-knit-btn");
    const pullBtn = controls.querySelector("#ad-pull");
    const resetBtn = controls.querySelector("#ad-again");

    function paint() {
      wSvg.innerHTML = wovenScene(st.pulled.woven);
      kSvg.innerHTML = knitScene(st.pulled.knit);

      wSvg.setAttribute(
        "aria-label",
        st.pulled.woven
          ? "Austas audinys: vienas siūlas išslydo, audinys liko vientisas."
          : "Austas audinys: siūlai eina skersai ir išilgai.",
      );
      kSvg.setAttribute(
        "aria-label",
        st.pulled.knit
          ? "Megztas audinys: kilputės bėga, liko plyšys per visą gabalą."
          : "Megztas audinys: kilputės susikabinusios viena su kita.",
      );

      wCell.classList.toggle("is-on", st.pick === "woven");
      kCell.classList.toggle("is-on", st.pick === "knit");
      wBtn.setAttribute("aria-pressed", String(st.pick === "woven"));
      kBtn.setAttribute("aria-pressed", String(st.pick === "knit"));

      const chosen = label(st.pick, "");
      pickLine.textContent = `${label("chosen", "Pasirinkta")}: ${chosen.toLowerCase()}.`;
    }

    function say(text) {
      if (!text || text === st.said) return;
      st.said = text;
      api.speak(text);
    }

    function select(which) {
      st.pick = which;
      st.said = "";
      paint();
      const text = st.pulled[which] ? line("already") : line("select");
      api.readout(text);
      say(text);
      // Paaiškinimas keičiasi kartu su lopeliu: kitaip po ankstesnio
      // bandymo liktų sakinys apie kitą audinį (LL-14 šeima).
      api.note(st.pulled[which]
        ? "Pažiūrėk į plyšį ir palygink su kitu lopeliu."
        : `Spausk „${label("pull", "Ištrauk siūlą")}“ ir žiūrėk, kas bus.`);
      pullBtn.focus();
    }

    function pull() {
      const which = st.pick;
      if (st.pulled[which]) {
        const text = line("already");
        api.readout(text);
        say(text);
        (which === "woven" ? kBtn : wBtn).focus();
        return;
      }

      st.pulled[which] = true;
      st.said = "";
      paint();

      const both = st.pulled.woven && st.pulled.knit;
      const text = both ? line("both") : line(which);
      api.readout(text);
      say(text);

      // Paaiškinimas po veiksmo — kas nutiko, o ne kas „teisinga“.
      api.note(which === "woven"
        ? "Siūlai susikerta. Gretimi siūlai liko savo vietoje."
        : "Viena kilputė laikė kitą. Todėl kilputės bėga toliau.");

      // Pažanga — tik kai abu lopeliai išnagrinėti (LL-17): vienas
      // ištrauktas siūlas dar neparodo skirtumo, nes nėra su kuo lyginti.
      if (both && !st.reported) {
        st.reported = true;
        api.progress({ correct: true });
      }

      if (both) resetBtn.focus();
      else (which === "woven" ? kBtn : wBtn).focus();
    }

    function reset() {
      st.pulled = { woven: false, knit: false };
      st.pick = "woven";
      st.said = "";
      paint();
      const text = line("reset");
      api.readout(text);
      say(text);
      api.note("Pasirink lopelį ir ištrauk siūlą.");
      pullBtn.focus();
    }

    wBtn.addEventListener("click", () => select("woven"));
    kBtn.addEventListener("click", () => select("knit"));
    pullBtn.addEventListener("click", pull);
    resetBtn.addEventListener("click", reset);

    paint();
    api.readout(line("start"));

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Maisto laikymas: ta pati diena, keturios vietos                      */
/*                                                                     */
/* Kodėl toks modelis: 23.1.1 sritis prašo „produktų laikymo sąlygų“ ir  */
/* „pavojaus maisto produktams kintančiame temperatūrų režime  (šaldyk- */
/* lyje, šaldytuve, kambario temperatūroje, karštyje)“. Temperatūros     */
/* skaičių ekrane nėra: 6–7 m. vaikui termometro rodmuo nieko nesako     */
/* (LL-23), o ankstesnis bandymas būtent tuo ir baigėsi (klausimai.md:195).*/
/* Modelis rodo PALYGINAMĄJĄ spartą: ta pati diena, keturios vietos,     */
/* skirtingai uždengtas tas pats sūris. Juosta yra palyginimas, o ne     */
/* tikslus galiojimo terminas, todėl jokių dienų skaičių ant pakuotės    */
/* modelis nežada.                                                      */
/*                                                                      */
/* Klaidingos nuostatos, kurias modelis laužo tame pačiame kadre:        */
/*   1) „maistas genda nuo senumo, o ne nuo šilumos“ — laikas visur      */
/*      vienodas, o juostos skiriasi;                                   */
/*   2) „šaldytuve negenda“ — šaldytuvo juosta juda, tik lėčiau;          */
/*   3) „palangėje tas pats, kas ant stalo“ — saulė keičia greičiau.     */
/* Brophy, Alleman & O'Mahony (2001) rado, kad pradinukai žino apie      */
/* šaldymą, bet nesusieja temperatūros su gedimo sparta.                 */
/* ------------------------------------------------------------------ */

const ML_STYLE_ID = "cc-maisto-laikymo-style";

const ML_CSS = `
.ml-wrap { display: flex; flex-direction: column; gap: .45rem; width: 100%; max-width: 40rem; margin: 0 auto; }
.ml-lead { margin: 0; font-weight: 800; font-size: 1rem; line-height: 1.3; text-align: center; }
.ml-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; }
@media (min-width: 34rem) { .ml-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.ml-card {
  display: flex; flex-direction: column; align-items: center; gap: .15rem; min-width: 0;
  padding: .35rem .3rem .3rem; border: 2px solid var(--line); border-radius: var(--r-s);
  background: var(--paper-2); color: var(--ink); font: inherit; cursor: pointer;
}
.ml-card .ml-name {
  display: flex; align-items: center; justify-content: center; min-height: 2.3em;
  font-weight: 800; font-size: .95rem; line-height: 1.15; text-align: center;
}
.ml-card svg { display: block; width: 100%; height: auto; }
.ml-card.is-guessed {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 34%, transparent);
}
.ml-card:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.ml-chip { min-height: 1.15rem; font-size: .9rem; font-weight: 800; line-height: 1.2; color: var(--ink-soft); }
.ml-model { margin: .15rem 0 0; font-size: .9rem; line-height: 1.3; text-align: center; color: var(--ink-soft); }
.ml-time { display: grid; gap: .35rem; width: 100%; max-width: 40rem; margin: 0 auto; }
.ml-time[hidden] { display: none; }
.ml-time label { font-weight: 800; font-size: 1rem; text-align: center; }
.ml-time input[type="range"] { width: 100%; min-width: 0; height: 48px; margin: 0; accent-color: var(--ink); }
.ml-day { margin: 0; font-weight: 800; font-size: 1.1rem; line-height: 1.2; text-align: center; }
.ml-actions { display: flex; justify-content: center; gap: .5rem; }
`;

const ML_SAY = {
  pradzia: "Tas pats sūris keturiose vietose. Kur jis pasikeis mažiausiai?",
  spejimas: "Spėjimas įrašytas. Dabar stumk laiką į priekį.",
  jau: "Spėjimas jau įrašytas.",
  siandien: "Šiandien visi keturi sūriai dar šviesūs.",
  "diena-1": "Viena diena. Sūriai jau skiriasi.",
  "diena-2": "Dvi dienos. Palangėje sūris tamsus, šaldiklyje šviesus.",
  "diena-3": "Trys dienos. Ant stalo sūris tamsesnis už šaldiklio.",
  "spejimas-teisingas": "Spėjai šaldiklį. Ten sūris pasikeitė mažiausiai.",
  "spejimas-kitas": "Spėjai kitą vietą. Mažiausiai pasikeitė šaldiklyje.",
  "is-naujo": "Pradedam iš naujo. Tas pats sūris keturiose vietose.",
};

/* Vietos ir jų sparta, dalimis per dieną. Skaičiai yra MODELIO, o ne
   termometro reikšmės: jie parodo kryptį (šilčiau — greičiau), o ne
   galiojimo terminą. Todėl ekrane jų nėra. Šaldiklio juosta juda lėčiausiai,
   bet vis tiek juda — taip paneigiama „šaldiklyje nieko nevyksta“. */
const ML_PLACES = [
  { id: "saldiklis", name: "Šaldiklis", rate: 0.018 },
  { id: "saldytuvas", name: "Šaldytuvas", rate: 0.062 },
  { id: "stalas", name: "Stalas", rate: 0.163 },
  { id: "palange", name: "Palangė saulėje", rate: 0.25 },
];

function ensureMlStyle() {
  if (document.getElementById(ML_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = ML_STYLE_ID;
  style.textContent = ML_CSS;
  document.head.appendChild(style);
}

const maistoLaikymas = {
  mount({ stage, controls, api, config }) {
    ensureMlStyle();

    const say = config.sentences || {};
    const line = (key) => say[key] || ML_SAY[key] || "";

    let day = 0;
    let guess = null;
    let reported = false;

    stage.innerHTML = `
      <div class="ml-wrap">
        <p class="ml-lead" id="ml-lead">Bakstelėk vietą, kur sūris pasikeis mažiausiai.</p>
        <div class="ml-grid" id="ml-grid" role="group" aria-label="Keturios laikymo vietos"></div>
        <p class="ml-model">Tamsi dalis rodo pasikeitimą. Tai palyginimas, ne tikslus terminas.</p>
      </div>`;

    controls.innerHTML = `
      <div class="ml-time" id="ml-time" hidden>
        <label for="ml-days">Kiek dienų praėjo?</label>
        <input id="ml-days" type="range" min="0" max="4" step="1" value="0"
               aria-label="Laikas dienomis" aria-valuetext="Šiandien" />
        <p class="ml-day" id="ml-day" aria-hidden="true">Šiandien</p>
        <div class="ml-actions">
          <button type="button" class="btn ghost" id="ml-reset">Iš naujo</button>
        </div>
      </div>`;

    const grid = stage.querySelector("#ml-grid");
    const lead = stage.querySelector("#ml-lead");
    const timeBox = controls.querySelector("#ml-time");
    const range = controls.querySelector("#ml-days");
    const dayEl = controls.querySelector("#ml-day");

    const oldOf = (p) => Math.min(1, p.rate * day);
    const pick = (id) => ML_PLACES.find((p) => p.id === id);

    function buildGrid() {
      grid.innerHTML = ML_PLACES.map((p) => {
        const chosen = guess === p.id;
        return `<button type="button" class="ml-card${chosen ? " is-guessed" : ""}"
            data-place="${p.id}" aria-pressed="${chosen}"
            aria-label="${p.name}. ${chosen
              ? "Tavo spėjimas."
              : "Bakstelėk, jei spėji, kad čia pasikeis mažiausiai."}">
          <span class="ml-name">${p.name}</span>
          <svg class="ml-pic" viewBox="0 0 128 58" aria-hidden="true" focusable="false">
            <g transform="translate(2 10) scale(0.8)">${art.place(p.id)}</g>
            <g class="ml-food">${art.cheese(`ml-${p.id}`, 48, 6, 72, oldOf(p))}</g>
          </svg>
          <span class="ml-chip">${chosen ? "Tavo spėjimas" : ""}</span>
        </button>`;
      }).join("");
      grid.querySelectorAll(".ml-card").forEach((btn) => {
        btn.addEventListener("click", () => choose(btn.dataset.place));
      });
    }

    /* Juostos perpiešiamos, o kortelių tapatybė nepakinta: vaiko fokusas
       lieka ten, kur buvo (LL-32), o pasikeitimas matomas tame pačiame kadre. */
    function paint() {
      const label = day === 0 ? "Šiandien" : day === 1 ? "1 diena" : `${day} dienos`;
      dayEl.textContent = label;
      range.setAttribute("aria-valuetext", label);
      grid.querySelectorAll(".ml-card").forEach((btn) => {
        const p = pick(btn.dataset.place);
        const host = btn.querySelector(".ml-food");
        if (p && host) host.innerHTML = art.cheese(`ml-${p.id}`, 48, 6, 72, oldOf(p));
      });
    }

    function choose(id) {
      const p = pick(id);
      if (!p) return;
      if (guess) {
        api.readout(line("jau"));
        api.note("Stumk laiką ir žiūrėk, kas atsitiks.");
        api.speak(line("jau"));
        return;
      }
      guess = id;
      grid.querySelectorAll(".ml-card").forEach((btn) => {
        const mine = btn.dataset.place === id;
        const other = pick(btn.dataset.place);
        btn.classList.toggle("is-guessed", mine);
        btn.setAttribute("aria-pressed", String(mine));
        btn.setAttribute("aria-label", mine
          ? `${other.name}. Tavo spėjimas.`
          : `${other.name}.`);
        btn.querySelector(".ml-chip").textContent = mine ? "Tavo spėjimas" : "";
      });
      timeBox.hidden = false;
      lead.textContent = "Dabar stumk laiką į priekį.";
      range.focus();
      api.readout(line("spejimas"));
      api.note(`Spėjai: ${p.name}.`);
      api.speak(line("spejimas"));
    }

    function announce() {
      const key = day === 0 ? "siandien" : `diena-${day}`;
      if (day < 4) {
        api.readout(line(key));
        api.speak(line(key));
        api.note(day === 0 ? "Stumk laiką po vieną dieną." : "Palygink sūrius tame pačiame laike.");
        return;
      }

      /* Ketvirta diena: garsiai pasakomas SPĖJIMO palyginimas (T3.1) — tai
         grįžtamasis ryšys, kurį vaikas turi išgirsti. Stebėjimas lieka
         pastaboje, nes jį vaikas mato pačiame paveiksle. */
      const feedback = guess === "saldiklis" ? "spejimas-teisingas" : "spejimas-kitas";
      api.readout(line(feedback));
      api.speak(line(feedback));
      api.note("Palangėje sūris visas tamsus, šaldiklyje beveik šviesus.");
      // Rezultatas — tik perėjus visą laiką, o ne po pirmo žingsnio (LL-29).
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function reset() {
      day = 0;
      guess = null;
      reported = false;
      range.value = "0";
      timeBox.hidden = true;
      lead.textContent = "Bakstelėk vietą, kur sūris pasikeis mažiausiai.";
      buildGrid();
      paint();
      api.readout(line("is-naujo"));
      api.note("Bakstelėk vietą, kur sūris pasikeis mažiausiai.");
      api.speak(line("is-naujo"));
      const first = grid.querySelector(".ml-card");
      if (first) first.focus();
    }

    /* `input` — tik vaizdas (juostos juda), `change` — žodžiai. Taip
       aria-live tekstas nekeičiamas kiekvieną kadrą (LL-14). */
    range.addEventListener("input", () => {
      day = Number(range.value);
      paint();
    });
    range.addEventListener("change", () => {
      day = Number(range.value);
      paint();
      announce();
    });
    controls.querySelector("#ml-reset").addEventListener("click", reset);

    buildGrid();
    paint();
    api.readout(line("pradzia"));
    api.note("Bakstelėk vietą, kur sūris pasikeis mažiausiai.");

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Baterija: įkraunama ar vienkartinė (23.4.1, 23.4.2)                  */
/*                                                                     */
/* Ką sako programa. 23.4.1 prašo nuolatinės srovės šaltinių sąrašo —    */
/* „elementas, elementų baterija, akumuliatorius“, o 23.4.2 — mokėti     */
/* „naudoti įkroviklį“. Abu punktai telpa į vieną modelį: baterijos      */
/* RŪŠIS yra vienintelė svirtis, o KROVIMAS — vienintelis veiksmas.      */
/*                                                                     */
/* Klaidinga nuostata, kurią modelis laužia: „visas baterijas galima     */
/* įkrauti, jei tik paliksi ilgiau“. Todėl krovimą galima kartoti be     */
/* galo: įkraunama prisipildo iš pirmo karto, vienkartinė lieka tuščia   */
/* ir po antro, ir po trečio bandymo. Pasekmė matoma tame pačiame        */
/* kadre — žaislas arba važiuoja, arba stovi, — o ne paaiškinama tekstu.  */
/*                                                                     */
/* LL-18 (klaidingas variantas, kuris gyvenime teisingas): „Pakeisk      */
/* nauja“ NĖRA klaida — nauja baterija tikrai suka žaislą, ir modelis    */
/* to klaida nevadina. Jis tik pasako, kad senąją buvo galima įkrauti.    */
/*                                                                     */
/* LL-17 (sėkmės sąlyga skaitoma iš dabarties): abi rūšys turi būti      */
/* išbandytos šiame apsilankyme, todėl vėliavėlės `everCharged` /        */
/* `everReplaced` yra „kada nors pabandė“, o „Iš naujo“ jas išvalo.      */
/*                                                                     */
/* Saugumas. Modelis NERODO, kaip vienkartinė baterija kaista ar         */
/* išbėga: jis rodo tik tai, kad kroviklis jos nepildo. Tikrovėje        */
/* vienkartinės baterijos į kroviklį dėti negalima — ji gali įkaisti ir   */
/* išbėgti, — todėl ši taisyklė pasakyta modulio tekste ir mokytojo      */
/* bloke, o ne palikta vaikui atrasti bandymu namuose.                   */
/* ------------------------------------------------------------------ */

const BKT_STYLE_ID = "cc-baterija-style";

/* Scena 320 × 132 vienetų. Tai ne estetika: tokio pločio scena 360 px
   ekrane piešiama beveik 1:1, todėl ir krovimo ženklas, ir ratukai lieka
   matomi nesusispaudę (LL-06). Panelės dedamos VIENA PO KITOS: dvi
   scenos šalia telefone subyrėtų į taškus. */
const BKT_VIEW = "0 0 320 132";

/* Bendri skaičiai VISAI scenai. Juos rašau vienoje vietoje, nes kiekviena
   figūra turi liesti tą pačią liniją: lenta yra 122…130, todėl ir
   kroviklis, ir kištukas, ir mašinėlės ratai remiasi į 122. Anksčiau
   kištukas kabėjo ore, o `solidBox` šešėlis išlindo pro rėmą — abu
   defektai buvo matomi tik pamatavus, ne pažiūrėjus į kodą (LL-13). */
const BKT_GROUND = 122;      // lento viršus: ant jo stato visi daiktai
const BKT_TRAY_W = 92;       // kroviklio lovelio plotis
const BKT_TRAY_N = 22;       // priekinio veido aukštis
const BKT_TRAY_DX = 10;      // gylio poslinkis į dešinę
const BKT_TRAY_DY = 13;      // gylio poslinkis į viršų

const BKT_CSS = `
.bkt-wrap { width: 100%; max-width: 420px; margin: 0 auto; }
.bkt-panels { display: grid; grid-template-columns: minmax(0, 1fr); gap: .35rem; }
.bkt-panel {
  min-width: 0;
  margin: 0;
  padding: .25rem .3rem .3rem;
  border: 3px solid transparent;
  border-radius: var(--r-s);
  background: color-mix(in srgb, var(--sky) 7%, var(--paper-2));
}
.bkt-panel.is-on { border-color: var(--accent); }
.bkt-panel svg { display: block; width: 100%; height: auto; }
.bkt-panel figcaption {
  margin-top: .1rem;
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.15;
  text-align: center;
  color: var(--ink);
  overflow-wrap: break-word;
}
.bkt-state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: .3rem .4rem;
  margin: .3rem 0 0;
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
  color: var(--ink);
}
.bkt-segs { display: inline-flex; gap: .18rem; }
.bkt-seg {
  display: block;
  width: 1.5rem;
  height: .8rem;
  box-sizing: border-box;
  border: 2px solid var(--ink-soft);
  border-radius: 3px;
}
.bkt-seg.is-on { background: var(--ink); border-color: var(--ink); }
.bkt-pick { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: .45rem; width: 100%; }
.bkt-src {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: .15rem;
  min-width: 0;
  min-height: 48px;
  padding: .3rem .3rem .35rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.15;
  text-align: center;
  overflow-wrap: break-word;
  cursor: pointer;
  touch-action: manipulation;
}
.bkt-src.is-on {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 24%, transparent);
}
.bkt-src:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.bkt-src svg { display: block; width: 100%; max-width: 68px; height: auto; }
/* Etiketė yra flex vaikas, todėl min-width:auto laiko jos min-content
   plotį ir overflow-wrap ant mygtuko neveikia: 200 % tekste „Vienkartinė“
   išlenda pro mygtuką ir dokumentas pradeda slinkti (LL-299). */
.bkt-src > span { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
.bkt-actions { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: center; }
.bkt-actions .btn { min-height: 48px; }
@media (prefers-reduced-motion: reduce) { .bkt-panel { transition: none; } }
`;

const BKT_INK = "#3d4650";
const BKT_SOFT = "#8a8f96";

/* Krovimo ženklas — apskritimas su rodykle. Tai FORMA, o ne spalva: todėl
   jį mato ir nespalvotas ekranas, ir vaikas, kuris dar neskaito. Jis
   dedamas VIRŠ baterijos korpuso, o ne ant jo: ten piktogramoje nėra nė
   vieno elemento, tad ženklas neuždengia to, ką žymi (LL-24). */
function bktRing(cx, cy, r) {
  const f = (v) => v.toFixed(1);
  return `<g class="bkt-ring">
    <path d="M${f(cx + r * 0.36)} ${f(cy - r * 0.92)}
             A ${f(r)} ${f(r)} 0 1 0 ${f(cx + r * 0.84)} ${f(cy + r * 0.54)}"
          fill="none" stroke="${BKT_INK}" stroke-width="${f(r * 0.44)}" stroke-linecap="round"/>
    <path d="M${f(cx - r * 0.16)} ${f(cy - r * 1.1)} L${f(cx + r * 0.58)} ${f(cy - r * 0.78)}
             L${f(cx - r * 0.04)} ${f(cy - r * 0.42)} Z" fill="${BKT_INK}"/>
  </g>`;
}

/* Baterija. Pats korpusas 40 vienetų piktogramoje užima x+7…x+31 ir
   y+12…y+28, gnybtas — iki x+35; tai reiškia, kad ženklas TELPA virš
   korpuso, o gnybtas lieka matomas. `x, y` — piktogramos lauko kairys
   viršutinis kampas, `s` — mastelis.

   Ženklas dedamas TIK ant įkraunamos: vienkartinė jo neturi, ir būtent
   tai yra tikroji gyvenimo taisyklė, o ne modelio išmonė. `bktCellIn`
   leidžia nurodyti, kur tiksliai turi atsiremti korpusas. */
function bktCell(kind, x, y, s) {
  const r = 4.4 * s;
  const mark = kind === "kraunama"
    ? bktRing(x + 19 * s, y + 12 * s - r * 1.15, r)
    : "";
  return `<g class="bkt-cell">${art.pictogram("baterija", x, y, s)}${mark}</g>`;
}

/* Baterija, kurios korpuso APAČIA remiasi į nurodytą `baseline`, o korpuso
   centras — į `centerX`.

   Skaičiai imti iš `art.pictogram("baterija")` geometrijos, o ne iš akies:
   korpuso stačiakampis yra `x+7 … x+31`, `y+12 … y+28`, todėl korpuso
   centras yra `x+19`, o apačia — `y+28` (gnybtas `x+31…x+35` lieka
   dešinėje ir į centravimą nesiskaito). */
function bktCellAt(kind, centerX, baseline, s) {
  return bktCell(kind, centerX - 19 * s, baseline - 28 * s, s);
}

/* Lovelis. Piešiamas RANKA, o ne `art.solidBox`, nes `solidBox` braižo
   šešėlį 7 px žemiau priekinio veido su 8 px spinduliu — jis išlįsdavo pro
   scenos apačią, o lenta likdavo „permatoma“. Čia kiekviena briauna turi
   savo skaičių, todėl lovelio apačia tiksliai remiasi į `BKT_GROUND`.

   Grįžta ir griovelio `y`, kad bateriją būtų galima įstatyti į jį, o ne
   pastatyti ant viršaus. */
function bktTray(x) {
  const top = BKT_GROUND - BKT_TRAY_N;              // 100
  const backY = top - BKT_TRAY_DY;                  // 87 — galinė briauna
  const x2 = x + BKT_TRAY_W;
  const front = `${x},${top} ${x + BKT_TRAY_DX},${backY} `
    + `${x2 + BKT_TRAY_DX},${backY} ${x2},${top}`;
  const side = `${x2},${top} ${x2 + BKT_TRAY_DX},${backY} `
    + `${x2 + BKT_TRAY_DX},${backY + BKT_TRAY_N} ${x2},${BKT_GROUND}`;
  const grooveY = backY + 8;                        // 95
  return {
    html: `<g class="bkt-tray">
      <polygon points="${side}" fill="#9aa4ae" stroke="#4a5a63" stroke-width="2.4"
               stroke-linejoin="round"/>
      <polygon points="${front}" fill="#c3ccd2" stroke="#4a5a63" stroke-width="2.4"
               stroke-linejoin="round"/>
      <path d="M${x + 20} ${grooveY} H${x + BKT_TRAY_W - 20}"
            stroke="#2a3238" stroke-width="9" stroke-linecap="round" opacity=".55"/>
    </g>`,
    grooveY,
    centerX: x + BKT_TRAY_W / 2,
  };
}

/* Kroviklio laidas ir kištukas. Be jų lovelis atrodytų kaip dar viena
   baterijų dėžė, o ne prietaisas, kuris ima elektrą iš rozetės (23.4.2).
   Kištukas stovi ANT lentos (`BKT_GROUND`), o laidas eina į lovelį. */
function bktCable(x) {
  const plug = `${art.stroke(`M${x + 16} ${BKT_GROUND - 12} C ${x + 46} ${BKT_GROUND - 4} `
    + `${x + 64} ${BKT_GROUND - 20} ${x + 78} ${BKT_GROUND - 26}`, 4.4, "#5b6673")}
    <rect x="${x}" y="${BKT_GROUND - 12}" width="16" height="12" rx="3"
          fill="#8a8f96" stroke="#4a5a63" stroke-width="2.4"/>
    <path d="M${x + 3} ${BKT_GROUND - 4} V${BKT_GROUND - 11}" stroke="#4a5a63"
          stroke-width="2" stroke-linecap="round"/>`;
  return `<g class="bkt-cable">${plug}</g>`;
}

/* Važiavimo ženklas: trys brūkšniai už mašinėlės. Judesys, o ne spalva —
   todėl „važiuoja“ mato ir tas, kas nemato spalvų (standartas §4.4).
   Grupė turi klasę `bkt-trail`, kad zondas tikrintų judesį STRUKTŪRA, o ne
   spalvos kodu (LL-40). */
function bktTrail(backX) {
  const stripes = [[24, 96], [18, 107], [13, 118]];
  const lines = stripes.map(([len, y]) =>
    art.stroke(`M${backX} ${y} H${backX - len}`, 3.4, BKT_SOFT, { opacity: ".95" })
  ).join("");
  return `<g class="bkt-trail">${lines}</g>`;
}

/* Žaislas: mašinėlė ir ŠALIA jos baterijų dėžė su dviem laidais į variklį.
   Dėžė piešiama TA PAČIA `bktTray` forma kaip kroviklis — tai sąmoninga:
   vaikas turi lyginti BATERIJAS, o ne dėžutes, todėl dėžutės forma negali
   duoti atsakymo užuominos (LL-13).

   Pirmoji versija bateriją statė ant mašinos stogo esančios įdubos, bet
   pamatavus paaiškėjo, kad korpusas kyšo virš stogo ir tik 1,5 px yra
   įduboje — atrodė padėtas ant mašinos, o ne joje. Atskira dėžė su laidais
   yra ir tiesa (taip sujungti dauguma judančių žaislų), ir matoma.

   `kind` null reiškia, kad dėžė tuščia. */
function bktToy(kind, runs) {
  const s = 1.75;
  /* Dėžė KAIRĖJE, mašinėlė DEŠINĖJE. Taip yra todėl, kad mašinėlė
     važiuodama juda į dešinę, o jos judesio brūkšniai lieka už jos
     kairės — pirmoje versijoje mašinėlė stovėjo prie pat kairiojo
     rėmo ir trys brūkšniai nusidriekė už scenos ribos (x = −13). */
  const boxX = 24;
  const carX = 150 + (runs ? 9 : 0);
  const carY = BKT_GROUND - 32.4 * s;   // ratai remiasi į lentą
  const tray = bktTray(boxX);

  /* Laidai eina nuo dėžės galinės briaunos iki mašinėlės priekio. Du, o ne
     vienas: vienas laidas reikštų pertrauktą grandinę, apie kurią jau
     kalbėjo 01-elektros-grandine. */
  const wireFrom = boxX + BKT_TRAY_W + BKT_TRAY_DX;
  const wireTo = carX + 10;
  const wires = `<g class="bkt-wires">
    ${art.stroke(`M${wireFrom} ${BKT_GROUND - 18} C ${wireFrom + 14} ${BKT_GROUND - 14} `
      + `${wireTo - 8} ${BKT_GROUND - 12} ${wireTo} ${BKT_GROUND - 8}`, 3.6, "#5b6673")}
    ${art.stroke(`M${wireFrom} ${BKT_GROUND - 10} C ${wireFrom + 14} ${BKT_GROUND - 8} `
      + `${wireTo - 8} ${BKT_GROUND - 6} ${wireTo} ${BKT_GROUND - 3}`, 3.6, "#5b6673")}
  </g>`;

  return `<g class="bkt-toy">
    ${runs ? bktTrail(carX + 2) : ""}
    ${art.pictogram("masinele", carX, carY, s)}
    ${wires}
    ${tray.html}
    ${kind ? bktCellAt(kind, tray.centerX, tray.grooveY + 2, 1.15) : ""}
  </g>`;
}

/* Atsisakymo ženklas. Brėžiamas ŠALIA lovelio, o ne ant baterijos: kitaip
   jis uždengtų būtent tą daiktą, apie kurį kalba, ir vaikas nebegalėtų
   patikrinti, kad baterija tikrai neturi krovimo ženklo (LL-24). Tai forma
   su brūkšniu, o ne raudona spalva (standartas §4.4). */
function bktRefusal(cx) {
  return `<g class="bkt-refusal">
    <circle cx="${cx}" cy="${BKT_GROUND - 42}" r="16" fill="#ffffff" fill-opacity=".95"
            stroke="${BKT_INK}" stroke-width="3"/>
    ${art.stroke(`M${cx - 11} ${BKT_GROUND - 53} L${cx + 11} ${BKT_GROUND - 31}`, 4.6, BKT_INK)}
  </g>`;
}

function ensureBktStyle() {
  if (document.getElementById(BKT_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = BKT_STYLE_ID;
  style.textContent = BKT_CSS;
  document.head.appendChild(style);
}

const baterija = {
  mount({ stage, controls, api, config }) {
    ensureBktStyle();

    /* Visi vaikui rodomi ir girdimi žodžiai ateina iš modulio `sim.config`.
       Simuliacijoje nėra nė vieno sakinio, kurio nebūtų JSON faile: kitaip
       sąvoka galėtų likti modelyje po to, kai ją išima iš modulio teksto
       (LL-34), o garso įrašas nebeatitiktų to, ką vaikas mato. */
    const S = config.sentences || {};
    const N = config.notes || {};
    const L = config.labels || {};
    const C = config.captions || {};
    const line = (key) => (typeof S[key] === "string" ? S[key] : "");
    const note = (key) => (typeof N[key] === "string" ? N[key] : "");
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);
    const cap = (key, fallback) => (typeof C[key] === "string" ? C[key] : fallback);

    /* `full` yra ne „kiek energijos“, o „ar prisipildė“: baterija arba
       tuščia, arba pilna. Tarpinė reikšmė kviestų antrą sąvoką („kiek
       pakanka žaislui“) ir atimtų dėmesį nuo rūšies. */
    const st = {
      kind: "kraunama",
      full: false,
      where: "kroviklis",     // "kroviklis" | "zaisle"
      tries: 0,               // kiek kartų spausta „Įkrauk“ su šia baterija
      everCharged: false,     // įkraunama kada nors prisipildė
      everReplaced: false,    // vienkartinė kada nors pakeista nauja
      reported: false,
      said: "",
    };

    stage.innerHTML = `
      <div class="bkt-wrap">
        <div class="bkt-panels">
          <figure class="bkt-panel" id="bkt-charger">
            <svg viewBox="${BKT_VIEW}" role="img" aria-label=""></svg>
            <figcaption>${cap("kroviklis", "Kroviklis")}</figcaption>
          </figure>
          <figure class="bkt-panel" id="bkt-toy">
            <svg viewBox="${BKT_VIEW}" role="img" aria-label=""></svg>
            <figcaption>${cap("zaisle", "Žaislas")}</figcaption>
          </figure>
        </div>
        <p class="bkt-state">
          <span class="bkt-segs" id="bkt-segs" aria-hidden="true"></span>
          <span id="bkt-state-text"></span>
        </p>
      </div>`;

    controls.innerHTML = `
      <div class="bkt-pick" role="group" aria-label="${L.group || "Baterijos rūšis"}">
        <button type="button" class="bkt-src" id="bkt-src-kraunama" aria-pressed="true">
          <svg viewBox="0 0 40 44" aria-hidden="true" focusable="false">${bktCell("kraunama", 0, 8, 0.95)}</svg>
          <span>${label("kraunama", "Įkraunama")}</span>
        </button>
        <button type="button" class="bkt-src" id="bkt-src-vienkartine" aria-pressed="false">
          <svg viewBox="0 0 40 44" aria-hidden="true" focusable="false">${bktCell("vienkartine", 0, 8, 0.95)}</svg>
          <span>${label("vienkartine", "Vienkartinė")}</span>
        </button>
      </div>
      <div class="bkt-actions">
        <button type="button" class="btn" id="bkt-charge">${label("charge", "Įkrauk")}</button>
        <button type="button" class="btn secondary" id="bkt-replace">${label("replace", "Pakeisk nauja")}</button>
        <button type="button" class="btn ghost" id="bkt-reset">${label("reset", "Iš naujo")}</button>
      </div>`;

    const chargerPanel = stage.querySelector("#bkt-charger");
    const toyPanel = stage.querySelector("#bkt-toy");
    const chargerSvg = chargerPanel.querySelector("svg");
    const toySvg = toyPanel.querySelector("svg");
    const segs = stage.querySelector("#bkt-segs");
    const stateText = stage.querySelector("#bkt-state-text");
    const srcK = controls.querySelector("#bkt-src-kraunama");
    const srcV = controls.querySelector("#bkt-src-vienkartine");
    const chargeBtn = controls.querySelector("#bkt-charge");
    const replaceBtn = controls.querySelector("#bkt-replace");
    const resetBtn = controls.querySelector("#bkt-reset");

    const kindName = (kind) => (kind === "kraunama"
      ? label("kraunama", "Įkraunama").toLowerCase()
      : label("vienkartine", "Vienkartinė").toLowerCase());

    function paintScene() {
      const inCharger = st.where === "kroviklis";
      const refused = st.kind === "vienkartine" && inCharger && st.tries > 0;
      const trayX = 132;

      /* Kroviklis: lovelis, laidas su kištuku ir — jei reikia — baterija
         griovelyje bei atsisakymo ženklas šalia. */
      const tray = bktTray(trayX);
      chargerSvg.innerHTML = `${art.plank(4, 130, 312, 8)}
        ${bktCable(60)}
        ${tray.html}
        ${inCharger ? bktCellAt(st.kind, tray.centerX, tray.grooveY + 2, 1.15) : ""}
        ${refused ? bktRefusal(trayX + BKT_TRAY_W + 44) : ""}`;

      /* Žaislas: mašinėlė su skyriumi. Baterija rodoma tik tada, kai ji
         tikrai ten įdėta. */
      toySvg.innerHTML = `${art.plank(4, 130, 312, 8)}
        ${bktToy(inCharger ? null : st.kind, !inCharger && st.full)}`;

      const fullSay = st.full ? "pilna" : "tuščia";
      /* `aria-label` — ne dekoracija: scena yra `role="img"`, todėl ekrano
         skaitytuvas perskaito būtent šį sakinį, o ne SVG turinį. Jis
         aprašo TAI, KĄ MATO AKIS, įskaitant žaislo būseną. */
      chargerSvg.setAttribute("aria-label", inCharger
        ? `Kroviklis. Jame ${kindName(st.kind)} baterija, ji ${fullSay}.`
          + (refused ? " Kroviklis jos nepildo." : "")
        : "Kroviklis tuščias, laidas nejungtas.");
      toySvg.setAttribute("aria-label", inCharger
        ? "Žaislas stovi, jo baterijų skyrius tuščias."
        : `Žaislas. Skyriuje ${kindName(st.kind)} baterija, ji ${fullSay}. `
          + (st.full ? "Žaislas važiuoja." : "Žaislas stovi."));

      chargerPanel.classList.toggle("is-on", inCharger);
      toyPanel.classList.toggle("is-on", !inCharger);
    }

    function paint() {
      segs.innerHTML = [0, 1, 2]
        .map(() => `<span class="bkt-seg${st.full ? " is-on" : ""}"></span>`)
        .join("");
      stateText.textContent = st.full
        ? label("full", "Baterija pilna")
        : label("empty", "Baterija tuščia");

      [["kraunama", srcK], ["vienkartine", srcV]].forEach(([kind, btn]) => {
        const on = st.kind === kind;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", String(on));
      });

      paintScene();
    }

    /* Balsas tik tada, kai sakinys pasikeitė: kitaip tas pats tekstas būtų
       skaitomas po kiekvieno piešimo ir vaikas negirdėtų naujo žodžio
       (LL-14). */
    function say(text) {
      if (!text || text === st.said) return;
      st.said = text;
      api.speak(text);
    }

    function show(text, noteKey) {
      api.readout(text);
      say(text);
      if (noteKey) api.note(note(noteKey));
    }

    /* Pažanga — tik kai išbandytos ABI rūšys. Vienas bandymas dar neparodo
       skirtumo, nes nėra su kuo lyginti (LL-29). */
    function checkProgress() {
      if (!st.everCharged || !st.everReplaced || st.reported) return;
      st.reported = true;
      show(line("abi"), "abi");
      api.progress({ correct: true });
    }

    function select(kind) {
      st.kind = kind;
      st.full = false;
      st.where = "kroviklis";
      st.tries = 0;
      st.said = "";
      paint();
      const key = kind === "kraunama" ? "pasirinkta-kraunama" : "pasirinkta-vienkartine";
      show(line(key), key);
      chargeBtn.focus();
    }

    function charge() {
      if (st.kind === "kraunama") {
        if (st.full) {
          show(line("jau-pilna"), "jau-pilna");
          return;
        }
        st.tries += 1;
        st.full = true;
        st.where = "zaisle";
        st.everCharged = true;
        paint();
        show(line("ikrauta"), "ikrauta");
        checkProgress();
        return;
      }

      st.tries += 1;
      st.full = false;
      st.where = "kroviklis";
      paint();
      /* Antras bandymas turi SAVO sakinį: jei tekstas kartotųsi, vaikui
         atrodytų, kad nieko neįvyko, nors jis bandė dar kartą. */
      const key = st.tries === 1 ? "nepilne" : "dar-karta";
      show(line(key), key);
      replaceBtn.focus();
    }

    function replace() {
      st.full = true;
      st.where = "zaisle";
      st.tries = 0;
      if (st.kind === "vienkartine") st.everReplaced = true;
      paint();
      /* Įkraunamai baterijai „Pakeisk nauja“ irgi veikia — ir tai NĖRA
         klaida (LL-18). Skiriasi tik paaiškinimas, o ne pasekmė. */
      const key = st.kind === "vienkartine" ? "pakeista" : "pakeista-kraunama";
      show(line(key), key);
      checkProgress();
    }

    function reset() {
      st.kind = "kraunama";
      st.full = false;
      st.where = "kroviklis";
      st.tries = 0;
      st.everCharged = false;
      st.everReplaced = false;
      st.reported = false;
      st.said = "";
      paint();
      show(line("is-naujo"), "is-naujo");
      srcK.focus();
    }

    srcK.addEventListener("click", () => select("kraunama"));
    srcV.addEventListener("click", () => select("vienkartine"));
    chargeBtn.addEventListener("click", charge);
    replaceBtn.addEventListener("click", replace);
    resetBtn.addEventListener("click", reset);

    paint();
    show(line("pradzia"), "pradzia");

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Kieta dar nereiškia tvirta: tiltelis puodeliui (23.3.1)             */
/*                                                                     */
/* Ką sako programa. 23.3.1 vardija savybes ATSKIRAI: „lengva, sunki,   */
/* minkšta, kieta, tvari, lengvai apdirbama“ (sources:9722–9728). Tai,  */
/* kad „kieta“ ir „tvari“ yra du žodžiai, yra programos teiginys — ir   */
/* būtent šio skirtumo platformoje nemokė niekas: 02-medziagu-bandymas  */
/* bando plaukimą, 03-lankstymas-ir-karpiniai — sluoksnius.              */
/*                                                                     */
/* Klaidinga nuostata. „Kieta medžiaga yra tvirta.“ 6–7 m. vaikas       */
/* kietumą jaučia pirštu (kreidelė nesilanksto kaip popierius), todėl   */
/* kreidelė atrodo stipriausia. Bandymas tą nuostatą griuna TAME        */
/* PAČIAME kadre: popierius įlinksta, kartonas kiek įlinksta, medis      */
/* laiko, kreidelė lūžta. Todėl modelis rodo du skirtingus klausimus    */
/* apie tą patį daiktą: pirštas klausia „ar lankstosi?“, puodelis —      */
/* „ar išlaiko?“.                                                       */
/*                                                                     */
/* LL-27 (dėmuo, kuris išgaruoja perkeliant dėmes). Visos keturios      */
/* juostelės yra VIENODO ilgio ir VIENODO storio, o atramos per visus    */
/* bandymus toje pačioje vietoje. Todėl vienintelis kintamasis yra       */
/* medžiaga, o skirtumas tarp „įlinko 2 px“ ir „įlinko 26 px“ yra        */
/* medžiagos, ne geometrijos pasekmė.                                    */
/*                                                                     */
/* LL-15/LL-33 (spėjimas). Spėjimas įrašomas PIRMA, tada puodelis          */
/* statomas, ir palyginamas su įrašytu spėjimu — paaiškinimas            */
/* nerašomas pagal pirmą pavyzdį.                                        */
/*                                                                     */
/* Sąmoningai NĖRA tankio, masės, tempimo stiprumo ir žodžio „trapus“:   */
/* tai 2 klasės ir vėlesnės sąvokos (LL-23). Lūžimo priežastis pasakyta   */
/* mokytojo bloke, ne modelyje.                                          */
/* ------------------------------------------------------------------ */

const KT_STYLE_ID = "cc-kietumas-style";

/* Scena 320 × 190 vienetų: 360 px ekrane piešiama beveik 1:1, todėl ir
   puodelis, ir juostelės lieka matomi (LL-06). Atramos (du stulpeliai)
   yra VISUOSE bandymuose toje pačioje vietoje — kitaip vaikas lygintų
   ne medžiagas, o skirtingus tiltelius (LL-27). */
const KT_VIEW = "0 0 320 190";
const KT_GROUND = 158;       // lentos, ant kurios stovi atramos, viršus
const KT_POST_X = [66, 254]; // atramų centrai
const KT_POST_W = 14;
const KT_SPAN = KT_POST_X[1] - KT_POST_X[0]; // 188 — juostelės ilgis
const KT_TOP = 96;           // juostelės viršutinė briauna ant atramų
const KT_STRIP_H = 11;       // storis — VISOSE medžiagose tas pats

/* Kiek kiekviena medžiaga įlinksta (scenos vienetai) ir ar lūžta.
   Skaičiai yra modelio TIESA, o ne iliustracija: juos skaito ir piešinys,
   ir `aria-label`, ir zondas. Todėl „įlinko“ negali atsirasti tekste,
   kurio brėžinys neparodo. */
const KT_MATERIALS = {
  popierius: { sag: 26, broken: false },
  kartonas: { sag: 9, broken: false },
  medis: { sag: 1.5, broken: false },
  kreidele: { sag: 0, broken: true },
};

const KT_CSS = `
.kt-wrap { width: 100%; max-width: 420px; margin: 0 auto; }
.kt-scene {
  display: block; width: 100%; height: auto;
  border-radius: var(--r-m);
  background: color-mix(in srgb, var(--sky) 6%, var(--paper-2));
}
.kt-shelf {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .45rem; width: 100%;
}
.kt-mat {
  display: flex; flex-direction: column; align-items: center;
  gap: .1rem;
  min-width: 0; min-height: 72px;
  padding: .35rem .3rem .4rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit; font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; overflow-wrap: break-word;
  cursor: pointer; touch-action: manipulation;
}
.kt-mat svg { display: block; width: 100%; max-width: 96px; height: auto; }
.kt-mat.is-on {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 26%, transparent);
}
.kt-mat:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.kt-actions { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: center; }
.kt-actions .btn { min-height: 48px; }
.kt-verdict {
  margin: 0; font-size: 1rem; font-weight: 800; line-height: 1.2;
  text-align: center; color: var(--ink);
}
.kt-verdict[hidden] { display: none; }
@media (prefers-reduced-motion: reduce) { .kt-mat { transition: none; } }
`;

const KT_SAY = {
  pradzia: "Keturios vienodo storio juostelės. Kuri išlaikys puodelį?",
  spejimas: "Spėjimas įrašytas. Dabar statyk puodelį ant juostelės.",
  pasirinkta: "Ši juostelė jau pasirinkta. Spausk „Padėk puodelį“.",
  laiko: "Puodelis stovi. Juostelė jo neprarijo.",
  linko: "Juostelė įlinko ir puodelis nusileido žemyn.",
  siektiek: "Juostelė šiek tiek įlinko. Puodelis pasviro, bet laiko.",
  luzo: "Juostelė lūžo. Puodelis nukrito.",
  "visos-istirtos": "Visos keturios išbandytos. Kieta dar nereiškia tvirta.",
  "is-naujo": "Pradedam iš naujo. Tos pačios keturios juostelės.",
};

const KT_NOTES = {
  pradzia: "Pirma paliesk juosteles, tada spėk.",
  spejimas: "Dabar spausk „Padėk puodelį“.",
  pasirinkta: "Spėjimas nepakito. Dabar spausk „Padėk puodelį“.",
  laiko: "Medis laiko, o juostelė vos pastebimai įlinksta.",
  linko: "Popierius lankstosi, todėl puodelis grimzta.",
  siektiek: "Kartonas lankstosi mažiau už popierių, bet vis tiek lankstosi.",
  luzo: "Kreidelė pirštui kieta, bet puodelio neišlaiko — ji lūžta.",
  "visos-istirtos": "Pirštas klausia, ar lankstosi. Puodelis klausia, ar išlaiko.",
  "is-naujo": "Pasirink juostelę ir spėk iš naujo.",
};

function ensureKtStyle() {
  if (document.getElementById(KT_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = KT_STYLE_ID;
  style.textContent = KT_CSS;
  document.head.appendChild(style);
}

/* Puodelio padėtis ties juostelės viduriu, kai ji įlinkusi `sag` vienetų.
   Kvadratinės kreivės vidurys nusileidžia lygiai `sag`, todėl puodelis remiasi
   į VIRŠUTINĘ juostelės briauną (ne į apatinę) ir visada ją liečia — kitaip jis
   kabotų ore, o tekstas teigtų, kad stovi (LL-13, LL-03). */
function ktCupBase(sag) {
  return KT_TOP + sag;
}

const kietumas = {
  mount({ stage, controls, api, config }) {
    ensureKtStyle();

    /* Visi vaikui rodomi ir girdimi žodžiai ateina iš modulio `sim.config`:
       kitaip sąvoka liktų modelyje po to, kai ją išima iš modulio (LL-34). */
    const S = config.sentences || {};
    const N = config.notes || {};
    const L = config.labels || {};
    const M = config.materials || {};
    const line = (key) => (typeof S[key] === "string" ? S[key] : KT_SAY[key] || "");
    const note = (key) => (typeof N[key] === "string" ? N[key] : KT_NOTES[key] || "");
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);
    const matName = (key, fallback) => (typeof M[key] === "string" ? M[key] : fallback);

    const ORDER = ["popierius", "kartonas", "medis", "kreidele"];
    const NAME = {
      popierius: matName("popierius", "Popierius"),
      kartonas: matName("kartonas", "Kartonas"),
      medis: matName("medis", "Mediena"),
      kreidele: matName("kreidele", "Kreidelė"),
    };

    const st = {
      guess: null,      // spėjimas, įrašytas PIRŠ bandymo (LL-15)
      tried: [],        // išbandytos medžiagos šiame apsilankyme
      last: null,       // paskutinio bandymo rezultatas
      reported: false,
      said: "",
    };

    stage.innerHTML = `<svg class="kt-scene" id="kt-scene" viewBox="${KT_VIEW}" role="img" aria-label=""></svg>`;

    controls.innerHTML = `
      <div class="kt-shelf" role="group" aria-label="${label("group", "Juostelės medžiaga")}">
        ${ORDER.map((k) => `
          <button type="button" class="kt-mat" id="kt-mat-${k}" aria-pressed="false">
            <svg viewBox="0 0 100 26" aria-hidden="true" focusable="false">
              ${art.strip(k, 4, 7, 92, 11)}
            </svg>
            <span>${NAME[k]}</span>
          </button>`).join("")}
      </div>
      <div class="kt-actions">
        <button type="button" class="btn" id="kt-place">${label("place", "Padėk puodelį")}</button>
        <button type="button" class="btn ghost" id="kt-reset">${label("reset", "Iš naujo")}</button>
      </div>
      <p class="kt-verdict" id="kt-verdict" hidden></p>`;

    const scene = stage.querySelector("#kt-scene");
    const verdict = controls.querySelector("#kt-verdict");
    const placeBtn = controls.querySelector("#kt-place");
    const mats = {};
    ORDER.forEach((k) => { mats[k] = controls.querySelector(`#kt-mat-${k}`); });

    /* Atramos ir lenta — tos pačios visuose bandymuose. Stulpeliai
       brėžiami per visą aukštį, todėl juostelė tikrai guli ANT jų, o ne
       šalia (LL-03). */
    function ktFrame() {
      const posts = KT_POST_X.map((cx) =>
        `<rect x="${cx - KT_POST_W / 2}" y="${KT_TOP + KT_STRIP_H}" width="${KT_POST_W}"`
        + ` height="${KT_GROUND - KT_TOP - KT_STRIP_H}" rx="3"`
        + ` fill="#b07b4a" stroke="#7c5327" stroke-width="2.2"/>`).join("");
      return `${art.plank(10, KT_GROUND + 8, 300, 12)}
        <ellipse cx="160" cy="${KT_GROUND + 22}" rx="150" ry="7" fill="#5a3d16" opacity=".12"/>
        ${posts}`;
    }

    function paintScene() {
      const key = st.guess;
      let content = "";
      let say = "";

      if (!key) {
        /* Tuščias tiltelis: atramos ir tarpas. Tai kvietimas veikti, o ne
           iliustracija — vaikas mato, kur juostelė atsiras. */
        content = `<g stroke="#a9a294" stroke-width="2" stroke-dasharray="6 6">
            <line x1="${KT_POST_X[0] + KT_POST_W / 2}" y1="${KT_TOP + KT_STRIP_H / 2}"
                  x2="${KT_POST_X[1] - KT_POST_W / 2}" y2="${KT_TOP + KT_STRIP_H / 2}"/>
          </g>`;
        say = "Tarp atramų dar nieko nėra.";
      } else {
        const m = KT_MATERIALS[key] || KT_MATERIALS.medis;
        /* Puodelis atsiranda TIK po paspaudimo. Kol vaikas tik spėja, ant
           atramų guli vientisa juostelė be puodelio — kitaip mygtukas
           „Padėk puodelį“ nieko nebeatliktų, o scena teigtų rezultatą,
           kurio dar niekas neišbandė (LL-13, LL-17). */
        const done = st.tried.includes(key);
        const sag = done ? m.sag : 0;
        const broken = done && m.broken;
        const x0 = KT_POST_X[0] - 14;
        const w = KT_SPAN + 28;

        if (broken) {
          content = art.strip(key, x0, KT_TOP, w, KT_STRIP_H, { broken: true })
            + art.cup(160, KT_GROUND - 26, 36, 30, 78);
          say = `${NAME[key]} lūžo. Puodelis nukrito ant lentos.`;
        } else if (!done) {
          content = art.strip(key, x0, KT_TOP, w, KT_STRIP_H, { sag: 0 });
          say = `${NAME[key]}: juostelė guli ant atramų, puodelio dar nėra.`;
        } else {
          content = art.strip(key, x0, KT_TOP, w, KT_STRIP_H, { sag })
            + art.cup(160, ktCupBase(sag), 36, 30, 0);
          say = `${NAME[key]}: ${sag >= 20
            ? "juostelė smarkiai įlinko ir puodelis nusileido žemyn."
            : sag >= 6
              ? "juostelė šiek tiek įlinko, puodelis pasviro."
              : "juostelė beveik neįlinko, puodelis stovi."}`;
        }
      }

      scene.innerHTML = `${ktFrame()}${content}`;
      scene.setAttribute("aria-label", `Dvi atramos ir lenta. ${say}`);
    }

    function paint() {
      ORDER.forEach((k) => {
        const on = st.guess === k;
        mats[k].classList.toggle("is-on", on);
        mats[k].setAttribute("aria-pressed", String(on));
        const done = st.tried.includes(k);
        mats[k].setAttribute("aria-label",
          `${NAME[k]}. ${done ? "Jau išbandyta." : "Bakstelėk, jei spėji, kad išlaikys puodelį."}`);
      });
      /* Verdiktas lieka matomas po bandymo, kad palyginimas su spėjimu
         nepranyktų (LL-15): vaikas mato ir savo spėjimą, ir rezultatą. */
      if (st.last) {
        verdict.hidden = false;
        verdict.textContent = st.last.text;
      } else {
        verdict.hidden = true;
        verdict.textContent = "";
      }
      paintScene();
    }

    /* Balsas tik tada, kai sakinys pasikeitė (LL-14). Tariamas sakinys
       privalo turėti garso įrašą, todėl jis imamas iš `sim.config` rakto, o ne
       suklijuojamas su vardu (`Spėjai popierius`) — tokio teksto generatorius
       nesurenka, ir vaikas girdėtų tylą. */
    function say(text) {
      if (!text || text === st.said) return;
      st.said = text;
      api.speak(text);
    }

    function show(text, noteKey, speakKey) {
      api.readout(text);
      say(line(speakKey || noteKey || ""));
      if (noteKey) api.note(note(noteKey));
    }

    /* Pažanga — tik kai išbandytos VISOS keturios medžiagos. Vienas
       bandymas dar neparodo skirtumo, nes nėra su kuo lyginti (LL-29). */
    function checkProgress() {
      if (st.tried.length < ORDER.length || st.reported) return;
      st.reported = true;
      show(line("visos-istirtos"), "visos-istirtos");
      api.progress({ correct: true });
    }

    function pick(key) {
      if (!KT_MATERIALS[key]) return;
      if (st.guess === key) {
        show(line("pasirinkta"), "pasirinkta");
        placeBtn.focus();
        return;
      }
      st.guess = key;
      st.last = null;
      st.said = "";
      paint();
      /* Sakinys apie spėjimą nepasako, kuri medžiaga laikys: jis tik
         patvirtina, kad spėjimas įrašytas (T3.1, LL-22). */
      show(`Tavo spėjimas: ${NAME[key]}.`, "spejimas");
      placeBtn.focus();
    }

    function place() {
      if (!st.guess) {
        show("Pirma bakstelėk juostelę, kurią nori išbandyti.", "pradzia");
        mats[ORDER[0]].focus();
        return;
      }
      const key = st.guess;
      const m = KT_MATERIALS[key];
      const firstTime = !st.tried.includes(key);
      if (firstTime) st.tried.push(key);

      /* Spėjimas kartojamas NEpaperkamuoju linksniu, kad sakinys būtų
         taisyklingas su bet kuria medžiaga („Tavo spėjimas: Kreidelė.“). */
      const guessed = `Tavo spėjimas: ${NAME[key]}.`;
      let result, noteKey;
      if (m.broken) {
        result = `${guessed} ${line("luzo")}`;
        noteKey = "luzo";
      } else if (m.sag >= 20) {
        result = `${guessed} ${line("linko")}`;
        noteKey = "linko";
      } else if (m.sag >= 6) {
        result = `${guessed} ${line("siektiek")}`;
        noteKey = "siektiek";
      } else {
        result = `${guessed} ${line("laiko")}`;
        noteKey = "laiko";
      }

      st.last = { text: result, key };
      st.said = "";
      paint();
      show(result, noteKey);
      checkProgress();
      if (st.tried.length < ORDER.length) {
        const next = ORDER.find((k) => !st.tried.includes(k));
        if (next) mats[next].focus();
      }
    }

    function reset() {
      st.guess = null;
      st.tried = [];
      st.last = null;
      st.reported = false;
      st.said = "";
      paint();
      show(line("is-naujo"), "is-naujo");
      mats[ORDER[0]].focus();
    }

    ORDER.forEach((k) => mats[k].addEventListener("click", () => pick(k)));
    placeBtn.addEventListener("click", place);
    controls.querySelector("#kt-reset").addEventListener("click", reset);

    paint();
    api.readout(line("pradzia"));
    api.note(note("pradzia"));

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Minkšta medžiaga: kempinė grįžta, molis lieka                        */
/*                                                                     */
/* Ką sako programa. 23.3.1 vardija išorinius požymius — „kieti,       */
/* minkšti, plastiški, blizgūs“ (sources:2107). Tai keturi atskiri       */
/* žodžiai, o ne vienas laipsnis: „minkštas“ sako, kad pirštas įlenda,   */
/* o „plastiškas“ — kad medžiaga LIEKA tokios formos. Platformoje       */
/* kietumą jau skiria `12-kieta-dar-nereiskia-tvirta` (pirštas vs       */
/* puodelis), o minkštumo ir plastiškumo niekas neskiria:                */
/* `02-medziagu-bandymas` bando plaukimą, `03-lankstymas-ir-karpiniai`   */
/* — sluoksnius.                                                        */
/*                                                                     */
/* Klaidinga nuostata. „Jei medžiaga minkšta, ji lieka suformuota.“     */
/* 6–7 m. vaikas spaudžia kempinę ir molį ir abu įdumba vienodai,       */
/* todėl atrodo, kad abi medžiagos „plastiškos“. Skirtumas atsiranda    */
/* TIK atleidus pirštą: kempinė grįžta, molis lieka. Todėl modelis       */
/* turi du atskirus veiksmus (spausti / atleisti), o ne vieną.           */
/*                                                                     */
/* LL-27 (dėmuo, kuris išgaruoja perkeliant dėmes). Abiejų minkštų      */
/* medžiagų įdubimas spaudžiant yra TAS PATS skaičius `MV_PRESS`, o      */
/* luitai vienodo dydžio ir stovi toje pačioje lentynoje. Todėl          */
/* skirtumas „grįžo / liko“ yra medžiagos, o ne geometrijos pasekmė.      */
/*                                                                     */
/* LL-15/LL-267 (spėjimas ir trečia būsena). Spėjimas įrašomas PIRMA,    */
/* o luitas, kuris tik pasirinktas, scenoje dar LYGUS — įdubimas          */
/* atsiranda tik po paspaudimo. Be to vaikas mato ir savo spėjimą, ir     */
/* rezultatą tame pačiame lauke.                                        */
/*                                                                     */
/* Sąmoningai NĖRA tamprumo, elastingumo, „deformacijos“ ir tankio: tai  */
/* vyresnių klasių sąvokos (LL-23). Modelis lieka prie to, ką pirštas    */
/* jaučia ir akis mato.                                                 */
/* ------------------------------------------------------------------ */

const MV_STYLE_ID = "cc-minksta-style";

/* Scena 320 × 182 vienetų. Trys luitai stovi vienoje lentynoje, todėl
   vaikas lygina medžiagas, o ne tris skirtingas vietas (LL-27). Užrašai
   NĖRA SVG tekste: 13 vienetų šriftas 360 px ekrane tampa ~13 px, t. y.
   mažiau už 14 px skaitomumo ribą (`check_view.py --sim-font-strict`), o
   SVG `<text>` dar ir nesiskaito ekrano skaitytuvui. Todėl vardai
   užrašyti HTML eilute po scena, toje pačioje trijų stulpelių tvarkoje. */
const MV_VIEW = "0 0 320 182";
const MV_GROUND = 150;        // lentynos viršus — visų luitų apačia
const MV_BW = 76;             // luito plotis (visiems tas pats)
const MV_BH = 62;             // luito aukštis (visiems tas pats)
const MV_CX = [58, 160, 262]; // luitų centrai
const MV_PRESS = 14;          // kiek įdumba spaudžiant — VISOMS minkštoms tiek pat

/* Medžiagos TIESA, o ne iliustracija: iš čia skaičiuoja ir piešinys, ir
   `aria-label`, ir zondas. `result` yra tas pats raktas, kurį naudoja
   `sim.config.sentences`, todėl ekranas ir balsas negali išsiskirti. */
const MV_MATERIALS = {
  medis: { dent: 0, result: "neidubs" },
  kempine: { dent: MV_PRESS, result: "gris" },
  molis: { dent: MV_PRESS, result: "liks" },
};
const MV_ORDER = ["medis", "kempine", "molis"];

const MV_CSS = `
.mv-wrap { width: 100%; max-width: 420px; margin: 0 auto; }
.mv-scene {
  display: block; width: 100%; height: auto;
  border-radius: var(--r-m);
  background: color-mix(in srgb, var(--sky) 6%, var(--paper-2));
}
.mv-scene text { font-family: system-ui, sans-serif; }
/* Užrašai po scena, trijose kolonose po kiekvienu luitu. 1rem (16 px), t. y.
   virš 14 px skaitomumo ribos net 360 px ekrane, ir tai tikras HTML tekstas,
   o ne SVG tekstas (LL-06). */
.mv-caps {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .4rem; margin: .15rem 0 0;
  font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; color: var(--ink);
  overflow-wrap: break-word;
}
.mv-pick {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .4rem; width: 100%;
}
.mv-mat {
  display: flex; flex-direction: column; align-items: center; gap: .1rem;
  min-width: 0; min-height: 72px;
  padding: .35rem .25rem .4rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit; font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; overflow-wrap: break-word;
  cursor: pointer; touch-action: manipulation;
}
.mv-mat svg { display: block; width: 100%; max-width: 84px; height: auto; }
.mv-mat.is-on {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 26%, transparent);
}
.mv-mat:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.mv-guess {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .4rem; width: 100%;
}
.mv-guess-btn {
  min-width: 0; min-height: 56px;
  padding: .4rem .3rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit; font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; overflow-wrap: break-word;
  cursor: pointer; touch-action: manipulation;
}
.mv-guess-btn.is-on {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 26%, transparent);
}
.mv-guess-btn:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.mv-actions { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: center; }
.mv-actions .btn { min-height: 48px; }
.mv-verdict {
  margin: 0; font-size: 1rem; font-weight: 800; line-height: 1.25;
  text-align: center; color: var(--ink);
}
.mv-verdict[hidden] { display: none; }
.mv-verdict .mv-verdict-line { display: block; }
.mv-verdict .mv-verdict-line + .mv-verdict-line { margin-top: .15rem; }
`;

const MV_SAY = {
  pradzia: "Trys luitai. Pasirink vieną ir spausk pirštu.",
  spejimas: "Spėjimas įrašytas. Dabar spausk luitą.",
  pasirinkta: "Šis luitas jau pasirinktas. Spausk jį.",
  "reikia-medziagos": "Pirma bakstelėk luitą.",
  "reikia-spejimo": "Pirma pasakyk, ką spėji.",
  spausta: "Pirštas spaudžia. Dabar atleisk pirštą.",
  neispausk: "Pirma paspausk luitą, tada atleisi.",
  liks: "Pirštas įlindo. Paviršius liko įdubęs.",
  gris: "Pirštas įlindo. Paviršius grįžo atgal.",
  neidubs: "Pirštas net neįlindo. Paviršius liko lygus.",
  "visi-istirti": "Visi trys ištirti. Minkšta dar nereiškia plastiška.",
  "is-naujo": "Pradedam iš naujo. Trys luitai priešais tave.",
};

const MV_NOTES = {
  pradzia: "Spėk, kas nutiks paviršiui, ir tik tada spausk.",
  spejimas: "Dabar spausk luitą pirštu.",
  pasirinkta: "Spėjimas nepakito. Spausk luitą.",
  "reikia-medziagos": "Kiekvienas luitas spaudžiamas atskirai.",
  "reikia-spejimo": "Be spėjimo bandymas nieko nepalygina.",
  spausta: "Pažiūrėk į paviršių ir atleisk pirštą.",
  neispausk: "Pirštas dar nespraudė šio luito.",
  liks: "Molis minkštas, bet formos neatgauna.",
  gris: "Kempinė minkšta, bet forma grįžta.",
  neidubs: "Mediena kieta, todėl pirštas neįlenda.",
  "visi-istirti": "Pirštas klausia, ar įlenda. Paviršius — ar grįžta.",
  "is-naujo": "Pasirink luitą ir spėk iš naujo.",
};

function ensureMvStyle() {
  if (document.getElementById(MV_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = MV_STYLE_ID;
  style.textContent = MV_CSS;
  document.head.appendChild(style);
}

const minkstaIrPlastiska = {
  mount({ stage, controls, api, config }) {
    ensureMvStyle();

    /* Visi vaikui rodomi ir girdimi žodžiai ateina iš modulio `sim.config`:
       kitaip sąvoka liktų modelyje po to, kai ją išima iš modulio (LL-34). */
    const S = config.sentences || {};
    const N = config.notes || {};
    const L = config.labels || {};
    const M = config.materials || {};
    const line = (key) => (typeof S[key] === "string" ? S[key] : MV_SAY[key] || "");
    const note = (key) => (typeof N[key] === "string" ? N[key] : MV_NOTES[key] || "");
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);
    const name = (key) => (typeof M[key] === "string" ? M[key] : key);

    const GUESSES = ["liks", "gris", "neidubs"];
    const guessText = (key) => label(`guess-${key}`, key);

    const st = {
      pick: null,      // kuris luitas pasirinktas (ne „paspausk“)
      guesses: {},     // spėjimas PIRŠ bandymo (LL-15)
      pressed: {},     // luitas spaudžiamas dabar
      freed: {},       // luitas atleistas — rezultatas žinomas
      last: null,      // paskutinis rezultatas, rodomas po scena
      reported: false,
      said: "",
    };

    stage.innerHTML = `<div class="mv-wrap">
      <svg class="mv-scene" id="mv-scene" viewBox="${MV_VIEW}" role="img" aria-label=""></svg>
      <p class="mv-caps" aria-hidden="true">
        ${MV_ORDER.map((k) => `<span>${name(k)}</span>`).join("")}
      </p>
    </div>`;

    controls.innerHTML = `
      <div class="mv-pick" role="group" aria-label="${label("pick", "Pasirink medžiagą")}">
        ${MV_ORDER.map((k) => `
          <button type="button" class="mv-mat" id="mv-mat-${k}" aria-pressed="false">
            <svg viewBox="0 0 52 40" aria-hidden="true" focusable="false">
              ${art.squish(k, 4, 6, 44, 30)}
            </svg>
            <span>${name(k)}</span>
          </button>`).join("")}
      </div>
      <div class="mv-guess" role="group" aria-label="${label("guessGroup", "Tavo spėjimas")}">
        ${GUESSES.map((g) => `
          <button type="button" class="mv-guess-btn" id="mv-guess-${g}" aria-pressed="false">
            ${guessText(g)}
          </button>`).join("")}
      </div>
      <div class="mv-actions">
        <button type="button" class="btn" id="mv-press">${label("press", "Paspausk")}</button>
        <button type="button" class="btn secondary" id="mv-release">${label("release", "Atleisk pirštą")}</button>
        <button type="button" class="btn ghost" id="mv-reset">${label("reset", "Iš naujo")}</button>
      </div>
      <p class="mv-verdict" id="mv-verdict" hidden></p>`;

    const scene = stage.querySelector("#mv-scene");
    const verdict = controls.querySelector("#mv-verdict");
    const pressBtn = controls.querySelector("#mv-press");
    const releaseBtn = controls.querySelector("#mv-release");
    const mats = {};
    MV_ORDER.forEach((k) => { mats[k] = controls.querySelector(`#mv-mat-${k}`); });
    const guessBtns = {};
    GUESSES.forEach((g) => { guessBtns[g] = controls.querySelector(`#mv-guess-${g}`); });

    /* Įdubimas priklauso nuo to, AR veiksmas įvyko, o ne nuo pasirinkimo
       (LL-267): pasirinktas luitas dar lygus. Po atleidimo molis lieka
       įdubęs, o kempinė ir mediena grįžta į lygų paviršių. */
    function dentOf(kind) {
      if (st.pressed[kind]) return MV_MATERIALS[kind].dent;
      if (st.freed[kind]) return kind === "molis" ? MV_PRESS : 0;
      return 0;
    }

    function paintScene() {
      const blocks = MV_ORDER.map((kind, i) => {
        const dent = dentOf(kind);
        const x = MV_CX[i] - MV_BW / 2;
        const y = MV_GROUND - MV_BH;
        const finger = st.pressed[kind]
          ? art.finger(MV_CX[i], y + dent)
          : "";
        return `<g class="mv-luitas" data-kind="${kind}">
          ${art.squish(kind, x, y, MV_BW, MV_BH, dent)}
          ${finger}
        </g>`;
      }).join("");
      scene.innerHTML = `${art.plank(6, MV_GROUND, 308, 13)}${blocks}`;

      const shown = st.last
        ? ` ${st.last.text}`
        : st.pick
          ? ` Pasirinkta: ${name(st.pick)}.`
          : " Nė vienas luitas dar neliestas.";
      const press = MV_ORDER.map((k) => st.pressed[k] ? `${name(k)} spaudžiama.` : "").join(" ");
      scene.setAttribute("aria-label", `Trys luitai lentynoje.${shown} ${press}`.trim());
    }

    function paint() {
      MV_ORDER.forEach((k) => {
        const on = st.pick === k;
        mats[k].classList.toggle("is-on", on);
        mats[k].setAttribute("aria-pressed", String(on));
        mats[k].setAttribute("aria-label",
          `${name(k)}. ${st.freed[k] ? "Jau išbandyta." : "Bakstelėk, jei nori spausti šį luitą."}`);
      });
      const chosen = st.pick ? st.guesses[st.pick] : null;
      GUESSES.forEach((g) => {
        const on = chosen === g;
        guessBtns[g].classList.toggle("is-on", on);
        guessBtns[g].setAttribute("aria-pressed", String(on));
        guessBtns[g].disabled = !st.pick;
        guessBtns[g].setAttribute("aria-label",
          st.pick ? `Spėju apie ${name(st.pick)}: ${guessText(g)}.` : `${guessText(g)}. Pirma pasirink luitą.`);
      });
      /* Mygtukai lieka aktyvūs: kiekvienas netinkamas paspaudimas paaiškinamas
         žodžiais, o ne tyliai užrakinamas (LL-04). */
      releaseBtn.disabled = false;

      if (st.last) {
        verdict.hidden = false;
        verdict.innerHTML =
          `<span class="mv-verdict-line">Tavo spėjimas: ${guessText(st.last.guess)}.</span>`
          + `<span class="mv-verdict-line">${st.last.text}</span>`;
      } else {
        verdict.hidden = true;
        verdict.textContent = "";
      }
      paintScene();
    }

    /* Balsas tik tada, kai sakinys pasikeitė (LL-14). Tariamas sakinys
       privalo turėti garso įrašą, todėl jis imamas iš `sim.config` rakto, o ne
       suklijuojamas su medžiagos vardu (tokio teksto generatorius nesurenka). */
    function say(text) {
      if (!text || text === st.said) return;
      st.said = text;
      api.speak(text);
    }

    function show(text, noteKey, speakKey) {
      api.readout(text);
      say(line(speakKey || noteKey || ""));
      if (noteKey) api.note(note(noteKey));
    }

    /* Pažanga — tik kai VISI trys luitai atleisti: vienas luitas dar neparodo
       skirtumo, nes nėra su kuo lyginti (LL-29). */
    function checkProgress() {
      if (Object.keys(st.freed).length < MV_ORDER.length || st.reported) return;
      st.reported = true;
      show(line("visi-istirti"), "visi-istirti");
      api.progress({ correct: true });
    }

    function pick(kind) {
      if (!MV_MATERIALS[kind]) return;
      if (st.pick === kind) {
        show(line("pasirinkta"), "pasirinkta");
        pressBtn.focus();
        return;
      }
      st.pick = kind;
      st.last = null;
      st.said = "";
      paint();
      /* Sakinys apie spėjimą nepasako, kas nutiks paviršiui (T3.1, LL-22). */
      show(`${name(kind)}: pasirinkta. Ką spėji apie paviršių?`, "spejimas");
      (st.guesses[kind] ? pressBtn : guessBtns[GUESSES[0]]).focus();
    }

    function guess(key) {
      if (!st.pick) {
        show(line("reikia-medziagos"), "reikia-medziagos");
        mats[MV_ORDER[0]].focus();
        return;
      }
      st.guesses[st.pick] = key;
      st.last = null;
      st.said = "";
      paint();
      show(`${name(st.pick)}: tavo spėjimas įrašytas.`, "spejimas");
      pressBtn.focus();
    }

    function press() {
      if (!st.pick) {
        show(line("reikia-medziagos"), "reikia-medziagos");
        mats[MV_ORDER[0]].focus();
        return;
      }
      if (!st.guesses[st.pick]) {
        show(line("reikia-spejimo"), "reikia-spejimo");
        guessBtns[GUESSES[0]].focus();
        return;
      }
      if (st.pressed[st.pick]) {
        show(line("spausta"), "spausta");
        releaseBtn.focus();
        return;
      }
      st.pressed[st.pick] = true;
      st.last = null;
      st.said = "";
      paint();
      show(`${name(st.pick)}: pirštas spaudžia.`, "spausta");
      releaseBtn.focus();
    }

    function release() {
      const kind = st.pick;
      if (!kind || !st.pressed[kind]) {
        show(line("neispausk"), "neispausk");
        pressBtn.focus();
        return;
      }
      st.pressed[kind] = false;
      st.freed[kind] = true;
      const key = MV_MATERIALS[kind].result;
      st.last = { text: line(key), key, guess: st.guesses[kind] };
      st.said = "";
      paint();
      show(`${name(kind)}: ${line(key)}`, key);
      checkProgress();
      if (Object.keys(st.freed).length < MV_ORDER.length) {
        const next = MV_ORDER.find((k) => !st.freed[k]);
        if (next) mats[next].focus();
      }
    }

    function reset() {
      st.pick = null;
      st.guesses = {};
      st.pressed = {};
      st.freed = {};
      st.last = null;
      st.reported = false;
      st.said = "";
      paint();
      show(line("is-naujo"), "is-naujo");
      mats[MV_ORDER[0]].focus();
    }

    MV_ORDER.forEach((k) => mats[k].addEventListener("click", () => pick(k)));
    GUESSES.forEach((g) => guessBtns[g].addEventListener("click", () => guess(g)));
    pressBtn.addEventListener("click", press);
    releaseBtn.addEventListener("click", release);
    controls.querySelector("#mv-reset").addEventListener("click", reset);

    paint();
    api.readout(line("pradzia"));
    api.note(note("pradzia"));

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Blizgučiai: šviesu dar nereiškia blizgu                            */
/*                                                                     */
/* Ką sako programa. 23.3.1 išorinius požymius vardija atskirai —       */
/* „kieti, minkšti, plastiški, blizgūs“ (sources:2104–2107), o metodinė  */
/* dalis tą patį skaido į du jutimo kanalus: užrištomis akimis —        */
/* „lengva, sunki, minkšta, kieta, lanksti, švelni, šiurkšti“, o        */
/* atrištomis — „pagal išorinius požymius (spalva, skaidrumas,           */
/* blizgesys)“ (sources:2399–2406). Platformoje pirmą kanalą jau        */
/* dengia `12-kieta-dar-nereiskia-tvirta` (kietumas) ir                  */
/* `13-minksta-dar-nereiskia-plastiska` (minkštumas vs plastiškumas),    */
/* o blizgesys — ketvirtoji programos savybė — neturi NĖ VIENO modulio:  */
/* `02-medziagu-bandymas` blizgesį mini tik kaip klaidingą spėjimo       */
/* pagrindą, o ne kaip savybę, kurią vaikas ištiria.                     */
/*                                                                     */
/* Klaidinga nuostata. „Blizgi medžiaga yra šviesi (balta).“ 6–7 m.      */
/* vaikas blizgesį painioja su šviesumu, nes abu atrodo kaip „daug       */
/* šviesos“. Modelis tuos du dalykus atskiria fiziškai: lempa apšviečia   */
/* TOLYGIAI (šviesumas keičiasi), o blikas atsiranda tik ten, kur          */
/* šviesa atsispindi nuo lygaus paviršiaus (blizgesys). Todėl niūrus      */
/* metalas tamsoje gali turėti ryškų bliką, o visiškai baltas popierius    */
/* — ne. Tai prieštaraujantis pavyzdys, kurio negali duoti nei            */
/* paveikslėlis, nei sakinys: jis atsiranda tik judinant lempą (LL-28).   */
/*                                                                     */
/* LL-27 (dėmuo, kuris išgaruoja perkeliant dėmes). Visos trys plokštės   */
/* yra VIENODO dydžio ir stovi toje pačioje lentynoje, o lempos            */
/* apšvietimas visoms trys skaičiuojamas TA PAČIA formule. Todėl          */
/* skirtumas tarp „pagaišvėjo“ ir „sužibo“ yra medžiagos, o ne            */
/* geometrijos pasekmė.                                                 */
/*                                                                     */
/* LL-15/LL-267 (spėjimas ir trečia būsena). Spėjimas įrašomas PIRMA     */
/* judinant lempą; plokštė, kuri tik pasirinkta, scenoje dar neatspindi   */
/* (blikas 0), kol lempa nepajudėta.                                     */
/*                                                                     */
/* Sąmoningai NĖRA: „atspindžio kampo“, „šviesos sugerties“, „faktūros“  */
/* ir „šviesumo“ kaip dydžio su vienetais — tai vyresnių klasių kalba     */
/* (LL-23). Modelyje lieka vienas veiksmas (judink lempą) ir viena        */
/* matoma pasekmė (ar atsirado blikas).                                  */
/* ------------------------------------------------------------------ */

const BS_STYLE_ID = "cc-blizgi-style";

/* Scena 320 × 178 vienetų. Trys plokštės vienoje lentynoje, lempa virš
   jų slenkanti horizontaliai. */
const BS_VIEW = "0 0 320 178";
const BS_GROUND = 146;        // lentynos viršus — visų plokščių apačia
const BS_PW = 80;             // plokštės plotis (visiems tas pats)
const BS_PH = 70;             // plokštės aukštis (visiems tas pats)
const BS_CX = [58, 160, 262]; // plokščių centrai
const BS_LAMP_R = 15;         // lempos rutulio spindulys
const BS_LAMP_Y = 46;         // lempos ašis (švytėjimo ratas r*2,6 = 39, todėl telpa)
const BS_LAMP_X = [70, 160, 250]; // trys lempos padėtys (kairė, vidurys, dešinė)

/* Medžiagos TIESA, o ne iliustracija: iš čia skaičiuoja ir piešinys, ir
   `aria-label`, ir zondas. `gloss` yra medžiagos savybė (ar paviršius
   lygus), o `lit` priklauso nuo lempos padėties — du atskiri dydžiai,
   būtent todėl nuostata „blizgu = šviesu“ griūna. */
const BS_MATERIALS = {
  metalas: { gloss: true },
  popierius: { gloss: false },
  mediena: { gloss: false },
};
const BS_ORDER = ["metalas", "popierius", "mediena"];

/* Apšvietimas: kiekviena plokštė gauna tiek šviesos, kiek lempos
   atstumas leidžia. Visoms trys — TA PATI formulė, todėl skirtumo
   negali duoti geometrija. */
function bsLit(index, lamp) {
  const d = Math.abs(BS_LAMP_X[lamp] - BS_CX[index]);
  return Math.max(0.08, 1 - d / 240);
}

/* Blikas: TIK blizgioms medžiagoms IR TIK tada, kai lempa jau pajudėta.
   `op` krenta su atstumu, bet niekada netampa 0 ties artimiausia plokšte —
   kitaip prieštaraujantis pavyzdys išnyktų. */
function bsHot(index, lamp, moved) {
  if (!moved) return null;
  if (!BS_MATERIALS[BS_ORDER[index]].gloss) return null;
  const lit = bsLit(index, lamp);
  return { fx: 0.42, fy: 0.34, r: 0.26, op: Math.max(0.25, lit) };
}

const BS_CSS = `
.bs-wrap { width: 100%; max-width: 420px; margin: 0 auto; }
.bs-scene {
  display: block; width: 100%; height: auto;
  border-radius: var(--r-m);
  background: color-mix(in srgb, var(--sky) 6%, var(--paper-2));
}
.bs-caps {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .4rem; margin: .15rem 0 0;
  font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; color: var(--ink);
  overflow-wrap: break-word;
}
.bs-pick {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .4rem; width: 100%;
}
.bs-mat {
  display: flex; flex-direction: column; align-items: center; gap: .1rem;
  min-width: 0; min-height: 72px;
  padding: .35rem .25rem .4rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit; font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; overflow-wrap: break-word;
  cursor: pointer; touch-action: manipulation;
}
.bs-mat svg { display: block; width: 100%; max-width: 84px; height: auto; }
.bs-mat.is-on {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 26%, transparent);
}
.bs-mat:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.bs-guess {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .4rem; width: 100%;
}
.bs-guess-btn {
  min-width: 0; min-height: 56px;
  padding: .4rem .3rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit; font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; overflow-wrap: break-word;
  cursor: pointer; touch-action: manipulation;
}
.bs-guess-btn.is-on {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 26%, transparent);
}
.bs-guess-btn:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.bs-move {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .4rem; width: 100%;
}
.bs-move-btn {
  min-width: 0; min-height: 56px;
  padding: .4rem .3rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit; font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; overflow-wrap: break-word;
  cursor: pointer; touch-action: manipulation;
}
.bs-move-btn.is-on {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 26%, transparent);
}
.bs-move-btn:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.bs-actions { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: center; }
.bs-actions .btn { min-height: 48px; }
.bs-verdict {
  margin: 0; font-size: 1rem; font-weight: 800; line-height: 1.25;
  text-align: center; color: var(--ink);
}
.bs-verdict[hidden] { display: none; }
.bs-verdict .bs-verdict-line { display: block; }
.bs-verdict .bs-verdict-line + .bs-verdict-line { margin-top: .15rem; }
`;

const BS_SAY = {
  pradzia: "Trys plokštės. Pasirink vieną ir spėk, ar ji blizgės.",
  spejimas: "Spėjimas įrašytas. Dabar judink lempą.",
  pasirinkta: "Ši plokštė jau pasirinkta. Judink lempą.",
  "reikia-medziagos": "Pirma bakstelėk plokštę.",
  "reikia-spejimo": "Pirma pasakyk, ką spėji.",
  "ta pati vieta": "Lempas jau čia. Pasirink kitą vietą.",
  judinta: "Lempas pajudėjo. Pažiūrėk į plokštes.",
  blizga: "Atsirado ryškus taškas. Ši medžiaga blizgi.",
  neblizga: "Paviršius pagaišvėjo, bet ryškaus taško nėra.",
  "visos-istirtos": "Visos trys ištirtos. Šviesu dar nereiškia blizgu.",
  "is-naujo": "Pradedam iš naujo. Trys plokštės ir lempa virš jų.",
};

const BS_NOTES = {
  pradzia: "Spėk prieš judindamas lempą.",
  spejimas: "Dabar pasirink, kur padėsi lempą.",
  pasirinkta: "Spėjimas nepakito. Judink lempą.",
  "reikia-medziagos": "Kiekviena plokštė tikrinama atskirai.",
  "reikia-spejimo": "Be spėjimo bandymas nieko nepalygina.",
  "ta pati vieta": "Lempas nejudėjo, todėl niekas nepasikeitė.",
  judinta: "Žiūrėk ne į tai, kiek šviesu, o ar yra taškas.",
  blizga: "Metalas tamsus, bet lygus — todėl blizga.",
  neblizga: "Baltas popierius šviesus, bet nelygus — todėl neblizga.",
  "visos-istirtos": "Šviesumas priklauso nuo lempos. Blizgesys — nuo medžiagos.",
  "is-naujo": "Pasirink plokštę ir spėk iš naujo.",
};

function ensureBsStyle() {
  if (document.getElementById(BS_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = BS_STYLE_ID;
  style.textContent = BS_CSS;
  document.head.appendChild(style);
}

const blizgus = {
  mount({ stage, controls, api, config }) {
    ensureBsStyle();

    /* Visi vaikui rodomi ir girdimi žodžiai ateina iš modulio `sim.config`:
       kitaip sąvoka liktų modelyje po to, kai ją išima iš modulio (LL-34). */
    const S = config.sentences || {};
    const N = config.notes || {};
    const L = config.labels || {};
    const M = config.materials || {};
    const line = (key) => (typeof S[key] === "string" ? S[key] : BS_SAY[key] || "");
    const note = (key) => (typeof N[key] === "string" ? N[key] : BS_NOTES[key] || "");
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);
    const name = (key) => (typeof M[key] === "string" ? M[key] : key);

    const GUESSES = ["blizga", "neblizga"];
    const guessText = (key) => label(`guess-${key}`, key);
    const placeText = (i) => label(`place-${i}`, `Vieta ${i + 1}`);

    const st = {
      pick: null,        // kuri plokštė pasirinkta
      guesses: {},       // spėjimas PIRŠ bandymo (LL-15)
      lamp: 1,           // lempos padėtis (0…2)
      moved: false,      // ar lempa šiame bandyme jau pajudėta
      tested: {},        // kuri plokštė išbandyta (blikas pamatytas)
      last: null,        // paskutinis rezultatas po scena
      reported: false,
      said: "",
    };

    stage.innerHTML = `<div class="bs-wrap">
      <svg class="bs-scene" id="bs-scene" viewBox="${BS_VIEW}" role="img" aria-label=""></svg>
      <p class="bs-caps">
        ${BS_ORDER.map((k) => `<span>${name(k)}</span>`).join("")}
      </p>
    </div>`;

    controls.innerHTML = `
      <div class="bs-pick" role="group" aria-label="${label("pick", "Pasirink medžiagą")}">
        ${BS_ORDER.map((k) => `
          <button type="button" class="bs-mat" id="bs-mat-${k}" aria-pressed="false">
            <svg viewBox="0 0 60 44" aria-hidden="true" focusable="false">
              ${art.surface(k, 5, 6, 50, 32)}
            </svg>
            <span>${name(k)}</span>
          </button>`).join("")}
      </div>
      <div class="bs-guess" role="group" aria-label="${label("guessGroup", "Tavo spėjimas")}">
        ${GUESSES.map((g) => `
          <button type="button" class="bs-guess-btn" id="bs-guess-${g}" aria-pressed="false">
            ${guessText(g)}
          </button>`).join("")}
      </div>
      <div class="bs-move" role="group" aria-label="${label("moveGroup", "Kur padėti lempą")}">
        ${[0, 1, 2].map((i) => `
          <button type="button" class="bs-move-btn" id="bs-move-${i}" aria-pressed="false">
            ${placeText(i)}
          </button>`).join("")}
      </div>
      <div class="bs-actions">
        <button type="button" class="btn ghost" id="bs-reset">${label("reset", "Iš naujo")}</button>
      </div>
      <p class="bs-verdict" id="bs-verdict" hidden></p>`;

    const scene = stage.querySelector("#bs-scene");
    const verdict = controls.querySelector("#bs-verdict");
    const mats = {};
    BS_ORDER.forEach((k) => { mats[k] = controls.querySelector(`#bs-mat-${k}`); });
    const guessBtns = {};
    GUESSES.forEach((g) => { guessBtns[g] = controls.querySelector(`#bs-guess-${g}`); });
    const moveBtns = {};
    [0, 1, 2].forEach((i) => { moveBtns[i] = controls.querySelector(`#bs-move-${i}`); });

    function paintScene() {
      const lampX = BS_LAMP_X[st.lamp];
      const plates = BS_ORDER.map((kind, i) => {
        const x = BS_CX[i] - BS_PW / 2;
        const y = BS_GROUND - BS_PH;
        const lit = bsLit(i, st.lamp);
        /* Blikas piešiamas TIK tada, kai lempa jau pajudėta IR medžiaga
           blizgi — todėl spėjimas ir rezultatas negali susilieti (LL-267). */
        const hot = bsHot(i, st.lamp, st.moved);
        return `<g class="bs-plate-g" data-kind="${kind}">
          ${art.surface(kind, x, y, BS_PW, BS_PH, { lit, hot })}
        </g>`;
      }).join("");

      /* Lempą piešiame kaip saulę su šviesos kūgiu — kad vaikas matytų,
         KODĖL plokštė šviesesnė, o ne tik kad ji šviesesnė (LL-13). */
      /* Kūgio kampai apkarpomi pagal scenos plotį (10…310), nes lempos
         kraštinėse padėtyse kūgis kitaip išlįstų už rėmo ir būtų
         nukerpamas — t. y. vaikas matytų šviesą be krypties (LL-13). */
      const cL = Math.max(10, lampX - 74);
      const cR = Math.min(310, lampX + 74);
      const cone = `<path d="M${lampX} ${BS_LAMP_Y + 8} L${cL} ${BS_GROUND - 6}`
        + ` L${cR} ${BS_GROUND - 6} Z" fill="#ffe9a8" opacity=".3"/>`;
      const lamp = `${cone}${art.sun(lampX, BS_LAMP_Y, BS_LAMP_R, "bs", 1)}`;

      const shown = st.last
        ? ` ${st.last.text}`
        : st.pick
          ? ` Pasirinkta: ${name(st.pick)}.`
          : " Nė viena plokštė dar neliesta.";
      scene.innerHTML = `${art.plank(6, BS_GROUND, 308, 13)}${plates}${lamp}`;
      scene.setAttribute("aria-label",
        `Trys plokštės lentynoje ir lempa virš ${placeText(st.lamp).toLowerCase()}.${shown}`.trim());
    }

    function paint() {
      BS_ORDER.forEach((k) => {
        const on = st.pick === k;
        mats[k].classList.toggle("is-on", on);
        mats[k].setAttribute("aria-pressed", String(on));
        mats[k].setAttribute("aria-label",
          `${name(k)}. ${st.tested[k] ? "Jau išbandyta." : "Bakstelėk, jei nori tikrinti šią plokštę."}`);
      });
      const chosen = st.pick ? st.guesses[st.pick] : null;
      GUESSES.forEach((g) => {
        const on = chosen === g;
        guessBtns[g].classList.toggle("is-on", on);
        guessBtns[g].setAttribute("aria-pressed", String(on));
        guessBtns[g].disabled = !st.pick;
        guessBtns[g].setAttribute("aria-label",
          st.pick ? `Spėju apie ${name(st.pick)}: ${guessText(g)}.` : `${guessText(g)}. Pirma pasirink plokštę.`);
      });
      [0, 1, 2].forEach((i) => {
        const on = st.lamp === i && st.moved;
        moveBtns[i].classList.toggle("is-on", on);
        moveBtns[i].setAttribute("aria-pressed", String(on));
        moveBtns[i].setAttribute("aria-label", `${placeText(i)}. ${st.lamp === i ? "Lempa jau čia." : "Padėk lempą čia."}`);
      });

      if (st.last) {
        verdict.hidden = false;
        verdict.innerHTML =
          `<span class="bs-verdict-line">Tavo spėjimas: ${guessText(st.last.guess)}.</span>`
          + `<span class="bs-verdict-line">${st.last.text}</span>`;
      } else {
        verdict.hidden = true;
        verdict.textContent = "";
      }
      paintScene();
    }

    function say(text) {
      if (!text || text === st.said) return;
      st.said = text;
      api.speak(text);
    }

    function show(text, noteKey, speakKey) {
      api.readout(text);
      say(line(speakKey || noteKey || ""));
      if (noteKey) api.note(note(noteKey));
    }

    /* Pažanga — tik kai VISOS trys plokštės išbandytos: viena plokštė dar
       neparodo skirtumo, nes nėra su kuo lyginti (LL-29). */
    function checkProgress() {
      if (Object.keys(st.tested).length < BS_ORDER.length || st.reported) return;
      st.reported = true;
      show(line("visos-istirtos"), "visos-istirtos");
      api.progress({ correct: true });
    }

    function pick(kind) {
      if (!BS_MATERIALS[kind]) return;
      if (st.pick === kind) {
        show(line("pasirinkta"), "pasirinkta");
        moveBtns[0].focus();
        return;
      }
      st.pick = kind;
      st.moved = false;
      st.last = null;
      st.said = "";
      paint();
      /* Sakinys apie spėjimą nepasako, ar plokštė blizgi (T3.1, LL-22). */
      show(`${name(kind)}: pasirinkta. Ką spėji?`, "spejimas");
      (st.guesses[kind] ? moveBtns[0] : guessBtns[GUESSES[0]]).focus();
    }

    function guess(key) {
      if (!st.pick) {
        show(line("reikia-medziagos"), "reikia-medziagos");
        mats[BS_ORDER[0]].focus();
        return;
      }
      st.guesses[st.pick] = key;
      st.moved = false;
      st.last = null;
      st.said = "";
      paint();
      show(`${name(st.pick)}: tavo spėjimas įrašytas.`, "spejimas");
      moveBtns[0].focus();
    }

    function move(i) {
      if (!st.pick) {
        show(line("reikia-medziagos"), "reikia-medziagos");
        mats[BS_ORDER[0]].focus();
        return;
      }
      if (!st.guesses[st.pick]) {
        show(line("reikia-spejimo"), "reikia-spejimo");
        guessBtns[GUESSES[0]].focus();
        return;
      }
      if (st.lamp === i && st.moved) {
        show(line("ta pati vieta"), "ta pati vieta");
        moveBtns[(i + 1) % 3].focus();
        return;
      }
      st.lamp = i;
      st.moved = true;
      const gloss = BS_MATERIALS[st.pick].gloss;
      st.tested[st.pick] = true;
      const key = gloss ? "blizga" : "neblizga";
      st.last = { text: line(key), key, guess: st.guesses[st.pick] };
      st.said = "";
      paint();
      show(`${name(st.pick)}: ${line(key)}`, key);
      checkProgress();
      if (Object.keys(st.tested).length < BS_ORDER.length) {
        const next = BS_ORDER.find((k) => !st.tested[k]);
        if (next) mats[next].focus();
      }
    }

    function reset() {
      st.pick = null;
      st.guesses = {};
      st.lamp = 1;
      st.moved = false;
      st.tested = {};
      st.last = null;
      st.reported = false;
      st.said = "";
      paint();
      show(line("is-naujo"), "is-naujo");
      mats[BS_ORDER[0]].focus();
    }

    BS_ORDER.forEach((k) => mats[k].addEventListener("click", () => pick(k)));
    GUESSES.forEach((g) => guessBtns[g].addEventListener("click", () => guess(g)));
    [0, 1, 2].forEach((i) => moveBtns[i].addEventListener("click", () => move(i)));
    controls.querySelector("#bs-reset").addEventListener("click", reset);

    paint();
    api.readout(line("pradzia"));
    api.note(note("pradzia"));

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Ta pati juostelė: forma duoda tvirtumą                              */
/*                                                                     */
/* Ką sako programa. 23.3.1 prašo popieriaus plastikos darbų            */
/* („karpiniai, lankstiniai“) ir TĄ PAČIĄ veiklą sieti su medžiagų       */
/* fizinių savybių aptarimu, o 23.3.3 prideda konstravimą („stogą,       */
/* tiltą“). Platformoje lankstymą jau rodo `03-lankstymas-ir-            */
/* karpiniai`, bet ten klostė keičia sluoksnių ir skylių SKAIČIŲ;        */
/* `12-kieta-dar-nereiskia-tvirta` keičia MEDŽIAGĄ, o forma visą laiką   */
/* ta pati plokščia. Nė vienas neliečia to, ką programa vadina           */
/* tinkamumu darbeliui, kai medžiaga ta pati.                          */
/*                                                                     */
/* Klaidinga nuostata. „Tvirtumą lemia medžiaga (ir storis), o forma    */
/* tik puošia.“ 6–7 m. vaikas perlenkia lapą todėl, kad taip gražiau,    */
/* o tiltelį stato iš to, kas storiausia. Modelis laiko NULĮ naujos      */
/* medžiagos: ta pati juostelė, tie patys popieriaus gabalai, tos       */
/* pačios knygos — keičiasi tik forma. Todėl monetų skaičius auga        */
/* 1 → 3 → 6 be jokio kito kintamojo.                                   */
/*                                                                     */
/* LL-27 (dėmuo, kuris išgaruoja perkeliant dėmes). Knygos, tarpas ir    */
/* monetų krūvelės vieta VISOSE formose toje pačioje vietoje: pakinta    */
/* tik juostelės profilio aukštis ir įlinkis.                            */
/*                                                                     */
/* LL-21 (skaičius dokumente, kurio niekas neperskaičiuoja). Laikomoji   */
/* galia yra `PF_FORMS[*].capacity` — iš ten imamas ir modelis, ir        */
/* spėjimo mygtukai, ir verdiktas. Modulio tekste tie patys trys          */
/* skaičiai (1, 3, 6) yra modelio teiginys, o ne iliustracija.          */
/*                                                                     */
/* Sąmoningai NĖRA „tvirtumo“, „stiprumo“, „įtempimų“ ir „profilių“:     */
/* tai vyresnių klasių sąvokos (LL-23). Lieka tai, ką vaikas mato —       */
/* monetų skaičius ir tai, kad juostelė linksta arba ne.                 */
/* ------------------------------------------------------------------ */

const PF_STYLE_ID = "cc-popieriaus-formos-style";

/* Scena 320 × 200: 360 px ekrane piešiama beveik 1:1 (LL-06).
   Knygos ir stalas yra VISOSE formose toje pačioje vietoje, todėl
   skirtumą gali duoti tik juostelė (LL-27). */
const PF_VIEW = "0 0 320 200";
const PF_TABLE = 176;                       // stalo viršus
const PF_BOOK_H = 54;                       // knygų krūvelės aukštis
const PF_TOP = PF_TABLE - PF_BOOK_H;        // 122 — juostelės apačia ant knygų
const PF_X0 = 56;                           // juostelė prasideda ant kairės krūvelės
const PF_W = 208;
const PF_CX = 160;                          // monetos — visada juostelės viduryje
const PF_COIN_R = 9;
const PF_COIN_STEP = 7.2;
const PF_SAG_MAX = PF_TABLE - PF_TOP;       // 54 — tiek, kol juostelė paliečia stalą

/* Modelio TIESA: tas pats popierius, trys formos. `perCoin` — kiek
   scenos vienetų juostelė įlinksta nuo kiekvienos monetos. Skaičiai
   skiriasi todėl, kad forma neša skirtingą svorį, o ne todėl, kad
   popierius kitas. */
const PF_FORMS = {
  plokscias: { band: 7, perCoin: 26, capacity: 1 },
  pusiau: { band: 11, perCoin: 4, capacity: 3 },
  harmonika: { band: 18, perCoin: 0.7, capacity: 6 },
};
const PF_ORDER = ["plokscias", "pusiau", "harmonika"];

/* Spėjimo variantai imami iš tų pačių `capacity`, o ne rašomi antrą
   kartą: jei kada nors pasikeis modelis, mygtukai pasikeis kartu (LL-21). */
const PF_GUESSES = PF_ORDER.map((k) => PF_FORMS[k].capacity).sort((a, b) => a - b);

const PF_NAMES = { plokscias: "Plokščia", pusiau: "Perlenkta pusiau", harmonika: "Harmonika" };

const PF_CSS = `
.pf-wrap { width: 100%; max-width: 420px; margin: 0 auto; }
.pf-scene {
  display: block; width: 100%; height: auto;
  border-radius: var(--r-m);
  background: color-mix(in srgb, var(--sky) 6%, var(--paper-2));
}
.pf-row {
  display: grid; gap: .45rem; width: 100%;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.pf-form, .pf-guess {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: .1rem;
  min-width: 0; min-height: 64px;
  padding: .3rem .25rem .35rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit; font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; overflow-wrap: break-word;
  cursor: pointer; touch-action: manipulation;
}
.pf-form svg { display: block; width: 100%; max-width: 92px; height: auto; }
/* Ta pati flex vaiko min-content riba kaip .bkt-src (LL-299): be
   min-width:0 žodis „Harmonika“ 200 % tekste laiko 209 px ir slenka. */
.pf-form > span, .pf-guess > span, .pf-guess > small {
  min-width: 0; max-width: 100%; overflow-wrap: anywhere;
}
.pf-form.is-on, .pf-guess.is-on {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 26%, transparent);
}
.pf-form:focus-visible, .pf-guess:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.pf-guess small { display: block; font-size: .95rem; font-weight: 700; color: var(--ink-soft); }
.pf-actions { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: center; }
.pf-actions .btn { min-height: 48px; }
.pf-verdict {
  margin: 0; font-size: 1rem; font-weight: 800; line-height: 1.25;
  text-align: center; color: var(--ink);
}
.pf-verdict[hidden] { display: none; }
@media (prefers-reduced-motion: reduce) { .pf-form, .pf-guess { transition: none; } }
`;

const PF_SAY = {
  pradzia: "Viena juostelė, trys formos. Kiek monetų ji išlaikys?",
  spejimas: "Spėjimas įrašytas. Dabar dėk monetas po vieną.",
  "reikia-spejimo": "Pirma spėk, kiek monetų ji išlaikys.",
  "spek-pries": "Spėk pirmiau, o paskui dėk monetas.",
  forma: "Juostelė sulenkta kitaip. Dabar spėk iš naujo.",
  "tas-pats": "Ši forma jau parinkta. Dėk monetas.",
  laiko: "Juostelė dar laiko. Dėk kitą monetą.",
  palinko: "Juostelė palinko. Monetos nusirito ant stalo.",
  "jau-palinko": "Juostelė jau palinkusi. Rinkis kitą formą.",
  visos: "Trys formos, tas pats popierius. Forma duoda tvirtumą.",
  "is-naujo": "Pradedam iš naujo. Viena plokščia juostelė.",
};

const PF_NOTES = {
  pradzia: "Pirma pasirink formą, tada spėk.",
  spejimas: "Dabar spausk „Dėk monetą“.",
  "reikia-spejimo": "Spėk, kol ant juostelės dar nėra monetų.",
  "spek-pries": "Spėjimas įrašomas pirma, ne po bandymo.",
  forma: "Ta pati juostelė, tik kitaip sulenkta.",
  "tas-pats": "Dėk monetas arba rinkis kitą formą.",
  laiko: "Kuo daugiau monetų, tuo labiau juostelė linksta.",
  palinko: "Juostelė palietė stalą. Ši forma daugiau nebeišlaikys.",
  "jau-palinko": "Perlenk juostelę arba spausk „Iš naujo“.",
  visos: "Harmonikos forma aukščiausia, todėl laiko daugiausia.",
  "is-naujo": "Vėl plokščia juostelė.",
};

function ensurePfStyle() {
  if (document.getElementById(PF_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = PF_STYLE_ID;
  style.textContent = PF_CSS;
  document.head.appendChild(style);
}

/* Monetų skaičius su daiktavardžiu. `acc` — galininkas („išlaikė
   3 monetas“), be jo — vardininkas („ant juostelės 3 monetos“). */
function pfCoins(n, acc = false) {
  if (n === 1) return acc ? "1 monetą" : "1 moneta";
  return acc ? `${n} monetas` : `${n} monetos`;
}

const popieriausForma = {
  mount({ stage, controls, api, config }) {
    ensurePfStyle();

    /* Visi vaikui rodomi ir girdimi žodžiai ateina iš modulio `sim.config`
       (LL-34), o kodas turi tik atsarginius variantus. */
    const S = config.sentences || {};
    const N = config.notes || {};
    const L = config.labels || {};
    const F = config.forms || {};
    const line = (key) => (typeof S[key] === "string" ? S[key] : PF_SAY[key] || "");
    const note = (key) => (typeof N[key] === "string" ? N[key] : PF_NOTES[key] || "");
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);
    const NAME = {};
    PF_ORDER.forEach((k) => { NAME[k] = typeof F[k] === "string" ? F[k] : PF_NAMES[k]; });

    const st = {
      form: PF_ORDER[0],
      guess: null,        // spėjimas įrašomas PIRŠ dedant monetas (LL-15)
      coins: 0,
      failed: false,
      results: {},        // formos → išlaikytų monetų skaičius
      reported: false,
      said: "",
    };

    stage.innerHTML = `<svg class="pf-scene" id="pf-scene" viewBox="${PF_VIEW}" role="img" aria-label=""></svg>`;

    controls.innerHTML = `
      <div class="pf-row" role="group" aria-label="${label("group", "Juostelės forma")}">
        ${PF_ORDER.map((k) => `
          <button type="button" class="pf-form" id="pf-form-${k}" aria-pressed="false">
            <svg viewBox="0 0 100 26" aria-hidden="true" focusable="false">
              ${art.strip("popierius", 6, 10 - PF_FORMS[k].band / 2, 88, PF_FORMS[k].band)}
              ${k === "harmonika" ? art.creases(6, 10 - PF_FORMS[k].band / 2, 88, PF_FORMS[k].band, 0, 12) : ""}
              ${k === "pusiau" ? art.creases(6, 10 - PF_FORMS[k].band / 2, 88, PF_FORMS[k].band, 0, 0, true) : ""}
            </svg>
            <span>${NAME[k]}</span>
          </button>`).join("")}
      </div>
      <div class="pf-row" role="group" aria-label="${label("guessGroup", "Kiek monetų išlaikys?")}">
        ${PF_GUESSES.map((n) => `
          <button type="button" class="pf-guess" id="pf-guess-${n}" aria-pressed="false">
            <span>${n}</span><small>${n === 1 ? "moneta" : "monetos"}</small>
          </button>`).join("")}
      </div>
      <div class="pf-actions">
        <button type="button" class="btn" id="pf-place">${label("place", "Dėk monetą")}</button>
        <button type="button" class="btn ghost" id="pf-reset">${label("reset", "Iš naujo")}</button>
      </div>
      <p class="pf-verdict" id="pf-verdict" hidden></p>`;

    const scene = stage.querySelector("#pf-scene");
    const verdict = controls.querySelector("#pf-verdict");
    const placeBtn = controls.querySelector("#pf-place");
    const formBtns = {};
    const guessBtns = {};
    PF_ORDER.forEach((k) => { formBtns[k] = controls.querySelector(`#pf-form-${k}`); });
    PF_GUESSES.forEach((n) => { guessBtns[n] = controls.querySelector(`#pf-guess-${n}`); });

    /* Kiek juostelė įlinksta dabar. Kol monetų nėra, ji beveik tiesi;
       peržengus `capacity` ji nusileidžia iki stalo (LL-21: skaičius
       skaičiuojamas iš tų pačių `PF_FORMS`, o ne rašomas scenoje). */
    function pfSag() {
      const f = PF_FORMS[st.form];
      if (st.failed) return PF_SAG_MAX;
      if (!st.coins) return 1.5;
      return Math.min(PF_SAG_MAX - 2, st.coins * f.perCoin);
    }

    function paintScene() {
      const f = PF_FORMS[st.form];
      const sag = pfSag();
      const top = PF_TOP - f.band;
      let parts = art.plank(8, PF_TABLE + 14, 304, 14)
        + art.bookStack(20, PF_TABLE, 62, PF_BOOK_H, 3)
        + art.bookStack(238, PF_TABLE, 62, PF_BOOK_H, 3)
        + art.strip("popierius", PF_X0, top, PF_W, f.band, { sag });

      if (st.form === "harmonika") parts += art.creases(PF_X0, top, PF_W, f.band, sag, 11);
      if (st.form === "pusiau") parts += art.creases(PF_X0, top, PF_W, f.band, sag, 0, true);

      if (st.failed) {
        /* Monetos nusirito ant stalo — po juostele, ten, kur jos tikrai
           galėjo nukristi, o ne ant juostelės, kuri jau guli ant stalo.
           Kiekis imamas iš `st.coins`, o ne rašomas fiksuotas: piešinys
           negali rodyti daugiau monetų, negu vaikas padėjo (LL-21). */
        [96, 112, 208, 224].slice(0, Math.min(st.coins, 4)).forEach((x, i) => {
          parts += art.coin(x, PF_TABLE - (i % 2 ? 2 : 0), PF_COIN_R);
        });
      } else {
        const base = top + sag;
        for (let i = 0; i < st.coins; i += 1) {
          parts += art.coin(PF_CX, base - i * PF_COIN_STEP, PF_COIN_R);
        }
      }

      scene.innerHTML = parts;
      const shape = `${NAME[st.form]}: ${f.band <= 7 ? "plona juostelė" : "sulenkta juostelė su aukščiu"}`;
      const load = st.coins ? `Ant juostelės ${pfCoins(st.coins)}.` : "Ant juostelės monetų dar nėra.";
      const outcome = st.failed
        ? "Juostelė palinkusi iki stalo, monetos ant stalo."
        : sag > 3 ? "Juostelė šiek tiek įlinkusi." : "Juostelė beveik tiesi.";
      scene.setAttribute("aria-label", `Dvi knygų krūvelės ir tarp jų popieriaus juostelė. ${shape}. ${load} ${outcome}`);
    }

    function verdictText() {
      const all = PF_ORDER.every((k) => st.results[k]);
      if (all) {
        return PF_ORDER.map((k) => `${NAME[k]} — ${pfCoins(PF_FORMS[k].capacity)}`).join(" · ");
      }
      if (st.guess && st.results[st.form]) {
        return `Tu spėjai ${pfCoins(st.guess, true)}. Juostelė išlaikė ${pfCoins(st.results[st.form].held, true)}.`;
      }
      return "";
    }

    function paint() {
      PF_ORDER.forEach((k) => {
        const on = st.form === k;
        formBtns[k].classList.toggle("is-on", on);
        formBtns[k].setAttribute("aria-pressed", String(on));
        const done = st.results[k];
        formBtns[k].setAttribute(
          "aria-label",
          `${NAME[k]}. ${done ? `Jau išbandyta: išlaikė ${pfCoins(done.held, true)}.` : "Dar neišbandyta."}`,
        );
      });
      PF_GUESSES.forEach((n) => {
        const on = st.guess === n;
        guessBtns[n].classList.toggle("is-on", on);
        guessBtns[n].setAttribute("aria-pressed", String(on));
      });
      const text = verdictText();
      verdict.hidden = !text;
      verdict.textContent = text;
      paintScene();
    }

    /* Balsas tik pasikeitus sakiniai (LL-14): tariamas tekstas imamas iš
       `sim.config` rakto, o ne suklijuojamas su skaičiumi — tokio teksto
       garso generatorius nesurenka ir vaikas girdėtų tylą. */
    function say(text) {
      if (!text || text === st.said) return;
      st.said = text;
      api.speak(text);
    }

    function show(text, noteKey, speakKey) {
      api.readout(text);
      say(line(speakKey || noteKey || ""));
      if (noteKey) api.note(note(noteKey));
    }

    function settle() {
      const cap = PF_FORMS[st.form].capacity;
      if (!st.results[st.form] && (st.failed || st.coins >= cap)) {
        st.results[st.form] = { guess: st.guess, held: st.failed ? Math.max(0, st.coins - 1) : st.coins };
      }
    }

    /* Pažanga — tik kai išbandytos VISOS trys formos. Viena forma dar
       neparodo skirtumo, nes nėra su kuo lyginti (LL-29). Grąžinamas
       palyginimo sakinys, o SKELBIA jį `place()` viename sakinyje su
       to bandymo rezultatu: atskiras `api.readout()` čia būtų perrašytas
       iš karto po jo einančio pranešimo, ir vaikas su ekrano skaitytuvu
       išgirstų „visos trys“ be nė vieno skaičiaus. */
    function completion() {
      if (st.reported || PF_ORDER.some((k) => !st.results[k])) return false;
      st.reported = true;
      paint();
      api.progress({ correct: true });
      return true;
    }

    function pickForm(key) {
      if (!PF_FORMS[key]) return;
      if (st.form === key) {
        show(line("tas-pats"), "tas-pats");
        placeBtn.focus();
        return;
      }
      st.form = key;
      st.guess = null;
      st.coins = 0;
      st.failed = false;
      st.said = "";
      paint();
      show(`${NAME[key]}. Spėk, kiek monetų išlaikys.`, "forma");
      PF_GUESSES.forEach((n) => { guessBtns[n].classList.remove("is-on"); });
      guessBtns[PF_GUESSES[0]].focus();
    }

    function pickGuess(n) {
      if (st.coins > 0 || st.failed) {
        show(line("spek-pries"), "spek-pries");
        return;
      }
      st.guess = n;
      st.said = "";
      paint();
      show(`Tu spėjai ${pfCoins(n, true)}.`, "spejimas");
      placeBtn.focus();
    }

    function place() {
      if (!st.guess) {
        show(line("reikia-spejimo"), "reikia-spejimo");
        guessBtns[PF_GUESSES[0]].focus();
        return;
      }
      if (st.failed) {
        show(line("jau-palinko"), "jau-palinko");
        return;
      }
      st.coins += 1;
      const cap = PF_FORMS[st.form].capacity;
      st.failed = st.coins > cap;
      settle();
      st.said = "";
      paint();

      /* Sakinys apie ŠĮ bandymą ir (jei tai buvo paskutinė forma) visų
         trijų palyginimas — viename `api.readout()`, kad antrasis
         neperrašytų pirmojo (LL-273). */
      const base = st.failed
        ? `${line("palinko")} Ji išlaikė ${pfCoins(st.results[st.form].held, true)}.`
        : `Ant juostelės ${pfCoins(st.coins)}. ${line("laiko")}`;
      const done = completion();
      /* Palyginimas sudaromas TIK kai visos trys formos išbandytos: kitaip
         `st.results[k]` dar nėra ir sakinys skaitytų `undefined`. */
      const summary = done
        ? PF_ORDER.map((k) => `${NAME[k]} — ${pfCoins(st.results[k].held, true)}`).join(", ")
        : "";
      /* Balsas turi vieną kanalą (`speak()` atšaukia ankstesnį įrašą), todėl
         baigiantis bandymas TARIAMAS išvados sakiniu, o pilnas palyginimas
         su skaičiais rašomas į `#sim-readout` (aria-live): suklijuoto
         sakinio garso generatorius nesurenka, tad antruoju `speak()`
         vaikas girdėtų tylą būtent ten, kur modelis daro išvadą. */
      show(done ? `${base} ${line("visos")} ${summary}.` : base,
        st.failed ? "palinko" : "laiko",
        done ? "visos" : null);
    }

    function reset() {
      st.form = PF_ORDER[0];
      st.guess = null;
      st.coins = 0;
      st.failed = false;
      st.results = {};
      st.reported = false;
      st.said = "";
      paint();
      show(line("is-naujo"), "is-naujo");
      formBtns[PF_ORDER[0]].focus();
    }

    PF_ORDER.forEach((k) => formBtns[k].addEventListener("click", () => pickForm(k)));
    PF_GUESSES.forEach((n) => guessBtns[n].addEventListener("click", () => pickGuess(n)));
    placeBtn.addEventListener("click", place);
    controls.querySelector("#pf-reset").addEventListener("click", reset);

    paint();
    api.readout(line("pradzia"));
    api.note(note("pradzia"));

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* Brėžinys ir piešinys (1 klasės technologijos, 23.3.2)                */
/*                                                                     */
/* Modelio TIESA: lapas ant stalo yra arba PIEŠINYS (spalvotas, su      */
/* šešėliu, be jokių matų), arba BRĖŽINYS (grafitinis kontūras su galų   */
/* žymėmis). Meistras iš piešinio ilgio paimti negali, todėl nupjauna    */
/* savaip; iš brėžinio ima linijos ilgį lygiai. Keičiasi VIENAS kintama- */
/* sis — kuris lapas paduodamas meistrui (LL-27).                        */
/*                                                                     */
/* Sąmoningai du skirtingi dalykai, kad neliktų LL-18 (neteisingas      */
/* variantas, kuris gyvenime teisingas): piešinio spalva PERSIDUODA       */
/* lentai (lenta nudazoma), bet ilgio nepasako; brėžinio linija pasako   */
/* ilgį, o spalvos — ne. Todėl teiginys visą laiką liečia ILGĮ, o ne      */
/* tai, „ar spalva apskritai ką nors reiškia“.                            */
/*                                                                     */
/* LL-15: lapas pasirenkamas PIRMA, o meistro lenta atsiranda tik po     */
/* „Duok meistrui“ — kitaip rezultatas būtų rodomas prieš spėjimą.       */
/* LL-29: pažanga žymima tik kai išbandyti ABU lapai IR abu pokyčiai     */
/* (spalva, ilginimas) — viena lenta dar neparodo skirtumo.               */
/* LL-21: pagamintos lentos ilgis imamas iš to paties `st.len`, iš kurio  */
/* brėžiama brėžinio linija; niekur nerašomas antras skaičius.            */
/* ------------------------------------------------------------------ */

const BP_STYLE_ID = "cc-brezinio-style";

/* Scena 320 × 200 vienetų: 360 px ekrane piešiama beveik 1:1 (LL-06).
   Lapas, pavyzdžio matas ir meistro lenta VISUOSE žingsniuose toje
   pačioje vietoje — kitaip vaikas lygintų ne ilgį, o piešinio vietą. */
const BP_VIEW = "0 0 320 200";
const BP_SHEET = { x: 36, y: 8, w: 248, h: 108 };
const BP_ART_X = 58;          // lentos atvaizdo kairys galas lape
const BP_ART_Y = 88;          // lentos atvaizdo apačia lape
const BP_ART_H = 22;          // lentos atvaizdo storis lape
const BP_ART_MAX = 200;       // ilgiausia linija, kuri dar telpa lape
const BP_LEN0 = 160;          // pradžioje brėžinio linija = pavyzdžio ilgis
const BP_STEP = 40;           // kiek linija ilginama vienu paspaudimu
const BP_SAMPLE = 160;        // pavyzdžio ilgis (brūkšniuotas matas)
const BP_FROM_PICTURE = 128;  // iš piešinio meistras nupjauna savaip
const BP_PIC_LEN = 150;       // kiek lentos atvaizdo telpa piešinyje (ne matas)
const BP_BENCH = 174;         // stalo viršus
const BP_PLANK_H = 12;        // meistro lentos storis
const BP_DIM_Y = 152;         // pavyzdžio mato linija: 145–159, tarp rodyklės ir lentos (162)
const BP_X0 = 40;             // pavyzdys ir lenta matuojami nuo to paties galo
const BP_GRAPHITE = "#3a342b";
const BP_COLOURS = ["#e08a3c", "#4f86c6", "#5f9e59"];

const BP_CSS = `
.bp-wrap { width: 100%; max-width: 420px; margin: 0 auto; }
.bp-scene {
  display: block; width: 100%; height: auto;
  border-radius: var(--r-m);
  background: color-mix(in srgb, var(--sky) 6%, var(--paper-2));
}
.bp-row {
  display: grid; gap: .45rem; width: 100%;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.bp-sheet {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: .1rem;
  min-width: 0; min-height: 72px;
  padding: .3rem .3rem .35rem;
  border: 3px solid var(--line);
  border-radius: var(--r-s);
  background: var(--paper);
  color: var(--ink);
  font: inherit; font-size: 1rem; font-weight: 800; line-height: 1.15;
  text-align: center; overflow-wrap: break-word;
  cursor: pointer; touch-action: manipulation;
}
.bp-sheet svg { display: block; width: 100%; max-width: 108px; height: auto; }
.bp-sheet.is-on {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 26%, transparent);
}
.bp-sheet:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.bp-actions { display: flex; flex-wrap: wrap; gap: .45rem; justify-content: center; }
.bp-actions .btn { min-height: 48px; }
.bp-verdict {
  margin: 0; font-size: 1rem; font-weight: 800; line-height: 1.25;
  text-align: center; color: var(--ink);
}
.bp-verdict[hidden] { display: none; }
@media (prefers-reduced-motion: reduce) { .bp-sheet { transition: none; } }
`;

const BP_SAY = {
  pradzia: "Du lapai: piešinys ir brėžinys. Kuris perduos ilgį?",
  lapas: "Lapas padėtas meistrui. Spausk „Duok meistrui“.",
  "tas-pats": "Šis lapas jau padėtas. Spausk „Duok meistrui“.",
  "jau-bandyta": "Šis lapas jau bandytas. Gali bandyti dar kartą.",
  "reikia-lapo": "Pirma pasirink lapą, tada duok jį meistrui.",
  "reikia-lentos": "Pirma duok lapą meistrui, tada keisk lapą.",
  "is-piesinio": "Piešinys spalvotas, bet ilgio jame nėra.",
  "is-brezinio": "Brėžinio linija tokia pat kaip pavyzdys.",
  "spalva": "Spalva persidavė, o ilgis liko kitas.",
  "ilgink": "Brėžinio linija ilgesnė, todėl lenta ilgesnė.",
  "ilgesne-nebe": "Linija jau per visą lapą. Ilgesnės nebebus.",
  abu: "Piešinys rodo, kaip atrodo. Brėžinys sako, kokio ilgio daryti.",
  "is-naujo": "Pradedam iš naujo. Du lapai ant stalo.",
};

const BP_NOTES = {
  pradzia: "Pirma pasirink lapą, tada spausk „Duok meistrui“.",
  lapas: "Meistro lenta atsiras ant stalo, greta pavyzdžio mato.",
  "tas-pats": "Šis lapas jau ant stalo. Spausk „Duok meistrui“.",
  "jau-bandyta": "Bandyk dar kartą arba rinkis kitą lapą.",
  "reikia-lapo": "Be lapo meistras nieko nedaro.",
  "reikia-lentos": "Pirma turi būti pagaminta lenta.",
  "is-piesinio": "Piešinyje nėra linijos, nuo kurios būtų galima imti ilgį.",
  "is-brezinio": "Brėžinio linijos ilgis ir yra lentos ilgis.",
  "spalva": "Piešinio spalva lentą nudažo, bet ilgio nepasako.",
  "ilgink": "Brėžinio linija uždėta ant lentos: ilgesnė linija — ilgesnė lenta.",
  "ilgesne-nebe": "Linija pasiekė lapo kraštą, todėl ilgiau nebebrėžiama.",
  abu: "Palyginai abu lapus: vienas pasako, kaip atrodo, kitas — kokio ilgio daryti.",
  "is-naujo": "Vėl du lapai, meistro lentos dar nėra.",
};

function ensureBpStyle() {
  if (document.getElementById(BP_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = BP_STYLE_ID;
  style.textContent = BP_CSS;
  document.head.appendChild(style);
}

const BP_SHEETS = ["piesinys", "brezinys"];

const brezinysIrPiesinys = {
  mount({ stage, controls, api, config }) {
    ensureBpStyle();

    /* Visi vaikui rodomi ir girdimi žodžiai ateina iš modulio `sim.config`
       (LL-34); kode likę tik atsarginiai variantai. */
    const S = config.sentences || {};
    const N = config.notes || {};
    const L = config.labels || {};
    const line = (key) => (typeof S[key] === "string" ? S[key] : BP_SAY[key] || "");
    const note = (key) => (typeof N[key] === "string" ? N[key] : BP_NOTES[key] || "");
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);
    const NAME = {
      piesinys: label("piesinys", "Piešinys"),
      brezinys: label("brezinys", "Brėžinys"),
    };

    const st = {
      sheet: null,            // kuris lapas padėtas meistrui
      /* Linijos ilgis lape — VIENAS skaičius, iš kurio brėžiama ir brėžinio
         linija, ir meistro lenta (LL-21). */
      len: { piesinys: BP_LEN0, brezinys: BP_LEN0 },
      colour: 0,
      built: { piesinys: false, brezinys: false },
      seen: { colour: false, longer: false },
      made: null,             // { sheet, len, colour } — meistro lenta
      last: "",
      reported: false,
      said: "",
    };

    stage.innerHTML = `<svg class="bp-scene" id="bp-scene" viewBox="${BP_VIEW}" role="img" aria-label=""></svg>`;

    controls.innerHTML = `
      <div class="bp-row" role="group" aria-label="${label("group", "Kurį lapą duosi meistrui?")}">
        ${BP_SHEETS.map((k) => `
          <button type="button" class="bp-sheet" id="bp-sheet-${k}" aria-pressed="false">
            <svg viewBox="0 0 120 46" aria-hidden="true" focusable="false">
              ${k === "piesinys"
                ? `<ellipse cx="60" cy="37" rx="50" ry="3.4" fill="#5a3d16" opacity=".16"/>
                   ${art.plank(10, 36, 100, 15, 0, { paint: BP_COLOURS[0], paintOpacity: 0.5 })}`
                : `${art.stroke("M10 36 H110 V21 H10 Z", 2.4, BP_GRAPHITE)}
                   ${art.stroke("M10 13 V44", 2.2, BP_GRAPHITE)}
                   ${art.stroke("M110 13 V44", 2.2, BP_GRAPHITE)}`}
            </svg>
            <span>${NAME[k]}</span>
          </button>`).join("")}
      </div>
      <div class="bp-actions">
        <button type="button" class="btn" id="bp-build">${label("build", "Duok meistrui")}</button>
        <button type="button" class="btn secondary" id="bp-try">${label("colour", "Keisk spalvą")}</button>
        <button type="button" class="btn ghost" id="bp-reset">${label("reset", "Iš naujo")}</button>
      </div>
      <p class="bp-verdict" id="bp-verdict" hidden></p>`;

    const scene = stage.querySelector("#bp-scene");
    const verdict = controls.querySelector("#bp-verdict");
    const buildBtn = controls.querySelector("#bp-build");
    const tryBtn = controls.querySelector("#bp-try");
    const sheetBtns = {};
    BP_SHEETS.forEach((k) => { sheetBtns[k] = controls.querySelector(`#bp-sheet-${k}`); });

    /* Lapas: piešinys arba brėžinys. Abu brėžiami TAME PAČIAME lape ir TAME
       PAČIAME aukštyje, kad pasikeistų tik turinys (LL-27). */
    function paintSheet() {
      let out = art.strip("popierius", BP_SHEET.x, BP_SHEET.y, BP_SHEET.w, BP_SHEET.h);
      if (!st.sheet) {
        /* Tuščias lapas su brūkšniuota vieta lentai — kvietimas veikti, o ne
           iliustracija (LL-13). */
        out += art.stroke(
          `M${BP_ART_X} ${BP_ART_Y} H${BP_ART_X + BP_ART_MAX} V${BP_ART_Y - BP_ART_H} H${BP_ART_X} Z`,
          2, "#a9a294", { dash: "7 6" },
        );
        return out;
      }
      const len = st.len[st.sheet];
      if (st.sheet === "piesinys") {
        /* Piešinys: spalva ir šešėlis — tai, kaip lenta atrodo. Ilgio jame
           nėra: atvaizdas gali būti bet kokio dydžio, o meistras iš jo imti
           neturi ko. Todėl piešinio ilgis NĖRA `st.len` — tai ne matas. */
        out += `<ellipse cx="${BP_ART_X + BP_PIC_LEN / 2}" cy="${BP_ART_Y + 4}" rx="${BP_PIC_LEN * 0.5}" ry="4.4"`
          + ` fill="#5a3d16" opacity=".16"/>`;
        out += art.plank(BP_ART_X, BP_ART_Y, BP_PIC_LEN, BP_ART_H, 0,
          { paint: BP_COLOURS[st.colour], paintOpacity: 0.5 });
        return out;
      }
      /* Brėžinys: vien grafitinis kontūras ir dviejų galų žymės. Būtent
         žymės rodo, kur lenta prasideda ir kur baigiasi — nuo jų meistras
         ima ilgį. */
      const top = BP_ART_Y - BP_ART_H;
      out += art.stroke(`M${BP_ART_X} ${BP_ART_Y} H${BP_ART_X + len} V${top} H${BP_ART_X} Z`,
        2.6, BP_GRAPHITE);
      out += art.stroke(`M${BP_ART_X} ${top - 9} V${BP_ART_Y + 9}`, 2.2, BP_GRAPHITE);
      out += art.stroke(`M${BP_ART_X + len} ${top - 9} V${BP_ART_Y + 9}`, 2.2, BP_GRAPHITE);
      return out;
    }

    /* Stalas: pavyzdžio matas brūkšniuota linija ir meistro lenta. Abi
       matuojamos nuo to paties kairiojo galo, todėl ilgį matyti iš karto. */
    function paintBench() {
      let out = art.plank(8, 186, 304, 12);
      out += art.stroke(`M${BP_X0} ${BP_DIM_Y} H${BP_X0 + BP_SAMPLE}`, 2.2, "#7c5327", { dash: "7 5" });
      out += art.stroke(`M${BP_X0} ${BP_DIM_Y - 7} V${BP_DIM_Y + 7}`, 2.2, "#7c5327");
      out += art.stroke(`M${BP_X0 + BP_SAMPLE} ${BP_DIM_Y - 7} V${BP_DIM_Y + 7}`, 2.2, "#7c5327");
      if (st.made) {
        const paint = st.made.sheet === "piesinys" ? BP_COLOURS[st.made.colour] : null;
        out += art.plank(BP_X0, BP_BENCH, st.made.len, BP_PLANK_H, 0,
          paint ? { paint, paintOpacity: 0.55 } : {});
      }
      return out;
    }

    function paintScene() {
      scene.innerHTML = paintSheet() + art.viewArrow(160, 122, 160, 146) + paintBench();
      const sheetSay = st.sheet
        ? `Lape ${NAME[st.sheet].toLowerCase()}.`
        : "Lape tik brūkšniuota vieta lentai.";
      const madeSay = st.made
        ? `Ant stalo meistro lenta, ${st.made.len === BP_SAMPLE ? "tokio pat ilgio kaip pavyzdys" : "kitokio ilgio už pavyzdį"}.`
        : "Ant stalo meistro lentos dar nėra.";
      scene.setAttribute(
        "aria-label",
        `Lapas ir stalas. ${sheetSay} Pavyzdžio ilgis pažymėtas brūkšniais. ${madeSay}`,
      );
    }

    function paint() {
      BP_SHEETS.forEach((k) => {
        const on = st.sheet === k;
        sheetBtns[k].classList.toggle("is-on", on);
        sheetBtns[k].setAttribute("aria-pressed", String(on));
        sheetBtns[k].setAttribute(
          "aria-label",
          `${NAME[k]}. ${st.built[k] ? "Jau duotas meistrui." : "Dar neduotas meistrui."}`,
        );
      });
      /* Vienas ir tas pats mygtukas keičia pavadinimą, o ne atsiranda iš
         naujo: taip fokusas lieka ten, kur vaikas jį turėjo (LL-32). */
      tryBtn.textContent = st.sheet === "brezinys"
        ? label("longer", "Ilgink atkarpą")
        : label("colour", "Keisk spalvą");
      verdict.hidden = !st.last;
      verdict.textContent = st.last;
      paintScene();
    }

    /* Balsas tik pasikeitus sakiniai (LL-14); tariamas tekstas imamas iš
       `sim.config` rakto, o ne suklijuojamas su vardu ar skaičiumi — tokio
       teksto garso generatorius nesurenka. */
    function say(text) {
      if (!text || text === st.said) return;
      st.said = text;
      api.speak(text);
    }

    function show(text, noteKey, speakKey) {
      api.readout(text);
      say(line(speakKey || noteKey || ""));
      if (noteKey) api.note(note(noteKey));
    }

    /* Pažanga — tik kai išbandyti ABU lapai ir ABU pokyčiai (spalva bei
       ilginimas). Vienas lapas dar neparodo skirtumo (LL-29). */
    function checkProgress() {
      if (st.reported) return false;
      if (!(st.built.piesinys && st.built.brezinys && st.seen.colour && st.seen.longer)) return false;
      st.reported = true;
      api.progress({ correct: true });
      return true;
    }

    function pickSheet(k) {
      if (!NAME[k]) return;
      if (st.sheet === k) {
        show(line("tas-pats"), "tas-pats");
        buildBtn.focus();
        return;
      }
      st.sheet = k;
      /* Meistro lenta nuimama nuo stalo: ji priklauso ankstesniam lapui, o
         palikta greta kito lapo teigtų apie jį tai, ko niekas nebandė
         (LL-17). */
      st.made = null;
      st.last = "";
      st.said = "";
      paint();
      show(`${NAME[k]}. ${line(st.built[k] ? "jau-bandyta" : "lapas")}`,
        st.built[k] ? "jau-bandyta" : "lapas");
      buildBtn.focus();
    }

    function build() {
      if (!st.sheet) {
        show(line("reikia-lapo"), "reikia-lapo");
        sheetBtns.piesinys.focus();
        return;
      }
      const k = st.sheet;
      st.built[k] = true;
      st.made = {
        sheet: k,
        /* Iš brėžinio ilgis imamas lygiai; iš piešinio — meistras nupjauna
           savaip, nes piešinyje ilgio nėra. */
        len: k === "brezinys" ? st.len.brezinys : BP_FROM_PICTURE,
        colour: st.colour,
      };
      const same = st.made.len === BP_SAMPLE;
      st.last = `${NAME[k]}. ${line(same ? "tokia-pat" : "kitokia")}`;
      st.said = "";
      paint();
      show(st.last, same ? "is-brezinio" : "is-piesinio");
      checkProgress();
      tryBtn.focus();
    }

    function try_() {
      if (!st.sheet || !st.built[st.sheet]) {
        show(line("reikia-lentos"), "reikia-lentos");
        buildBtn.focus();
        return;
      }
      const k = st.sheet;
      let key;
      if (k === "brezinys") {
        if (st.len[k] >= BP_ART_MAX) {
          show(line("ilgesne-nebe"), "ilgesne-nebe");
          return;
        }
        st.len[k] = Math.min(BP_ART_MAX, st.len[k] + BP_STEP);
        /* Lenta perbraižoma iš to paties `st.len`, iš kurio brėžiama linija:
           kitas skaičius scenoje būtų antras tiesos šaltinis (LL-21). */
        st.made = { sheet: k, len: st.len[k], colour: st.colour };
        st.seen.longer = true;
        key = "ilgink";
      } else {
        /* Piešinyje lenta ne ilgėja — ilgio iš piešinio paimti nėra iš ko,
           todėl keičiasi tik spalva, o meistro lenta lieka tokia pati. */
        st.colour = (st.colour + 1) % BP_COLOURS.length;
        st.made = { sheet: k, len: BP_FROM_PICTURE, colour: st.colour };
        st.seen.colour = true;
        key = "spalva";
      }
      st.said = "";
      /* Verdiktas įrašomas PIRŠ `paint()`: `paint()` jį jau skelbia, o
         rašant po jo ekrane liktų ankstesnio veiksmo sakinys (matuota:
         pakeitus spalvą verdiktas nepasikeitė, nors skaitytuvas jau sakė
         naują). */
      st.last = line(key);
      paint();
      const done = checkProgress();
      show(done ? `${st.last} ${line("abu")}` : st.last, done ? "abu" : key, done ? "abu" : key);
    }

    function reset() {
      st.sheet = null;
      st.len = { piesinys: BP_LEN0, brezinys: BP_LEN0 };
      st.colour = 0;
      st.built = { piesinys: false, brezinys: false };
      st.seen = { colour: false, longer: false };
      st.made = null;
      st.last = "";
      st.reported = false;
      st.said = "";
      paint();
      show(line("is-naujo"), "is-naujo");
      sheetBtns.piesinys.focus();
    }

    BP_SHEETS.forEach((k) => sheetBtns[k].addEventListener("click", () => pickSheet(k)));
    buildBtn.addEventListener("click", build);
    tryBtn.addEventListener("click", try_);
    controls.querySelector("#bp-reset").addEventListener("click", reset);

    paint();
    api.readout(line("pradzia"));
    api.note(note("pradzia"));

    return null;
  },
};

/* ==================================================================== */
/* Arbatos dėmė — laikas kaip dėmės kintamasis (17-arbatos-deme)        */
/*                                                                      */
/* Kodėl modelis, o ne animacija: vaikas pats nusprendžia, kada nuimti   */
/* pakelį ir kada popierių išdžiovinti, o dėmės dydis kinta nuo laiko.   */
/* Klaidinga nuostata „nuėmus daiktą dėmė nebekinta“ griūna matomai:     */
/* pakelį nuėmus, dėmė toliau didėja. Kad tai būtų galima palyginti,     */
/* nuėmus pakelį lieka brūkšniuotas kvadratas — vieta, kur jis gulėjo    */
/* (dėmės kraštas visada už jos ribų).                                   */
/*                                                                      */
/* Augimo ritmas kol pakelis guli sąmoningai lėtesnis: vaikas turi      */
/* spėti pamatyti abi būsenas — „pakelis dar guli“ ir „pakelio nebėra,   */
/* o dėmė vis dar didėja“. Tai pateikimo sprendimas, ne teiginys apie    */
/* tikrą greitį (jis įvardytas mokytojo bloke).                         */
/* ==================================================================== */
const ARB_STYLE_ID = "cc-arbatos-style";

const ARB_CSS = `
.arb-wrap { width: 100%; max-width: 420px; margin: 0 auto; }
.arb-scene { display: block; width: 100%; height: auto; }
.arb-actions { display: flex; justify-content: center; margin-top: .7rem; }
.arb-actions .btn { min-width: 13rem; }
`;

const ARB_SAY = {
  pradzia: "Ant lapo dar nieko nėra. Padėk šlapio arbatos pakelį.",
  padejo: "Pakelis padėtas. Palauk ir žiūrėk į dėmę.",
  nueme: "Pakelį nuėmei. Dėmė vis dar didėja.",
  nuemePilna: "Pakelį nuėmei. Didesnė dėmė nebeauga.",
  pilna: "Didesnė jau nebeaugs. Popierius permirkęs.",
  sausa: "Popierius sausas. Dėmė tokia ir liko.",
  anksti: "Dėmė sustojo anksti. Pabandyk palaukti ilgiau.",
  isNaujo: "Pradedam iš naujo. Ant lapo vėl tuščia.",
};

const ARB_NOTES = {
  pradzia: "Spausk „Padėk pakelį“ ir žiūrėk į dėmę.",
  padejo: "Dėmė auga po pakeliu. Palauk kelias sekundes.",
  nueme: "Brūkšniuotas kvadratas rodo, kur gulėjo pakelis.",
  nuemePilna: "Nuimk pakelį ir apžiūrėk, kokio dydžio dėmė.",
  pilna: "Popierius permirkęs, todėl dėmė didesnė nebeaugs.",
  sausa: "Sausa dėmė platesnė už vietą, kur gulėjo pakelis.",
  anksti: "Sausas popierius nebeplės dėmės. Pradėk iš naujo.",
  isNaujo: "Vėl tuščias lapas. Gali bandyti kitaip.",
};

const ARB_VIEW = "0 0 320 200";
const ARB_PAPER = { x: 14, y: 12, w: 216, h: 176 };
const ARB_CX = 122;
const ARB_CY = 100;
const ARB_BAG = { w: 32, h: 26 };
const ARB_REST = { x: 266, y: 152 };
/* Dėmė auga VIENU skaičiumi: ir piešinys, ir sakiniai ima tą patį žingsnį,
   todėl nėra antro tiesos šaltinio (LL-21). */
const ARB_R0 = 19;
const ARB_RSTEP = 6;
const ARB_MAX = 8;
const ARB_TONE = [[102, 60, 24], [201, 160, 107]]; // šlapia tamsi → pasklidusi šviesi
const ARB_RIM = "#8a5a2a";
const ARB_MS_LIE = 2500; // kol pakelis guli — lėčiau, kad vaikas spėtų pamatyti
const ARB_MS_FREE = 800; // nuėmus pakelį — greičiau
const ARB_GROW_MIN = 2;  // kiek žingsnių po nuėmimo reikia, kad augimas būtų matytas

function ensureArbStyle() {
  if (document.getElementById(ARB_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = ARB_STYLE_ID;
  style.textContent = ARB_CSS;
  document.head.appendChild(style);
}

const arbatosDeme = {
  mount({ stage, controls, api, config }) {
    ensureArbStyle();

    /* Visi vaikui rodomi ir girdimi žodžiai ateina iš modulio `sim.config`
       (LL-34); kode likę tik atsarginiai variantai. */
    const S = config.sentences || {};
    const N = config.notes || {};
    const L = config.labels || {};
    const line = (key) => (typeof S[key] === "string" ? S[key] : ARB_SAY[key] || "");
    const note = (key) => (typeof N[key] === "string" ? N[key] : ARB_NOTES[key] || "");
    const label = (key, fallback) => (typeof L[key] === "string" ? L[key] : fallback);

    /* Sumažinto judėjimo režimu dėmė neauga po žingsnį: ji iškart parodoma
       galutinė. Vaikas vis tiek pamato, kad dėmė didesnė už pakelį. */
    const reduced = typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const st = {
      phase: "tuscia", // tuscia | guli | nudeta | sausa
      step: 0,
      atRemove: 0,
      reported: false,
      said: "",
    };
    let timer = null;

    stage.innerHTML = `<svg class="arb-scene" id="arb-scene" viewBox="${ARB_VIEW}" role="img" aria-label=""></svg>`;

    controls.innerHTML = `
      <div class="arb-actions" role="group" aria-label="${label("group", "Ką darysi su pakeliu?")}">
        <button type="button" class="btn" id="arb-act">${label("place", "Padėk pakelį")}</button>
      </div>`;

    const scene = stage.querySelector("#arb-scene");
    const actBtn = controls.querySelector("#arb-act");

    function radius() {
      return ARB_R0 + st.step * ARB_RSTEP;
    }

    function stainColour() {
      const t = st.step / ARB_MAX;
      const c = ARB_TONE[0].map((v, i) => Math.round(v + (ARB_TONE[1][i] - v) * t));
      return `rgb(${c.join(",")})`;
    }

    /* Šlapias arbatos pakelis: sacheta su siūlu ir etikete. Sudaryta iš
       art.js dalių, o ne iš savo stačiakampių (LL-13). */
    function sachet(cx, cy) {
      const w = ARB_BAG.w;
      const h = ARB_BAG.h;
      const x = cx - w / 2;
      const y = cy - h / 2;
      return `<g>
        <ellipse cx="${cx}" cy="${cy + h / 2 + 3}" rx="${w * 0.62}" ry="3" fill="#5a3d16" opacity=".16"/>
        ${art.strip("kartonas", x, y, w, h)}
        <g opacity=".42">${art.spot(x + 8, y + 7, w - 16, h - 14, "#7d4a1e", "kampuota")}</g>
        ${art.stroke(`M${cx + 12} ${y + 1} Q ${cx + 20} ${y - 10} ${cx + 26} ${y - 5}`, 1.3, "#7a6a55")}
        ${art.strip("popierius", cx + 24, y - 13, 10, 7)}
      </g>`;
    }

    function ariaText() {
      if (st.phase === "tuscia") return "Baltas lapas. Ant jo dar nieko nėra.";
      const bag = st.phase === "guli"
        ? "Šlapias arbatos pakelis guli ant lapo."
        : "Pakelis paguldytas šalia lapo. Brūkšniuotas kvadratas rodo, kur jis gulėjo.";
      /* Būsena žodžiais turi sutarti su piešiniu: pasiekusi didžiausią dydį
         dėmė nebeauga, nors popierius dar šlapias (LL-13, LL-17). */
      const state = st.phase === "sausa"
        ? "Popierius sausas, dėmė nebeauga."
        : st.step >= ARB_MAX
          ? "Popierius šlapias, bet dėmė didžiausia ir nebeauga."
          : "Popierius šlapias, dėmė dar gali didėti.";
      return `Lapas su arbatos dėme. ${bag} Dėmė didesnė už pakelio formą. ${state}`;
    }

    function paintScene() {
      const r = radius();
      let out = art.strip("popierius", ARB_PAPER.x, ARB_PAPER.y, ARB_PAPER.w, ARB_PAPER.h);
      if (st.phase !== "tuscia") {
        /* Šlapi dažai permatomi, sausi — tankesni, todėl dėmė keičia ne tik
           dydį, bet ir tankį. Kraštas piešiamas tik sausas: šlapios dėmės
           kraštas neryškus, o sausa arbata palieka tamsų žiedą. */
        out += `<g opacity="${st.phase === "sausa" ? 0.96 : 0.86}">`
          + art.spot(ARB_CX - r, ARB_CY - r, r * 2, r * 2, stainColour(), "apvali")
          + "</g>";
      }
      if (st.phase === "sausa") {
        out += art.spot(ARB_CX - r, ARB_CY - r, r * 2, r * 2, ARB_RIM, "apvali", 2);
      }
      if (st.phase === "nudeta" || st.phase === "sausa") {
        /* Vieta, kur gulėjo pakelis. Brūkšniuota, o ne užpilta, kad neuždengtų
           to, ką žymi (LL-24): vaikas lygina dėmės kraštą su šiuo kvadratu. */
        const fx = ARB_CX - ARB_BAG.w / 2;
        const fy = ARB_CY - ARB_BAG.h / 2;
        out += art.stroke(
          `M${fx} ${fy} H${fx + ARB_BAG.w} V${fy + ARB_BAG.h} H${fx} Z`,
          1.6, ARB_RIM, { dash: "5 4", opacity: 0.85 },
        );
      }
      if (st.phase === "guli") out += sachet(ARB_CX, ARB_CY);
      if (st.phase === "nudeta" || st.phase === "sausa") out += sachet(ARB_REST.x, ARB_REST.y);

      scene.innerHTML = out;
      scene.setAttribute("aria-label", ariaText());
    }

    /* Vienas mygtukas, kuris keičia pavadinimą, o ne atsiranda iš naujo:
       taip fokusas lieka ten, kur vaikas jį turėjo (LL-32), o vaikui visada
       matomas vienas aiškus kitas žingsnis. */
    const ACT = {
      tuscia: ["place", "Padėk pakelį"],
      guli: ["remove", "Nuimk pakelį"],
      nudeta: ["dry", "Išdžiovink"],
      sausa: ["again", "Iš naujo"],
    };

    function paint() {
      paintScene();
      const [key, fallback] = ACT[st.phase];
      actBtn.textContent = label(key, fallback);
    }

    /* Balsas tik pasikeitus sakiniai (LL-14): augimo žingsniai ekrane keičiasi
       tyliai, kitaip vaikas išgirstų dešimt sakinių iš eilės. */
    function show(key, noteKey) {
      api.readout(line(key));
      const spoken = line(key);
      if (spoken && spoken !== st.said) {
        st.said = spoken;
        api.speak(spoken);
      }
      if (noteKey) api.note(note(noteKey));
    }

    function stopTimer() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function schedule() {
      stopTimer();
      if (reduced) return;
      if (st.phase !== "guli" && st.phase !== "nudeta") return;
      if (st.step >= ARB_MAX) return;
      timer = setTimeout(() => {
        timer = null;
        advance();
      }, st.phase === "guli" ? ARB_MS_LIE : ARB_MS_FREE);
    }

    function advance() {
      if (st.step >= ARB_MAX) return;
      st.step += 1;
      paint();
      if (st.step >= ARB_MAX) {
        st.said = "";
        show("pilna", "pilna");
        return;
      }
      schedule();
    }

    function place() {
      st.phase = "guli";
      st.step = reduced ? 2 : 0;
      st.said = "";
      paint();
      show("padejo", "padejo");
      schedule();
    }

    function remove() {
      st.phase = "nudeta";
      st.atRemove = st.step;
      if (reduced) st.step = ARB_MAX;
      st.said = "";
      paint();
      const full = st.step >= ARB_MAX;
      show(full ? "nuemePilna" : "nueme", full ? "nuemePilna" : "nueme");
      schedule();
    }

    function dry() {
      stopTimer();
      st.phase = "sausa";
      /* Augimas laikomas matytu, jei po nuėmimo dėmė paaugo bent kelis
         žingsnius arba ji jau buvo pasiekusi didžiausią dydį. Vienas
         žingsnis dar neparodo, kad dėmė auga be pakelio (LL-29). */
      const enough = st.step - st.atRemove >= ARB_GROW_MIN || st.step >= ARB_MAX;
      st.said = "";
      paint();
      show(enough ? "sausa" : "anksti", enough ? "sausa" : "anksti");
      if (enough && !st.reported) {
        st.reported = true;
        api.progress({ correct: true });
      }
    }

    function reset() {
      stopTimer();
      st.phase = "tuscia";
      st.step = 0;
      st.atRemove = 0;
      st.reported = false;
      st.said = "";
      paint();
      show("isNaujo", "isNaujo");
    }

    function act() {
      if (st.phase === "tuscia") place();
      else if (st.phase === "guli") remove();
      else if (st.phase === "nudeta") dry();
      else reset();
    }

    actBtn.addEventListener("click", act);

    paint();
    api.readout(line("pradzia"));
    api.note(note("pradzia"));

    return () => stopTimer();
  },
};

export const SIMS = {
  "arbatos-deme": arbatosDeme,
  "brezinys-ir-piesinys": brezinysIrPiesinys,
  "popieriaus-forma": popieriausForma,
  "blizgi-medziaga": blizgus,
  "kieta-dar-nereiskia-tvirta": kietumas,
  "minksta-nereiskia-plastiska": minkstaIrPlastiska,
  "elektros-grandine": elektrosGrandine,
  "medziagu-bandymas": medziaguBandymas,
  "lankstymas-ir-karpiniai": lankstymasIrKarpiniai,
  "drabuziu-prieziura": drabuziuPrieziura,
  "batas": batas,
  "valdiklis": valdiklis,
  "audinys": audinys,
  "maisto-laikymas": maistoLaikymas,
  "baterija": baterija,
};
