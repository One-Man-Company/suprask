/**
 * Muzikos simuliacijos (1 klasė).
 *
 * Principas: garso aukštis ir garsumas rodomi kaip DU atskiri valdikliai su
 * dviem atskirais rodmenimis. Vaikas pats įsitikina, kad pakeitus vieną
 * savybę kita nepasikeičia — tai paneigia nuostatą „aukštas garsas = garsus
 * garsas“ (žr. agents/proposals/2026-11-08-ideator-garso-aukstis.json).
 *
 * Kodėl schema, o ne scena: čia nėra dangaus, žemės ar augalų, tad art.js
 * dalys netinka — rodomas matavimo prietaisas (aukščio kopėčios ir garsumo
 * juosta), o ne iliustracija (LL-13). Rodmenys yra tekstiniai, todėl modelis
 * veikia ir visiškai be garso.
 */

import { art } from "./art.js";

/* ---------- garsas ---------- */
const AC = window.AudioContext || window.webkitAudioContext;

function soundEnabled() {
  // Tas pats raktas, kurį naudoja speech.js. Nekuriame statinės priklausomybės
  // nuo speech.js, nes jis kraunamas neprivalomai (žr. app.js).
  try { return window.localStorage.getItem("suprask:sound") !== "off"; } catch { return true; }
}

/* ---------- simuliacija ---------- */
const garsoAukstis = {
  mount({ stage, controls, api, config }) {
    const PITCH = config.pitch || [];
    const VOL = config.volume || [];
    const BTNS = config.controls || [];
    const P_SHORT = PITCH.map((x) => x.short);
    const V_SHORT = VOL.map((x) => x.short);

    let pi = 1; // aukštis: 0 žemas … paskutinis aukštas
    let vi = 1; // garsumas: 0 tyliai … paskutinis garsiai
    let touchedPitch = false;
    let touchedVol = false;
    let listened = false;
    let reported = false;

    let ctx = null;
    const live = new Set();

    stage.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));gap:1rem;width:100%">
        <div id="ga-ladder" role="group" aria-label="Garso aukštis" style="display:grid;gap:.35rem;min-width:0"></div>
        <div style="display:grid;gap:.55rem;min-width:0">
          <p style="margin:0;font-family:var(--font-head);font-weight:900;font-size:1.05rem">Garsumas</p>
          <div id="ga-bar" style="position:relative;height:1.6rem;border:2px solid var(--ink-soft);border-radius:999px;background:var(--paper)">
            <div id="ga-fill" style="height:100%;border-radius:999px;background:var(--accent)"></div>
          </div>
          <div id="ga-bar-labels" style="display:grid;grid-template-columns:repeat(${VOL.length || 1},minmax(0,1fr));gap:.2rem;font-size:.82rem;font-weight:700;color:var(--ink-soft)"></div>
        </div>
      </div>`;

    const ladder = stage.querySelector("#ga-ladder");
    const fill = stage.querySelector("#ga-fill");
    const barLabels = stage.querySelector("#ga-bar-labels");

    PITCH.forEach((item, i) => {
      const row = document.createElement("div");
      row.dataset.p = String(i);
      row.style.cssText = "display:flex;align-items:center;gap:.45rem;min-height:2.7rem;padding:0 .7rem;border-radius:999px;border:2px solid transparent;font-weight:800;font-size:1rem";
      row.innerHTML = `<span aria-hidden="true" style="width:1.4rem;text-align:center;font-size:1.15rem">♪</span><span>${item.short}</span>`;
      ladder.appendChild(row);
    });

    VOL.forEach((item) => {
      const lab = document.createElement("span");
      lab.textContent = item.short;
      lab.style.textAlign = "center";
      barLabels.appendChild(lab);
    });

    function paint(readout = true) {
      ladder.querySelectorAll("[data-p]").forEach((row) => {
        const on = Number(row.dataset.p) === pi;
        row.style.background = on ? "var(--accent)" : "transparent";
        // Tamsus tekstas ant oranžinės: kontrastas 6,9:1 (balta duotų tik 2,35:1).
        row.style.color = on ? "var(--ink)" : "var(--ink-soft)";
        row.style.borderColor = on ? "var(--accent-press)" : "var(--line)";
        row.querySelector("span[aria-hidden]").style.opacity = on ? "1" : ".25";
        row.setAttribute("aria-current", on ? "true" : "false");
      });

      fill.style.width = `${((vi + 1) / VOL.length) * 100}%`;

      if (readout) api.readout(`Garsas ${P_SHORT[pi]}, skamba ${V_SHORT[vi]}.`);
    }

    function ensureCtx() {
      if (ctx) return ctx;
      if (!AC) return null;
      try { ctx = new AC(); } catch { ctx = null; }
      return ctx;
    }

    function tone() {
      const c = ensureCtx();
      if (!c) return false;
      if (c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});
      let osc = null;
      let gain = null;
      try {
        osc = c.createOscillator();
        gain = c.createGain();
        const t0 = c.currentTime;
        const peak = VOL[vi].gain;
        osc.type = "sine";
        osc.frequency.setValueAtTime(PITCH[pi].hz, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.05);
        gain.gain.setValueAtTime(peak, t0 + 0.95);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.15);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + 1.2);
      } catch {
        return false;
      }
      live.add(osc);
      osc.onended = () => {
        live.delete(osc);
        try { osc.disconnect(); gain.disconnect(); } catch { /* jau atjungta */ }
      };
      return true;
    }

    function checkProgress(allowNote) {
      if (reported || !touchedPitch || !touchedVol || !listened) return;
      reported = true;
      api.progress({ correct: true });
      if (allowNote) api.note("Keitei aukštį ir garsumą atskirai: tai dvi skirtingos savybės.");
    }

    function step(axis, dir) {
      if (axis === "pitch") {
        const next = Math.min(PITCH.length - 1, Math.max(0, pi + dir));
        if (next === pi) {
          api.note(dir > 0 ? "Tai aukščiausias aukštis. Žemyn — mygtuku „Žemyn“." : "Tai žemiausias aukštis. Aukštyn — mygtuku „Aukštyn“.");
          return;
        }
        pi = next;
        touchedPitch = true;
        paint();
        api.speak(PITCH[pi].label, { rate: 0.9 });
        api.note(`Aukštis — ${P_SHORT[pi]}. Garsumas liko ${V_SHORT[vi]}.`);
      } else {
        const next = Math.min(VOL.length - 1, Math.max(0, vi + dir));
        if (next === vi) {
          api.note(dir > 0 ? "Tai garsiausias garsumas. Tyliau — mygtuku „Tyliau“." : "Tai tyliausias garsumas. Garsiau — mygtuku „Garsiau“.");
          return;
        }
        vi = next;
        touchedVol = true;
        paint();
        api.speak(VOL[vi].label, { rate: 0.9 });
        api.note(`Garsumas — ${V_SHORT[vi]}. Aukštis liko ${P_SHORT[pi]}.`);
      }
      checkProgress(true);
    }

    function listen() {
      listened = true;
      if (!soundEnabled()) {
        api.note("Garsas išjungtas. Įjunk jį mygtuku viršuje ir spausk „Paklausyk“ dar kartą.");
        checkProgress(false);
        return;
      }
      if (!tone()) {
        api.note("Šiame įrenginyje garso groti nepavyko. Rodmenys vis tiek rodo aukštį ir garsumą.");
        checkProgress(false);
        return;
      }
      api.note(`Skamba 1 sekundę: ${P_SHORT[pi]} garsas, ${V_SHORT[vi]}.`);
      checkProgress(true);
    }

    controls.innerHTML = BTNS.map((b) => `
      <button class="${b.action === "play" ? "btn" : "btn secondary"}" data-act="${b.action}"
        aria-label="${b.aria}" style="min-width:4.6rem">
        <span aria-hidden="true">${b.glyph || ""}</span><span>${b.label}</span>
      </button>`).join("");

    controls.querySelectorAll("[data-act]").forEach((b) => {
      b.addEventListener("click", () => {
        switch (b.dataset.act) {
          case "pitch-up": step("pitch", 1); break;
          case "pitch-down": step("pitch", -1); break;
          case "vol-up": step("vol", 1); break;
          case "vol-down": step("vol", -1); break;
          case "play": listen(); break;
          default: break;
        }
      });
    });

    paint();
    api.note("Pirma keisk aukštį. Paskui keisk garsumą ir žiūrėk, ar aukštis pakito.");

    return () => {
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      if (ctx && typeof ctx.close === "function") { try { ctx.close(); } catch { /* jau uždarytas */ } }
      ctx = null;
    };
  },
};

/* ---------- ritmas ir pulsas ---------- */

/**
 * Modelis: pulsas — fiksuotas tinklelis, kuris teka tolygiai (16 dūžių,
 * 4 taktai po 4 pulsus). Ritmas — kortelės, dedamos ANT to tinklelio.
 * Keičiamos tik kortelės; pulso eilutė lieka ta pati, todėl vaikas girdi ir
 * mato, kad pasikeitė ritmas, o ne pulsas (klaidinga nuostata „pulsas ir
 * ritmas yra tas pats“).
 *
 * Kodėl kortelė turi tris būsenas: „tam“ sutampa su pulsu (vaikas girdi, kaip
 * abu sluoksniai susilieja), „ti-ti“ duoda antrą garsą pusiaukelėje, o „tyla“
 * parodo, kad pulsas teka ir tada, kai nieko neploji. Be „tylos“ modelis
 * neįrodytų, kad pulsas nepriklauso nuo ritmo.
 *
 * Garso laikas skaičiuojamas AudioContext laikrodžiu (ne setTimeout), o
 * vizualiniai ženklai — atskirai, todėl lėtas įrenginys negroja „plaukiojančio“
 * ritmo. Be garso modelis lieka prasmingas: pulsas rodomas tašku, ritmas —
 * kortele.
 */

const BEAT_MS = 600;           // vienas pulsas ≈ 100 dūžių per minutę
const BARS = 4;
const BEATS_PER_BAR = 4;
const TOTAL_BEATS = BARS * BEATS_PER_BAR;
const COUNT_MS = 220;          // kiek laiko prieš pirmą garsą
const PULSE_HZ = 220;          // žemas „tuk“ — pulsas
const CLAP_HZ = 990;           // aukštas „tak“ — plojimas

const DEFAULT_CARDS = [
  { id: "tam", word: "Tam", desc: "vienas plojimas" },
  { id: "titi", word: "Ti-ti", desc: "du plojimai" },
  { id: "tyla", word: "Tyla", desc: "tyla" },
];

function cardGlyph(id) {
  if (id === "titi") {
    return '<span style="width:.5rem;height:.5rem;border-radius:50%;background:var(--ink)"></span>' +
      '<span style="width:.5rem;height:.5rem;border-radius:50%;background:var(--ink)"></span>';
  }
  if (id === "tyla") {
    return '<span style="width:.85rem;height:.85rem;border-radius:50%;border:2px dashed var(--ink-soft)"></span>';
  }
  return '<span style="width:.85rem;height:.85rem;border-radius:50%;background:var(--ink)"></span>';
}

const ritmasIrPulsas = {
  mount({ stage, controls, api, config }) {
    const CARDS = Array.isArray(config.cards) && config.cards.length ? config.cards : DEFAULT_CARDS;
    const BY_ID = new Map(CARDS.map((c) => [c.id, c]));
    const SENT = config.sentences || {};
    const START = BY_ID.has(config.start) ? config.start : CARDS[0].id;
    const IDS = CARDS.map((c) => c.id);

    const state = new Array(TOTAL_BEATS).fill(START);
    let answered = false;
    let playing = false;
    let reported = false;
    let timers = [];
    let ctx = null;
    const live = new Set();

    stage.innerHTML = `
      <div style="display:grid;gap:.45rem;width:100%;max-width:26rem;min-width:0">
        <div style="display:grid;gap:.2rem;font-size:.74rem;font-weight:800;color:var(--ink-soft);min-width:0">
          <span style="display:flex;align-items:center;gap:.35rem;flex-wrap:wrap">
            <span aria-hidden="true" style="width:.55rem;height:.55rem;border-radius:50%;background:var(--ink-soft)"></span>
            PULSAS — mažas taškas, teka tolygiai
          </span>
          <span id="rb-key" style="display:flex;align-items:center;gap:.8rem;flex-wrap:wrap"></span>
        </div>
        <div id="rb-bars" style="display:grid;gap:.5rem;min-width:0"></div>
      </div>`;

    const bars = stage.querySelector("#rb-bars");
    const key = stage.querySelector("#rb-key");
    const cells = [];

    CARDS.forEach((c) => {
      const item = document.createElement("span");
      item.style.cssText = "display:inline-flex;align-items:center;gap:.3rem";
      item.innerHTML = `<span aria-hidden="true" style="display:inline-flex;align-items:center;gap:.14rem">${cardGlyph(c.id)}</span>${c.word}`;
      key.appendChild(item);
    });

    for (let b = 0; b < BARS; b += 1) {
      const wrap = document.createElement("div");
      wrap.style.cssText = "display:grid;gap:.22rem;min-width:0";
      wrap.setAttribute("role", "group");
      wrap.setAttribute("aria-label", `${b + 1} taktas`);

      const cap = document.createElement("p");
      cap.textContent = `${b + 1} taktas`;
      cap.style.cssText = "margin:0;font-size:.7rem;font-weight:800;letter-spacing:.04em;color:var(--ink-soft)";
      wrap.appendChild(cap);

      const row = document.createElement("div");
      row.style.cssText = "display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.35rem;min-width:0";

      for (let p = 0; p < BEATS_PER_BAR; p += 1) {
        const i = b * BEATS_PER_BAR + p;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.i = String(i);
        /* Aukštis fiksuotas px, o ne rem: 200 % tekste langelis neturi išpūsti
           tinklelio, o 48 px taikinio reikalavimas tenkinamas ir 16 px šaknyje
           (LL-40 — taisymas turi galioti visame ruože, ne vien zondo taške). */
        btn.style.cssText = "display:grid;justify-items:center;align-content:center;gap:.15rem;" +
          "min-height:48px;min-width:0;padding:.35rem .15rem;border:2px solid var(--line);" +
          "border-radius:10px;background:var(--paper);color:var(--ink);font:inherit;cursor:pointer";
        btn.innerHTML =
          '<span class="rb-dot" aria-hidden="true" style="width:.6rem;height:.6rem;border-radius:50%;background:var(--ink-soft)"></span>' +
          '<span class="rb-glyph" aria-hidden="true" style="display:flex;align-items:center;justify-content:center;gap:.16rem;min-height:1rem"></span>';
        btn.addEventListener("click", () => cycle(i));
        cells.push(btn);
        row.appendChild(btn);
      }

      wrap.appendChild(row);
      bars.appendChild(wrap);
    }

    /* Mygtukų minimumai — `rem`, tad 200 % tekste (32 px šaknis) jie auga
       kartu su šriftu ir gali būti platesni už visą valdiklių juostą
       (`min-width` laimi prieš `max-width`): „Paleisk“ 8rem = 256 px, kai
       @360/32 juostai skirta 241 px, todėl mygtukas išlipo iš kortelės.
       `min(8rem,100%)` riboja minimumą turimu pločiu (LL-70), o įprastu
       16 px šriftu 100 % juostos (298 px) didesnis už 8rem — plotis
       nepakinta (matuota prieš ir po). */
    controls.innerHTML = `
      <button class="btn" type="button" id="rb-guess" style="min-width:7.5rem">Sakau</button>
      <button class="btn" type="button" id="rb-play" aria-label="Paleisk pulsą ir ritmą" style="min-width:min(8rem,100%)">Paleisk</button>
      <button class="btn secondary" type="button" id="rb-reset" style="min-width:6rem">Iš naujo</button>`;

    const guessBtn = controls.querySelector("#rb-guess");
    const playBtn = controls.querySelector("#rb-play");
    const resetBtn = controls.querySelector("#rb-reset");

    function after(ms, fn) {
      timers.push(setTimeout(fn, ms));
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    function ensureCtx() {
      if (ctx) return ctx;
      if (!AC) return null;
      try { ctx = new AC(); } catch { ctx = null; }
      return ctx;
    }

    function speak(key) {
      const text = SENT[key];
      if (text) api.speak(text, { rate: 0.95 });
    }

    function paintCell(i) {
      const btn = cells[i];
      const c = BY_ID.get(state[i]);
      btn.querySelector(".rb-glyph").innerHTML = cardGlyph(c.id);
      const bar = Math.floor(i / BEATS_PER_BAR) + 1;
      const pos = (i % BEATS_PER_BAR) + 1;
      btn.setAttribute("aria-label", `${bar} taktas, ${pos} pulsas: ${c.desc}. Spausk, kad keistum.`);
    }

    function setCardsEnabled(on) {
      cells.forEach((b) => {
        if (on) b.removeAttribute("aria-disabled");
        else b.setAttribute("aria-disabled", "true");
        b.style.opacity = on ? "1" : ".55";
      });
    }

    function paintPlay() {
      playBtn.textContent = playing ? "Sustabdyk" : "Paleisk";
      playBtn.setAttribute("aria-label", playing ? "Sustabdyk grojimą" : "Paleisk pulsą ir ritmą");
    }

    function lightPulse(i, on) {
      const dot = cells[i].querySelector(".rb-dot");
      dot.style.background = on ? "var(--accent)" : "var(--ink-soft)";
      dot.style.transform = on ? "scale(1.5)" : "none";
    }

    function flash(i) {
      const b = cells[i];
      b.style.borderColor = "var(--accent-press)";
      b.style.background = "var(--paper-2)";
      after(130, () => {
        b.style.borderColor = "var(--line)";
        b.style.background = "var(--paper)";
      });
    }

    function clearVisuals() {
      cells.forEach((b) => {
        const dot = b.querySelector(".rb-dot");
        dot.style.background = "var(--ink-soft)";
        dot.style.transform = "none";
        b.style.borderColor = "var(--line)";
        b.style.background = "var(--paper)";
      });
    }

    function tone(when, freq, peak, dur) {
      const c = ctx;
      if (!c) return;
      let osc = null;
      let gain = null;
      try {
        osc = c.createOscillator();
        gain = c.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, when);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(peak, when + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(when);
        osc.stop(when + dur + 0.03);
      } catch {
        return;
      }
      live.add(osc);
      osc.onended = () => {
        live.delete(osc);
        try { osc.disconnect(); gain.disconnect(); } catch { /* jau atjungta */ }
      };
    }

    function stop(byUser) {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      clearVisuals();
      playing = false;
      paintPlay();
      if (byUser) {
        api.readout(SENT.stop || "Sustabdyta.");
        api.note("Gali keisti korteles.");
        speak("stop");
      }
    }

    function finish() {
      clearTimers();
      clearVisuals();
      playing = false;
      paintPlay();
      /* Ritmas sutampa su pulsu tik tada, kai visos kortelės „tam“. Bet kuri
         kita kortelė įrodo, kad ritmas yra atskiras sluoksnis (LL-29: pažanga
         žymima tik įvykus visam ciklui, ne po pirmos kortelės). */
      const varied = state.some((s) => s !== START);
      if (varied) {
        api.readout(SENT.done || "Pulsas ėjo tolygiai, o ritmas keitėsi.");
        api.note("Pulsas skambėjo visus keturis taktus. Keitėsi tik plojimai.");
        speak("done");
        if (!reported) {
          reported = true;
          api.progress({ correct: true });
        }
      } else {
        api.readout(SENT.same || "Ritmas toks pat kaip pulsas.");
        api.note("Pakeisk bent vieną kortelę ir paleisk dar kartą.");
        speak("same");
      }
    }

    function play() {
      if (playing) {
        stop(true);
        return;
      }
      const c = ensureCtx();
      const useSound = !!c && soundEnabled();
      if (c && c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});

      clearTimers();
      clearVisuals();
      playing = true;
      paintPlay();

      const baseMs = COUNT_MS;
      const baseAudio = useSound ? c.currentTime + baseMs / 1000 : 0;

      for (let i = 0; i < TOTAL_BEATS; i += 1) {
        const at = baseMs + i * BEAT_MS;
        const card = state[i];
        const audioAt = baseAudio + (i * BEAT_MS) / 1000;

        after(at, () => lightPulse(i, true));
        after(at + BEAT_MS * 0.55, () => lightPulse(i, false));

        if (card === "tam") after(at, () => flash(i));
        if (card === "titi") {
          after(at, () => flash(i));
          after(at + BEAT_MS / 2, () => flash(i));
        }

        if (useSound) {
          tone(audioAt, PULSE_HZ, 0.06, 0.09);
          if (card === "tam") tone(audioAt, CLAP_HZ, 0.09, 0.06);
          if (card === "titi") {
            tone(audioAt, CLAP_HZ, 0.09, 0.05);
            tone(audioAt + BEAT_MS / 2000, CLAP_HZ, 0.07, 0.05);
          }
        }
      }

      after(baseMs + TOTAL_BEATS * BEAT_MS + 320, finish);

      api.readout(SENT.play || "Klausyk abiejų sluoksnių kartu.");
      api.note(SENT.listen || "Pulsas žemai, plojimai aukštai.");
      speak("play");

      if (!useSound) {
        api.note(c ? (SENT.nosound || "") : (SENT.nosupport || ""));
      }
    }

    function cycle(i) {
      if (!answered) {
        api.note(SENT.guess || "Pirma pasakyk, tada keisk.");
        speak("guess");
        guessBtn.focus();
        return;
      }
      if (playing) {
        api.note(SENT.locked || "Pirma sustabdyk, tada keisk.");
        playBtn.focus();
        return;
      }
      const next = IDS[(IDS.indexOf(state[i]) + 1) % IDS.length];
      state[i] = next;
      paintCell(i);
      const c = BY_ID.get(next);
      api.readout(`${c.word}.`);
      api.note(SENT[next] || "");
      speak(next);
    }

    function reset() {
      if (playing) stop(false);
      state.fill(START);
      cells.forEach((_, i) => paintCell(i));
      clearVisuals();
      api.readout(SENT.reset || "Vėl pradžia.");
      api.note("Visos kortelės tam.");
      speak("reset");
    }

    cells.forEach((b, i) => paintCell(i));
    setCardsEnabled(false);
    paintPlay();

    guessBtn.addEventListener("click", () => {
      answered = true;
      guessBtn.hidden = true;
      setCardsEnabled(true);
      api.readout(SENT.start || "Pulsas skamba kas vieną.");
      api.note("Dabar keisk korteles ir klausyk, kas kinta.");
      speak("start");
      cells[0].focus();
    });

    playBtn.addEventListener("click", play);
    resetBtn.addEventListener("click", reset);

    bars.addEventListener("keydown", (e) => {
      const i = cells.indexOf(document.activeElement);
      if (i < 0) return;
      let next = -1;
      if (e.key === "ArrowRight") next = (i + 1) % TOTAL_BEATS;
      else if (e.key === "ArrowLeft") next = (i - 1 + TOTAL_BEATS) % TOTAL_BEATS;
      else if (e.key === "ArrowDown") next = (i + BEATS_PER_BAR) % TOTAL_BEATS;
      else if (e.key === "ArrowUp") next = (i - BEATS_PER_BAR + TOTAL_BEATS) % TOTAL_BEATS;
      if (next >= 0) {
        e.preventDefault();
        cells[next].focus();
      }
    });

    api.readout(SENT.ask || "Kas pasikeis, kai pakeisi korteles?");
    api.note("Paklausyk. Tada pasakyk, kas pasikeis.");

    return () => {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      if (ctx && typeof ctx.close === "function") { try { ctx.close(); } catch { /* jau uždarytas */ } }
      ctx = null;
    };
  },
};

/* ---------- klausymasis: melodija ir pritarimas ---------- */

/**
 * Modelis: TAS PATS aštuonių natų motyvas atliekamas trimis būdais —
 * vienas atlikėjas, ansamblis (melodija + pritarimas), orkestras (melodija +
 * pritarimas + bosas). Melodijos linija visais atvejais ta pati, o po ja
 * atsiranda vis daugiau balsų, todėl vaikas girdi ir mato: dainos nekeičia
 * atlikėjų skaičius (klaidinga nuostata „groja daug — tai jau kita daina“).
 *
 * Kodėl tai modelis, o ne iliustracija: kintamasis yra atlikėjų sudėtis, o
 * melodija fiksuota. Jei melodija keistųsi kartu, palyginimas nieko neįrodytų.
 *
 * Kodėl schema, o ne scena: čia nėra dangaus, žemės ar veikėjų, kuriems
 * reikėtų `art.js` dalių — rodomas garso sluoksnių vaizdas (trys eilutės po
 * aštuonis taškus), ne piešinys (LL-13). Todėl paveikslas lieka prasmingas ir
 * be garso: melodijos eilutė atrodo vienodai visais trimis atvejais.
 *
 * Garsas sintetinamas `AudioContext` laikrodžiu, o šviesos — atskirai: lėtas
 * įrenginys negroja „plaukiojančio“ metro, o be garso modelis vis tiek rodo,
 * kas skamba, o kas tyli.
 */

const KL_BEAT_MS = 560;                 // vienas pulsas ≈ 107 dūžių per minutę
const KL_NOTE_S = 0.5;                  // kiek skamba viena nata
const DEFAULT_MELODY = [392, 440, 494, 440, 392, 330, 294, 330];

const DEFAULT_LAYERS = [
  { id: "melodija", label: "Melodija" },
  { id: "pritarimas", label: "Pritarimas" },
  { id: "bosas", label: "Bosas" },
];

const DEFAULT_PERFORMERS = [
  { id: "vienas", label: "Vienas atlikėjas", layers: ["melodija"] },
  { id: "ansamblis", label: "Ansamblis", layers: ["melodija", "pritarimas"] },
  { id: "orkestras", label: "Orkestras", layers: ["melodija", "pritarimas", "bosas"] },
];

/* Skirtingų sluoksnių tembrai ir stipriai. Melodija sąmoningai GARSIAUSIA:
 * jei orkestras ją užgožtų, vaikas negalėtų įsitikinti, kad ji nepakito. */
const KL_VOICE = {
  melodija: { wave: "triangle", gain: 0.11, ratio: 1 },
  pritarimas: { wave: "sine", gain: 0.045, ratio: 0.7937 }, // tercija žemiau
  bosas: { wave: "sine", gain: 0.065, ratio: 0.25 },        // dvi oktavos žemiau
};

const klausymas = {
  mount({ stage, controls, api, config }) {
    const PERFORMERS = Array.isArray(config.performers) && config.performers.length
      ? config.performers : DEFAULT_PERFORMERS;
    const LAYERS = Array.isArray(config.layers) && config.layers.length
      ? config.layers : DEFAULT_LAYERS;
    const MELODY = (Array.isArray(config.melody) ? config.melody : DEFAULT_MELODY)
      .filter((n) => typeof n === "number" && n > 0);
    const SENT = config.sentences || {};
    const NOTES = MELODY.length ? MELODY : DEFAULT_MELODY;

    let unlocked = false;
    let selected = PERFORMERS[0].id;
    let playing = false;
    let reported = false;
    const heard = new Set();
    let timers = [];
    let ctx = null;
    const live = new Set();

    stage.innerHTML = `
      <div style="display:grid;gap:.45rem;width:100%;max-width:30rem;min-width:0">
        <p id="kl-who" style="margin:0;font-family:var(--font-head);font-weight:900;font-size:1.05rem;text-align:center">
          Rinkis atlikėją
        </p>
        <div id="kl-rows" style="display:grid;gap:.4rem;min-width:0"></div>
      </div>`;

    const rows = stage.querySelector("#kl-rows");
    const who = stage.querySelector("#kl-who");
    const rowEls = new Map();

    /* Trys eilutės = trys garso sluoksniai. Taško aukštis — natos aukštis,
       todėl eilutė rodo melodijos judėjimo kryptį (programa prašo būtent to:
       „plaštakos judesiu rodyti melodijos judėjimo kryptį“). Tai ir yra
       aktyvusis klausymasis: vaikas seka liniją, o ne sėdi prie įrašo.
       Kiekviena eilutė normalizuojama savo diapazone: melodija lieka ta pati
       visais trimis atvejais, o bosas yra atskiras, retesnis balsas. */
    function heights(freqs) {
      const lo = Math.min(...freqs);
      const hi = Math.max(...freqs);
      const span = Math.max(1, hi - lo);
      return freqs.map((f) => Math.round(((f - lo) / span) * 45));
    }

    const layerFreqs = (id) => {
      if (id === "pritarimas") return NOTES.map((f) => f * KL_VOICE.pritarimas.ratio);
      if (id === "bosas") return NOTES.filter((_, i) => i % 2 === 0).map((f) => f * KL_VOICE.bosas.ratio);
      return NOTES.slice();
    };

    LAYERS.forEach((layer) => {
      const freqs = layerFreqs(layer.id);
      const tops = heights(freqs);

      const row = document.createElement("div");
      row.dataset.layer = layer.id;
      row.style.cssText = "display:grid;grid-template-columns:minmax(4.4rem,auto) minmax(0,1fr);align-items:end;gap:.45rem;min-width:0";

      const name = document.createElement("span");
      name.textContent = layer.label;
      name.style.cssText = "font-size:.8rem;font-weight:800;color:var(--ink-soft);text-align:right;overflow-wrap:anywhere;padding-bottom:.2rem";

      const strip = document.createElement("span");
      strip.style.cssText = "display:flex;align-items:flex-end;gap:.22rem;min-width:0;height:4rem";
      strip.setAttribute("role", "img");

      const dots = [];
      for (let i = 0; i < NOTES.length; i += 1) {
        const cell = document.createElement("span");
        /* Aukštis imamas iš juostos, o ne iš jos pločio: procentinis
           `margin-bottom` šioje vietoje skaičiuojamas pagal TĖVO PLOTĮ, todėl
           tame pačiame modelyje natos „kildavo“ skirtingai priklausomai nuo
           ekrano pločio (LL-40 — matuok tai, ką vaikas gauna, ne kas patogu).
           Todėl tarpas yra atskiras flex vaikas su procentiniu `flex-basis`,
           o juosta turi fiksuotą `rem` aukštį — procentas tada reiškia juostos
           aukštį ir auga kartu su šriftu. */
        cell.style.cssText = "flex:1 1 0;min-width:0;display:flex;flex-direction:column;" +
          "justify-content:flex-end;height:100%";

        const spacer = document.createElement("span");
        spacer.style.cssText = "flex:0 0 auto;min-height:0";

        const dot = document.createElement("span");
        dot.className = "kl-dot";
        dot.style.cssText = "width:100%;max-width:1.5rem;aspect-ratio:1;border-radius:50%;" +
          "border:2px solid var(--line);background:transparent;flex:0 0 auto";

        if (layer.id === "melodija") {
          spacer.style.height = `${tops[i]}%`;
        } else if (layer.id === "pritarimas") {
          spacer.style.height = `${tops[i]}%`;
          dot.style.maxWidth = "1.1rem";
          dot.style.marginLeft = "auto";
          dot.style.marginRight = "auto";
        } else {
          /* Bosas skamba kas antrą pulsą. Tuščias langelis rodo, kad natos
             ten nėra, o ne kad ji pamesta. */
          dot.style.maxWidth = "1.1rem";
          dot.style.marginLeft = "auto";
          dot.style.marginRight = "auto";
          if (i % 2 !== 0) {
            dot.style.visibility = "hidden";
          } else {
            spacer.style.height = `${tops[i / 2]}%`;
          }
        }

        /* Taškas pirmas, tarpas antras: kolona lygiuojama į apačią, todėl
           tarpas PO taško ir yra aukštis, kuriuo nata kyla virš juostos
           apačios. Atvirkščia tvarka tarpą padėtų VIRŠ taško ir visos natos
           liktų viename lygyje (LL-36: modelis turi rodyti tai, ką žada
           užrašas). */
        cell.append(dot, spacer);
        strip.appendChild(cell);
        dots.push(dot);
      }

      row.append(name, strip);
      rows.appendChild(row);
      rowEls.set(layer.id, { row, strip, dots });
    });

    function ensureCtx() {
      if (ctx) return ctx;
      if (!AC) return null;
      try { ctx = new AC(); } catch { ctx = null; }
      return ctx;
    }

    function after(ms, fn) {
      timers.push(setTimeout(fn, ms));
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    function speak(key) {
      const text = SENT[key];
      if (text) api.speak(text, { rate: 0.95 });
    }

    function layersOf(performerId) {
      const perf = PERFORMERS.find((p) => p.id === performerId) || PERFORMERS[0];
      return Array.isArray(perf.layers) && perf.layers.length ? perf.layers : ["melodija"];
    }

    /* Kurių sluoksnių šiame atlikime apskritai nėra — jie rodomi kaip
       „tylūs“ (punktyriniai), o ne paslepiami: vaikas turi matyti, ko trūksta. */
    function paint(active) {
      LAYERS.forEach((layer) => {
        const entry = rowEls.get(layer.id);
        if (!entry) return;
        const on = active.includes(layer.id);
        entry.row.style.opacity = on ? "1" : ".45";
        entry.strip.setAttribute("aria-label", `${layer.label}: ${on ? "skamba" : "tyli"}`);
        entry.dots.forEach((dot) => {
          dot.style.background = "transparent";
          dot.style.borderStyle = on ? "solid" : "dashed";
          dot.style.borderColor = "var(--line)";
        });
      });
    }

    function light(layerId, i, on) {
      const entry = rowEls.get(layerId);
      if (!entry || !entry.dots[i]) return;
      const dot = entry.dots[i];
      dot.style.background = on ? "var(--accent)" : "transparent";
      dot.style.borderColor = on ? "var(--accent-press)" : "var(--line)";
    }

    function tone(when, freq, dur, peak, wave) {
      const c = ctx;
      if (!c) return;
      let osc = null;
      let gain = null;
      try {
        osc = c.createOscillator();
        gain = c.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, when);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(peak, when + 0.03);
        gain.gain.setValueAtTime(peak, when + dur * 0.72);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(when);
        osc.stop(when + dur + 0.02);
      } catch {
        return;
      }
      live.add(osc);
      osc.onended = () => {
        live.delete(osc);
        try { osc.disconnect(); gain.disconnect(); } catch { /* jau atjungta */ }
      };
    }

    function stopSound() {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      playing = false;
      paintPlay();
      /* Sustabdžius lieka degančios natos, jei jų nenutriname: vaikas matytų
         „groja toliau“, nors garsas jau nutilo (LL-17 — būsena turi rodyti
         dabartį, ne praeitį). Todėl eilutės grąžinamos į ramią būseną. */
      paint(layersOf(selected));
    }

    function paintPlay() {
      playBtn.textContent = playing ? "Sustabdyk" : "Paleisk";
      playBtn.setAttribute("aria-label", playing ? "Sustabdyk atlikimą" : "Paleisk pasirinktą atlikimą");
    }

    function paintPerformers() {
      perfButtons.forEach((btn) => {
        const on = btn.dataset.perf === selected;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.style.background = on ? "var(--accent)" : "var(--paper)";
        btn.style.color = on ? "var(--ink)" : "inherit";
        btn.style.borderColor = on ? "var(--accent-press)" : "var(--line)";
      });
    }

    function unlock() {
      unlocked = true;
      guessBtn.hidden = true;
      perfButtons.forEach((b) => b.removeAttribute("aria-disabled"));
      paint(layersOf(selected));
      const current = PERFORMERS.find((p) => p.id === selected);
      who.textContent = current ? current.label : "Rinkis atlikėją";
      api.readout(SENT.start || "Melodija yra viena linija. Klausyk jos visą laiką.");
      api.note(SENT.after || "Palygink su kitu atlikėju.");
      speak("start");
      const active = perfButtons.find((b) => b.dataset.perf === selected) || perfButtons[0];
      if (active) active.focus();
    }

    function finish() {
      clearTimers();
      playing = false;
      paintPlay();
      const active = layersOf(selected);
      paint(active);
      heard.add(selected);
      if (heard.size >= PERFORMERS.length) {
        if (!reported) {
          reported = true;
          api.progress({ correct: true });
          api.readout(SENT.done || "Tris kartus skambėjo ta pati melodija.");
          api.note("Keitėsi tik tai, kas grojo. Melodija liko ta pati.");
          speak("done");
        } else {
          api.readout(SENT.same || "Vėl ta pati melodija.");
          api.note(SENT.after || "Palygink su kitu atlikėju.");
          speak("same");
        }
      } else {
        api.readout(SENT.after || "Palygink su kitu atlikėju.");
        api.note("Paklausyk kito atlikėjo ir palygink melodiją.");
        speak("after");
      }
    }

    function play() {
      if (playing) {
        stopSound();
        return;
      }
      const perf = PERFORMERS.find((p) => p.id === selected) || PERFORMERS[0];
      const active = layersOf(selected);
      const c = ensureCtx();
      const useSound = !!c && soundEnabled();
      if (c && c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});

      clearTimers();
      paint(active);
      playing = true;
      paintPlay();
      who.textContent = perf.label;
      api.readout(SENT[perf.id] || perf.label);
      speak(perf.id);

      if (!useSound) {
        api.note(c ? (SENT.nosound || "") : (SENT.nosupport || ""));
      }

      const base = useSound ? c.currentTime + 0.12 : 0;

      NOTES.forEach((freq, i) => {
        const at = i * KL_BEAT_MS;
        const audioAt = base + at / 1000;

        if (useSound) {
          const mel = KL_VOICE.melodija;
          tone(audioAt, freq * mel.ratio, KL_NOTE_S, mel.gain, mel.wave);
          if (active.includes("pritarimas")) {
            const p = KL_VOICE.pritarimas;
            tone(audioAt, freq * p.ratio, KL_NOTE_S, p.gain, p.wave);
          }
          if (active.includes("bosas") && i % 2 === 0) {
            const b = KL_VOICE.bosas;
            tone(audioAt, freq * b.ratio, (KL_BEAT_MS * 2) / 1000, b.gain, b.wave);
          }
        }

        after(at, () => light("melodija", i, true));
        if (active.includes("pritarimas")) after(at, () => light("pritarimas", i, true));
        if (active.includes("bosas") && i % 2 === 0) after(at, () => light("bosas", i, true));

        const off = at + KL_NOTE_S * 1000 * 0.72;
        after(off, () => {
          light("melodija", i, false);
          if (active.includes("pritarimas")) light("pritarimas", i, false);
          if (active.includes("bosas") && i % 2 === 0) light("bosas", i, false);
        });
      });

      after(NOTES.length * KL_BEAT_MS + 240, finish);
    }

    controls.innerHTML = `
      <button class="btn" type="button" id="kl-guess" style="min-width:min(7rem,100%)">Sakau</button>
      ${PERFORMERS.map((p) => `
        <button class="btn secondary" type="button" data-perf="${p.id}" aria-disabled="true"
          aria-pressed="false" style="min-width:min(8rem,100%)">${p.label}</button>`).join("")}
      <button class="btn" type="button" id="kl-play" aria-label="Paleisk pasirinktą atlikimą"
        style="min-width:min(7.5rem,100%)">Paleisk</button>`;

    const guessBtn = controls.querySelector("#kl-guess");
    const playBtn = controls.querySelector("#kl-play");
    const perfButtons = [...controls.querySelectorAll("[data-perf]")];

    perfButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!unlocked) {
          api.note(SENT.guess || "Pirma pasakyk savo spėjimą, tada rinkis atlikėją.");
          speak("guess");
          guessBtn.focus();
          return;
        }
        if (playing) stopSound();
        selected = btn.dataset.perf;
        paintPerformers();
        paint(layersOf(selected));
        const perf = PERFORMERS.find((p) => p.id === selected);
        who.textContent = perf ? perf.label : btn.textContent;
        api.readout(perf ? perf.label : btn.textContent);
        api.note(SENT.select || "Dabar spausk „Paleisk“ ir klausyk.");
        speak(selected);
        playBtn.focus();
      });
    });

    guessBtn.addEventListener("click", unlock);
    playBtn.addEventListener("click", play);

    paint([]);
    paintPerformers();
    paintPlay();
    api.readout(SENT.ask || "Kas pasikeis, kai prisijungs daugiau atlikėjų?");
    api.note("Pirma pasakyk savo spėjimą, tada rinkis atlikėją.");

    return () => {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      if (ctx && typeof ctx.close === "function") { try { ctx.close(); } catch { /* jau uždarytas */ } }
      ctx = null;
    };
  },
};

/* ---------- dermės garsai: trys gaidos, šešios eilės ---------- */

/**
 * Modelis: TOS PAČIOS trys fiksuotos gaidos (sol, mi, re). Vaikas keičia TIK
 * jų eilę — kuri pirma, kuri antra, kuri trečia — o modelis pagroja naują
 * eilę ir suskaičiuoja, kiek skirtingų eilių jau rasta iš šešių.
 *
 * Klaidinga nuostata: „jei gaidos tos pačios, tai ir daina ta pati“ (atmaina
 * „eilė nesvarbi, svarbu tik, kokios gaidos“). Trys gaidos duoda šešias
 * skirtingas eiles, o atvirkštinė eilė skamba kaip klausimas ir atsakymas —
 * programos prašymas „perskaityti (perrašyti, pagroti) nuo pradžios ir nuo
 * pabaigos (simetrija, klausimo-atsakymo struktūros pažinimas)“.
 *
 * Kodėl schema, o ne scena: nėra dangaus, žemės ar augalų, kuriems reikėtų
 * `art.js` dalių (LL-13). Rodoma būtent tai, ką vaikas girdi: trys vietos su
 * to paties aukščio žymėmis (aukštis — ne vardas), eilė žodžiais ir rastų
 * eilių sąrašas. Todėl modelis lieka prasmingas ir be garso (LL-11).
 *
 * Kodėl vietos keičiamos dviem paspaudimais — paėmus vieną, spaudžiant kitą,
 * o ne tempimu: 6–7 m. vaikui bakstelėjimas yra tikslus, o tempimas ne
 * (LL-12). Be to, taip aibė gaidų niekada nepakinta (niekas nepametama ir
 * nepridedama), kinta tik eilė — vienas kintamasis, kaip reikalauja T1.2.
 *
 * Kodėl eilė rodoma ir žodžiais, ir aukščiu: 5–7 m. vaikams garso aukščio
 * lygis ryškesnis už melodijos pokytį (Stalinski & Schellenberg, 2010), todėl
 * eilės skirtumas, paliktas vien klausai, liktų nepastebėtas; aukštis nekeičia
 * nieko, o tvarka — viską.
 */
const GE_NOTES = [
  { id: "sol", label: "Sol", hz: 392.0 },
  { id: "mi", label: "Mi", hz: 329.63 },
  { id: "re", label: "Re", hz: 293.66 },
];
const GE_STEP_S = 0.45; // viena gaida ≈ 133 dūžiai per minutę

function geFactorial(n) {
  let total = 1;
  for (let i = 2; i <= n; i += 1) total *= i;
  return total;
}

const dermesGarsai = {
  mount({ stage, controls, api, config }) {
    const NOTES = Array.isArray(config.notes) && config.notes.length >= 2 ? config.notes : GE_NOTES;
    const IDS = NOTES.map((n) => n.id);
    const BY_ID = new Map(NOTES.map((n) => [n.id, n]));
    const SENT = config.sentences || {};
    const TOTAL = geFactorial(IDS.length);
    const asked = (Array.isArray(config.start) ? config.start : []).filter(
      (id, i, arr) => BY_ID.has(id) && arr.indexOf(id) === i
    );
    const BASE = asked.length === IDS.length ? asked : IDS.slice();

    /* Gaidos aukštis brėžiamas kaip juostos aukštis toje pačioje vietoje:
       tai antra informacijos nešėja (ne tik vardas), todėl eilę galima
       sekti ir visiškai be garso. */
    const lo = Math.min(...NOTES.map((n) => n.hz));
    const hi = Math.max(...NOTES.map((n) => n.hz));
    const span = Math.max(1, hi - lo);
    const heightOf = (id) => 34 + Math.round(((BY_ID.get(id).hz - lo) / span) * 52);
    const names = (list) => list.map((id) => BY_ID.get(id).label.toLowerCase()).join(", ");

    let order = BASE.slice();
    let picked = -1;
    let unlocked = false;
    let reported = false;
    let halfNoted = false;
    const found = [];
    const foundSet = new Set();
    let timers = [];
    let ctx = null;
    const live = new Set();
    const btns = [];

    stage.innerHTML = `
      <div style="display:grid;gap:.55rem;width:100%;max-width:28rem;min-width:0">
        <p id="ge-order" style="margin:0;font-family:var(--font-head);font-weight:900;font-size:1.05rem;text-align:center;overflow-wrap:anywhere">
          ${names(BASE)}
        </p>
        <div id="ge-slots" role="group" aria-label="Trys vietos: kuri gaida pirma, kuri antra, kuri trečia"
          style="display:grid;grid-template-columns:repeat(${BASE.length},minmax(0,1fr));gap:.45rem;min-width:0"></div>
        <p id="ge-count" style="margin:0;font-size:.9rem;font-weight:800;color:var(--ink-soft);text-align:center">
          Jau rasta: 0 iš ${TOTAL}
        </p>
        <div id="ge-found" role="list" aria-label="Rastos eilės"
          style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,7rem),1fr));gap:.35rem;min-width:0"></div>
      </div>`;

    const slots = stage.querySelector("#ge-slots");
    const orderEl = stage.querySelector("#ge-order");
    const countEl = stage.querySelector("#ge-count");
    const foundEl = stage.querySelector("#ge-found");

    BASE.forEach((_, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.i = String(i);
      /* Aukštis fiksuotas px, o ne rem: 200 % tekste langelis neturi išpūsti
         eilės, o 48 px taikinys tenkinamas ir 16 px šaknyje (LL-40). */
      btn.style.cssText = "display:grid;justify-items:center;align-content:center;gap:.2rem;" +
        "min-height:48px;min-width:0;padding:.4rem .2rem;border:2px solid var(--line);" +
        "border-radius:12px;background:var(--paper);color:var(--ink);font:inherit;cursor:pointer";
      btn.innerHTML =
        '<span class="ge-num" aria-hidden="true" style="font-size:.8rem;font-weight:800;color:var(--ink-soft)"></span>' +
        '<span class="ge-col" aria-hidden="true" style="display:flex;align-items:flex-end;justify-content:center;width:100%;height:2.6rem"></span>' +
        '<span class="ge-name" style="font-family:var(--font-head);font-weight:900;font-size:1rem"></span>';
      btn.addEventListener("click", () => tap(i));
      slots.appendChild(btn);
      btns.push(btn);
    });

    function ensureCtx() {
      if (ctx) return ctx;
      if (!AC) return null;
      try { ctx = new AC(); } catch { ctx = null; }
      return ctx;
    }

    function after(ms, fn) {
      timers.push(setTimeout(fn, ms));
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    function speak(key) {
      const text = SENT[key];
      if (text) api.speak(text, { rate: 0.95 });
    }

    function paint() {
      btns.forEach((btn, i) => {
        const id = order[i];
        const note = BY_ID.get(id);
        const on = picked === i;
        btn.querySelector(".ge-num").textContent = String(i + 1);
        btn.querySelector(".ge-name").textContent = note.label;
        btn.querySelector(".ge-col").innerHTML =
          `<span style="display:block;width:.85rem;height:${heightOf(id)}%;background:var(--ink);border-radius:5px"></span>`;
        btn.style.background = on ? "var(--paper-2)" : "var(--paper)";
        btn.style.borderColor = on ? "var(--accent-press)" : "var(--line)";
        btn.style.boxShadow = on ? "inset 0 0 0 3px var(--accent-press)" : "none";
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.setAttribute(
          "aria-label",
          on
            ? `${i + 1} vieta: ${note.label}. Paimta — spausk kitą vietą ir gaidos susikeis.`
            : `${i + 1} vieta: ${note.label}. Spausk, kad paimtum.`
        );
      });
      orderEl.textContent = names(order);
      countEl.textContent = `Jau rasta: ${found.length} iš ${TOTAL}`;
    }

    function paintFound() {
      foundEl.innerHTML = found.map((key, i) => `
        <span role="listitem" style="padding:.25rem .45rem;border:2px solid ${i === found.length - 1 ? "var(--accent-press)" : "var(--line)"};
          border-radius:999px;font-size:.9rem;font-weight:700;text-align:center;overflow-wrap:anywhere">
          ${names(key.split("-"))}
        </span>`).join("");
    }

    function tone(when, freq, dur) {
      const c = ctx;
      if (!c) return;
      let osc = null;
      let gain = null;
      try {
        osc = c.createOscillator();
        gain = c.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, when);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(0.12, when + 0.02);
        gain.gain.setValueAtTime(0.12, when + dur * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(when);
        osc.stop(when + dur + 0.04);
      } catch {
        return;
      }
      live.add(osc);
      osc.onended = () => {
        live.delete(osc);
        try { osc.disconnect(); gain.disconnect(); } catch { /* jau atjungta */ }
      };
    }

    function stopSound() {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      /* Nutildžius lieka degančios žymės, jei jų nenutriname: vaikas matytų
         „groja toliau“, nors garsas jau nutilo (LL-17). */
      paint();
    }

    function flash(i) {
      const btn = btns[i];
      if (!btn) return;
      btn.style.borderColor = "var(--accent-press)";
      btn.style.boxShadow = "inset 0 0 0 3px var(--accent-press)";
      after(320, () => {
        if (picked === i) return; // paimta žymė lieka
        btn.style.borderColor = "var(--line)";
        btn.style.boxShadow = "none";
      });
    }

    /** Groja esamą eilę. Grąžina `true`, jei garsas tikrai skambėjo. */
    function play() {
      stopSound();
      const c = ensureCtx();
      if (!c || !soundEnabled()) return false;
      if (c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});
      const base = c.currentTime + 0.06;
      order.forEach((id, i) => {
        tone(base + i * GE_STEP_S, BY_ID.get(id).hz, GE_STEP_S * 0.86);
        after(60 + i * GE_STEP_S * 1000, () => flash(i));
      });
      return true;
    }

    /**
     * Pažanga žymima TIK išgirdus visas eiles (LL-29: ne po pirmo žingsnio).
     * Tarpinis pranešimas po pusės eilių yra grįžtamasis ryšys, o ne „atlikta“.
     */
    function checkProgress() {
      if (!reported && found.length >= TOTAL) {
        reported = true;
        api.progress({ correct: true });
        api.readout(SENT.all || "Rastos visos šešios eilės.");
        api.note("Tos pačios trys gaidos, šešios skirtingos eilės.");
        speak("all");
        return true;
      }
      if (!halfNoted && found.length >= Math.ceil(TOTAL / 2)) {
        halfNoted = true;
        api.note(SENT.half || "Pusiaukelė. Dar ne visos eilės!");
        return true;
      }
      return false;
    }

    function soundNote() {
      const c = ensureCtx();
      return c ? (SENT.nosound || "") : (SENT.nosupport || "");
    }

    function remember() {
      const key = order.join("-");
      if (foundSet.has(key)) return false;
      foundSet.add(key);
      found.push(key);
      paintFound();
      return true;
    }

    function lockedHint() {
      api.note(SENT.guess || "Pirma pasakyk, tada perstatyk gaidas.");
      speak("guess");
      if (guessBtn) guessBtn.focus();
    }

    function tap(i) {
      if (!unlocked) {
        lockedHint();
        return;
      }
      if (picked === -1) {
        picked = i;
        paint();
        api.readout(`Paimta: ${BY_ID.get(order[i]).label}.`);
        api.note(SENT.take || "Dabar spausk kitą vietą.");
        api.speak(BY_ID.get(order[i]).label);
        return;
      }
      if (picked === i) {
        picked = -1;
        paint();
        api.readout(`${names(order)}.`);
        api.note(SENT.unpick || "Gaida padėta atgal.");
        return;
      }
      const from = picked;
      [order[from], order[i]] = [order[i], order[from]];
      picked = -1;
      const isNew = remember();
      paint();
      api.readout(`${names(order)}.`);
      const heard = play();
      if (!checkProgress()) {
        let msg = isNew ? (SENT.found || "Nauja eilė.") : (SENT.same || "Šitą eilę jau radai.");
        if (!heard) msg += ` ${soundNote()}`;
        api.note(msg);
        speak(isNew ? "found" : "same");
      }
    }

    function reverse() {
      if (!unlocked) {
        lockedHint();
        return;
      }
      order.reverse();
      picked = -1;
      remember();
      paint();
      api.readout(`${names(order)}.`);
      const heard = play();
      if (!checkProgress()) {
        let msg = SENT.reverse || "Eilė apsukta: pradžia tapo pabaiga.";
        if (!heard) msg += ` ${soundNote()}`;
        api.note(msg);
        speak("reverse");
      }
    }

    function reset() {
      stopSound();
      order = BASE.slice();
      picked = -1;
      paint();
      api.readout(`${names(order)}.`);
      api.note(SENT.reset || "Vėl pradžia.");
      speak("reset");
    }

    function unlock() {
      unlocked = true;
      /* `hidden` savybės čia nepakanka: `.btn` turi autorinę
         `display:inline-flex`, kuri laimi prieš naršyklės `[hidden]{display:none}`,
         todėl mygtukas liktų matomas ir atrodytų, kad nieko nedaro (LL-32 šeima). */
      guessBtn.hidden = true;
      guessBtn.style.display = "none";
      [listenBtn, reverseBtn, resetBtn].forEach((b) => b.removeAttribute("aria-disabled"));
      api.readout(SENT.start || "Trys gaidos. Kiek eilių rasi?");
      api.note("Dabar perstatyk gaidas ir klausyk.");
      speak("start");
      btns[0].focus();
    }

    controls.innerHTML = `
      <button class="btn" type="button" id="ge-guess" style="min-width:min(6.5rem,100%)">Sakau</button>
      <button class="btn secondary" type="button" id="ge-listen" aria-disabled="true"
        aria-label="Paklausyk esamos eilės" style="min-width:min(7.5rem,100%)">Paklausyk</button>
      <button class="btn secondary" type="button" id="ge-reverse" aria-disabled="true"
        aria-label="Apversk eilę nuo pabaigos" style="min-width:min(7rem,100%)">Apversk</button>
      <button class="btn secondary" type="button" id="ge-reset" aria-disabled="true"
        aria-label="Grąžink pradinę eilę" style="min-width:min(6rem,100%)">Iš naujo</button>`;

    const guessBtn = controls.querySelector("#ge-guess");
    const listenBtn = controls.querySelector("#ge-listen");
    const reverseBtn = controls.querySelector("#ge-reverse");
    const resetBtn = controls.querySelector("#ge-reset");

    guessBtn.addEventListener("click", unlock);
    listenBtn.addEventListener("click", () => {
      if (!unlocked) { lockedHint(); return; }
      api.readout(`${names(order)}.`);
      if (!play()) api.note(soundNote());
      else speak("listen");
    });
    reverseBtn.addEventListener("click", reverse);
    resetBtn.addEventListener("click", reset);

    slots.addEventListener("keydown", (e) => {
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const next = (i + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length;
      btns[next].focus();
    });

    paintFound();
    paint();
    api.readout(SENT.ask || "Kas pasikeis, kai gaidas perstatysi?");
    api.note("Pirma pasakyk savo spėjimą, tada spausk gaidas.");

    return () => {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      if (ctx && typeof ctx.close === "function") { try { ctx.close(); } catch { /* jau uždarytas */ } }
      ctx = null;
    };
  },
};

/* ---------- ta pati melodija: lopšinė, maršas ar šokis ---------- */

/**
 * Modelis: TA PATI aštuonių gaidų melodija atliekama trimis tempais — lėtai,
 * tolygiai, greitai. Garsumas keičiamas atskirai ir paskirties NEKEIČIA,
 * todėl vaikas girdi ir mato: kūrinio paskirtį sprendžia tempas, ne garsumas
 * (klaidinga nuostata „lopšinė tyli, o maršas garsus“).
 *
 * Kodėl schema, o ne scena: muzikos pamoka nevyksta lauke, tad `art.js`
 * dangaus, kalvų ir žemės dalys čia netiktų (LL-13). Rodomas matavimo
 * prietaisas — gaidos savo aukštyje ir pulso juosta, kuri dega pasirinktu
 * tempu. Todėl modelis lieka prasmingas ir be garso (LL-11): lėtas pulsas
 * dega retai, greitas — dažnai.
 *
 * Kodėl melodija fiksuota: jei kartu kistų ir melodija, palyginimas nieko
 * neįrodytų. Kinta vienas dydis — laikas tarp gaidos ir gaidos.
 *
 * Garsas sintetinamas `AudioContext` laikrodžiu, o šviesos — atskirai, todėl
 * lėtas įrenginys negroja „plaukiojančio“ tempo.
 */
const LS_MELODY = [392, 392, 440, 440, 494, 494, 440, 392];

const LS_TEMPOS = [
  { id: "letai", label: "Lėtai", note_ms: 1000, aria: "Tempas lėtas, kaip lopšinė" },
  { id: "tolygiai", label: "Tolygiai", note_ms: 620, aria: "Tempas tolygus, kaip maršas" },
  { id: "greitai", label: "Greitai", note_ms: 380, aria: "Tempas greitas, kaip šokis" },
];

/* Paskirtis siejama su tempu, o ne su garsumu: `tempo` laukas yra vienintelis
 * ryšys, todėl modelis negali „pameluoti“ dėl garsumo. */
const LS_PURPOSES = [
  { id: "lopsine", label: "Lopšinė", move: "linguoja lėtai", tempo: "letai" },
  { id: "marsas", label: "Maršas", move: "žygiuoja tolygiai", tempo: "tolygiai" },
  { id: "sokis", label: "Šokis", move: "šokinėja greitai", tempo: "greitai" },
];

const LS_VOLUMES = [
  { id: "tyliai", label: "Tyliai", gain: 0.05 },
  { id: "garsiai", label: "Garsiai", gain: 0.15 },
];

const melodijosTempas = {
  mount({ stage, controls, api, config }) {
    const MELODY = (Array.isArray(config.melody) ? config.melody : LS_MELODY)
      .filter((n) => typeof n === "number" && n > 0);
    const NOTES = MELODY.length ? MELODY : LS_MELODY;
    const TEMPOS = Array.isArray(config.tempos) && config.tempos.length >= 2
      ? config.tempos : LS_TEMPOS;
    const VOLUMES = Array.isArray(config.volumes) && config.volumes.length
      ? config.volumes : LS_VOLUMES;
    const PURPOSES = Array.isArray(config.purposes) && config.purposes.length
      ? config.purposes : LS_PURPOSES;
    const SENT = config.sentences || {};

    let ti = 1;                       // tempas: 0 lėtai … paskutinis greitai
    let vi = 0;                       // garsumas
    let unlocked = false;
    let playing = false;
    let reported = false;
    /* `heard` yra ir pažangos, ir žymos šaltinis: žyma „tinka / netinka“ yra
       modelio IŠVADA, todėl ji rodoma tik tam tempui, kurio vaikas jau
       klausėsi — kitaip ekranas pasakytų atsakymą prieš patirtį (LL-244). */
    const heard = new Set();
    let timers = [];
    let ctx = null;
    const live = new Set();
    const reduce = typeof matchMedia === "function"
      && matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tempo = () => TEMPOS[ti];
    const volume = () => VOLUMES[vi];
    const purposeOf = (tempoId) => PURPOSES.find((p) => p.tempo === tempoId) || null;
    const current = () => purposeOf(tempo().id);

    const lo = Math.min(...NOTES);
    const hi = Math.max(...NOTES);
    const span = Math.max(1, hi - lo);
    const pitchTop = (hz) => 12 + Math.round(((hz - lo) / span) * 76);

    stage.innerHTML = `
      <div style="display:grid;gap:.5rem;width:100%;max-width:30rem;min-width:0">
        <p style="margin:0;font-size:.95rem;font-weight:800;color:var(--ink-soft)">Melodija — ta pati visą laiką</p>
        <div id="lt-pitch" role="img" aria-label="Aštuonios tos pačios gaidos savo aukštyje"
          style="display:flex;align-items:flex-end;gap:.3rem;height:4.2rem;min-width:0"></div>
        <p style="margin:.2rem 0 0;font-size:.95rem;font-weight:800;color:var(--ink-soft)">Pulsas — dega pasirinktu tempu</p>
        <div id="lt-pulses" role="group" aria-label="Pulso juosta"
          style="display:grid;grid-template-columns:repeat(${NOTES.length},minmax(0,1fr));gap:.3rem;min-width:0"></div>
        <div id="lt-purpose" role="list" aria-label="Kam tinka šis tempas"
          style="display:grid;gap:.4rem;min-width:0"></div>
      </div>`;

    const pitchRow = stage.querySelector("#lt-pitch");
    const pulseRow = stage.querySelector("#lt-pulses");
    const purposeList = stage.querySelector("#lt-purpose");

    const markEls = [];
    NOTES.forEach((hz) => {
      const cell = document.createElement("span");
      /* Aukštis imamas iš juostos aukščio, o ne iš jos pločio: procentinis
         `margin-bottom` būtų skaičiuojamas pagal TĖVO plotį ir gaidos
         „kiltų“ skirtingai priklausomai nuo ekrano (LL-40). Todėl tarpas yra
         atskiras flex vaikas su `%`, o juosta turi `rem` aukštį. */
      cell.style.cssText = "flex:1 1 0;min-width:0;display:flex;flex-direction:column;"
        + "justify-content:flex-end;height:100%";
      const dot = document.createElement("span");
      dot.style.cssText = "width:100%;max-width:1.1rem;aspect-ratio:1;border-radius:50%;"
        + "border:2px solid var(--ink-soft);background:transparent;flex:0 0 auto";
      const spacer = document.createElement("span");
      spacer.style.cssText = `flex:0 0 auto;min-height:0;height:${pitchTop(hz)}%`;
      cell.append(dot, spacer);
      pitchRow.appendChild(cell);
      markEls.push(dot);
    });

    const pulseEls = [];
    NOTES.forEach(() => {
      const dot = document.createElement("span");
      dot.className = "lt-pulse";
      /* Aukštis fiksuotas px, o ne rem: 200 % tekste juosta neturi išpūsti
         tinklelio, o 48 px taikinio čia nereikia — elementas neinteraktyvus. */
      dot.style.cssText = "display:block;height:14px;border-radius:999px;"
        + "background:var(--paper-2);border:2px solid var(--line);min-width:0";
      pulseRow.appendChild(dot);
      pulseEls.push(dot);
    });

    const purposeEls = new Map();
    PURPOSES.forEach((p) => {
      const card = document.createElement("div");
      card.setAttribute("role", "listitem");
      card.style.cssText = "display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;"
        + "gap:.5rem;padding:.45rem .6rem;border:2px solid var(--line);border-radius:10px;"
        + "background:var(--paper);min-width:0";
      const text = document.createElement("span");
      text.style.cssText = "display:grid;gap:.1rem;min-width:0;overflow-wrap:anywhere";
      text.innerHTML = `<strong style="font-family:var(--font-head);font-weight:900;font-size:.98rem">${p.label}</strong>`
        + `<span style="font-size:.95rem;color:var(--ink-soft)">${p.move}</span>`;
      const badge = document.createElement("span");
      badge.style.cssText = "font-size:.95rem;font-weight:800;text-align:right;overflow-wrap:anywhere";
      card.append(text, badge);
      purposeList.appendChild(card);
      purposeEls.set(p.id, { card, badge });
    });

    function ensureCtx() {
      if (ctx) return ctx;
      if (!AC) return null;
      try { ctx = new AC(); } catch { ctx = null; }
      return ctx;
    }

    function after(ms, fn) {
      timers.push(setTimeout(fn, ms));
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    function speak(key) {
      const text = SENT[key];
      if (text) api.speak(text, { rate: key === "letai" || key === "slow" ? 0.85 : 0.95 });
    }

    function paintPurpose() {
      /* Žyma rodoma TIK tada, kai vaikas jau girdėjo BŪTENT tą tempą, kuris
         dabar pasirinktas. Kitaip ekranas išduotų atsakymą prieš patirtį:
         po pirmo paleidimo visos trys kortelės būtų pažymėtos, ir likusius
         tempus vaikas „atpažintų“ nespausdęs „Paleisk“ (LL-244). */
      const fit = current();
      const revealed = !!fit && heard.has(tempo().id);
      PURPOSES.forEach((p) => {
        const entry = purposeEls.get(p.id);
        if (!entry) return;
        const on = revealed && fit.id === p.id;
        entry.card.style.borderColor = on ? "var(--accent-press)" : "var(--line)";
        entry.card.style.background = on ? "var(--paper-2)" : "var(--paper)";
        entry.card.style.opacity = revealed && !on ? ".72" : "1";
        entry.badge.textContent = revealed ? (on ? "tinka" : "netinka") : "";
        entry.badge.style.color = on ? "var(--ink)" : "var(--ink-soft)";
        entry.card.setAttribute("aria-label", !revealed
          ? `${p.label}: ${p.move}.`
          : (on ? `${p.label}: ${p.move}. Tinka šiam tempui.`
                : `${p.label}: ${p.move}. Netinka šiam tempui.`));
      });
    }

    function paintControls() {
      tempoButtons.forEach((btn) => {
        const on = btn.dataset.tempo === tempo().id;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.style.background = on ? "var(--accent)" : "var(--paper)";
        btn.style.color = on ? "var(--ink)" : "inherit";
        btn.style.borderColor = on ? "var(--accent-press)" : "var(--line)";
      });
      volButtons.forEach((btn) => {
        const on = btn.dataset.vol === volume().id;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.style.background = on ? "var(--accent)" : "var(--paper)";
        btn.style.color = on ? "var(--ink)" : "inherit";
        btn.style.borderColor = on ? "var(--accent-press)" : "var(--line)";
      });
      playBtn.textContent = playing ? "Sustabdyk" : "Paleisk";
      playBtn.setAttribute("aria-label", playing ? "Sustabdyk atlikimą" : "Paleisk melodiją šiuo tempu");
    }

    function light(i, on) {
      const dot = pulseEls[i];
      if (!dot) return;
      dot.style.background = on ? "var(--accent)" : "var(--paper-2)";
      dot.style.borderColor = on ? "var(--accent-press)" : "var(--line)";
    }

    function clearPulses() {
      pulseEls.forEach((_, i) => light(i, false));
      markEls.forEach((dot) => {
        dot.style.background = "transparent";
        dot.style.borderColor = "var(--ink-soft)";
      });
    }

    function tone(when, freq, dur, peak) {
      const c = ctx;
      if (!c) return;
      let osc = null;
      let gain = null;
      try {
        osc = c.createOscillator();
        gain = c.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, when);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(peak, when + 0.03);
        gain.gain.setValueAtTime(peak, when + dur * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(when);
        osc.stop(when + dur + 0.02);
      } catch {
        return;
      }
      live.add(osc);
      osc.onended = () => {
        live.delete(osc);
        try { osc.disconnect(); gain.disconnect(); } catch { /* jau atjungta */ }
      };
    }

    function stopSound(byUser) {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      clearPulses();
      playing = false;
      paintControls();
      if (byUser) {
        api.readout(SENT.stop || "Sustabdyta.");
        api.note("Dabar keisk tempą ir paleisk dar kartą.");
        speak("stop");
      }
    }

    /* Užbaigus visą melodiją: pažanga žymima tik išgirdus VISUS tris tempus
       (LL-29 — ne po pirmo bandymo). Žyma atsiranda TIK dabar, nes tik dabar
       vaikas tikrai išgirdo šį tempą (LL-244). */
    function finish() {
      clearTimers();
      clearPulses();
      playing = false;
      heard.add(tempo().id);
      paintPurpose();
      paintControls();
      const fit = current();
      if (heard.size >= TEMPOS.length) {
        if (!reported) {
          reported = true;
          api.progress({ correct: true });
          api.readout(SENT.done || "Ta pati melodija trimis tempais.");
          api.note("Melodija buvo ta pati. Keitėsi tik tempas.");
          speak("done");
          return;
        }
      }
      api.readout(SENT[tempo().id] || (fit ? `${tempo().label}. ${fit.label}.` : tempo().label));
      api.note(heard.size >= TEMPOS.length
        ? (SENT.heard || "Visi trys tempai išgirsti.")
        : (SENT.again || "Palygink su kitais tempais."));
      speak(tempo().id);
    }

    function play() {
      if (playing) {
        stopSound(true);
        return;
      }
      if (!unlocked) {
        api.note(SENT.guess || "Pirma pasakyk spėjimą, tada keisk tempą.");
        speak("guess");
        guessBtn.focus();
        return;
      }
      const c = ensureCtx();
      const useSound = !!c && soundEnabled();
      if (c && c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});
      if (c && reduce && typeof c.resume === "function") c.resume().catch(() => {});

      clearTimers();
      clearPulses();
      playing = true;
      paintControls();

      const ms = tempo().note_ms;
      const peak = volume().gain;
      const base = useSound ? c.currentTime + 0.12 : 0;

      NOTES.forEach((hz, i) => {
        const at = i * ms;
        after(at, () => {
          light(i, true);
          if (!reduce) {
            markEls[i].style.background = "var(--sun)";
            markEls[i].style.borderColor = "var(--accent-press)";
          }
        });
        after(at + ms * 0.7, () => {
          light(i, false);
          markEls[i].style.background = "transparent";
          markEls[i].style.borderColor = "var(--ink-soft)";
        });
        if (useSound) tone(base + at / 1000, hz, (ms * 0.86) / 1000, peak);
      });

      after(NOTES.length * ms + 260, finish);

      const fit = current();
      api.readout(SENT[tempo().id] || (fit ? `${tempo().label}.` : tempo().label));
      api.note(SENT.play || "Klausyk melodijos ir pulso.");
      speak(tempo().id);

      if (!useSound) {
        api.note(c ? (SENT.nosound || "") : (SENT.nosupport || ""));
      }
    }

    controls.innerHTML = `
      <button class="btn" type="button" id="lt-guess" style="min-width:min(6.5rem,100%)">Sakau</button>
      ${TEMPOS.map((t) => `
        <button class="btn secondary" type="button" data-tempo="${t.id}" aria-disabled="true"
          aria-pressed="false" aria-label="${t.aria}" style="min-width:min(6.5rem,100%)">${t.label}</button>`).join("")}
      ${VOLUMES.map((v) => `
        <button class="btn secondary" type="button" data-vol="${v.id}" aria-disabled="true"
          aria-pressed="false" aria-label="Garsumas: ${v.label}" style="min-width:min(5.5rem,100%)">${v.label}</button>`).join("")}
      <button class="btn" type="button" id="lt-play" aria-label="Paleisk melodiją šiuo tempu"
        style="min-width:min(7rem,100%)">Paleisk</button>`;

    const guessBtn = controls.querySelector("#lt-guess");
    const playBtn = controls.querySelector("#lt-play");
    const tempoButtons = [...controls.querySelectorAll("[data-tempo]")];
    const volButtons = [...controls.querySelectorAll("[data-vol]")];

    function unlock() {
      unlocked = true;
      /* `hidden` savybės čia nepakanka: `.btn` turi autorinę `display`, kuri
         laimi prieš naršyklės `[hidden]` (LL-32 šeima). */
      guessBtn.hidden = true;
      guessBtn.style.display = "none";
      tempoButtons.forEach((b) => b.removeAttribute("aria-disabled"));
      volButtons.forEach((b) => b.removeAttribute("aria-disabled"));
      api.readout(SENT.start || "Melodija ta pati. Keisk tempą ir klausyk.");
      api.note("Rinkis tempą ir spausk „Paleisk“.");
      speak("start");
      tempoButtons[ti].focus();
    }

    function setVolume(id) {
      vi = Math.max(0, VOLUMES.findIndex((v) => v.id === id));
      paintControls();
      const fit = current();
      const revealed = !!fit && heard.has(tempo().id);
      api.note(SENT.volume || "Garsumas kitas, o paskirtis ta pati.");
      /* Atsakymą į „ar paskirtis pasikeitė“ modelis pasako tik tada, kai
         vaikas šį tempą jau girdėjo — kitaip ekranas tą patį atsakymą
         išduotų ir tempui, kurio dar niekas nepaleido (LL-244). */
      api.readout(revealed
        ? `Garsumas — ${volume().label.toLowerCase()}. Melodija tinka ${fit.label.toLowerCase()}.`
        : `Garsumas — ${volume().label.toLowerCase()}.`);
      api.speak(volume().label, { rate: 0.9 });
    }

    function setTempo(id, viaUser) {
      const next = TEMPOS.findIndex((t) => t.id === id);
      if (next < 0) return;
      if (playing) {
        /* LL-04: užraktas turi paaiškinti, o ne tyliai neveikti. */
        api.note(SENT.locked || "Pirma sustabdyk, tada keisk tempą.");
        playBtn.focus();
        return;
      }
      ti = next;
      const fit = current();
      const revealed = !!fit && heard.has(tempo().id);
      paintControls();
      paintPurpose();
      api.readout(revealed
        ? `${tempo().label}. Melodija tinka ${fit.label.toLowerCase()}.`
        : `${tempo().label}. Paleisk ir paklausyk.`);
      api.note(tempo().label);
      if (viaUser) api.speak(tempo().label, { rate: 0.9 });
    }

    tempoButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!unlocked) {
          api.note(SENT.guess || "Pirma pasakyk spėjimą, tada keisk tempą.");
          speak("guess");
          guessBtn.focus();
          return;
        }
        setTempo(btn.dataset.tempo, true);
      });
    });

    volButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!unlocked) {
          api.note(SENT.guess || "Pirma pasakyk spėjimą, tada keisk tempą.");
          speak("guess");
          guessBtn.focus();
          return;
        }
        if (playing) {
          api.note(SENT.locked || "Pirma sustabdyk, tada keisk garsumą.");
          playBtn.focus();
          return;
        }
        if (btn.dataset.vol !== volume().id) setVolume(btn.dataset.vol);
      });
    });

    guessBtn.addEventListener("click", unlock);
    playBtn.addEventListener("click", play);

    paintControls();
    paintPurpose();
    api.readout(SENT.ask || "Kas pasikeis, kai melodija skambės greičiau?");
    api.note("Pirma pasakyk savo spėjimą, tada rinkis tempą.");

    return () => {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      if (ctx && typeof ctx.close === "function") { try { ctx.close(); } catch { /* jau uždarytas */ } }
      ctx = null;
    };
  },
};

/* ---------- tas pats daiktas, trys veiksmai ---------- */

/**
 * Modelis: EKRANE YRA VIENAS DAIKTAS (liniuotė) ir trys veiksmai — mušti,
 * braukti, pūsti. Daiktas nejuda ir nekeičiamas: keičiasi tik tai, KĄ su juo
 * darai, o garsas vis kitas. Todėl griūna nuostata „garsą lemia daiktas,
 * todėl tas pats daiktas visada skamba taip pat“ (klaidinga nuostata iš
 * `agents/proposals/2026-11-29-ideator-garso-isgavimas.json`; programa
 * `sources/pradinio-bp-rekomendacijos-2024.txt:13796–13800`).
 *
 * Kodėl vienas daiktas, o ne trys: jei kartu keistųsi ir daiktas, ir
 * veiksmas, vaikas negalėtų pasakyti, kas padarė skirtumą (LL „du
 * kintamieji viename modelyje“). Todėl daiktas fiksuotas, kaip
 * `01-garso-aukstis` fiksavo garsumą.
 *
 * Kodėl scena, o ne schema: čia vaikas turi atpažinti daiktą (liniuotę) ir
 * pamatyti, KUR jis liečiamas, todėl piešiama `art.js` dalimis
 * (`art.plank` — medinė lenta su rievėmis, `art.stroke` — brūkšneliai ir
 * veiksmo žymė), o ne savo stačiakampiais (LL-13). Veiksmo žymė keičiasi,
 * pati liniuotė — ne.
 *
 * Kodėl be tembro termino: modelyje kintamasis yra VEIKSMAS, o ne garso
 * savybė. Pavadinimai „trumpas stuktelėjimas“, „ilgas šnypštimas“,
 * „tylus ūžimas“ aprašo, ką vaikas girdi, ir nevartoja vyresnės klasės
 * sąvokos (LL-23, `guidelines/klausimai.md` — garso savybių skaičius).
 *
 * Kodėl pėdsakas rodomas ir žodžiu: garso įrašas sintetinamas
 * `AudioContext`, bet kiekvienas veiksmas turi ir savo žymę scenoje bei
 * eilutę sąraše, todėl modelis veikia ir išjungus garsą (T5.5).
 */

const DEFAULT_GI_ACTIONS = [
  { id: "musti", label: "Mušti", glyph: "✊", aria: "Mušk liniuotę" },
  { id: "braukti", label: "Braukti", glyph: "↔", aria: "Brauk pirštu per liniuotę" },
  { id: "pusti", label: "Pūsti", glyph: "💨", aria: "Pūsk į liniuotės kraštą" },
];

const garsoIsgavimas = {
  mount({ stage, controls, api, config }) {
    const ACTIONS = Array.isArray(config.actions) && config.actions.length >= 2
      ? config.actions.slice(0, 4)
      : DEFAULT_GI_ACTIONS;
    const SENT = config.sentences || {};
    const OBJECT = typeof config.object === "string" ? config.object.trim() : "";
    /* Proza — tik iš `config.sentences`, nieko kietai kode (LL-42). */
    const line = (key) => (typeof SENT[key] === "string" ? SENT[key].trim() : "");

    let guess = "";          // "same" | "other"
    let unlocked = false;
    let reported = false;
    let ctx = null;
    let noise = null;
    const live = new Set();
    const heard = new Set();
    /* `audible` — veiksmai, kurių garsas TIKRAI nuskambėjo. Atskiras nuo
       `heard`, nes sąrašas pildomas ir tada, kai garsas išjungtas (tada
       modelis parodo, kas būtų girdima, ir tai pasako žodžiu). Baigiamoji
       išvada remiasi būtent `audible`, ne `heard`. */
    const audible = new Set();

    /* Scena. Liniuotė statoma `art.plank` (medinė lenta su rievėmis),
       brūkšneliai ir veiksmo žymė — `art.stroke`. Pati liniuotė nekinta:
       keičiasi tik žymė virš jos, todėl vaikas mato, kad daiktas tas pats.
       Koordinatės: `plank` x,y yra apatinis kairys kampas, tad lenta
       užima y 94–120, o brūkšneliai rašomi ant jos viršaus. */
    function scene(actionId) {
      let ticks = "";
      for (let i = 0; i < 13; i += 1) {
        const x = 40 + i * 19;
        ticks += `M${x} 99 V${i % 2 ? 105 : 111} `;
      }
      let mark = "";
      if (actionId === "musti") {
        /* Smūgio žvaigždė PRILIEČIA liniuotę (lentos viršus y = 94): vaikas
           mato, KUR daiktas liečiamas, o ne tik kad kažkas įvyko. Aštuoni
           spinduliai — smūgio ženklas, ne saulė, nes jis stovi virš lentos. */
        const cx = 176;
        const cy = 74;
        const rays = Array.from({ length: 8 }, (_, i) => {
          const a = (i * 45 * Math.PI) / 180;
          const r1 = 9;
          const r2 = i === 2 ? 20 : 17;  /* trečias spindulys (žemyn) ilgesnis — jis liečia lentą */
          return `M${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}`
            + ` L${(cx + Math.cos(a) * r2).toFixed(1)} ${(cy + Math.sin(a) * r2).toFixed(1)}`;
        }).join(" ");
        mark = art.stroke(rays, 4.5, "#c8503f");
      } else if (actionId === "braukti") {
        /* Braukimo kryptis: punktyrinė linija EINA PER PAČIĄ liniuotę
           (y 104 yra ant lentos, kuri užima 94–120), o rodyklė rodo, kuria
           kryptimi slenka pirštas. Daiktas nejuda — juda pirštas. */
        mark = art.stroke("M46 104 H262", 5, "#2f5d8a", { dash: "15 10" })
          + art.stroke("M248 92 L266 104 L248 116", 5, "#2f5d8a");
      } else if (actionId === "pusti") {
        /* Oro srovė: trys bangelės, kurios SUSTOJA prie liniuotės kairiojo
           galo (lenta prasideda x = 30). Jos rodo kryptį, o ne daikto
           judėjimą — oras eina į daiktą, daiktas lieka vietoje. */
        mark = art.stroke("M2 100 C10 96 18 104 26 100", 4, "#2f8a6b")
          + art.stroke("M2 108 C10 104 18 112 26 108", 4, "#2f8a6b", { opacity: 0.75 })
          + art.stroke("M2 116 C10 112 18 120 26 116", 4, "#2f8a6b", { opacity: 0.55 });
      }
      /* Be `max-height`: su juo SVG buvo centruojamas su juostomis šonuose
         (`preserveAspectRatio`), todėl scena atrodė mažesnė, negu jai skirta
         vieta. Plotis 100 %, aukštis iš viewBox santykio. */
      return `<svg viewBox="0 0 320 132" role="presentation" focusable="false"
        style="display:block;width:100%;height:auto">
        ${art.plank(30, 120, 260, 26)}
        ${art.stroke(ticks, 2.2, "#8a6239", { opacity: 0.72 })}
        ${mark}
      </svg>`;
    }

    stage.innerHTML = `
      <div style="display:grid;gap:.5rem;width:100%;max-width:32rem;margin:0 auto;min-width:0">
        <p id="gi-what" style="margin:0;font-size:16px;font-weight:800;text-align:center;line-height:1.25"></p>
        <div id="gi-scene" role="img" aria-label="" style="min-width:0"></div>
        <ul id="gi-heard" style="display:grid;gap:.25rem;margin:0;padding:0;list-style:none;min-width:0"></ul>
      </div>`;

    const whatEl = stage.querySelector("#gi-what");
    const sceneEl = stage.querySelector("#gi-scene");
    const listEl = stage.querySelector("#gi-heard");

    whatEl.textContent = OBJECT;

    /* Sąrašo eilutės kuriamos VIENĄ kartą ir tik papildomos tekstu: perrinkus
       sąrašą kiekvieno veiksmo metu, ekrano skaitytuvas paskelbtų viską iš
       naujo (LL-14 šeima — gyvas tekstas, keičiamas kiekvieną kartą). */
    const rows = new Map();
    ACTIONS.forEach((a) => {
      const li = document.createElement("li");
      li.style.cssText = "display:grid;grid-template-columns:auto minmax(0,1fr);gap:.4rem;"
        + "font-size:16px;line-height:1.3;min-width:0";
      const name = document.createElement("span");
      name.style.fontWeight = "800";
      name.textContent = `${a.label}:`;
      const desc = document.createElement("span");
      desc.style.cssText = "color:var(--ink-soft);min-width:0";
      desc.textContent = "—";
      li.appendChild(name);
      li.appendChild(desc);
      listEl.appendChild(li);
      rows.set(a.id, desc);
    });

    controls.innerHTML = `
      <div role="group" id="gi-guess" aria-label="Tavo spėjimas"
           style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;width:100%">
        <button type="button" class="btn secondary" data-g="same" aria-pressed="false"
                style="min-height:52px;min-width:0;flex:1 1 8rem;padding:.35rem .5rem;line-height:1.15">Skambės taip pat</button>
        <button type="button" class="btn secondary" data-g="other" aria-pressed="false"
                style="min-height:52px;min-width:0;flex:1 1 8rem;padding:.35rem .5rem;line-height:1.15">Skambės kitaip</button>
      </div>
      <div id="gi-actions" style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;width:100%"></div>
      <button type="button" class="btn ghost" id="gi-reset" style="min-height:48px;min-width:0">Iš naujo</button>`;

    const guessGroup = controls.querySelector("#gi-guess");
    const guessBtns = [...guessGroup.querySelectorAll("[data-g]")];
    const actionWrap = controls.querySelector("#gi-actions");
    const resetBtn = controls.querySelector("#gi-reset");

    /* Veiksmo mygtukai statomi iš `config.actions`, tad naujas veiksmas
       pridedamas turinyje, ne kode. Kol vaikas nepasakė spėjimo, jie
       `aria-disabled` — bet PASPAUDUS paaiškinama, o ne tylima (LL-04). */
    const actionBtns = ACTIONS.map((a) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn";
      btn.dataset.a = a.id;
      btn.setAttribute("aria-disabled", "true");
      btn.setAttribute("aria-label", a.aria);
      btn.style.cssText = "min-height:52px;min-width:0;flex:1 1 7rem;padding:.35rem .5rem;line-height:1.15";
      btn.innerHTML = `<span aria-hidden="true">${a.glyph}</span><span>${a.label}</span>`;
      btn.addEventListener("click", () => act(a.id));
      actionWrap.appendChild(btn);
      return btn;
    });

    const speak = (key) => {
      const t = line(key);
      if (t) api.speak(t);
    };

    function paintScene(actionId) {
      const a = ACTIONS.find((x) => x.id === actionId) || null;
      sceneEl.innerHTML = scene(a ? a.id : "");
      sceneEl.setAttribute("aria-label", a ? `${OBJECT}. ${a.aria}.` : OBJECT);
    }

    function ensureCtx() {
      if (ctx) return ctx;
      if (!AC) return null;
      try { ctx = new AC(); } catch { ctx = null; }
      return ctx;
    }

    /* Triukšmo buferis kuriamas vieną kartą: be jo kiekvienas veiksmas
       generuotų milijoną atsitiktinių skaičių vėl, o telefonas strigtų. */
    function noiseBuf(c) {
      if (noise && noise.sampleRate === c.sampleRate) return noise;
      const len = Math.floor(c.sampleRate * 1);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      noise = buf;
      return buf;
    }

    function track(node) {
      live.add(node);
      node.onended = () => {
        live.delete(node);
        try { node.disconnect(); } catch { /* jau atjungta */ }
      };
    }

    /* Trys skirtingi garsai iš TO PATIES daikto. Skirtumas girdimas, ne
       parašytas: mušti — trumpas smūgis su skambesiu, braukti — ilgas
       šnypštimas, pūsti — tylus orinis ūžimas. */
    function blast(id) {
      /* Garsumas tikrinamas PIRMIAU, nei kuriamas `AudioContext`: išjungus
         garsą kontekstas negali likti „pakibęs“ kaip nebaigtas kūrinys. */
      if (!soundEnabled()) return false;
      const c = ensureCtx();
      if (!c) return false;
      if (c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});
      const t0 = c.currentTime + 0.03;
      try {
        if (id === "musti") {
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(760, t0);
          osc.frequency.exponentialRampToValueAtTime(520, t0 + 0.18);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
          osc.connect(g);
          g.connect(c.destination);
          osc.start(t0);
          osc.stop(t0 + 0.26);
          track(osc);

          const src = c.createBufferSource();
          src.buffer = noiseBuf(c);
          const bp = c.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 2600;
          bp.Q.value = 1.2;
          const g2 = c.createGain();
          g2.gain.setValueAtTime(0.0001, t0);
          g2.gain.exponentialRampToValueAtTime(0.28, t0 + 0.004);
          g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
          src.connect(bp);
          bp.connect(g2);
          g2.connect(c.destination);
          src.start(t0, 0, 0.09);
          track(src);
        } else if (id === "braukti") {
          const src = c.createBufferSource();
          src.buffer = noiseBuf(c);
          const bp = c.createBiquadFilter();
          bp.type = "bandpass";
          bp.Q.value = 2.6;
          bp.frequency.setValueAtTime(900, t0);
          bp.frequency.linearRampToValueAtTime(1700, t0 + 0.3);
          bp.frequency.linearRampToValueAtTime(1000, t0 + 0.62);
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.05);
          g.gain.setValueAtTime(0.16, t0 + 0.55);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.68);
          src.connect(bp);
          bp.connect(g);
          g.connect(c.destination);
          src.start(t0, 0, 0.7);
          track(src);
        } else {
          const src = c.createBufferSource();
          src.buffer = noiseBuf(c);
          const lp = c.createBiquadFilter();
          lp.type = "lowpass";
          lp.Q.value = 5.5;
          lp.frequency.setValueAtTime(520, t0);
          lp.frequency.linearRampToValueAtTime(760, t0 + 0.35);
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(0.13, t0 + 0.18);
          g.gain.setValueAtTime(0.11, t0 + 0.72);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);
          src.connect(lp);
          lp.connect(g);
          g.connect(c.destination);
          src.start(t0, 0, 1);
          track(src);
        }
      } catch {
        return false;
      }
      return true;
    }

    function finish() {
      /* Sąžiningumas (LL-265): išvada „Išgirdai tris skirtingus garsus“ sakoma
         tik tada, kai visi trys garsai TIKRAI nuskambėjo. `heard` skaičiuoja
         paspaudimus, `audible` — girdėtus garsus; jei garsas išjungtas, sąrašas
         pilnas, o patirties nebuvo. Tada modelis sako, kad garsas išjungtas
         (arba prašo pakartoti, jei dalis nuskambėjo), ir pažangos nežymi:
         tikslo nebuvo pasiekta. */
      if (heard.size < ACTIONS.length) return;
      if (audible.size < ACTIONS.length) {
        api.readout(line(audible.size ? "again" : "nosound"));
        api.note(line("again"));
        speak(audible.size ? "again" : "nosound");
        return;
      }
      api.readout(line("done"));
      api.note(guess === "same" ? line("compareSame") : line("compareOther"));
      speak("done");
      /* Pažanga žymima tik tada, kai VISI veiksmai išbandyti su tuo pačiu
         daiktu — ne po pirmo paspaudimo (LL-29). */
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function act(id) {
      const a = ACTIONS.find((x) => x.id === id);
      if (!a) return;
      if (!unlocked) {
        api.note(line("locked"));
        speak("locked");
        guessBtns[0].focus();
        return;
      }
      paintScene(id);
      const played = blast(id);
      if (played) audible.add(id);
      heard.add(id);
      rows.get(id).textContent = line(id) || "—";
      api.readout(`${a.label}. ${line(id)}`.trim());
      api.speak(a.label);
      if (!played) {
        api.note(AC ? line("nosound") : line("nosupport"));
      } else if (heard.size < ACTIONS.length) {
        api.note(line("again"));
      }
      if (heard.size >= ACTIONS.length) finish();
    }

    function reset() {
      heard.clear();
      audible.clear();
      reported = false;
      guess = "";
      unlocked = false;
      rows.forEach((desc) => { desc.textContent = "—"; });
      actionBtns.forEach((b) => b.setAttribute("aria-disabled", "true"));
      guessBtns.forEach((b) => b.setAttribute("aria-pressed", "false"));
      paintScene("");
      api.readout(line("ask"));
      api.note(line("start"));
      speak("ask");
    }

    guessBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        guess = btn.dataset.g;
        unlocked = true;
        guessBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        actionBtns.forEach((b) => b.removeAttribute("aria-disabled"));
        api.readout(guess === "same" ? line("guessSame") : line("guessOther"));
        api.note(line("start"));
        speak(guess === "same" ? "guessSame" : "guessOther");
        actionBtns[0].focus();
      });
    });

    resetBtn.addEventListener("click", reset);

    guessGroup.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const i = guessBtns.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      guessBtns[(i + (e.key === "ArrowRight" ? 1 : -1) + guessBtns.length) % guessBtns.length].focus();
    });

    paintScene("");
    api.readout(line("ask"));
    api.note(line("start"));
    speak("ask");

    return () => {
      live.forEach((node) => { try { node.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      if (ctx && typeof ctx.close === "function") { try { ctx.close(); } catch { /* jau uždarytas */ } }
      ctx = null;
      noise = null;
    };
  },
};

/* ---------- muzikinis pokalbis: frazė-klausimas ir frazė-atsakymas ---------- */
/*
 * Kodėl būtent šis modelis. Programa 1–2 klasei improvizavimą aprašo kaip
 * „muzikinį pokalbį“: į mokytojo muzikinę frazę-klausimą mokinys pateikia
 * frazę-atsakymą, o pradedama nuo mėgdžiojimo pratimų
 * (sources/pradinio-bp-rekomendacijos-2024.txt:13807–13815). Platformoje
 * dviejų PAKAITOMIS kalbančių balsų nebuvo: `02-ritmas-ir-pulsas` keičia
 * korteles ant fiksuoto pulso, o `04-dermes-garsai` perstato gaidas viename
 * balse.
 *
 * Kintamasis modelis turi VIENĄ — atsakymo frazę keturių dūžių aikštėje.
 * Klausimas nejuda, todėl vaikas girdi, kad skirtumą padarė jis, o ne
 * mokytojas. Atsakymas pradeda kaip klausimo kopija (programos
 * „mėgdžiojimas“), tad pirmas pokalbis būna aidas — ir tai NĖRA klaida
 * (LL-18): aidas yra pirmas žingsnis, o modulis moko skirti aidą nuo
 * atsakymo, o ne uždraudžia kartoti. Pažanga žymima tik išgirdus ABU
 * (LL-29) — vienas pokalbis dar ne ciklas.
 *
 * Be garso modelis lieka prasmingas: dūžiai šviečia iš eilės, o frazės
 * parašytos gaidų vardais, tad skirtumą galima pamatyti, ne tik išgirsti.
 */
const MP_BEATS = 4;              // klausimas ir atsakymas — po keturis dūžius
const MP_BEAT_MS = 520;          // vienas dūžys ≈ 115 dūžių per minutę
const MP_BEAT_S = MP_BEAT_MS / 1000;
const MP_GAP_MS = 260;           // kvėptelėjimas tarp klausimo ir atsakymo
const MP_SILENCE = "tyla";
const MP_DEFAULT_NOTES = [
  { id: "sol", label: "Sol", hz: 392 },
  { id: "mi", label: "Mi", hz: 329.63 },
];

const muzikinisPokalbis = {
  mount({ stage, controls, api, config }) {
    const NOTES = Array.isArray(config.notes) && config.notes.length >= 2 ? config.notes : MP_DEFAULT_NOTES;
    const BY_ID = new Map(NOTES.map((n) => [n.id, n]));
    const IDS = NOTES.map((n) => n.id);
    const CYCLE = [...IDS, MP_SILENCE];
    const SENT = config.sentences || {};

    /* Klausimas imamas iš config; jei jis trumpesnis ar ilgesnis, dūžių
       skaičius lieka keturi — aikštė yra modelio dalis, ne turinio smulkmena. */
    const declared = (Array.isArray(config.question) ? config.question : [])
      .slice(0, MP_BEATS)
      .map((id) => (BY_ID.has(id) ? id : MP_SILENCE));
    const Q = declared.length === MP_BEATS
      ? declared
      : Array.from({ length: MP_BEATS }, (_, i) => IDS[i % IDS.length]);
    /* Atsakymas pradeda kaip klausimo kopija — taip vaikas pirmą kartą
       išgirsta mėgdžiojimą, kaip ir programa siūlo. */
    const A = Q.slice();

    let playing = false;
    let heardEcho = false;
    let heardAnswer = false;
    let reported = false;
    let timers = [];
    let ctx = null;
    const live = new Set();

    const lo = Math.min(...NOTES.map((n) => n.hz));
    const hi = Math.max(...NOTES.map((n) => n.hz));
    const barH = (id) => 0.75 + ((BY_ID.get(id).hz - lo) / Math.max(1, hi - lo)) * 0.75;

    stage.innerHTML = `
      <div style="display:grid;gap:.5rem;width:100%;max-width:26rem;min-width:0">
        <div id="mp-ruler" aria-hidden="true"
          style="display:grid;grid-template-columns:repeat(${MP_BEATS},minmax(0,1fr));gap:.4rem;padding:0 .2rem"></div>
        <div style="display:grid;gap:.25rem;min-width:0">
          <p class="mp-title" style="margin:0;font-size:.9rem;font-weight:800;color:var(--ink-soft)">Klausimas — mokytojas</p>
          <div id="mp-q" role="group" aria-label="Klausimo frazė: keturi dūžiai"
            style="display:grid;grid-template-columns:repeat(${MP_BEATS},minmax(0,1fr));gap:.4rem;min-width:0"></div>
        </div>
        <div style="display:grid;gap:.25rem;min-width:0">
          <p class="mp-title" style="margin:0;font-size:.9rem;font-weight:800;color:var(--ink-soft)">Atsakymas — tu</p>
          <div id="mp-a" role="group" aria-label="Tavo atsakymo frazė: keturi dūžiai"
            style="display:grid;grid-template-columns:repeat(${MP_BEATS},minmax(0,1fr));gap:.4rem;min-width:0"></div>
        </div>
      </div>`;

    const ruler = stage.querySelector("#mp-ruler");
    const qLane = stage.querySelector("#mp-q");
    const aLane = stage.querySelector("#mp-a");

    for (let i = 0; i < MP_BEATS; i += 1) {
      const num = document.createElement("span");
      num.textContent = String(i + 1);
      num.style.cssText = "text-align:center;font-size:.9rem;font-weight:800;color:var(--ink-soft)";
      ruler.appendChild(num);
    }
    ruler.setAttribute("aria-hidden", "true");

    /* Dūžio turinys: gaidos vardas + stulpelis, kurio aukštis atskiria Sol nuo
       Mi. Spalva niekada nėra vienintelė nešėja (T5.5) — yra ir vardas, ir
       aukštis. Tyla žymima brūkšniuotu lankeliu, ne tuščia vieta: tuščia
       vieta atrodytų kaip nerodytas dūžys, o ne kaip sąmoninga tyla. */
    function face(id) {
      if (id === MP_SILENCE) {
        return '<span aria-hidden="true" style="display:block;width:1.1rem;height:.35rem;'
          + 'border:2px dashed var(--ink-soft);border-radius:999px"></span>'
          + '<span class="mp-name" style="font-size:.95rem;font-weight:800;color:var(--ink-soft)">Tyla</span>';
      }
      const note = BY_ID.get(id);
      return `<span aria-hidden="true" style="display:block;width:.6rem;height:${barH(id).toFixed(2)}rem;`
        + `border-radius:999px;background:var(--ink)"></span>`
        + `<span class="mp-name" style="font-size:.95rem;font-weight:800;color:var(--ink)">${note.label}</span>`;
    }

    const CELL_CSS = "display:flex;flex-direction:column;align-items:center;justify-content:flex-end;"
      + "gap:.25rem;min-height:56px;min-width:0;padding:.35rem .2rem;border:2px solid var(--line);"
      + "border-radius:12px;background:var(--paper);color:var(--ink);font:inherit";

    const qCells = [];
    Q.forEach((id, i) => {
      const cell = document.createElement("div");
      cell.dataset.q = String(i);
      cell.style.cssText = CELL_CSS;
      cell.innerHTML = face(id);
      cell.setAttribute("aria-hidden", "true");
      qLane.appendChild(cell);
      qCells.push(cell);
    });

    const aCells = [];
    A.forEach((id, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.a = String(i);
      btn.style.cssText = `${CELL_CSS};cursor:pointer`;
      btn.addEventListener("click", () => cycle(i));
      aLane.appendChild(btn);
      aCells.push(btn);
    });

    controls.innerHTML = `
      <button class="btn" type="button" id="mp-play" aria-label="Paleisk pokalbį: klausimas, tada atsakymas"
        style="min-width:min(9rem,100%)">Pokalbis</button>
      <button class="btn secondary" type="button" id="mp-ask" aria-label="Pakartok tik klausimą"
        style="min-width:min(7.5rem,100%)">Klausimas</button>
      <button class="btn secondary" type="button" id="mp-together" aria-pressed="false"
        aria-label="Grok abi frazes vienu metu" style="min-width:min(8rem,100%)">Abu drauge</button>
      <button class="btn secondary" type="button" id="mp-reset" aria-label="Grąžink atsakymą į klausimo kopiją"
        style="min-width:min(6.5rem,100%)">Iš naujo</button>`;

    const playBtn = controls.querySelector("#mp-play");
    const askBtn = controls.querySelector("#mp-ask");
    const togetherBtn = controls.querySelector("#mp-together");
    const resetBtn = controls.querySelector("#mp-reset");

    function after(ms, fn) {
      timers.push(setTimeout(fn, ms));
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    function ensureCtx() {
      if (ctx) return ctx;
      if (!AC) return null;
      try { ctx = new AC(); } catch { ctx = null; }
      return ctx;
    }

    function speak(key) {
      const text = SENT[key];
      if (text) api.speak(text, { rate: 0.95 });
    }

    function paintCell(btn, id, i) {
      btn.innerHTML = face(id);
      const label = id === MP_SILENCE ? "tyla" : BY_ID.get(id).label;
      btn.setAttribute(
        "aria-label",
        `${i + 1} dūžys: ${label}. Spausk, kad keistum į kitą.`,
      );
    }

    function paintAnswer() {
      aCells.forEach((btn, i) => paintCell(btn, A[i], i));
    }

    function highlight(lane, i, on) {
      const cell = lane === "q" ? qCells[i] : aCells[i];
      if (!cell) return;
      cell.style.borderColor = on ? "var(--accent-press)" : "var(--line)";
      cell.style.background = on ? "var(--paper-2)" : "var(--paper)";
      cell.style.boxShadow = on ? "inset 0 0 0 3px var(--accent-press)" : "none";
    }

    function clearHighlights() {
      for (let i = 0; i < MP_BEATS; i += 1) {
        highlight("q", i, false);
        highlight("a", i, false);
      }
    }

    /* Du balsai skiriasi tembru, ne aukščiu: gaidos lieka tos pačios, todėl
       vaikas girdi, kad atsakymo frazė — ta pati dūdelė kita ranka, o ne
       kitas instrumentas su kitomis gaidomis. */
    function tone(when, freq, wave, peak, dur) {
      const c = ctx;
      if (!c) return;
      let osc = null;
      let gain = null;
      try {
        osc = c.createOscillator();
        gain = c.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, when);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(peak, when + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(when);
        osc.stop(when + dur + 0.03);
      } catch {
        return;
      }
      live.add(osc);
      osc.onended = () => {
        live.delete(osc);
        try { osc.disconnect(); gain.disconnect(); } catch { /* jau atjungta */ }
      };
    }

    function stop(byUser) {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      clearHighlights();
      playing = false;
      paintPlay();
      if (byUser) {
        api.readout(SENT.stop || "Sustabdyta.");
        api.note("Gali keisti atsakymą ir paleisti dar kartą.");
      }
    }

    function paintPlay() {
      playBtn.textContent = playing ? "Sustabdyk" : "Pokalbis";
      playBtn.setAttribute(
        "aria-label",
        playing ? "Sustabdyk pokalbį" : "Paleisk pokalbį: klausimas, tada atsakymas",
      );
    }

    function same() {
      return A.every((id, i) => id === Q[i]);
    }

    function allSilent() {
      return A.every((id) => id === MP_SILENCE);
    }

    /**
     * Baigtis skiria tris atvejus, o ne du (LL-141): tyla, aidas ir savas
     * atsakymas. Aidas nėra klaida — tai pirmas programos žingsnis, todėl
     * tekstas sako, kas įvyko, ir ką daryti toliau, o ne „neteisingai“.
     */
    function finish() {
      clearTimers();
      clearHighlights();
      playing = false;
      paintPlay();

      if (allSilent()) {
        api.readout(SENT.silence || "Tyla: atsakymo nebuvo.");
        api.note(SENT.silenceNote || "Klausimas liko be atsakymo. Pakeisk bent vieną dūžį į gaidą.");
        speak("silence");
        return;
      }
      if (same()) {
        heardEcho = true;
        api.readout(SENT.echo || "Aidas: tavo frazė tokia pati kaip klausimas.");
        api.note(SENT.echoNote || "Taip pokalbis prasideda. Pakeisk vieną gaidą ir atsakysi savo fraze.");
        speak("echo");
        return;
      }
      heardAnswer = true;
      api.readout(SENT.answer || "Atsakymas: tavo frazė kita, o dūžiai tie patys keturi.");
      api.note(SENT.answerNote || "Klausimas ir atsakymas telpa į tuos pačius keturis dūžius.");
      speak("answer");
      checkProgress();
    }

    function checkProgress() {
      if (reported || !heardEcho || !heardAnswer) return;
      reported = true;
      api.progress({ correct: true });
      /* Baigiamoji žinutė nepraranda to, ką vaikas ką tik išgirdo: ji sako ir
         baigtį (kad būtų abu), ir pamoką (kad dūžiai liko keturi). Anksčiau
         `api.note(done)` pakeisdavo atsakymo paaiškinimą, todėl vaikas netekdavo
         būtent to sakinio, dėl kurio modulis parašytas (LL-140 šeima). */
      api.readout(SENT.done || "Atsakymas įvyko: dūžiai tie patys, frazė tavo.");
      api.note(SENT.doneNote || "Išgirdai abu: aidą ir savo atsakymą. Dūžiai liko keturi.");
      speak("doneNote");
    }

    /** Groja klausimą, o po jo — atsakymą. Grąžina `true`, jei garsas tikrai ėjo. */
    function play() {
      /* Mygtukas grojimo metu vadinasi „Sustabdyk“, todėl jis PRIVALO
         sustabdyti, o ne paleisti iš naujo (LL-17: būsena ir veiksmas turi
         reikšti tą patį). Anksčiau `stop()` eidavo visada ir grojimas
         prasidėdavo iš naujo — vaikas spausdavo „Sustabdyk“ ir girdėdavo
         klausimą nuo pradžių. */
      if (playing) {
        stop(true);
        return true;
      }
      stop(false);
      const c = ensureCtx();
      const useSound = !!c && soundEnabled();
      if (c && c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});
      playing = true;
      paintPlay();

      const baseMs = 120;
      const baseAudio = useSound ? c.currentTime + baseMs / 1000 : 0;

      for (let i = 0; i < MP_BEATS; i += 1) {
        const at = baseMs + i * MP_BEAT_MS;
        after(at, () => highlight("q", i, true));
        after(at + MP_BEAT_MS * 0.6, () => highlight("q", i, false));
        if (useSound && Q[i] !== MP_SILENCE) {
          tone(baseAudio + i * MP_BEAT_S, BY_ID.get(Q[i]).hz, "triangle", 0.13, 0.32);
        }
      }
      const aBaseMs = baseMs + MP_BEATS * MP_BEAT_MS + MP_GAP_MS;
      for (let i = 0; i < MP_BEATS; i += 1) {
        const at = aBaseMs + i * MP_BEAT_MS;
        after(at, () => highlight("a", i, true));
        after(at + MP_BEAT_MS * 0.6, () => highlight("a", i, false));
        if (useSound && A[i] !== MP_SILENCE) {
          tone(baseAudio + MP_BEATS * MP_BEAT_S + MP_GAP_MS / 1000 + i * MP_BEAT_S,
            BY_ID.get(A[i]).hz, "sine", 0.18, 0.36);
        }
      }

      after(aBaseMs + MP_BEATS * MP_BEAT_MS + 200, finish);

      api.readout(SENT.ask || "Klausyk klausimo. Tada atsakyk savo fraze.");
      if (!useSound) {
        api.note(c ? (SENT.nosound || "") : (SENT.nosupport || ""));
      } else {
        api.note(SENT.playNote || "Pirma klausimas, paskui tavo atsakymas.");
      }
      speak("ask");
      return useSound;
    }

    /**
     * Klausimas — visada pakartojamas vienu mygtuku, nes vaikui jo reikia
     * norint atsakyti: programa sako pradėti nuo mėgdžiojimo, o mėgdžioti
     * galima tik tai, ką dar kartą išgirdai. Ši eilutė lieka ir todėl, kad
     * `fail`-as be jos neįmanomas: „Abu drauge“ rodo priešingą atvejį, o
     * klausimas — vienintelis kelias jį atskirti.
     */
    function askOnly() {
      stop(false);
      const c = ensureCtx();
      const useSound = !!c && soundEnabled();
      if (c && c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});
      playing = true;
      paintPlay();
      const baseMs = 120;
      const baseAudio = useSound ? c.currentTime + baseMs / 1000 : 0;
      for (let i = 0; i < MP_BEATS; i += 1) {
        const at = baseMs + i * MP_BEAT_MS;
        after(at, () => highlight("q", i, true));
        after(at + MP_BEAT_MS * 0.6, () => highlight("q", i, false));
        if (useSound && Q[i] !== MP_SILENCE) {
          tone(baseAudio + i * MP_BEAT_S, BY_ID.get(Q[i]).hz, "triangle", 0.13, 0.32);
        }
      }
      after(baseMs + MP_BEATS * MP_BEAT_MS + 120, () => {
        clearHighlights();
        playing = false;
        paintPlay();
        api.note(SENT.askNote || "Dabar atsakyk: pakeisk dūžius ir spausk „Pokalbis“.");
      });
      api.readout(SENT.questionLine || "Klausimas: keturi dūžiai.");
      if (!useSound) api.note(c ? (SENT.nosound || "") : (SENT.nosupport || ""));
      speak("questionLine");
    }

    /**
     * „Abu drauge“ — prieštaraujantis pavyzdys tam pačiam keturių dūžių laukui
     * (LL-28: kiekviena `teacher.misconceptions` nuostata turi atitikmenį
     * modelyje). Klausimas ir atsakymas skamba TĄ PAČIĄ akimirką, tad iš dviejų
     * frazių lieka vienas susiliejęs ruožas — būtent tai, ko vaikas negali
     * atskirti, ir būtent dėl to pokalbis grojamas pakaitomis. Paveikslas
     * nepasikeičia nė vienu langeliu: keičiasi TIK laikas, todėl vaikas mato,
     * kad frazės tos pačios, o skirtumas — jų eilėje.
     */
    function together() {
      /* Ta pati taisyklė kaip `play()` (LL-294): kol groja, paspaudimas
         sustabdo, o ne paleidžia iš naujo. Mygtukas turi `aria-pressed`,
         tad antra būsena turi reikšti „išjungta“, ne „vėl nuo pradžios“. */
      if (playing) {
        stop(true);
        togetherBtn.setAttribute("aria-pressed", "false");
        return;
      }
      stop(false);
      const c = ensureCtx();
      const useSound = !!c && soundEnabled();
      if (c && c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});
      playing = true;
      paintPlay();
      togetherBtn.setAttribute("aria-pressed", "true");

      const baseMs = 120;
      const baseAudio = useSound ? c.currentTime + baseMs / 1000 : 0;
      for (let i = 0; i < MP_BEATS; i += 1) {
        const at = baseMs + i * MP_BEAT_MS;
        after(at, () => { highlight("q", i, true); highlight("a", i, true); });
        after(at + MP_BEAT_MS * 0.6, () => { highlight("q", i, false); highlight("a", i, false); });
        if (!useSound) continue;
        if (Q[i] !== MP_SILENCE) tone(baseAudio + i * MP_BEAT_S, BY_ID.get(Q[i]).hz, "triangle", 0.13, 0.32);
        if (A[i] !== MP_SILENCE) tone(baseAudio + i * MP_BEAT_S, BY_ID.get(A[i]).hz, "sine", 0.18, 0.36);
      }

      after(baseMs + MP_BEATS * MP_BEAT_MS + 220, () => {
        clearHighlights();
        playing = false;
        paintPlay();
        togetherBtn.setAttribute("aria-pressed", "false");
        api.readout(SENT.together || "Abu drauge: dvi frazės susiliejo į vieną garsą.");
        api.note(SENT.togetherNote || "Tas pats keturių dūžių laukas, tik abi frazės vienu metu.");
        speak("together");
      });
      api.readout(SENT.togetherStart || "Klausyk abiejų frazių vienu metu.");
      if (!useSound) api.note(c ? (SENT.nosound || "") : (SENT.nosupport || ""));
    }

    function cycle(i) {
      if (playing) {
        /* Užrakinti negalima tyliai (LL-04): sustabdome ir pasakome, kad
           dabar galima keisti. Fokusas lieka ten, kur vaikas jį turėjo. */
        stop(true);
        api.note(SENT.stoppedForEdit || "Sustabdžiau pokalbį. Dabar keisk atsakymą.");
      }
      const next = CYCLE[(CYCLE.indexOf(A[i]) + 1) % CYCLE.length];
      A[i] = next;
      paintCell(aCells[i], next, i);
      const label = next === MP_SILENCE ? "tyla" : BY_ID.get(next).label;
      api.readout(`${i + 1} dūžys: ${label}.`);
      api.note(SENT.edit || "Keturi dūžiai lieka. Keičiasi tik tai, ką groji.");
    }

    function reset() {
      stop(false);
      Q.forEach((id, i) => { A[i] = id; });
      paintAnswer();
      api.readout(SENT.reset || "Vėl pradžia: atsakymas toks pat kaip klausimas.");
      api.note("Išgirsi aidą. Tada pakeisk vieną gaidą.");
      speak("reset");
    }

    playBtn.addEventListener("click", play);
    askBtn.addEventListener("click", askOnly);
    togetherBtn.addEventListener("click", together);
    resetBtn.addEventListener("click", reset);

    aLane.addEventListener("keydown", (e) => {
      const i = aCells.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const next = (i + (e.key === "ArrowRight" ? 1 : -1) + MP_BEATS) % MP_BEATS;
      aCells[next].focus();
    });

    paintAnswer();
    paintPlay();
    api.readout(SENT.start || "Pirma paklausyk: mokytojas groja klausimą.");
    api.note("Tada spausk „Pokalbis“ ir išgirsk savo atsakymą.");

    return () => {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      if (ctx && typeof ctx.close === "function") { try { ctx.close(); } catch { /* jau uždarytas */ } }
      ctx = null;
    };
  },
};

/* ---------- taktas ir kirtis: grupė prasideda nuo kirčio ---------- */
/*
 * Kodėl būtent šis modelis. Programa 1–2 klasei tiesiogiai įvardija sąvokas
 * „ritminis pulsas ir taktas; stiprioji takto dalis“
 * (sources/pradinio-bp-rekomendacijos-2024.txt:13926–13929) ir duoda 2 val.
 * „Ritmo dariniams“ su kūno perkusija (19884–19886). Platformoje pulsas jau
 * modeliuojamas (`02-ritmas-ir-pulsas`), bet ten kintamasis yra KORTELĖ ant
 * fiksuoto pulso, t. y. ritmas; „taktas“ liko tik simuliacijos `aria-label`,
 * ne mokymosi objektas.
 *
 * Kintamasis modelis turi VIENĄ: kuris dūžys stiprus. Dūžių skaičius
 * nekeičiamas jokiu veiksmu — visada šeši dūžiai tolygiu tempu. Vaikas
 * perkelia kirtį ir perjungia grupę (po du / po tris), o kinta TIK taktų
 * ribos. Todėl klaidinga nuostata „taktas — tai kiek plojimų iš viso, o
 * stiprioji dalis yra pirmas plojimas, nes skaičiuojame nuo vieneto“
 * parodoma prieštaraujančiu pavyzdžiu tame pačiame kadre (LL-28): perstūmęs
 * kirtį į 4 dūžį vaikas mato tuos pačius šešis langelius, bet pirmas taktas
 * prasideda ketvirtame. Pažanga žymima tik išgirdus abi grupes PO to, kai
 * kirtis pajudėjo (LL-29).
 *
 * Kodėl schema, o ne scena: čia nėra dangaus, žemės ar veikėjų, kuriems
 * reikėtų `art.js` dalių — rodomas dūžių sąrašas su grupėmis (LL-13).
 * Be garso modelis lieka prasmingas: kirtis žymimas trikampiu, storesne
 * briauna ir kietesniu rėmeliu, o taktų skaičius parašytas žodžiu ir
 * skaičiumi. Spalva niekada nėra vienintelė nešėja (T5.5).
 */
const TK_BEAT_MS = 520;          // vienas dūžys ≈ 115 dūžių per minutę
const TK_COUNT_MS = 260;         // kvėptelėjimas prieš pirmą garsą
const TK_PULSE_HZ = 196;         // žemas „tuk“ — paprastas pulsas
const TK_ACCENT_HZ = 392;        // aukštas „tam“ — kirčiuotas dūžys
const TK_NUM = { 2: "Du", 3: "Trys", 4: "Keturi", 5: "Penki", 6: "Šeši", 7: "Septyni", 8: "Aštuoni" };
const TK_ORD = ["Pirmas", "Antras", "Trečias", "Ketvirtas", "Penktas", "Šeštas", "Septintas", "Aštuntas"];

const taktasIrKirtis = {
  mount({ stage, controls, api, config }) {
    /* Dūžių skaičius imamas iš config, bet modelis privalo likti sąžiningas:
       grupė, kuri nedalija dūžių į lygias grupes, mestų „pusę takto“, todėl
       tokie dydžiai atmetami, o ne parodomi pusiau (LL-17: būsena turi
       reikšti tai, ką sako tekstas). */
    const BEATS = Number.isInteger(config.beats) && config.beats >= 4 && config.beats <= 8
      ? config.beats
      : 6;
    const SIZES = (Array.isArray(config.groupSizes) ? config.groupSizes : [])
      .map((g) => Number(g))
      .filter((g) => Number.isInteger(g) && g >= 2 && g < BEATS && BEATS % g === 0);
    const GROUPS = SIZES.length ? SIZES : [2, 3];
    const START_RAW = Number(config.startBeat);
    const START = Number.isInteger(START_RAW) && START_RAW >= 1 && START_RAW <= BEATS ? START_RAW - 1 : 0;
    const SENT = config.sentences || {};

    let accent = START;          // pirmo takto pirmas dūžys (0 pagrindu)
    let group = GROUPS[0];       // dūžių takte
    let playing = false;
    let moved = false;
    let reported = false;
    let timers = [];
    let ctx = null;
    const heard = new Set();
    const live = new Set();

    stage.innerHTML = `
      <div style="display:grid;gap:.55rem;width:100%;min-width:0">
        <div id="tk-lane" role="group" aria-label="Šeši dūžiai tolygiu tempu"
          style="display:grid;grid-template-columns:repeat(${BEATS},minmax(0,1fr));gap:.15rem;min-width:0"></div>
        <p id="tk-sum" style="margin:0;font-size:.95rem;font-weight:800;color:var(--ink-soft);text-align:center">
          Šeši dūžiai
        </p>
        <div id="tk-bars" role="group" aria-label="Taktai"
          style="display:flex;flex-wrap:wrap;gap:.4rem;min-width:0"></div>
      </div>`;

    const lane = stage.querySelector("#tk-lane");
    const sum = stage.querySelector("#tk-sum");
    const bars = stage.querySelector("#tk-bars");

    const CELL_CSS = "display:grid;justify-items:center;align-content:center;gap:.1rem;"
      + "min-height:48px;min-width:0;padding:.3rem .1rem;border:2px solid var(--line);"
      + "border-radius:12px;background:var(--paper);color:var(--ink);font:inherit;cursor:pointer";

    const cells = [];
    for (let i = 0; i < BEATS; i += 1) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.beat = String(i);
      btn.style.cssText = CELL_CSS;
      btn.innerHTML = '<span class="tk-mark" aria-hidden="true" style="display:block;width:.55rem;height:.55rem;'
        + 'border-radius:50%;background:var(--ink-soft)"></span>'
        + `<span class="tk-num" aria-hidden="true" style="font-size:.95rem;font-weight:900">${i + 1}</span>`;
      btn.addEventListener("click", () => moveAccent(i));
      lane.appendChild(btn);
      cells.push(btn);
    }

    controls.innerHTML = `
      <button class="btn secondary" type="button" id="tk-g2" aria-pressed="false"
        style="min-width:min(6rem,100%)">Po du</button>
      <button class="btn secondary" type="button" id="tk-g3" aria-pressed="false"
        style="min-width:min(6rem,100%)">Po tris</button>
      <button class="btn" type="button" id="tk-play" aria-label="Paleisk šešis dūžius su kirčiu"
        style="min-width:min(8rem,100%)">Paleisk</button>
      <button class="btn secondary" type="button" id="tk-reset" aria-label="Grąžink kirtį į pirmą dūžį"
        style="min-width:min(6.5rem,100%)">Iš naujo</button>`;

    const gBtns = [];
    GROUPS.forEach((size) => {
      const btn = controls.querySelector(`#tk-g${size}`);
      if (btn) {
        btn.addEventListener("click", () => setGroup(size));
        gBtns.push(btn);
      }
    });
    /* Mygtukai, kurių `config.groupSizes` nepalaiko, paslepiami — ne
       paliekami neveikiantys valdikliai (LL-04). */
    ["#tk-g2", "#tk-g3"].forEach((sel) => {
      const btn = controls.querySelector(sel);
      const size = Number(sel.slice(5));
      if (btn && !GROUPS.includes(size)) {
        btn.hidden = true;
        btn.disabled = true;
      }
    });

    const playBtn = controls.querySelector("#tk-play");
    const resetBtn = controls.querySelector("#tk-reset");

    function after(ms, fn) {
      timers.push(setTimeout(fn, ms));
    }

    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    function ensureCtx() {
      if (ctx) return ctx;
      if (!AC) return null;
      try { ctx = new AC(); } catch { ctx = null; }
      return ctx;
    }

    function speak(key) {
      const text = SENT[key];
      if (text) api.speak(text, { rate: 0.95 });
    }

    /* Taktų pradžios apskaičiuojamos iš kirčio vietos, o ne saugomos atskirai:
       tai ta pati taisyklė, kurią vaikas girdi, todėl jos negalima pamiršti
       atnaujinti (LL-17: būsena tikrinama dabartyje, ne iš praeities). */
    function barStarts() {
      const out = [];
      const count = Math.floor(BEATS / group);
      for (let k = 0; k < count; k += 1) out.push((accent + k * group) % BEATS);
      return out;
    }

    function resultSentence() {
      const count = Math.floor(BEATS / group);
      const beatsWord = TK_NUM[BEATS] || String(BEATS);
      const barsWord = (TK_NUM[count] || String(count)).toLowerCase();
      const groupText = group === 2 ? "po du" : group === 3 ? "po tris" : `po ${group}`;
      return `${beatsWord} dūžiai, ${barsWord} taktai ${groupText}.`;
    }

    function paintLane() {
      const starts = new Set(barStarts());
      cells.forEach((btn, i) => {
        const strong = starts.has(i);
        const first = i === accent;
        btn.style.background = strong ? "var(--paper-2)" : "var(--paper)";
        btn.style.borderColor = strong ? "var(--accent-press)" : "var(--line)";
        btn.style.boxShadow = first ? "inset 0 0 0 3px var(--accent-press)" : "none";
        const mark = btn.querySelector(".tk-mark");
        /* Taktų skaičių vaikas skaičiuoja iš to, KIEK dūžių tarp pažymėtųjų:
           todėl stiprūs dūžiai žymimi trikampiu, o ne vien spalva (T5.5). */
        mark.style.width = strong ? "0" : ".55rem";
        mark.style.height = strong ? "0" : ".55rem";
        mark.style.background = strong ? "transparent" : "var(--ink-soft)";
        mark.style.borderLeft = strong ? ".34rem solid transparent" : "none";
        mark.style.borderRight = strong ? ".34rem solid transparent" : "none";
        mark.style.borderBottom = strong ? ".5rem solid var(--ink)" : "none";
        btn.setAttribute(
          "aria-label",
          strong
            ? `${i + 1} dūžys, ${first ? "pirmo takto pradžia" : "takto pradžia"}. Spausk, kad kirtis būtų čia.`
            : `${i + 1} dūžys. Spausk, kad kirtis būtų čia.`,
        );
        btn.setAttribute("aria-pressed", first ? "true" : "false");
      });
      sum.textContent = resultSentence();
      gBtns.forEach((btn) => {
        const size = Number(btn.id.slice(5));
        btn.setAttribute("aria-pressed", size === group ? "true" : "false");
        btn.style.background = size === group ? "var(--paper-2)" : "";
        btn.style.borderColor = size === group ? "var(--accent-press)" : "";
      });
    }

    function paintBars() {
      bars.innerHTML = "";
      const starts = barStarts();
      starts.forEach((start, b) => {
        const box = document.createElement("div");
        box.style.cssText = "flex:1 1 6.5rem;min-width:0;display:grid;gap:.2rem;padding:.35rem .4rem;"
          + "border:2px solid var(--line);border-radius:12px;background:var(--paper-2)";
        const members = [];
        for (let k = 0; k < group; k += 1) members.push(((start + k) % BEATS) + 1);
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", `${b + 1} taktas: ${members.join(", ")} dūžiai, pirmas stiprus`);

        const cap = document.createElement("p");
        cap.textContent = `${b + 1} taktas`;
        cap.setAttribute("aria-hidden", "true");
        cap.style.cssText = "margin:0;font-size:.95rem;font-weight:800;color:var(--ink-soft)";
        box.appendChild(cap);

        const row = document.createElement("div");
        row.style.cssText = `display:grid;grid-template-columns:repeat(${group},minmax(0,1fr));gap:.2rem;min-width:0`;
        members.forEach((num, k) => {
          const cell = document.createElement("span");
          cell.setAttribute("aria-hidden", "true");
          cell.style.cssText = "display:grid;justify-items:center;align-content:center;gap:.1rem;min-height:2.4rem;"
            + `min-width:0;border-radius:8px;border:2px solid ${k === 0 ? "var(--accent-press)" : "var(--line)"};`
            + "background:var(--paper);font-size:.95rem;font-weight:900";
          cell.innerHTML = (k === 0 ? '<span style="display:block;width:0;height:0;border-left:.3rem solid transparent;'
            + 'border-right:.3rem solid transparent;border-bottom:.45rem solid var(--ink)"></span>' : "")
            + `<span>${num}</span>`;
          row.appendChild(cell);
        });
        box.appendChild(row);
        bars.appendChild(box);
      });
    }

    function paint() {
      paintLane();
      paintBars();
    }

    function paintPlay() {
      playBtn.textContent = playing ? "Sustabdyk" : "Paleisk";
      playBtn.setAttribute(
        "aria-label",
        playing ? "Sustabdyk grojimą" : "Paleisk šešis dūžius su kirčiu",
      );
    }

    function light(i, on, strong) {
      const btn = cells[i];
      if (!btn) return;
      btn.style.transform = on ? "translateY(-2px)" : "none";
      btn.style.outline = on && strong ? "3px solid var(--accent-press)" : "none";
      btn.style.outlineOffset = "2px";
    }

    function clearVisuals() {
      cells.forEach((btn) => {
        btn.style.transform = "none";
        btn.style.outline = "none";
      });
      paintLane();
    }

    function tone(when, freq, peak, dur, wave) {
      const c = ctx;
      if (!c) return;
      let osc = null;
      let gain = null;
      try {
        osc = c.createOscillator();
        gain = c.createGain();
        osc.type = wave || "triangle";
        osc.frequency.setValueAtTime(freq, when);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(peak, when + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(when);
        osc.stop(when + dur + 0.03);
      } catch {
        return;
      }
      live.add(osc);
      osc.onended = () => {
        live.delete(osc);
        try { osc.disconnect(); gain.disconnect(); } catch { /* jau atjungta */ }
      };
    }

    function stop(byUser) {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      clearVisuals();
      playing = false;
      paintPlay();
      if (byUser) {
        api.readout(SENT.stop || "Sustabdyta.");
        api.note(SENT.stoppedForEdit || "Sustabdžiau. Dabar keisk kirtį.");
        speak("stoppedForEdit");
      }
    }

    function finish() {
      clearTimers();
      clearVisuals();
      playing = false;
      paintPlay();

      heard.add(group);
      api.readout(resultSentence());

      const allGroups = GROUPS.every((g) => heard.has(g));
      if (moved && allGroups) {
        api.note(SENT.doneNote || "Girdėjai ir po du, ir po tris. Dūžiai liko šeši.");
        speak("doneNote");
        if (!reported) {
          reported = true;
          api.progress({ correct: true });
        }
        return;
      }
      if (!moved) {
        api.note(SENT.moveHint || "Dabar perstumk kirtį į kitą dūžį ir paleisk.");
        speak("moveHint");
        return;
      }
      api.note(SENT.otherGroup || "Perjunk grupę ir paleisk dar kartą.");
      speak("otherGroup");
    }

    function play() {
      if (playing) {
        stop(true);
        return;
      }
      stop(false);
      const c = ensureCtx();
      const useSound = !!c && soundEnabled();
      if (c && c.state === "suspended" && typeof c.resume === "function") c.resume().catch(() => {});
      playing = true;
      paintPlay();

      const starts = new Set(barStarts());
      const baseMs = TK_COUNT_MS;
      const baseAudio = useSound ? c.currentTime + baseMs / 1000 : 0;
      const beatS = TK_BEAT_MS / 1000;

      for (let i = 0; i < BEATS; i += 1) {
        const at = baseMs + i * TK_BEAT_MS;
        const strong = starts.has(i);
        after(at, () => light(i, true, strong));
        after(at + TK_BEAT_MS * 0.55, () => light(i, false, strong));
        if (useSound) {
          if (strong) tone(baseAudio + i * beatS, TK_ACCENT_HZ, 0.14, 0.13);
          else tone(baseAudio + i * beatS, TK_PULSE_HZ, 0.05, 0.07, "sine");
        }
      }

      after(baseMs + BEATS * TK_BEAT_MS + 240, finish);

      api.readout(SENT.play || "Klausyk: šeši dūžiai, o tarp jų kirtis.");
      if (!useSound) api.note(c ? (SENT.nosound || "") : (SENT.nosupport || ""));
      else api.note(SENT.playNote || "Pulsas teka tolygiai, o kirtis girdisi viename dūžyje.");
      speak("play");
    }

    function moveAccent(i) {
      if (playing) {
        stop(true);
      }
      accent = i;
      if (i !== START) moved = true;
      paint();
      api.readout(`${TK_ORD[i] || String(i + 1)} dūžys dabar stiprus.`);
      api.note("Perstūmei kirtį. Dūžių skaičius liko tas pats.");
      speak("moved");
    }

    function setGroup(size) {
      if (!GROUPS.includes(size)) return;
      if (playing) {
        stop(true);
      }
      group = size;
      paint();
      api.readout(resultSentence());
      api.note(size === 2 ? "Grupė po du. Dūžiai liko šeši." : "Grupė po tris. Dūžiai liko šeši.");
      speak(size === 2 ? "group2" : "group3");
    }

    function reset() {
      stop(false);
      accent = START;
      group = GROUPS[0];
      moved = false;
      heard.clear();
      paint();
      api.readout(SENT.reset || "Vėl pradžia: kirtis ant pirmo dūžio.");
      api.note("Dūžiai vis dar šeši. Pabandyk perstumti kirtį.");
      speak("reset");
    }

    playBtn.addEventListener("click", play);
    resetBtn.addEventListener("click", reset);

    lane.addEventListener("keydown", (e) => {
      const i = cells.indexOf(document.activeElement);
      if (i < 0) return;
      let next = -1;
      if (e.key === "ArrowRight") next = (i + 1) % BEATS;
      else if (e.key === "ArrowLeft") next = (i - 1 + BEATS) % BEATS;
      if (next >= 0) {
        e.preventDefault();
        cells[next].focus();
      }
    });

    paint();
    paintPlay();
    api.readout(SENT.start || "Šeši dūžiai. Paspausk dūžį ir perstumk kirtį.");
    api.note("Paspausk dūžį — kirtis ten ir bus.");
    speak("start");

    return () => {
      clearTimers();
      live.forEach((osc) => { try { osc.stop(); } catch { /* jau sustabdytas */ } });
      live.clear();
      if (ctx && typeof ctx.close === "function") { try { ctx.close(); } catch { /* jau uždarytas */ } }
      ctx = null;
    };
  },
};

export const SIMS = {
  "garso-aukstis": garsoAukstis,
  "ritmas-ir-pulsas": ritmasIrPulsas,
  "melodija-ir-pritarimas": klausymas,
  "dermes-garsai": dermesGarsai,
  "melodija-ir-tempas": melodijosTempas,
  "garso-isgavimas": garsoIsgavimas,
  "muzikinis-pokalbis": muzikinisPokalbis,
  "taktas-ir-kirtis": taktasIrKirtis,
};


