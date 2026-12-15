/**
 * Matematikos simuliacijos (1 klasė).
 * Principas: skaičius ir figūra pirma parodomi kaip daiktas, tik paskui — kaip simbolis.
 */

const NS = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

/* ------------------------------------------------------------------ */
/* 1. Skaičių tiesė                                                    */
/*                                                                    */
/* Du masteliai, vienas modelis (#42209). Programa 1 klasei reikalauja */
/* skaičių 0–100 ir skaičių tiesės, todėl vaikas turi rasti vietą ir    */
/* 47, o ne tik iki 20. Trumpoji tiesė lieka pirmu susidūrimu.          */
/*                                                                    */
/* Skaičiai piešiami PIKSELINIU masteliu: `viewBox` lygus tikrajam     */
/* pločiui, todėl etiketė telefone išlieka 13–15 px, o ne susitraukia  */
/* iki 6 px, kaip būdavo fiksuotame 720 vienetų `viewBox` (LL-06).      */
/* Kiekvienas skaičius nepaženklinamas, kai ruožas tankus: etiketės     */
/* retėja pagal žingsnį, o tikslią reikšmę visada rodo žymeklis.        */
/* ------------------------------------------------------------------ */
const skaiciuTiese = {
  mount({ stage, controls, api, config }) {
    const smallMax = Math.max(5, Number(config.max) || 20);
    const toTargets = (raw, max) => (Array.isArray(raw) ? raw : [])
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= 0 && n <= max);

    const smallTargets = toTargets(config.targets, smallMax);
    const bigMax = Math.max(0, Number(config.big_max) || 0);
    const bigTargets = toTargets(config.big_targets, bigMax);

    const ranges = [{
      max: smallMax,
      targets: smallTargets.length ? smallTargets : [smallMax],
      label: `Iki ${smallMax}`,
    }];
    if (bigMax > smallMax && bigTargets.length) {
      ranges.push({ max: bigMax, targets: bigTargets, label: `Iki ${bigMax}` });
    }

    let active = 0;
    const pos = ranges.map(() => 0);
    const reached = ranges.map(() => new Set());
    let reported = false;   // api.progress — tik kai pasiekti VISI abiejų tiesių taikiniai (§4)
    let width = 0;

    stage.innerHTML = `
      <div id="sl-wrap" style="width:100%;max-width:100%;min-width:0">
        <svg id="sl-svg" role="img" aria-label="Skaičių tiesė" style="display:block;width:100%;height:auto"></svg>
      </div>`;
    controls.innerHTML = `
      <div id="sl-ranges" role="group" aria-label="Tiesės ilgis"
           style="display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center"></div>
      <button class="btn secondary" id="sl-minus-ten" type="button" aria-label="Atgal dešimčia">− 10</button>
      <button class="btn secondary" id="sl-minus" type="button" aria-label="Atgal vienu">− 1</button>
      <button class="btn" id="sl-plus" type="button" aria-label="Pirmyn vienu">+ 1</button>
      <button class="btn secondary" id="sl-plus-ten" type="button" aria-label="Pirmyn dešimčia">+ 10</button>
      <button class="btn ghost" id="sl-reset" type="button">Iš naujo</button>`;

    const svg = stage.querySelector("#sl-svg");
    const wrap = stage.querySelector("#sl-wrap");
    const rangeBar = controls.querySelector("#sl-ranges");
    const tenUp = controls.querySelector("#sl-plus-ten");
    const tenDown = controls.querySelector("#sl-minus-ten");

    const range = () => ranges[active];
    const rangeDone = (i) => ranges[i].targets.every((n) => reached[i].has(n));
    const allDone = () => ranges.every((r, i) => rangeDone(i));
    const nextTarget = () => range().targets.find((n) => !reached[active].has(n));

    /* Dešimtukų šuoliai prasmingi tik ilgoje tiesėje: trumpojoje jie
       peršoktų pusę tiesės ir atimtų ėjimo po vieną patirtį. */
    function syncTen() {
      const show = range().max > smallMax;
      tenUp.hidden = !show;
      tenDown.hidden = !show;
    }

    const rangeButtons = ranges.map((r, i) => {
      if (ranges.length < 2) return null;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn secondary";
      b.textContent = r.label;
      b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      b.addEventListener("click", () => {
        if (active === i) return;
        active = i;
        rangeButtons.forEach((x, k) => x && x.setAttribute("aria-pressed", k === active ? "true" : "false"));
        syncTen();
        draw();
        api.speak(r.label);
        api.note(r.max > smallMax
          ? "Ilga tiesė. Dešimtukai pažymėti, o tarp jų — visi kiti skaičiai."
          : "Trumpa tiesė. Čia visi skaičiai pažymėti.");
      });
      rangeBar.appendChild(b);
      return b;
    });
    if (ranges.length < 2) rangeBar.remove();

    const H = 150;
    const pad = 18;
    const y = 84;
    let marker = null;
    let num = null;
    let goalRing = null;

    /* Etiketė rašoma rečiau, kai ruožas tankus: 101 skaičius telefone
       netilptų net 10 px šriftu. Slenkstis 24 px — mažiausias tarpas tarp
       dviejų dviejų skaitmenų etikečių. */
    function labelEvery(step, max) {
      const choices = max > 20 ? [5, 10, 20, 25] : [1, 5, 10];
      for (const v of choices) if (step * v >= 24) return v;
      return choices[choices.length - 1];
    }

    function draw() {
      const r = range();
      const box = Math.round(wrap.getBoundingClientRect().width || 0);
      width = Math.max(240, Math.min(1000, box || 320));
      const step = (width - pad * 2) / r.max;
      const every = labelEvery(step, r.max);
      const labelSize = r.max > 20 ? 13 : 15;

      svg.setAttribute("viewBox", `0 0 ${width} ${H}`);
      svg.setAttribute("aria-label", `Skaičių tiesė nuo 0 iki ${r.max}`);
      svg.replaceChildren();

      svg.appendChild(svgEl("line", {
        x1: pad, y1: y, x2: width - pad, y2: y,
        stroke: "var(--line)", "stroke-width": 5, "stroke-linecap": "round",
      }));

      for (let i = 0; i <= r.max; i += 1) {
        const x = pad + i * step;
        const major = i % every === 0;
        svg.appendChild(svgEl("line", {
          x1: x, y1: y - (major ? 8 : 4), x2: x, y2: y + (major ? 8 : 4),
          stroke: "var(--ink-faint)", "stroke-opacity": major ? 1 : 0.45,
          "stroke-width": major ? 2 : 1,
        }));
        if (!major) continue;
        const label = svgEl("text", {
          x, y: y + 27, "text-anchor": "middle", fill: "var(--ink-soft)",
          "font-size": labelSize, "font-family": "system-ui", "font-weight": 700,
        });
        label.textContent = i;
        svg.appendChild(label);
      }

      goalRing = svgEl("circle", {
        r: 21, fill: "none", stroke: "var(--mint)", "stroke-width": 3, "stroke-dasharray": "5 5",
      });
      svg.appendChild(goalRing);

      marker = svgEl("g", {});
      marker.appendChild(svgEl("circle", { r: 17, fill: "var(--accent)" }));
      num = svgEl("text", {
        "text-anchor": "middle", y: 6, fill: "#fff", "font-size": 15,
        "font-weight": 900, "font-family": "system-ui",
      });
      marker.appendChild(num);
      svg.appendChild(marker);

      paint();
    }

    function paint() {
      const r = range();
      const step = (width - pad * 2) / r.max;
      const p = pos[active];
      marker.setAttribute("transform", `translate(${pad + p * step},${y - 28})`);
      num.textContent = p;

      const goal = nextTarget();
      if (goal === undefined) {
        goalRing.style.display = "none";
        api.readout(`Tu esi ties ${p}. Visi taikiniai pasiekti.`);
      } else {
        goalRing.style.display = "";
        goalRing.setAttribute("cx", pad + goal * step);
        goalRing.setAttribute("cy", y - 28);
        api.readout(`Tu esi ties ${p}. Tikslas — ${goal}.`);
      }
    }

    function afterReach(n) {
      if (rangeDone(active)) {
        if (allDone()) {
          if (reported) return;
          reported = true;
          api.progress({ correct: true });
          api.note(`Radai vietas abiejose tiesėse: ir iki ${ranges[0].max}, ir iki ${ranges[ranges.length - 1].max}.`);
          api.speak("Visi taikiniai pasiekti!");
          return;
        }
        const other = ranges.findIndex((x, i) => i !== active && !rangeDone(i));
        api.note(`Šios tiesės taikiniai pasiekti. Spausk „${ranges[other].label}“ ir ieškok likusių taikinių.`);
        return;
      }
      api.note(`Pasiekei ${n}. Kitas tikslas — ${nextTarget()}.`);
    }

    function move(d) {
      const r = range();
      const before = pos[active];
      pos[active] = Math.max(0, Math.min(r.max, before + d));
      if (pos[active] === before) {
        api.note(d > 0 ? `Tiesė baigiasi ties ${r.max}.` : "Tiesė prasideda nuo 0.");
        return;
      }
      const hit = r.targets.includes(pos[active]) && !reached[active].has(pos[active]);
      if (hit) reached[active].add(pos[active]);
      paint();
      api.speak(String(pos[active]), { rate: .95 });
      if (hit) afterReach(pos[active]);
    }

    controls.querySelector("#sl-plus").addEventListener("click", () => move(1));
    controls.querySelector("#sl-minus").addEventListener("click", () => move(-1));
    tenUp.addEventListener("click", () => move(10));
    tenDown.addEventListener("click", () => move(-10));
    controls.querySelector("#sl-reset").addEventListener("click", () => { pos[active] = 0; paint(); api.note("Pradėk nuo nulio."); });

    syncTen();
    draw();

    /* Plotis keičiasi sukant telefoną ar didinant tekstą: be perpiešimo
       viewBox nebesutaptų su pločiu ir etiketės vėl taptų mažos (LL-06). */
    let observed = 0;
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
      const w = Math.round(wrap.getBoundingClientRect().width || 0);
      if (!w || Math.abs(w - observed) < 2) return;
      observed = w;
      draw();
    }) : null;
    if (ro) ro.observe(wrap);
    return () => { if (ro) ro.disconnect(); };
  },
};

/* ------------------------------------------------------------------ */
/* 2. Dešimtukas (ten-frame)                                           */
/* ------------------------------------------------------------------ */
const desimtukas = {
  mount({ stage, controls, api, config }) {
    const cells = Number(config.cells) || 10;
    /* Takelio minimumas buvo 2.6rem, o rem seka šaknies šriftu: prie 200 %
       teksto (32 px šaknis) penki langeliai reikalavo 480 px, kai tėvui buvo
       skirta 295 px — puslapis slinko 126 px (#4741). Dabar takelis gali
       susitraukti (`minmax(0, 3.4rem)`), o tinklelio didžiausias plotis
       skaičiuojamas iš to paties 3.4rem. 16 px šaknyje langeliai lieka
       54,4 px (360 px ekrane — 53,3 px), kaip ir prieš taisymą.
       Penki stulpeliai sąmoningai nekeičiami: dešimtukas yra dvi eilės po
       penkis, ir būtent eilė, o ne pusė, yra 1 klasės sąvoka.

       Tarpai — PX, ne rem (#422). `.5rem` prie 200 % teksto išauga iki
       16 px, keturi tarpai atima 64 px, ir penki langeliai 301 px tėve
       telpa tik po 47,4 px — mažiau už standarto §4.6 48 px. Matuota
       @360/32 px: su `min(.5rem, 8px)` langelis 53,8 px, o 16 px šaknyje
       tarpas nesikeičia (8 px). */
    stage.innerHTML = `
      <div style="text-align:center">
        <div id="dt-grid" style="display:grid;grid-template-columns:repeat(5,minmax(0,3.4rem));grid-template-rows:repeat(2,auto);gap:min(.5rem,8px);justify-content:center;width:100%;max-width:calc(5 * 3.4rem + 4 * 8px);margin:0 auto;box-sizing:border-box;container-type:inline-size"></div>
        <p class="sim-note" id="dt-msg">Spausk langelius ir skaičiuok. Kiek trūksta iki 10?</p>
      </div>`;
    controls.innerHTML = `<button class="btn secondary" id="dt-clear">Išvalyti</button>`;
    const grid = stage.querySelector("#dt-grid");
    const msg = stage.querySelector("#dt-msg");
    const filled = new Set();
    /* Eilės ilgis — dešimtukas visada dvi eilės po penkis. Būtent eilė, o ne
       „pusė“, yra 1 klasės sąvoka: penki ir dar penki yra dešimt. */
    const rowLen = Math.min(5, cells);

    for (let i = 0; i < cells; i += 1) {
      const b = document.createElement("button");
      b.className = "cell";
      /* Taško dydis rišamas prie langelio, o ne prie šaknies šrifto: prie
         200 % teksto 1.6rem būtų 51 px, o langelis — 35 px, todėl taškai
         užlietų vienas kitą (LL-24). 9.5cqw palieka taškui vietos langelio
         viduje, o 16 px šaknyje riba neveikia (25,6 px < 28,3 px). */
      b.style.cssText = "width:100%;aspect-ratio:1;border-radius:14px;border:3px solid var(--line);background:var(--paper);font-size:min(1.6rem,9.5cqw);cursor:pointer;transition:transform .1s";
      b.setAttribute("aria-label", `Langelis ${i + 1}`);
      b.addEventListener("click", () => {
        if (filled.has(i)) { filled.delete(i); b.textContent = ""; b.style.background = "var(--paper)"; b.style.borderColor = "var(--line)"; }
        else { filled.add(i); b.textContent = "🔵"; b.style.background = "color-mix(in srgb, var(--sky) 14%, var(--paper))"; b.style.borderColor = "var(--sky)"; }
        update();
      });
      grid.appendChild(b);
    }

    function update() {
      const n = filled.size;
      const inFirstRow = [...filled].filter((i) => i < rowLen).length;
      api.readout(`${n} iš ${cells}. Trūksta ${cells - n}.`);
      if (n === cells) { msg.textContent = "Pilnas dešimtukas! Dabar atimk 3 — kas lieka?"; api.progress({ correct: true }); api.speak("Dešimt. Puiku!"); }
      else if (inFirstRow === rowLen) {
        msg.textContent = n === rowLen
          ? "Pirma eilė pilna — penki. Kiek telpa į antrą?"
          : "Pirma eilė pilna. Kiek yra antroje eilėje?";
      }
      else if (n === rowLen) { msg.textContent = "Penki langeliai pilni, penki tušti. Penki ir penki — visada dešimt."; }
      else { msg.textContent = "Pildyk pirmą eilę, tada antrą. Kiek trūksta iki 10?"; }
    }

    controls.querySelector("#dt-clear").addEventListener("click", () => {
      filled.clear();
      [...grid.children].forEach((b) => { b.textContent = ""; b.style.background = "var(--paper)"; b.style.borderColor = "var(--line)"; });
      update();
    });

    update();
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 3. Figūrų rūšiavimas pagal formą, ne pagal padėtį                   */
/*                                                                    */
/* Modelis: figūrą apibrėžia jos forma, o ne tai, kaip ji guli.        */
/* Vaikas pasuka figūrą ir pamato, kad dėžė nesikeičia — būtent tai    */
/* griovė ankstesnę versiją, kurioje visos figūros stovėjo „kaip      */
/* paveikslėlyje“ ir pasukta figūra likdavo neatpažinta.              */
/*                                                                    */
/* Sąmoningai NĖRA kampų ir kraštinių skaičiavimo: tai 2 klasės       */
/* programa, o 1 klasėje lieka atpažinimas (žr. modulio `teacher`).    */
/* ------------------------------------------------------------------ */
const figuros = {
  mount({ stage, controls, api }) {
    /* Kiekviena figūra aprašyta viršūnėmis. Apskritimas viršūnių neturi —
       tai ir yra jo forma, o ne „apvali išvaizda“. */
    const TYPES = {
      trikampis: { points: [[50, 8], [92, 88], [8, 88]] },
      kvadratas: { points: [[18, 18], [82, 18], [82, 82], [18, 82]] },
      apskritimas: { circle: { cx: 50, cy: 50, r: 40 } },
    };

    /* Fiksuota tvarka, ne atsitiktinė: mokytojas gali numatyti, ką vaikas
       matys, o du bandymai lieka palyginami. Pasukimai sąmoningai
       „negražūs“ — figūra turi būti atpažįstama ne pagal padėtį. */
    const LAYOUT = [
      { type: "trikampis", angle: 0 },
      { type: "kvadratas", angle: 45 },
      { type: "apskritimas", angle: 0, scale: 0.62 },
      { type: "kvadratas", angle: 0 },
      { type: "trikampis", angle: 155 },
      { type: "apskritimas", angle: 0 },
      { type: "trikampis", angle: 265 },
      { type: "kvadratas", angle: 20 },
      { type: "apskritimas", angle: 0, scale: 0.8 },
    ];

    /* Dėžės vadinamos formos vardu, o pavyzdys dėžėje visada pastatytas
       tiesiai: įdėta pasukta figūra lieka šalia tiesaus pavyzdžio, ir tai
       pats parodo, kad forma nepasikeitė. */
    const BINS = [
      { type: "apskritimas", label: "Apskritimas" },
      { type: "trikampis", label: "Trikampis" },
      { type: "kvadratas", label: "Kvadratas" },
    ];

    const shapeName = (type) => BINS.find((b) => b.type === type).label;
    const turned = (item) => item.angle % 90 !== 0;

    let alive = true;
    let timers = [];
    let state = null;

    const later = (fn, ms) => {
      const id = setTimeout(() => { if (alive) fn(); }, ms);
      timers.push(id);
    };
    const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

    stage.innerHTML = `
      <div id="fg-wrap" style="width:100%;max-width:100%;min-width:0;box-sizing:border-box">
        <p class="sim-note" style="margin:0 0 .55rem;text-align:center">Pasirink figūrą ir pasuk ją. Tada spausk dėžę su tokia pačia forma.</p>
        <div id="fg-tray" role="group" aria-label="Figūros rūšiavimui"
             style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.45rem;box-sizing:border-box"></div>
        <div id="fg-bins" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,6.5rem),1fr));gap:.45rem;margin-top:.9rem;box-sizing:border-box"></div>
      </div>`;
    controls.innerHTML = `
      <button class="btn secondary" id="fg-turn">Pasuk</button>
      <button class="btn ghost" id="fg-reset">Iš naujo</button>`;

    const trayEl = stage.querySelector("#fg-tray");
    const binsEl = stage.querySelector("#fg-bins");
    const turnBtn = controls.querySelector("#fg-turn");

    function freshState() {
      return {
        items: LAYOUT.map((cfg, i) => ({
          key: `f${i}`,
          n: i + 1,
          angle: cfg.angle,
          scale: cfg.scale || 1,
          type: cfg.type,
          done: false,
        })),
        selected: null,
      };
    }

    /* SVG figūra: transformacija sukama; kampai žymimi taškais. */
    function shapeSvg(item, { size = null, dots = false, angle = 0, scale = 1 } = {}) {
      const svg = svgEl("svg", { viewBox: "0 0 100 100", "aria-hidden": "true", focusable: "false" });
      /* Pasukta figūra gali išlįsti už viewBox: trikampio viršūnė (50,8) su
         stroke-width 5, pasukta 155°, atsiduria x −4,1 / y −2,2, o naršyklės
         numatytasis `overflow: hidden` ją nukerpa — vaikas mato nupjautą
         kampą. Matuota #276: @360 px figūra viršija savo 55×55 dėžę L2,3
         T1,2 R3,2 B3,2 px, @1440 — L9,2 T4,9 R13 B13 px. `overflow: visible`
         piešia figūrą tokią, kokia ji aprašyta viršūnėmis; susikirtimų su
         kaimyninėmis dėžėmis 0 (matuota @360 ir @1440), dokumento slinktis
         nepakito. */
      if (size) {
        svg.setAttribute("width", String(size));
        svg.setAttribute("height", String(size));
      } else {
        svg.style.cssText = "display:block;width:100%;height:100%;max-width:100%";
      }
      /* `cssText` pakeičia VISĄ inline stilių, tad `overflow` reikia rašyti po jo —
         priešingu atveju eilutė aukščiau lieka negyva (#293: 9 didžiosios figūros
         tebebuvo `overflow: hidden`, trikampis vis dar kirpo L9,2 T4,9 R13 B13 px). */
      svg.style.overflow = "visible";
      const type = TYPES[item.type];
      const g = svgEl("g", {
        transform: `translate(50 50) rotate(${angle}) scale(${scale}) translate(-50 -50)`,
      });
      if (type.circle) {
        g.appendChild(svgEl("circle", {
          ...type.circle,
          fill: "color-mix(in srgb, var(--sky) 26%, var(--paper-2))",
          stroke: "var(--ink)",
          "stroke-width": 5,
        }));
      } else {
        g.appendChild(svgEl("polygon", {
          points: type.points.map(([x, y]) => `${x},${y}`).join(" "),
          fill: "color-mix(in srgb, var(--sun) 42%, var(--paper-2))",
          stroke: "var(--ink)",
          "stroke-width": 5,
          "stroke-linejoin": "round",
        }));
        if (dots) {
          type.points.forEach(([x, y]) => {
            g.appendChild(svgEl("circle", {
              cx: x, cy: y, r: 7.5,
              // Tamsus kontūras: taškas išlieka matomas ir šviesioje, ir tamsioje
              // temoje, o informaciją neša ne vien spalva.
              fill: "var(--coral)", stroke: "var(--ink)", "stroke-width": 2.5,
            }));
          });
        }
      }
      svg.appendChild(g);
      return svg;
    }

    function shapeLabel(item) {
      return turned(item) ? `Figūra ${item.n}, pasukta` : `Figūra ${item.n}`;
    }

    function buildTray() {
      trayEl.innerHTML = "";
      state.items.forEach((item) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.key = item.key;
        b.style.cssText = "box-sizing:border-box;width:100%;min-width:0;min-height:56px;aspect-ratio:1;" +
          "padding:4px;border:3px solid transparent;border-radius:14px;background:transparent;" +
          "cursor:pointer;display:grid;place-items:center;touch-action:manipulation";
        b.setAttribute("aria-pressed", "false");
        b.setAttribute("aria-label", shapeLabel(item));
        b.addEventListener("click", () => select(item));
        trayEl.appendChild(b);
      });
    }

    function paintTray() {
      [...trayEl.children].forEach((b) => {
        const item = state.items.find((x) => x.key === b.dataset.key);
        if (!item) return;
        b.hidden = item.done;
        // `hidden` vienas nepakanka: įterptas `display:grid` nustelbia naršyklės
        // taisyklę `[hidden]{display:none}`, ir įdėta figūra liktų matoma.
        b.style.display = item.done ? "none" : "grid";
        b.innerHTML = "";
        b.appendChild(shapeSvg(item, { angle: item.angle, scale: item.scale }));
        const on = state.selected === item.key;
        b.style.borderColor = on ? "var(--ink)" : "transparent";
        b.style.background = on ? "color-mix(in srgb, var(--accent) 16%, transparent)" : "transparent";
        b.setAttribute("aria-pressed", String(on));
        b.setAttribute("aria-label", shapeLabel(item));
      });
    }

    function buildBins() {
      binsEl.innerHTML = "";
      BINS.forEach((bin) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.bin = bin.type;
        b.style.cssText = "box-sizing:border-box;min-width:0;display:grid;justify-items:center;gap:.2rem;" +
          "padding:.5rem .3rem;border:3px dashed var(--line);border-radius:var(--r-m);" +
          "background:var(--paper-2);cursor:pointer;font:inherit;color:inherit;min-height:7rem";
        b.setAttribute("aria-label", `Dėžė: ${bin.label}`);
        b.appendChild(shapeSvg({ type: bin.type }, { size: 40 }));
        const strong = document.createElement("strong");
        strong.style.cssText = "font-size:.78rem;font-family:var(--font-head);font-weight:900;line-height:1.15;text-align:center";
        strong.textContent = bin.label;
        b.appendChild(strong);
        const holder = document.createElement("span");
        holder.className = "items";
        holder.style.cssText = "display:flex;flex-wrap:wrap;gap:2px;justify-content:center;min-height:20px";
        b.appendChild(holder);
        b.addEventListener("click", () => place(bin, b, holder));
        binsEl.appendChild(b);
      });
    }

    function select(item) {
      if (!alive || item.done) return;
      state.selected = item.key;
      paintTray();
      api.readout(`Figūra ${item.n}. Kokia tai forma?`);
      api.note("Jei figūra pasukta, pasuk ją į šoną: forma ta pati.");
    }

    function place(bin, binEl, holder) {
      if (!alive) return;
      const item = state.items.find((x) => x.key === state.selected && !x.done);
      if (!item) {
        api.readout("Pirma pasirink figūrą viršuje.");
        api.note("Pasirink vieną figūrą, tada spausk dėžę.");
        return;
      }

      if (item.type === bin.type) {
        item.done = true;
        state.selected = null;
        holder.appendChild(shapeSvg(item, { size: 22, angle: item.angle, scale: item.scale }));
        paintTray();
        api.speak("Teisingai!");

        const left = state.items.filter((x) => !x.done).length;
        if (left === 0) {
          api.readout("Visos figūros savo dėžėse.");
          api.note("Pasuk bet kurią figūrą: forma ta pati, keičiasi tik padėtis.");
          api.speak("Visos figūros savo vietose. Puiku!");
          api.progress({ correct: true });
        } else {
          api.readout(`Teisingai: ${shapeName(item.type)}. Liko ${left}.`);
          api.note("Pasirink kitą figūrą. Jei abejoji, pasuk ją ir pažiūrėk į dėžės pavyzdį.");
          // Fokusas grįžta į sekančią figūrą: klaviatūra vedama ta pačia tvarka,
          // kuria vaikas dirba, o ne per visas dėžes iš naujo.
          const kids = [...trayEl.children];
          const at = kids.findIndex((b) => b.dataset.key === item.key);
          const visible = (b) => b.style.display !== "none";
          const next = kids.slice(at + 1).find(visible) || kids.find(visible);
          if (next) next.focus();
        }
        return;
      }

      binEl.classList.add("wiggle");
      later(() => binEl.classList.remove("wiggle"), 520);
      api.readout("Dar ne: ši figūra turi kitą formą.");
      api.note("Pasuk figūrą į šoną ir palygink su pavyzdžiu dėžėje.");
    }

    function rotateSelected() {
      if (!alive) return;
      const item = state.items.find((x) => x.key === state.selected && !x.done);
      if (!item) {
        api.readout("Pasirink figūrą, tada ją pasuk.");
        api.note("Pirma spausk vieną figūrą viršuje.");
        return;
      }
      item.angle = (item.angle + 30) % 360;
      paintTray();
      api.readout(`Figūra ${item.n} pasukta. Ar pasikeitė forma?`);
      api.note("Pasuk dar kartą. Forma ta pati, keičiasi tik padėtis.");
    }

    function init() {
      stopTimers();
      state = freshState();
      buildTray();
      buildBins();
      paintTray();
      api.readout("Pasirink figūrą. Kokia tai forma?");
      api.note("Pasirink figūrą, pasuk ją, tada spausk dėžę su tokia pačia forma.");
    }

    turnBtn.addEventListener("click", rotateSelected);
    controls.querySelector("#fg-reset").addEventListener("click", init);

    init();

    return () => {
      alive = false;
      stopTimers();
    };
  },
};

/* ------------------------------------------------------------------ */
/* 4. Dėsningumai (algoritminis mąstymas)                              */
/*                                                                    */
/* Modelis: seka, kurioje kartojasi ta pati grupė. Vienas kintamasis  */
/* (kuri figūra eina toliau), viena pasekmė (seka tampa pilna, o      */
/* taisyklė įvardijama žodžiais).                                     */
/*                                                                    */
/* Kiekvienas žetonas turi DU nešėjus — SPALVĄ ir FORMĄ. Iki šio      */
/* pataisymo seka buvo vien spalvoti apskritimai (🔴🔵🟡), todėl       */
/* daltonikui vaikui 1–3 sekos buvo neišsprendžiamos: informaciją      */
/* nešė vien spalva (LL-174). Forma skaitoma ir tada, kai spalvos      */
/* nesiskiria, o `readout` ir balsas kiekvieną žetoną vadina vardu.     */
/* ------------------------------------------------------------------ */
const desningumai = {
  mount({ stage, controls, api, config }) {
    const tasks = (Array.isArray(config.tasks) ? config.tasks : []).filter(
      (t) => t && Array.isArray(t.seq) && t.seq.length > 1 && Array.isArray(t.options) && t.options.length
    );
    /* Paletė: žetono raktas -> { name, shape, fill }. Vardas yra tai, ką
       girdi balsas ir skaito ekrano skaitytuvas; forma — antras nešėjas. */
    const palette = config.palette && typeof config.palette === "object" ? config.palette : {};
    const reduce = typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let alive = true;
    let timers = [];
    let i = 0;
    let locked = false;    // atsakymas priimtas — laukiama kitos sekos
    let reported = false;  // api.progress — tik įveikus visas sekas (§4)
    let seqEl = null;
    let msgEl = null;
    let optsEl = null;

    const later = (fn, ms) => {
      const id = setTimeout(() => { if (alive) fn(); }, ms);
      timers.push(id);
    };
    const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

    /* Penkiakampė žvaigždė apskaičiuojama, o ne įrašoma ranka: ranka įrašyti
       taškai po pirmo pataisymo nebeatitinka 48×48 rėmo. */
    function starPoints() {
      const pts = [];
      for (let k = 0; k < 10; k += 1) {
        const r = k % 2 === 0 ? 21 : 8.6;
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        pts.push(`${(24 + r * Math.cos(a)).toFixed(1)},${(25 + r * Math.sin(a)).toFixed(1)}`);
      }
      return pts.join(" ");
    }

    const SHAPE_PATHS = {
      apskritimas: (fill) => svgEl("circle", { cx: 24, cy: 24, r: 18, fill }),
      kvadratas: (fill) => svgEl("rect", { x: 6, y: 6, width: 36, height: 36, rx: 4, fill }),
      trikampis: (fill) => svgEl("polygon", { points: "24,4 44,42 4,42", fill }),
      staciakampis: (fill) => svgEl("rect", { x: 2, y: 13, width: 44, height: 22, rx: 4, fill }),
      rombas: (fill) => svgEl("polygon", { points: "24,3 45,24 24,45 3,24", fill }),
      zvaigzde: (fill) => svgEl("polygon", { points: starPoints(), fill }),
    };

    const tokenName = (key) => {
      const p = palette[key];
      return p && p.name ? p.name : String(key);
    };

    function tokenSvg(key) {
      const p = palette[key];
      if (!p || !SHAPE_PATHS[p.shape]) return null;
      const svg = svgEl("svg", { viewBox: "0 0 48 48", "aria-hidden": "true", focusable: "false" });
      const shape = SHAPE_PATHS[p.shape](p.fill || "var(--sky)");
      // Tamsus kontūras: forma lieka matoma ir šviesioje, ir tamsioje temoje,
      // o žetonas turi aiškų siluetą net ir be spalvos.
      shape.setAttribute("stroke", "var(--ink)");
      shape.setAttribute("stroke-width", "3");
      shape.setAttribute("stroke-linejoin", "round");
      svg.appendChild(shape);
      return svg;
    }

    function tokenEl(key, maxw = null) {
      const box = document.createElement("span");
      box.style.cssText = "display:grid;place-items:center;min-width:0;line-height:1";
      const svg = tokenSvg(key);
      if (svg) {
        // `width:100%` + kvadratinis viewBox: žetonas prisitaiko prie langelio
        // pločio, todėl 360 px ekrane šeši žetonai telpa be horizontalios
        // slinkties ir be `overflow` (matuota žr. ataskaitą).
        svg.style.cssText = "display:block;width:100%;height:auto;max-width:" + (maxw ? `${maxw}px` : "100%");
        box.appendChild(svg);
        box.setAttribute("role", "img");
        box.setAttribute("aria-label", tokenName(key));
      } else {
        // Senas žetonas be paletės (emoji): lieka skaitomas, bet formos
        // neturi — tokios konfigūracijos nebenaudojamos, o čia tik apsauga,
        // kad nebūtų tuščio langelio.
        box.textContent = String(key);
        box.style.fontSize = "clamp(1.4rem,6vw,2.2rem)";
        box.setAttribute("role", "img");
        box.setAttribute("aria-label", tokenName(key));
      }
      return box;
    }

    function slotEl() {
      const box = document.createElement("span");
      box.dataset.slot = "1";
      box.style.cssText = "display:grid;place-items:center;min-width:0;box-sizing:border-box;" +
        "border:3px dashed var(--ink-faint);border-radius:12px;aspect-ratio:1";
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", "Tuščia vieta: kas čia bus?");
      const q = document.createElement("span");
      q.textContent = "?";
      q.setAttribute("aria-hidden", "true");
      q.style.cssText = "font-family:var(--font-head);font-weight:900;line-height:1;" +
        "font-size:clamp(1.1rem,4.5vw,1.7rem);color:var(--ink-soft)";
      box.appendChild(q);
      return box;
    }

    function shell() {
      stage.innerHTML = `
        <div style="width:100%;max-width:30rem;min-width:0">
          <div id="ds-seq" role="group" aria-label="Seka" style="display:grid;gap:.35rem;align-items:center"></div>
          <p class="sim-note" id="ds-msg" style="margin:.6rem 0 0;min-height:2.6rem"></p>
        </div>`;
      controls.innerHTML = `
        <div id="ds-opts" role="group" aria-label="Kas eina toliau"
             style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem;width:100%;max-width:22rem;margin:0 auto"></div>`;
      seqEl = stage.querySelector("#ds-seq");
      msgEl = stage.querySelector("#ds-msg");
      optsEl = controls.querySelector("#ds-opts");
    }

    /* Taisyklė apskaičiuojama iš SEKOS, o ne įrašoma į config: kitaip
       paaiškinimas liktų apie pirmą pavyzdį ir po config pataisymo
       prieštarautų tam, ką vaikas mato (LL-33). */
    function ruleOf(t) {
      const ans = t.options[t.answer];
      const filled = t.seq.map((k) => (k === "?" ? ans : k));
      const n = filled.length;
      for (let p = 1; p <= Math.floor(n / 2); p += 1) {
        let ok = true;
        for (let j = 0; j + p < n; j += 1) {
          if (filled[j] !== filled[j + p]) { ok = false; break; }
        }
        if (ok) return filled.slice(0, p);
      }
      return filled.slice();
    }

    const COUNT_WORDS = { 1: "viena figūra", 2: "dvi figūros", 3: "trys figūros", 4: "keturios figūros" };

    function ruleSentence(group) {
      const names = group.map(tokenName);
      const head = names.length === 1
        ? names[0]
        : `${names.slice(0, -1).join(", ")} ir ${names[names.length - 1]}`;
      const count = COUNT_WORDS[names.length] || `${names.length} figūros`;
      /* Be žodžio „kartojasi“: su juo trijų figūrų sakinys perkopia 1–2 klasei
         skirtą 10 žodžių ribą (§6). Patį „kartojimąsi“ įvardija `concept.steps`. */
      return `Taisyklė: ${count} — ${head}.`;
    }

    function draw() {
      locked = false;
      const t = tasks[i];
      seqEl.style.gridTemplateColumns = `repeat(${t.seq.length}, minmax(0, 1fr))`;
      seqEl.innerHTML = "";
      t.seq.forEach((k) => seqEl.appendChild(k === "?" ? slotEl() : tokenEl(k)));

      const prompt = t.prompt || "Kas eina toliau?";
      msgEl.textContent = prompt;
      api.readout(prompt);
      api.note("Seką skaityk iš kairės į dešinę. Rask grupę, kuri kartojasi.");

      optsEl.innerHTML = "";
      t.options.forEach((opt, k) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn secondary";
        b.dataset.k = String(k);
        b.style.cssText = "box-sizing:border-box;min-width:0;min-height:72px;padding:.45rem;" +
          "display:grid;place-items:center;overflow:hidden";
        b.setAttribute("aria-label", `Atsakymas: ${tokenName(opt)}`);
        b.appendChild(tokenEl(opt, 64));
        b.addEventListener("click", () => answer(b, opt));
        optsEl.appendChild(b);
      });
    }

    const focusFirstOption = () => {
      const first = optsEl ? optsEl.querySelector("button") : null;
      if (first) first.focus();
    };

    /* Teisingas žetonas įrašomas į tuščią vietą — vaikas mato pilną seką,
       o ne vien žodį „Teisingai“ (grįžtamasis ryšys turi parodyti modelį). */
    function fillSlot(key) {
      const slot = seqEl.querySelector("[data-slot]");
      if (!slot) return;
      slot.removeAttribute("data-slot");
      slot.style.borderStyle = "solid";
      slot.style.borderColor = "var(--ok)";
      const tok = tokenEl(key);
      slot.innerHTML = "";
      while (tok.firstChild) slot.appendChild(tok.firstChild);
      slot.setAttribute("aria-label", `${tokenName(key)} — čia tinka`);
    }

    function answer(btn, opt) {
      if (!alive || locked) return;
      const t = tasks[i];

      if (opt !== t.options[t.answer]) {
        msgEl.textContent = "Ne visai. Palygink pirmą grupę su antra.";
        api.readout("Dar ne visai. Rask, kas kartojasi.");
        api.note("Pažiūrėk, kiek figūrų yra vienoje grupėje, ir lygink grupes.");
        if (!reduce) {
          btn.classList.add("wiggle");
          later(() => btn.classList.remove("wiggle"), 450);
        }
        // Fokusas lieka tame pačiame mygtuke: jis neperpiešiamas, todėl
        // naršyklė jo nemeta (LL-32).
        return;
      }

      locked = true;
      fillSlot(opt);
      const sentence = `Teisingai — ${tokenName(opt)}. ${ruleSentence(ruleOf(t))}`;
      api.readout(sentence);
      msgEl.textContent = ruleSentence(ruleOf(t));
      api.note("Seka kartojasi. Pasakyk taisyklę savais žodžiais.");
      api.speak(`${tokenName(opt)}. ${ruleSentence(ruleOf(t))}`);

      later(() => {
        i += 1;
        if (i < tasks.length) { draw(); focusFirstOption(); }
        else finish();
      }, 1100);
    }

    function finish() {
      api.readout("Visos sekos įveiktos. Sugalvok savo seką ir pasakyk ją draugui.");
      api.note("Tu moki rasti taisyklę. Dabar sugalvok savo seką iš dviejų figūrų.");
      stage.innerHTML = `
        <div style="text-align:center;max-width:30rem;padding:.4rem">
          <p style="font-family:var(--font-head);font-weight:900;font-size:1.3rem;margin:0 0 .35rem">Sekos įveiktos!</p>
          <p class="sim-note" style="margin:0">Sugalvok savo seką iš dviejų figūrų ir pasakyk ją draugui.</p>
        </div>`;
      controls.innerHTML = "";
      const again = document.createElement("button");
      again.type = "button";
      again.className = "btn ghost";
      again.textContent = "Peržiūrėti sekas dar kartą";
      again.addEventListener("click", () => {
        stopTimers();
        i = 0;
        shell();
        draw();
        focusFirstOption();
      });
      controls.appendChild(again);
      again.focus();
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    shell();
    if (!tasks.length) {
      stage.innerHTML = `<p class="sim-note">Sekų ruošiama.</p>`;
      controls.innerHTML = "";
      return () => { alive = false; stopTimers(); };
    }
    draw();

    return () => {
      alive = false;
      stopTimers();
    };
  },
};

/* ------------------------------------------------------------------ */
/* 4b. Seka pagal taisyklę (vaikas stato pats)                         */
/*                                                                    */
/* Skirtumas nuo `desningumai`: ten seka DUOTA ir klausiama, kas       */
/* toliau. Čia vaikas pats deda žetonus, o modelis tikrina jo statinį  */
/* KIEKVIENOJE grupėje, ne tik pirmoje. Todėl vaikas, sudėjęs vieną    */
/* teisingą grupę ir nustojęs, pamato, kad taisyklė toliau lūžta — tai */
/* klaidinga nuostata „sudėta teisingai, jei pirma grupė atitinka“.    */
/*                                                                    */
/* Sprendžiamumas be spalvos: kiekvienas žetonas turi FORMĄ, o ląstelė  */
/* rodo sutapimą su taisykle ir kontūru (ne vien atspalviu).           */
/*                                                                    */
/* `api.progress` — tik kai TEISINGAI sudėta VISA seka, o ne po        */
/* pirmos grupės (§4; LL-29, LL-17).                                  */
/* ------------------------------------------------------------------ */
const TPS_SHAPES = {
  apskritimas: (fill) => svgEl("circle", { cx: 24, cy: 24, r: 18, fill }),
  kvadratas: (fill) => svgEl("rect", { x: 6, y: 6, width: 36, height: 36, rx: 4, fill }),
  trikampis: (fill) => svgEl("polygon", { points: "24,4 44,42 4,42", fill }),
  staciakampis: (fill) => svgEl("rect", { x: 2, y: 13, width: 44, height: 22, rx: 4, fill }),
  rombas: (fill) => svgEl("polygon", { points: "24,3 45,24 24,45 3,24", fill }),
};

const sekaPagalTaisykle = {
  mount({ stage, controls, api, config }) {
    const tokens = config.tokens && typeof config.tokens === "object" ? config.tokens : {};
    const rule = (Array.isArray(config.rule) ? config.rule : []).filter((k) => tokens[k]);
    const S = config.sentences || {};
    const groups = Math.max(2, Math.min(4, Number(config.groups) || 3));
    const size = rule.length;
    const total = size * groups;

    if (!size || total < 4) {
      stage.innerHTML = `<p class="sim-note">Sekos ruošiamos.</p>`;
      controls.innerHTML = "";
      return () => {};
    }

    let placed = [];      // vaiko sudėti žetonai iš eilės
    let ownRule = [];     // režimas „Mano taisyklė“: vaiko sugalvota grupė
    let own = false;      // ar vaikas kuria savo taisyklę
    let reported = false; // api.progress — tik užbaigus VISĄ teisingą seką
    let rated = "";       // paskutinis grupės įvertinimas — kad balsas nekartotų

    controls.innerHTML = `
      <div id="st-picks" role="group" aria-label="Žetonai"
           style="display:grid;grid-template-columns:repeat(auto-fit,minmax(3.4rem,1fr));gap:.5rem;width:100%;max-width:24rem;margin:0 auto"></div>`;
    controls.insertAdjacentHTML("beforeend", `
      <button class="btn ghost" type="button" id="st-undo" style="min-width:min(8rem,100%)">Nuimk</button>
      <button class="btn secondary" type="button" id="st-reset" style="min-width:min(8rem,100%)">Iš naujo</button>`);
    const pickEl = controls.querySelector("#st-picks");
    controls.querySelector("#st-undo").addEventListener("click", () => undo());
    controls.querySelector("#st-reset").addEventListener("click", () => reset());

    const tokenName = (key) => {
      const t = tokens[key];
      return t && t.label ? t.label : String(key);
    };

    function tokenNode(key, maxw = null) {
      const t = tokens[key];
      const box = document.createElement("span");
      box.style.cssText = "display:grid;place-items:center;min-width:0;line-height:1";
      if (!t || !TPS_SHAPES[t.shape]) {
        // Be paletės žetono piešti negalima — bet tuščio langelio irgi negalima
        // palikti, nes vaikas nematytų, kas ten įdėta.
        box.textContent = tokenName(key);
        box.style.fontSize = "0.92rem";
        box.setAttribute("role", "img");
        box.setAttribute("aria-label", tokenName(key));
        return box;
      }
      const svg = svgEl("svg", { viewBox: "0 0 48 48", "aria-hidden": "true", focusable: "false" });
      const shape = TPS_SHAPES[t.shape](t.fill || "var(--sky)");
      shape.setAttribute("stroke", "var(--ink)");
      shape.setAttribute("stroke-width", "3");
      shape.setAttribute("stroke-linejoin", "round");
      svg.appendChild(shape);
      svg.style.cssText = "display:block;width:100%;height:auto;max-width:" + (maxw ? `${maxw}px` : "100%");
      box.appendChild(svg);
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", tokenName(key));
      return box;
    }

    /** Kuri žetonai privalo stovėti ląstelėje `i`. */
    function expected(i) {
      const pattern = own ? ownRule : rule;
      if (!pattern.length) return null;
      return pattern[i % size];
    }

    const groupRange = (g) => [g * size, g * size + size - 1];

    /** Grupės įvertinimas: sutampa / skiriasi / dar nepilna. */
    function verdictOf(g) {
      const [from, to] = groupRange(g);
      const filled = placed.slice(from, to + 1);
      let differs = -1;
      for (let k = 0; k < filled.length; k += 1) {
        if (expected(from + k) && filled[k] !== expected(from + k)) { differs = from + k; break; }
      }
      const complete = filled.length === size;
      return { filled, complete, differs };
    }

    let ruleEl = null;
    let groupsEl = null;

    function shell() {
      stage.innerHTML = `
        <div style="width:100%;max-width:30rem;min-width:0;display:grid;gap:.45rem">
          <div id="st-rule" role="group" aria-label="Taisyklė" style="display:flex;gap:.3rem;align-items:center;justify-content:center;flex-wrap:wrap"></div>
          <div id="st-groups" style="display:grid;gap:.5rem;min-width:0"></div>
        </div>`;
      ruleEl = stage.querySelector("#st-rule");
      groupsEl = stage.querySelector("#st-groups");
    }

    /* Žetonų mygtukai — atskira juosta, kad „Nuimk“ ir „Iš naujo“ liktų
       matomi ir tada, kai juosta persikelia į dvi eiles (360 px). */
    function paintPicker() {
      pickEl.innerHTML = "";
      Object.keys(tokens).filter((k) => tokens[k]).forEach((key) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn secondary";
        b.dataset.token = key;
        b.style.cssText = "box-sizing:border-box;min-width:0;min-height:72px;padding:.4rem;" +
          "display:grid;place-items:center;overflow:hidden";
        b.setAttribute("aria-label", `Įdėk ${tokenName(key)}`);
        b.appendChild(tokenNode(key, 56));
        b.addEventListener("click", () => place(key));
        pickEl.appendChild(b);
      });
    }

    function paintRuleRow() {
      ruleEl.innerHTML = "";
      const cap = document.createElement("span");
      cap.style.cssText = "font-size:1rem;font-weight:800;color:var(--ink-soft)";
      cap.textContent = own ? "Tavo taisyklė:" : "Taisyklė:";
      ruleEl.appendChild(cap);
      const pattern = own ? ownRule : rule;
      if (!pattern.length) {
        const q = document.createElement("span");
        q.style.cssText = "font-size:1rem;font-weight:800;color:var(--ink-soft)";
        q.textContent = "sudėk tris žetonus";
        ruleEl.appendChild(q);
        return;
      }
      pattern.forEach((key) => {
        const w = tokenNode(key, 34);
        w.style.width = "2rem";
        ruleEl.appendChild(w);
      });
    }

    function paintGroups() {
      groupsEl.innerHTML = "";
      for (let g = 0; g < groups; g += 1) {
        const wrap = document.createElement("div");
        wrap.style.cssText = "display:grid;gap:.2rem;min-width:0";
        wrap.setAttribute("role", "group");
        wrap.setAttribute("aria-label", `${g + 1} grupė`);
        wrap.dataset.group = String(g);

        const cap = document.createElement("p");
        cap.style.cssText = "margin:0;font-size:1rem;font-weight:800;color:var(--ink-soft)";
        cap.textContent = `${g + 1} grupė`;
        wrap.appendChild(cap);

        const row = document.createElement("div");
        row.style.cssText = `display:grid;grid-template-columns:repeat(${size},minmax(0,1fr));gap:.35rem;min-width:0`;

        for (let k = 0; k < size; k += 1) {
          const i = g * size + k;
          const want = expected(i);
          const got = placed[i];
          const cell = document.createElement("span");
          cell.dataset.cell = String(i);
          cell.style.cssText = "display:grid;place-items:center;min-width:0;box-sizing:border-box;" +
            "border-radius:12px;aspect-ratio:1;padding:.15rem;" +
            "border:3px solid var(--line);background:var(--paper)";

          if (got) {
            cell.style.borderStyle = "solid";
            cell.style.borderColor = want && got === want ? "var(--ok)" : "var(--warn)";
            cell.appendChild(tokenNode(got));
            cell.setAttribute("role", "img");
            cell.setAttribute("aria-label",
              `${g + 1} grupė, ${k + 1} vieta: ${tokenName(got)}` +
              (want && got === want ? " — atitinka taisyklę" : want ? " — skiriasi nuo taisyklės" : ""));
          } else if (own && ownRule.length) {
            // Savo taisyklės režime likusias vietas užpildo modelis — būtent taip
            // vaikas pamato, kad jo grupė kartojasi, o ne baigiasi.
            cell.style.borderStyle = "dashed";
            cell.appendChild(tokenNode(ownRule[i % size]));
            cell.style.opacity = ".55";
            cell.setAttribute("role", "img");
            cell.setAttribute("aria-label",
              `${g + 1} grupė, ${k + 1} vieta: ${tokenName(ownRule[i % size])} — tęsia tavo taisyklę`);
          } else {
            cell.style.borderStyle = "dashed";
            const q = document.createElement("span");
            q.textContent = String(k + 1);
            q.setAttribute("aria-hidden", "true");
            q.style.cssText = "font-family:var(--font-head);font-weight:900;line-height:1;" +
              "font-size:clamp(1rem,4vw,1.4rem);color:var(--ink-soft)";
            cell.appendChild(q);
            cell.setAttribute("aria-label", `${g + 1} grupė, ${k + 1} vieta: tuščia`);
          }
          row.appendChild(cell);
        }
        wrap.appendChild(row);

        const verdict = document.createElement("p");
        verdict.className = "sim-note";
        verdict.dataset.group = String(g);
        verdict.style.cssText = "margin:0;text-align:left;font-size:1rem;min-height:1.2rem";
        const v = verdictOf(g);
        if (own) {
          verdict.textContent = ownRule.length ? "Tavo taisyklė kartojasi." : "Dėk po žetoną — tavo taisyklė bus pirma grupė.";
        } else if (v.differs >= 0) {
          verdict.textContent = "Skiriasi nuo taisyklės — palygink su eilute viršuje.";
          verdict.style.color = "color-mix(in srgb, var(--warn) 55%, var(--ink))";
        } else if (v.complete) {
          verdict.textContent = "Atitinka taisyklę.";
          verdict.style.color = "color-mix(in srgb, var(--ok) 55%, var(--ink))";
        } else {
          verdict.textContent = "Dar nepilna.";
        }
        wrap.appendChild(verdict);
        groupsEl.appendChild(wrap);
      }
    }

    function paint() {
      paintRuleRow();
      paintGroups();
    }

    /** Pirmoji grupė, kuri jau skiriasi nuo taisyklės (arba -1). */
    function firstBroken() {
      for (let g = 0; g < groups; g += 1) {
        if (verdictOf(g).differs >= 0) return g;
      }
      return -1;
    }

    function place(key) {
      if (own && ownRule.length && placed.length >= size) {
        // Savo taisyklė jau sudėta — modelis ją tęsia, keisti nereikia.
        api.readout("Tavo taisyklė jau sudėta. Spausk „Iš naujo“.");
        return;
      }
      if (placed.length >= total) {
        api.note("Seka pilna. Nuimk žetoną arba spausk „Iš naujo“.");
        api.readout("Seka jau pilna.");
        return;
      }
      placed.push(key);
      if (own && !ownRule.length && placed.length === size) ownRule = placed.slice();
      paint();

      const broken = own ? -1 : firstBroken();
      if (own && ownRule.length) {
        api.readout("Tavo taisyklė kartojasi tris kartus.");
        api.note("Štai kaip tavo taisyklė atrodo toliau. Gali spausk „Iš naujo“.");
        api.speak(S.ownDone || "");
        return;
      }
      if (broken >= 0) {
        api.readout(`${broken + 1} grupė skiriasi nuo taisyklės.`);
        api.note("Žetonas nesutampa su taisyklės vieta. Nuimk jį arba tęsk toliau.");
        if (rated !== `off${broken}`) { rated = `off${broken}`; api.speak(S.off || ""); }
        return;
      }
      const here = verdictOf(Math.min(groups - 1, Math.floor((placed.length - 1) / size)));
      if (here.complete) {
        api.readout(`${Math.floor((placed.length - 1) / size) + 1} grupė atitinka taisyklę.`);
        api.note(placed.length === total ? "" : "Toliau — kita grupė. Taisyklė ta pati.");
        if (rated !== `ok`) { rated = "ok"; api.speak(S.ok || ""); }
      } else {
        api.readout(`Įdėta ${placed.length} iš ${total}.`);
        api.note("Taisyklė kartojasi kiekvienoje grupėje, ne tik pirmoje.");
      }

      if (placed.length === total && firstBroken() < 0) win();
    }

    function win() {
      const goal = document.createElement("p");
      goal.className = "sim-note";
      goal.style.cssText = "margin:.4rem 0 0;text-align:center;font-size:1rem;font-weight:800;color:var(--ink)";
      goal.textContent = "Sudėta! Taisyklė laikosi kiekvienoje grupėje.";
      groupsEl.appendChild(goal);
      api.readout("Sudėta! Taisyklė laikosi kiekvienoje grupėje.");
      api.note("Dabar sugalvok savo taisyklę ir sudėk ją taip pat.");
      api.speak(S.win || "");
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
      if (!controls.querySelector("#st-own")) {
        const ownBtn = document.createElement("button");
        ownBtn.type = "button";
        ownBtn.className = "btn secondary";
        ownBtn.id = "st-own";
        ownBtn.textContent = "Sugalvok savo taisyklę";
        ownBtn.style.cssText = "min-width:min(12rem,100%)";
        ownBtn.addEventListener("click", () => {
          own = true;
          ownRule = [];
          placed = [];
          rated = "";
          paint();
          api.readout("Dėk tris žetonus — tai bus tavo taisyklė.");
          api.note("Kai sudėsi tris, modelis tavo taisyklę pakartos tris kartus.");
          api.speak(S.own || "");
        });
        controls.appendChild(ownBtn);
      }
    }

    function undo() {
      if (!placed.length) {
        api.note("Nieko nėra nuimti — seka dar tuščia.");
        return;
      }
      if (own && ownRule.length && placed.length === ownRule.length) ownRule = [];
      placed.pop();
      rated = "";
      paint();
      api.readout(`Liko ${placed.length} žetonai.`);
      api.note("Gali dėti iš naujo.");
    }

    function reset() {
      placed = [];
      ownRule = [];
      own = false;
      rated = "";
      const ownBtn = controls.querySelector("#st-own");
      if (ownBtn) ownBtn.remove();
      paint();
      api.readout(S.start || "Taisyklė: sudėk ją tris kartus.");
      api.note("Pradedam iš naujo. Taisyklė ta pati.");
      api.speak(S.again || "");
    }

    shell();
    paintPicker();
    paint();
    api.readout(S.start || "Taisyklė: sudėk ją grupė po grupės.");
    api.note("Dėk po vieną žetoną iš kairės į dešinę. Taisyklė kartojasi.");
    api.speak(S.start || "");

    return () => {
      pickEl.innerHTML = "";
    };
  },
};

/* ------------------------------------------------------------------ */
/* 5. Laikrodis su sujungtomis rodyklėmis                              */
/*                                                                    */
/* Modelis: ilgoji apeina vieną ratą, trumpoji pasislenka lygiai per   */
/* vieną skaičių. Vienas kintamasis — kiek ratų pasukta.               */
/* ------------------------------------------------------------------ */
const laikrodisSujungtosRodykles = {
  mount({ stage, controls, api, config }) {
    const startHour = Math.min(12, Math.max(1, Number(config.startHour) || 12));
    const words = Array.isArray(config.words) ? config.words : [];
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let turns = 0;          // kiek ratų pasukta nuo pradžios
    let locked = true;      // kol vaikas nespėjo, rodyklės nesisuka
    let guess = null;       // vaiko spėjimas: 0 — vienas skaičius, 1 — visas ratas, 2 — vietoje
    let compared = false;   // spėjimas lyginamas su rezultatu vieną kartą — po pirmo rato
    let lastMsg = "";       // sim-note keičiamas tik pasikeitus (ta pati taisyklė kaip LL-14)
    let raf = 0;
    let dragAngle = null;
    let reported = false;
    // Animacijos metu paint() būna iškviečiamas kiekvieną kadrą (~86 k./ratą).
    // aria-live sritis neturi kartoti to paties 86 kartus — pranešam tik kai
    // pasikeičia reikšmė. Ta pati taisyklė galioja ir fokusuoto paveikslo žymai.
    let lastReadout = "";
    let lastLabel = "";

    const hourOf = () => 1 + (((startHour - 1 + Math.floor(turns)) % 12) + 12) % 12;
    const fracOf = () => turns - Math.floor(turns);
    const wordOf = (h) => words[h - 1] || `${h} ${h === 1 ? "valanda" : "valandos"}`;

    stage.innerHTML = `
      <div style="width:100%;max-width:24rem;margin:0 auto;text-align:center">
        <svg id="lk-svg" viewBox="0 0 360 360" width="100%" role="img" tabindex="0"
             aria-label="Laikrodis su dviem sujungtomis rodyklėmis"
             style="display:block;touch-action:none;cursor:grab;outline-offset:4px"></svg>
        <p id="lk-digital" style="font-family:var(--font-head);font-weight:900;font-size:1.5rem;margin:.35rem 0 0">12 val.</p>
        <p class="sim-note" id="lk-msg"></p>
      </div>`;

    controls.innerHTML = `
      <div id="lk-guess" style="display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center;max-width:34rem">
        <button class="btn secondary" data-g="0">Pasislinks per vieną skaičių</button>
        <button class="btn secondary" data-g="1">Apeis visą ratą</button>
        <button class="btn secondary" data-g="2">Stovės vietoje</button>
      </div>
      <div id="lk-turn" style="display:none;gap:.6rem;flex-wrap:wrap;justify-content:center;align-items:center">
        <button class="btn" id="lk-one">Pasūk vieną ratą</button>
        <button class="btn ghost" id="lk-reset">Iš naujo</button>
      </div>`;

    const svg = stage.querySelector("#lk-svg");
    const digital = stage.querySelector("#lk-digital");
    const msg = stage.querySelector("#lk-msg");

    const GUESS_TEXT = ["Pasislinks per vieną skaičių", "Apeis visą ratą", "Stovės vietoje"];
    const guessText = () => (guess === null ? "" : GUESS_TEXT[guess] || "");

    // Paaiškinimas po simuliacija nėra aria-live, bet ir jo neverta perrašinėti
    // kiekviename animacijos kadre — keičiam tik pasikeitus tekstui.
    function setMsg(text) {
      if (text === lastMsg) return;
      lastMsg = text;
      msg.textContent = text;
    }

    /* --- ciferblatas ------------------------------------------------- */
    svg.appendChild(svgEl("circle", { cx: 180, cy: 180, r: 156, fill: "var(--paper-2)", stroke: "var(--line)", "stroke-width": 6 }));

    for (let h = 1; h <= 12; h += 1) {
      const a = (h * 30 * Math.PI) / 180;
      const x1 = 180 + Math.sin(a) * 142;
      const y1 = 180 - Math.cos(a) * 142;
      const x2 = 180 + Math.sin(a) * 152;
      const y2 = 180 - Math.cos(a) * 152;
      svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: "var(--ink-faint)", "stroke-width": 3, "stroke-linecap": "round" }));

      const label = svgEl("text", {
        x: 180 + Math.sin(a) * 116,
        y: 180 - Math.cos(a) * 116 + 8,
        "text-anchor": "middle",
        fill: "var(--ink-soft)",
        "font-size": 22,
        "font-family": "system-ui",
        "font-weight": 700,
      });
      label.textContent = h;
      svg.appendChild(label);
    }

    // Tikslas: vieta, kur turi sustoti ilgoji, kai ratas baigtas.
    svg.appendChild(svgEl("circle", {
      cx: 180, cy: 180 - 116, r: 20, fill: "none",
      stroke: "var(--mint)", "stroke-width": 4, "stroke-dasharray": "5 6",
    }));

    const shortG = svgEl("g", {});
    shortG.appendChild(svgEl("line", {
      x1: 180, y1: 180, x2: 180, y2: 118,
      stroke: "var(--ink)", "stroke-width": 13, "stroke-linecap": "round",
    }));

    const longG = svgEl("g", {});
    longG.appendChild(svgEl("line", {
      x1: 180, y1: 180, x2: 180, y2: 86,
      stroke: "var(--accent)", "stroke-width": 5, "stroke-linecap": "round",
    }));
    longG.appendChild(svgEl("path", { d: "M180 72 L189 96 L171 96 Z", fill: "var(--accent)" }));

    svg.appendChild(shortG);
    svg.appendChild(longG);
    svg.appendChild(svgEl("circle", { cx: 180, cy: 180, r: 9, fill: "var(--ink)" }));

    /* --- būsena ------------------------------------------------------ */
    function sayReadout(text) {
      if (text === lastReadout) return;
      lastReadout = text;
      api.readout(text);
    }

    function paint() {
      const h = hourOf();
      const frac = fracOf();
      longG.setAttribute("transform", `rotate(${frac * 360} 180 180)`);
      shortG.setAttribute("transform", `rotate(${(h % 12) * 30 + frac * 30} 180 180)`);
      digital.textContent = `${h} val.`;
      const label = `Laikrodis: ${wordOf(h)}. Ilgoji rodyklė ${frac < 0.001 ? "ties 12" : "dar sukasi"}.`;
      if (label !== lastLabel) { lastLabel = label; svg.setAttribute("aria-label", label); }

      if (locked) return;
      if (frac > 0.001) {
        sayReadout("Ratas nebaigtas");
        setMsg(guess === null
          ? "Ilgoji dar neapėjo viso rato. Trumpoji dar tarp skaičių."
          : `Spėjai: „${guessText()}“. Ilgoji dar neapėjo viso rato.`);
      } else {
        sayReadout(wordOf(h));
        setMsg(turns === 0
          ? "Ilgoji ties 12. Suk ją per visą ratą."
          : "Ratas baigtas: ilgoji ties 12, trumpoji stovi ties skaičiumi.");
      }
    }

    // Spėjimas yra duomuo, ne durys: po pirmo užbaigto rato jis palyginamas
    // su tuo, kas įvyko (LL-15). Nekartojama kas ratą — tik pirmą kartą.
    // Palyginama tik tada, kai ratas tikrai apėjo (paspaudimas be judesio — ne).
    function guessResult(h) {
      if (compared || guess === null || Math.floor(turns) < 1) return "";
      compared = true;
      const what = guess === 0
        ? "Spėjai, kad trumpoji pasislinks per vieną skaičių. Taip ir įvyko."
        : `Spėjai, kad ${guessText().toLowerCase()}. Pažiūrėk į trumpąją: ji pasislinko per vieną skaičių.`;
      return `${what} Dabar ji ties ${h}.`;
    }

    function afterRound() {
      paint();
      const h = hourOf();
      const cmp = guessResult(h);
      setMsg(cmp || (turns === 0
        ? "Laikrodis vėl rodo 12. Suk ilgąją per visą ratą."
        : "Ratas baigtas: ilgoji ties 12, trumpoji stovi ties skaičiumi."));
      if (cmp) sayReadout(cmp);
      api.speak(wordOf(h), { rate: 0.9 });
      if (!reported && Math.floor(turns) >= 1) { reported = true; api.progress({ correct: true }); }
    }

    // Sukama po truputį; arti sveiko rato reikšmė prisegama, kad 12 smūgių
    // klaviatūra tikrai baigtų ratą (0,9999… nėra „beveik baigtas“).
    function applyTurns(d) {
      turns += d;
      const near = Math.round(turns);
      if (Math.abs(turns - near) < 0.004) turns = near;
    }

    /* --- sukimas ----------------------------------------------------- */
    function angleAt(evt) {
      const rect = svg.getBoundingClientRect();
      const dx = evt.clientX - (rect.left + rect.width / 2);
      const dy = evt.clientY - (rect.top + rect.height / 2);
      return (Math.atan2(dx, -dy) * 180) / Math.PI;
    }

    function onDown(evt) {
      if (locked) {
        setMsg("Pirma pasakyk, ką galvoji.");
        return;
      }
      dragAngle = angleAt(evt);
      svg.style.cursor = "grabbing";
      if (svg.setPointerCapture) { try { svg.setPointerCapture(evt.pointerId); } catch { /* neprivaloma */ } }
    }

    function onMove(evt) {
      if (dragAngle === null) return;
      const ang = angleAt(evt);
      let d = ang - dragAngle;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      dragAngle = ang;
      applyTurns(d / 360);
      paint();
    }

    function onUp() {
      if (dragAngle === null) return;
      dragAngle = null;
      svg.style.cursor = "grab";
      if (fracOf() <= 0.001) afterRound();
      else { paint(); api.note("Pasuk dar — kol ilgoji neapėjo viso rato, valanda dar nepasikeitė."); }
    }

    function onKey(evt) {
      if (evt.key !== "ArrowRight" && evt.key !== "ArrowLeft") return;
      evt.preventDefault();
      if (locked) { setMsg("Pirma pasakyk, ką galvoji."); return; }
      applyTurns((evt.key === "ArrowRight" ? 1 : -1) / 12);
      paint();
      if (fracOf() <= 0.001) afterRound();
    }

    function oneRound() {
      if (locked || raf) return;
      const target = Math.floor(turns + 1e-6) + 1;
      if (reduce) { turns = target; afterRound(); return; }
      const from = turns;
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / 1400);
        turns = from + (target - from) * k;
        paint();
        if (k < 1) raf = requestAnimationFrame(step);
        else { raf = 0; turns = target; afterRound(); }
      };
      raf = requestAnimationFrame(step);
    }

    svg.addEventListener("pointerdown", onDown);
    svg.addEventListener("pointermove", onMove);
    svg.addEventListener("pointerup", onUp);
    svg.addEventListener("pointercancel", onUp);
    svg.addEventListener("keydown", onKey);

    /* --- spėjimas prieš pirmą judesį -------------------------------- */
    // Spėjimas neužrakina ir neatskleidžia atsakymo: pasirinkęs vaikas sukasi
    // pats, o palyginimas ateina po pirmo rato (guessResult).
    controls.querySelectorAll("[data-g]").forEach((b) => {
      b.addEventListener("click", () => {
        guess = Number(b.dataset.g);
        controls.querySelector("#lk-guess").style.display = "none";
        controls.querySelector("#lk-turn").style.display = "flex";
        locked = false;
        paint();
        setMsg(`Spėjai: „${guessText()}“. Dabar suk ilgąją per visą ratą.`);
        svg.focus();
      });
    });

    controls.querySelector("#lk-one").addEventListener("click", oneRound);
    controls.querySelector("#lk-reset").addEventListener("click", () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      turns = 0;
      paint();
      setMsg("Pradedam iš naujo. Suk ilgąją rodyklę.");
    });

    paint();
    api.readout("Ką pasidarys trumpoji, kai ilgoji apeis visą ratą? Pasakyk, tada suk.");

    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  },
};

/* ------------------------------------------------------------------ */
/* 6. Lygybė su svarstyklėmis                                          */
/*                                                                    */
/* Modelis: „=“ žymi būseną „abi pusės lygios“, o ne veiksmą           */
/* „suskaičiuok ir parašyk atsakymą“. Sija nustoja svyruoti tik        */
/* vienoje vietoje, todėl nuostata „sudėk abu duotus skaičius“ tampa   */
/* matoma, o ne paaiškinama žodžiais (McNeil ir Alibali, 2005).         */
/* ------------------------------------------------------------------ */
const svarstyklesLygybe = {
  mount({ stage, controls, api, config }) {
    const known = Math.max(1, Math.min(10, Number(config.known ?? 5)));
    const whole = Math.max(1, Math.min(20, Number(config.whole ?? 8)));
    const maxBox = Math.max(1, Math.min(20, Number(config.maxBox ?? 10)));
    const say = config.sentences || {};
    // Klausimas prieš pirmą judesį. Sąmoningai NE config rakte: jo balsas
    // netariamas (kvietimas skaityti yra `aria-live`), o garso vartai
    // reikalautų įrašo, kurį vaikas išgirstų niekada (LL-104). Todėl vienas
    // šaltinis — kodo konstanta.
    const PROMPT = "Kiek kubelių reikia įdėti? Pirmiausia spėk.";
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const CX = 180;        // ašis
    const BEAM_Y = 76;     // sijos aukštis
    const HALF = 110;      // sijos rankos ilgis
    const PLATE_Y = 166;   // lėkštės viršutinė linija

    let box = 0;           // kiek kubelių įdėta (vienintelis kintamasis)
    let locked = true;     // kol vaikas nepasakė spėjimo, dėti negalima
    let guess = null;      // vaiko spėjimas: kiek kubelių dėžutėje
    let compared = false;  // spėjimas palyginamas su tuo, kas įvyko, vieną kartą
    let flipped = false;   // ta pati būsena perskaityta kita kryptimi
    let reported = false;
    let lastSaid = "";

    const diff = () => known + box - whole;
    // SVGs `rotate(+a)` sukasi pagal laikrodį: kairysis galas KYLA, dešinysis LEIDŽIASI.
    // Todėl ženklas turi būti atvirkštinis skirtumui — kai dešinė sunkesnė (diff < 0),
    // dešinė turi leistis. Anksčiau ženklas buvo teigiamas, todėl svarstyklės
    // rodydavo atvirkščią pusę (rado publikavimo agentas, #35).
    const angle = () => Math.max(-12, Math.min(12, -1.6 * diff()));

    stage.innerHTML = `
      <div id="sv-wrap" tabindex="0" role="group" aria-label="Svarstyklės"
           style="width:100%;max-width:24rem;margin:0 auto;text-align:center;outline-offset:4px">
        <svg id="sv-svg" viewBox="0 0 360 320" width="100%" role="img"
             aria-label="Svarstyklės su dviem lėkštėmis"></svg>
        <p id="sv-card" style="font-family:var(--font-head);font-weight:900;font-size:1.8rem;margin:.45rem 0 0;letter-spacing:.02em">${known} + ▢ = ${whole}</p>
        <p class="sim-note" id="sv-msg"></p>
      </div>`;

    // Spėjimo mygtukai generuojami iš konfigūracijos: modulis gali turėti
    // dešimtį galimų kiekų, o sąrašas turi likti vienas šaltinis (LL-26).
    const guessChoices = Array.from({ length: Math.min(maxBox, 10) + 1 }, (_, i) => i);
    controls.innerHTML = `
      <div id="sv-guess" style="display:grid;gap:.45rem;justify-items:center;max-width:34rem;margin:0 auto">
        <p id="sv-guess-q" style="margin:0;font-family:var(--font-head);font-weight:800;font-size:1.02rem;line-height:1.3;text-align:center">${PROMPT}</p>
        <div style="display:flex;gap:.4rem;flex-wrap:wrap;justify-content:center">
          ${guessChoices.map((n) => `<button class="btn secondary" type="button" data-guess="${n}" `
            + `aria-label="Spėju ${n} kubelių" style="min-width:48px;min-height:48px">${n}</button>`).join("")}
        </div>
      </div>
      <div id="sv-tools" style="display:none;gap:.6rem;flex-wrap:wrap;justify-content:center;align-items:center">
        <button class="btn" id="sv-plus">Įdėk 1</button>
        <button class="btn secondary" id="sv-minus">Išimk 1</button>
        <button class="btn secondary" id="sv-flip">Perskaityk kitaip</button>
        <button class="btn ghost" id="sv-reset">Iš naujo</button>
      </div>`;

    const wrap = stage.querySelector("#sv-wrap");
    const svg = stage.querySelector("#sv-svg");
    const card = stage.querySelector("#sv-card");
    const msg = stage.querySelector("#sv-msg");
    const flipBtn = controls.querySelector("#sv-flip");

    /* --- pastatymas --------------------------------------------------- */
    const cube = (x, y) => svgEl("rect", {
      x, y, width: 14, height: 14, rx: 3, fill: "var(--sky)",
    });
    const thread = (parent, x1, x2) => {
      parent.appendChild(svgEl("line", {
        x1, y1: BEAM_Y, x2, y2: PLATE_Y, stroke: "var(--ink-faint)", "stroke-width": 2,
      }));
    };
    const plate = (parent, x) => {
      parent.appendChild(svgEl("rect", {
        x, y: PLATE_Y, width: 128, height: 8, rx: 4, fill: "var(--line)",
      }));
    };
    const rows = (parent, n, x0) => {
      for (let i = 0; i < n; i += 1) {
        parent.appendChild(cube(x0 + (i % 5) * 16, PLATE_Y - 14 - Math.floor(i / 5) * 16));
      }
    };

    // stovas
    svg.appendChild(svgEl("rect", { x: 132, y: 300, width: 96, height: 8, rx: 4, fill: "var(--line)" }));
    svg.appendChild(svgEl("line", { x1: CX, y1: BEAM_Y, x2: CX, y2: 300, stroke: "var(--line)", "stroke-width": 8 }));

    // 10 taškų juosta: kiek kubelių įdėta
    const strip = svgEl("g", {});
    strip.appendChild(svgEl("rect", {
      x: 146, y: 86, width: 24, height: 124, rx: 8,
      fill: "var(--paper-2)", stroke: "var(--line)", "stroke-width": 2,
    }));
    const dots = [];
    for (let i = 0; i < 10; i += 1) {
      const c = svgEl("circle", { cx: 158, cy: 96 + i * 11, r: 4, fill: "var(--paper)", stroke: "var(--ink-faint)", "stroke-width": 1.5 });
      dots.push(c);
      strip.appendChild(c);
    }
    svg.appendChild(strip);

    // kairė lėkštė: known kubeliai ir uždara dėžutė
    const panL = svgEl("g", {});
    thread(panL, 70, 10);
    thread(panL, 70, 130);
    plate(panL, 6);
    rows(panL, known, 10);

    const boxX = 10 + Math.min(known, 5) * 16;
    const boxG = svgEl("g", { tabindex: "0", role: "button", "aria-label": "Dėžutė" });
    // Nematomas 64 × 64 vienetų laukas: 360 px ekrane SVG susitraukia ~0,83×,
    // todėl 48 px lietimo taikiniui reikia didesnio nei pati dėžutė ploto.
    boxG.appendChild(svgEl("rect", {
      x: boxX - 10, y: PLATE_Y - 56, width: 64, height: 64, fill: "rgba(0,0,0,0)",
    }));
    boxG.appendChild(svgEl("rect", {
      x: boxX, y: PLATE_Y - 48, width: 44, height: 48, rx: 6,
      fill: "var(--paper-2)", stroke: "var(--ink-soft)", "stroke-width": 2.5, "stroke-dasharray": "5 4",
    }));
    const boxGlyph = svgEl("text", {
      x: boxX + 22, y: PLATE_Y - 15, "text-anchor": "middle",
      fill: "var(--ink-soft)", "font-size": 19, "font-weight": 700, "font-family": "system-ui",
    });
    boxGlyph.textContent = "▢";
    boxG.appendChild(boxGlyph);
    svg.appendChild(panL);
    panL.appendChild(boxG);

    // dešinė lėkštė: whole kubeliai
    const panR = svgEl("g", {});
    thread(panR, 290, 230);
    thread(panR, 290, 350);
    plate(panR, 226);
    rows(panR, whole, 230);
    svg.appendChild(panR);

    // sija ir ašis
    const beam = svgEl("g", {});
    beam.appendChild(svgEl("line", {
      x1: CX - HALF, y1: BEAM_Y, x2: CX + HALF, y2: BEAM_Y,
      stroke: "var(--ink)", "stroke-width": 8, "stroke-linecap": "round",
    }));
    svg.appendChild(beam);
    svg.appendChild(svgEl("path", { d: `M${CX} 58 L194 86 L166 86 Z`, fill: "var(--ink-soft)" }));
    svg.appendChild(svgEl("circle", { cx: CX, cy: BEAM_Y, r: 6, fill: "var(--ink)" }));

    if (!reduce) {
      // Pakrypimas pereinamas, bet atsiliepimas niekada nelaukia animacijos.
      [panL, panR, beam].forEach((g) => g.setAttribute("style", "transition:transform .22s ease-out"));
    }

    /* --- būsena ------------------------------------------------------- */
    // Proza — iš `sim.config.sentences` (LL-42): ekrane ir garse tas pats
    // sakinys turi vieną šaltinį. Atsarginis tekstas suformuluotas kitais
    // žodžiais ir pasirodo tik tada, kai modulis sakinio nepateikė.
    const line = (key, fallback) => String(say[key] || fallback || "").trim();
    function sayOnce(key) {
      const t = say[key];
      if (!t || lastSaid === key) return;
      lastSaid = key;
      api.speak(t);
    }

    /* Spėjimas yra duomuo, o ne durys (LL-15): jis palyginamas su tuo, kas
       įvyko, pirmos lygybės metu ir tik vieną kartą. Skaičiai — modelio, ne
       teksto: kai vaikas jau pasiekė lygybę, pasakymas „dėžutėje tiek“
       nebeatstoja atsakymo, o paaiškina, kuo prognozė skyrėsi. */
    function guessResult() {
      if (compared || guess === null || diff() !== 0) return "";
      compared = true;
      if (guess === box) return `Spėjai ${guess}. Tiek pat, kiek dėžutėje.`;
      return guess > box
        ? `Spėjai ${guess}, o dėžutėje ${box}. Prognozė buvo didesnė.`
        : `Spėjai ${guess}, o dėžutėje ${box}. Prognozė buvo mažesnė.`;
    }

    function feedback() {
      const d = diff();
      if (locked) {
        api.readout(PROMPT);
        return;
      }
      if (d > 0) {
        api.readout(line("kaire", "Kairėje daugiau."));
        msg.textContent = box === 0 ? "Dėžutė tuščia. Įdėk kubelį." : "Per daug. Išimk po vieną.";
        sayOnce("kaire");
      } else if (d < 0) {
        api.readout(line("desine", "Dešinėje daugiau."));
        msg.textContent = box === 0 ? "Dėžutė tuščia. Įdėk kubelį." : "Dar trūksta.";
        sayOnce("desine");
      } else {
        const cmp = guessResult();
        const head = line(flipped ? "ta-pati" : "lygios", flipped ? "Ta pati lygybė." : "Abi pusės lygios.");
        // Spėjimas papildo, o ne pakeičia pagrindinį sakinį: lygybė lieka
        // pasakyta, o palyginimas — prie jos (LL-15). Skaičiai — modelio.
        api.readout(cmp ? `${head} ${cmp}` : head);
        msg.textContent = cmp || `${known} ir ${box} yra ${whole}. Abi pusės lygios.`;
        sayOnce(flipped ? "ta-pati" : "lygios");
        if (!reported) { reported = true; api.progress({ correct: true }); }
      }
    }

    function paint() {
      const a = angle();
      const rad = (a * Math.PI) / 180;
      const place = (g, d) => {
        const dx = d * Math.cos(rad) - d;
        const dy = d * Math.sin(rad);
        g.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
      };
      beam.setAttribute("transform", `rotate(${a} ${CX} ${BEAM_Y})`);
      place(panL, -HALF);
      place(panR, HALF);

      dots.forEach((c, i) => {
        const on = i < box;
        c.setAttribute("fill", on ? "var(--accent)" : "var(--paper)");
        c.setAttribute("stroke", on ? "var(--accent)" : "var(--ink-faint)");
      });

      const d = diff();
      card.textContent = d === 0
        ? (flipped ? `${whole} = ${known} + ${box}` : `${known} + ${box} = ${whole}`)
        : `${known} + ▢ = ${whole}`;

      const relation = d > 0 ? "Kairė sunkesnė" : d < 0 ? "Dešinė sunkesnė" : "Abi pusės lygios";
      svg.setAttribute("aria-label", `Kairėje ${known} ir ${box}, dešinėje ${whole}. ${relation}.`);
      boxG.setAttribute("aria-label", `Dėžutė. Kubelių viduje: ${box}.`);

      flipBtn.disabled = d !== 0 || locked;
    }

    function setBox(n) {
      if (locked) {
        // Užraktas niekada nėra tylus (LL-04, LL-32): pasakoma, ko trūksta,
        // ir fokusas perkeliamas ten, kur vaikas gali atsakyti.
        msg.textContent = "Pirma spėk, kiek kubelių reikia įdėti.";
        api.readout(PROMPT);
        const first = controls.querySelector("[data-guess]");
        if (first) first.focus({ preventScroll: true });
        return;
      }
      box = Math.max(0, Math.min(maxBox, n));
      if (box === 0) { flipped = false; lastSaid = ""; }
      if (known + box - whole !== 0) flipped = false;
      paint();
      feedback();
    }

    function reset() {
      box = 0;
      flipped = false;
      lastSaid = "";
      paint();
      feedback();
      // Spėjimas nepametamas ir po „Iš naujo“ (LL-16): jis liko vaiko
      // prognozė, o palyginimas jau įvyko — kartoti jo nereikia.
      msg.textContent = guess === null
        ? "Iš naujo. Dėžutė tuščia."
        : `Iš naujo. Dėžutė tuščia, o spėjimas liko ${guess}.`;
    }

    /* --- įėjimai ------------------------------------------------------ */
    boxG.addEventListener("click", () => setBox(box + 1));
    boxG.addEventListener("keydown", (evt) => {
      if (evt.key !== "Enter" && evt.key !== " ") return;
      evt.preventDefault();
      setBox(box + 1);
    });

    wrap.addEventListener("keydown", (evt) => {
      if (evt.key === "ArrowRight" || evt.key === "ArrowUp") { evt.preventDefault(); setBox(box + 1); }
      else if (evt.key === "ArrowLeft" || evt.key === "ArrowDown") { evt.preventDefault(); setBox(box - 1); }
    });

    controls.querySelector("#sv-plus").addEventListener("click", () => setBox(box + 1));
    controls.querySelector("#sv-minus").addEventListener("click", () => setBox(box - 1));
    controls.querySelector("#sv-reset").addEventListener("click", reset);
    flipBtn.addEventListener("click", () => {
      if (diff() !== 0) return;
      flipped = !flipped;
      paint();
      feedback();
    });

    // Tas pats atrakinimas ir balsui, ir įrašytam spėjimui (pamoka LL-11).
    // Spėjimas yra SĄLYGA, o ne pasirinkimas (LL-110): kol jo nėra, dėti
    // negalima, o atsisakymas paaiškinamas ir nukreipia į spėjimo mygtukus.
    function startAdding(n) {
      if (!Number.isFinite(n) || n < 0) {
        api.readout(PROMPT);
        api.note("Spėk skaičių, tada dėk kubelius. Spėjimas nėra atsakymas — jį palyginsi su tuo, kas įvyks.");
        const first = controls.querySelector("[data-guess]");
        if (first) first.focus({ preventScroll: true });
        return;
      }
      // Spėjimas, viršijantis dėžutės talpą, vis tiek yra spėjimas: jį
      // palyginsime su tuo, kas įvyks, o ne atmesime.
      guess = Math.round(n);
      locked = false;
      guessAsk.remove();
      const gq = controls.querySelector("#sv-guess");
      if (gq) gq.style.display = "none";
      const tools = controls.querySelector("#sv-tools");
      tools.style.display = "flex";
      tools.querySelector("#sv-plus").focus({ preventScroll: true });
      api.readout(`Spėjai ${guess}. Dabar dėk kubelius ir pažiūrėk, ar svarstyklės lygios.`);
      paint();
      feedback();
    }

    controls.querySelectorAll("[data-guess]").forEach((b) => {
      b.addEventListener("click", () => startAdding(Number(b.dataset.guess)));
    });

    /* Laisvas skaičiaus laukas lieka tam, kas nori spėti daugiau nei 5 —
       mygtukai yra greitasis kelias, ne vienintelis (LL-11: tylioje klasėje
       vaikas turi galėti atsakyti raštu). Laukas NEužrakina galimybės
       praleisti spėjimą, nes `startAdding(NaN)` jo nebeleidžia. */

    const guessAsk = api.ask({
      label: "Kiek kubelių?",
      type: "number",
      submitLabel: "Atsakyti",
      // Tuščią lauką atmeta pats helperis (LL-252): jis nekvies `onValue` ir
      // pasakys šitą sakinį, todėl simuliacija nebeturi savo apsaugos.
      emptyNote: "Įrašyk skaičių, pavyzdžiui 3.",
      onValue: (value) => {
        const n = Number(String(value).replace(/[^0-9]/g, ""));
        if (!Number.isFinite(n)) {
          api.note("Įrašyk skaičių, pavyzdžiui 3.");
          return;
        }
        startAdding(n);
      },
    });

    paint();
    api.readout(PROMPT);

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 7. Piniginė ir kaina                                                */
/*                                                                    */
/* Modelis: pinigo vertę pasako ant jo užrašytas skaičius, o ne jo      */
/* dydis ar pinigų krūva. Kainos juosta ilgėja pagal skaičių, todėl     */
/* „daugiau pinigų — daugiau vertės“ tampa matoma klaida, o ne         */
/* paaiškinimas žodžiais (Berti ir Bombi, 1981; Hasegawa, 2020).        */
/*                                                                    */
/* Konfigūracija (visi laukai neprivalomi):                            */
/*   unit  — "€" arba "c";                                             */
/*   items — [{ label, price }] prekės, kurių kainą vaikas renkasi;     */
/*   coins — monetų vertės, notes — banknotų vertės;                    */
/*   max   — juostos viršutinė riba (numatyta 10 € arba 100 c).         */
/* ------------------------------------------------------------------ */
const pinigineIrKaina = {
  mount({ stage, controls, api, config }) {
    const unit = config.unit === "c" ? "c" : "€";
    const say = config.sentences || {};
    // Visi simuliacijos sakiniai — tik iš config (LL-42). Ekrane rašomas tas
    // pats tekstas, kurį ištaria balsas, todėl negali būti dviejų nuomonių apie
    // tą patį sakinį: pakeitus žodį config'e, pasikeičia ir ekranas, ir garso
    // įrašas. Jei modulis sakinio nenurodo, jo nėra — kodo literalo atsarginė
    // kopija būtų antras šaltinis, kurio garso vartai nemato (check_audio.py
    // renka tik config tekstus).
    const sayLine = (key) => String(say[key] || "").trim();
    // Atsarginis sakinys — skirtas TIK tam atvejui, kai modulis config'e
    // sakinio nepateikė, kad ekrane neliktų tuščios eilutės. Jis sąmoningai
    // suformuluotas kitais žodžiais nei config sakinys, todėl negali tapti
    // antru to paties sakinio šaltiniu: kai config sakinys yra, rodomas jis.
    const FALLBACK = {
      pradzia: "Pasakyk spėjimą, tada dėk pinigus.",
      mazai: "Juosta dar nesiekia kainos žymos.",
      perdaug: "Juosta peržengė kainos žymą.",
    };
    // Skaičiai ir tvarka lieka kode: config sakinys yra prozos šaltinis, o
    // kainą, spėjimą ir sumą rašo modelis.
    const joinText = (...parts) => parts
      .map((p) => String(p == null ? "" : p).trim())
      .filter(Boolean)
      .join(" ");
    const noteText = sayLine("kupiura");

    const coins = (Array.isArray(config.coins) && config.coins.length
      ? config.coins : [50, 20, 10, 5]).map(Number).filter((v) => v > 0);
    const notes = (Array.isArray(config.notes) ? config.notes : []).map(Number).filter((v) => v > 0);
    const items = (Array.isArray(config.items) && config.items.length
      ? config.items
      : [{ label: "", price: config.price ?? 60 }]
    ).map((it) => ({ label: String(it.label || ""), price: Math.max(1, Math.round(Number(it.price) || 1)) }));

    const maxVal = Math.max(
      Number(config.max) || (unit === "c" ? 100 : 10),
      ...items.map((i) => i.price), ...coins, ...notes,
    );

    const TRACK_X = 20;
    const TRACK_W = 320;
    const TRACK_Y = 56;
    const TRACK_H = 26;
    const perUnit = TRACK_W / maxVal;

    const fmt = (v) => `${v} ${unit}`;
    const isNote = (v) => notes.includes(v);
    const denoms = [...notes, ...coins].sort((a, b) => b - a);

    // Lietuvių kalba: 1 pinigas, 2 pinigai, 11 pinigų, 21 pinigas…
    const pieceWord = (n) => {
      const d = n % 10;
      const h = n % 100;
      if (d === 1 && h !== 11) return "pinigas";
      if (d >= 2 && d <= 9 && !(h >= 11 && h <= 19)) return "pinigai";
      return "pinigų";
    };

    // Monetos dydis piniginėje. Centų atveju — tikras santykis: 5 c
    // (21,25 mm) didesnė už 10 c (19,75 mm), nors verta perpus mažiau.
    const COIN_PX = { 50: 45, 20: 41, 10: 36.5, 5: 39, 2: 34, 1: 32 };
    const walletCoin = (v) => COIN_PX[v] || 38;
    const walletNote = (v) => (v >= 10 ? [84, 44] : [78, 41]);

    const pieceName = (v) => unit === "c"
      ? `${v} centų moneta`
      : `${v} ${v === 1 ? "euro" : "eurų"} ${isNote(v) ? "banknotas" : "moneta"}`;
    const pieceRemove = (v) => unit === "c"
      ? `Nuimti ${v} centų monetą`
      : `Nuimti ${v} ${v === 1 ? "euro" : "eurų"} ${isNote(v) ? "banknotą" : "monetą"}`;

    function coinSvg(v, size) {
      const r = size / 2;
      const euro = unit !== "c";
      // 1 € — auksinis žiedas ir sidabrinis vidurys, 2 € — atvirkščiai.
      const ring = euro ? (v === 1 ? "#d9ac4f" : "#cfd3d8") : (v === 5 ? "#e2a06a" : "#ffc94d");
      const core = euro ? (v === 1 ? "#ece7dc" : "#d9ac4f") : ring;
      const inner = euro
        ? `<circle cx="${r}" cy="${r}" r="${((r - 1) * 0.7).toFixed(1)}" fill="${core}" stroke="var(--ink-soft)" stroke-width=".8"/>`
        : "";
      return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true" focusable="false">
        <circle cx="${r}" cy="${r}" r="${r - 1}" fill="${ring}" stroke="var(--ink-soft)" stroke-width="1.2"/>
        ${inner}
        <text x="${r}" y="${r + size * 0.12}" text-anchor="middle" fill="var(--ink)"
              font-size="${(size * 0.34).toFixed(1)}" font-weight="900" font-family="system-ui">${v}</text>
      </svg>`;
    }

    function noteSvg(v, w, h) {
      return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">
        <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="4" fill="#f2e6c6" stroke="var(--ink-soft)" stroke-width="1.2"/>
        <rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="2" fill="none" stroke="#c9a557" stroke-width="1" opacity=".75"/>
        <text x="${w / 2}" y="${h / 2 + h * 0.14}" text-anchor="middle" fill="var(--ink)"
              font-size="${(h * 0.4).toFixed(1)}" font-weight="900" font-family="system-ui">${v} ${unit}</text>
      </svg>`;
    }

    stage.innerHTML = `
      <div id="pg-wrap" tabindex="0" role="group" aria-label="Piniginė ir kaina"
           style="width:100%;max-width:24rem;margin:0 auto;text-align:center;outline-offset:4px">
        <svg id="pg-svg" viewBox="0 0 360 112" width="100%" role="img"
             aria-label="Kainos juosta"></svg>
        <p id="pg-card" style="font-family:var(--font-head);font-weight:900;font-size:1.5rem;margin:.3rem 0 0;min-height:2rem"></p>
        <div id="pg-plate" role="group" aria-label="Lėkštė su pinigais"
             style="display:flex;flex-wrap:wrap;justify-content:center;gap:.15rem;min-height:3.4rem;padding:.3rem;border:2px dashed var(--line);border-radius:var(--r-s);background:var(--paper-2)"></div>
        <p id="pg-count" style="margin:.5rem 0 0;font-weight:800">Monetų ir banknotų: 0</p>
        <p id="pg-sum" style="margin:.1rem 0 0;font-weight:800">Suma: 0 ${unit}</p>
        <p class="sim-note" id="pg-msg" style="margin:.4rem 0 0"></p>
      </div>`;

    controls.innerHTML = `
      <div id="pg-items" role="group" aria-label="Pasirink prekę"
           style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center">
        ${items.map((it, i) => `
          <button class="btn ${i === 0 ? "" : "secondary"} pg-item" data-i="${i}" aria-pressed="${i === 0}"
                  aria-label="${it.label ? `${it.label}, ${fmt(it.price)}` : `Kaina ${fmt(it.price)}`}">
            ${it.label ? `${it.label} · ${fmt(it.price)}` : `Prekė · ${fmt(it.price)}`}
          </button>`).join("")}
      </div>
      <div id="pg-guess" style="display:flex;flex-direction:column;gap:.35rem;align-items:center">
        <button class="btn" id="pg-say">Sakau spėjimą</button>
        <p class="sim-note" id="pg-lock" style="margin:0">1) Pasakyk spėjimą. 2) Spausk mygtuką. Tada dėsi pinigus.</p>
      </div>
      <div id="pg-purse" aria-disabled="true" style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;align-items:center;opacity:.8">
        ${denoms.map((v) => `
          <button class="btn secondary pg-piece" data-v="${v}" aria-label="${pieceName(v)}" disabled
                  style="width:${isNote(v) ? walletNote(v)[0] + 8 : 60}px;min-width:${isNote(v) ? walletNote(v)[0] + 8 : 60}px;height:60px;padding:0;display:flex;align-items:center;justify-content:center">
            ${isNote(v) ? noteSvg(v, walletNote(v)[0], walletNote(v)[1]) : coinSvg(v, walletCoin(v))}
          </button>`).join("")}
      </div>
      <div id="pg-tools" style="display:none;gap:.6rem;flex-wrap:wrap;justify-content:center;align-items:center">
        <button class="btn ghost" id="pg-undo">Nuimk paskutinį</button>
        <button class="btn ghost" id="pg-reset">Iš naujo</button>
      </div>`;

    const wrap = stage.querySelector("#pg-wrap");
    const svg = stage.querySelector("#pg-svg");
    const plateEl = stage.querySelector("#pg-plate");
    const cardEl = stage.querySelector("#pg-card");
    const countEl = stage.querySelector("#pg-count");
    const sumEl = stage.querySelector("#pg-sum");
    const msgEl = stage.querySelector("#pg-msg");
    const purseEl = controls.querySelector("#pg-purse");
    const toolsEl = controls.querySelector("#pg-tools");
    const guessPanel = controls.querySelector("#pg-guess");

    /* --- scena -------------------------------------------------------- */
    const defs = svgEl("defs", {});
    const hatch = svgEl("pattern", {
      id: "pg-hatch", width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)",
    });
    hatch.appendChild(svgEl("rect", { width: 8, height: 8, fill: "var(--paper-2)" }));
    hatch.appendChild(svgEl("line", { x1: 0, y1: 0, x2: 0, y2: 8, stroke: "var(--warn)", "stroke-width": 4 }));
    defs.appendChild(hatch);
    svg.appendChild(defs);

    svg.appendChild(svgEl("rect", {
      x: TRACK_X, y: TRACK_Y, width: TRACK_W, height: TRACK_H, rx: 13,
      fill: "var(--paper-2)", stroke: "var(--line)", "stroke-width": 2,
    }));

    const fillBar = svgEl("rect", {
      x: TRACK_X, y: TRACK_Y, width: 0, height: TRACK_H, rx: 13, fill: "var(--accent)", opacity: 0,
    });
    svg.appendChild(fillBar);

    const overflow = svgEl("rect", {
      x: 0, y: TRACK_Y, width: 0, height: TRACK_H, rx: 0, fill: "url(#pg-hatch)", display: "none",
    });
    svg.appendChild(overflow);

    const seps = svgEl("g", {});
    svg.appendChild(seps);

    const priceLine = svgEl("line", {
      x1: 0, y1: 48, x2: 0, y2: 90, stroke: "var(--ink)", "stroke-width": 3, "stroke-linecap": "round",
    });
    svg.appendChild(priceLine);
    const priceLabel = svgEl("text", {
      x: 0, y: 42, "text-anchor": "middle", fill: "var(--ink)",
      "font-size": 17, "font-weight": 800, "font-family": "system-ui",
    });
    svg.appendChild(priceLabel);

    const zeroLabel = svgEl("text", {
      x: TRACK_X, y: 108, "text-anchor": "start", fill: "var(--ink-faint)",
      "font-size": 12, "font-weight": 700, "font-family": "system-ui",
    });
    zeroLabel.textContent = "0";
    svg.appendChild(zeroLabel);
    const fullLabel = svgEl("text", {
      x: TRACK_X + TRACK_W, y: 108, "text-anchor": "end", fill: "var(--ink-faint)",
      "font-size": 12, "font-weight": 700, "font-family": "system-ui",
    });
    fullLabel.textContent = fmt(maxVal);
    svg.appendChild(fullLabel);

    /* --- būsena ------------------------------------------------------- */
    let itemIdx = 0;
    let plate = [];           // lėkštėje esančios vertės — vienintelis kintamasis
    let locked = true;        // kol vaikas nepasakė spėjimo, dėti negalima
    let guessCount = null;    // įrašytas spėjimas; null — vaikas tik paspaudė mygtuką
    let progressed = false;
    let toldNote = false;
    let lastSaid = "";
    const paidByItem = new Map();   // prekė → tiksliai sumokėtų rinkinių raktai
    const announced = new Set();    // rinkiniai, apie kuriuos jau pasakyta

    const sum = () => plate.reduce((a, b) => a + b, 0);
    const setKey = () => plate.slice().sort((a, b) => b - a).join("+");
    const price = () => items[itemIdx].price;
    const priceText = () => (items[itemIdx].label ? `${items[itemIdx].label} ${fmt(price())}` : `Kaina ${fmt(price())}`);
    const priceSentence = () => (items[itemIdx].label ? `${items[itemIdx].label} kainuoja ${fmt(price())}.` : `Kaina ${fmt(price())}.`);

    function syncPrice() {
      const x = TRACK_X + price() * perUnit;
      const anchor = x > 300 ? "end" : x < 60 ? "start" : "middle";
      priceLine.setAttribute("x1", x);
      priceLine.setAttribute("x2", x);
      priceLabel.setAttribute("x", x);
      priceLabel.setAttribute("text-anchor", anchor);
      priceLabel.textContent = priceText();
    }

    function sayOnce(key) {
      const t = say[key];
      if (!t || lastSaid === key) return;
      lastSaid = key;
      api.speak(t);
    }

    function renderPlate(focusIdx) {
      if (!plate.length) {
        plateEl.innerHTML = '<span class="sim-note" style="align-self:center;margin:0">Čia dėsi pinigus</span>';
        return;
      }
      plateEl.innerHTML = plate.map((v, i) => `
        <button class="pg-take" data-i="${i}" aria-label="${pieceRemove(v)}"
                style="width:52px;height:48px;min-width:52px;padding:0;border:0;border-radius:var(--r-s);background:transparent;display:flex;align-items:center;justify-content:center;cursor:pointer">
          ${isNote(v) ? noteSvg(v, 50, 26) : coinSvg(v, 30)}
        </button>`).join("");
      plateEl.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => removeAt(Number(b.dataset.i)));
      });
      if (typeof focusIdx === "number") {
        const bs = plateEl.querySelectorAll("button");
        if (bs.length) bs[Math.max(0, Math.min(focusIdx, bs.length - 1))].focus();
      }
    }

    function paint(focusIdx) {
      renderPlate(focusIdx);

      const s = sum();
      const shown = Math.min(s, maxVal);
      const width = shown * perUnit;
      fillBar.setAttribute("width", width);
      fillBar.setAttribute("opacity", s === 0 ? "0" : "1");

      if (s > price()) {
        overflow.setAttribute("x", TRACK_X + price() * perUnit);
        overflow.setAttribute("width", Math.max(0, width - price() * perUnit));
        overflow.setAttribute("display", "");
      } else {
        overflow.setAttribute("display", "none");
      }

      // monetų ribos: matosi, kiek juostos pridėjo kiekvienas pinigas
      seps.innerHTML = "";
      let acc = 0;
      plate.forEach((v, i) => {
        acc += v;
        if (i === plate.length - 1 || acc > maxVal) return;
        const x = TRACK_X + acc * perUnit;
        seps.appendChild(svgEl("line", {
          x1: x, y1: TRACK_Y + 2, x2: x, y2: TRACK_Y + TRACK_H - 2,
          stroke: "var(--paper-2)", "stroke-width": 2, opacity: 0.75,
        }));
      });

      countEl.textContent = `Monetų ir banknotų: ${plate.length}`;
      sumEl.textContent = `Suma: ${fmt(s)}`;
      cardEl.textContent = s === price() && s > 0
        ? `${plate.map(fmt).join(" + ")} = ${fmt(price())}`
        : "";

      const relation = s === 0 ? "Lėkštė tuščia."
        : s < price() ? FALLBACK.mazai
          : s > price() ? "Suma didesnė už kainą."
            : "Suma lygi kainai.";
      svg.setAttribute("aria-label",
        `${priceText()}. Lėkštėje ${plate.length} ${pieceWord(plate.length)}, suma ${fmt(s)}. ${relation}`);
    }

    function feedback() {
      const s = sum();
      if (locked) {
        api.readout(joinText(priceSentence(), sayLine("pradzia") || FALLBACK.pradzia));
        return;
      }

      if (s === 0) {
        api.readout(`Kaina ${fmt(price())}. Įdėk pinigų.`);
        msgEl.textContent = "Dar nieko nesumokėta.";
        lastSaid = "";
        return;
      }
      if (s < price()) {
        const said = sayLine("mazai");
        api.readout(said || FALLBACK.mazai);
        // Pastaba ne kartojama, kai ji jau yra pagrindinėje eilutėje.
        msgEl.textContent = said ? FALLBACK.mazai : "";
        sayOnce("mazai");
        return;
      }
      if (s > price()) {
        // Sakinys — iš config, kad ekranas ir balsas liktų viena eilute.
        // Priežastį („juosta peržengė kainos žymą“) pasako pastaba.
        const said = sayLine("perdaug");
        api.readout(said || FALLBACK.perdaug);
        msgEl.textContent = said ? FALLBACK.perdaug : "";
        sayOnce("perdaug");
        return;
      }

      const key = `${itemIdx}|${setKey()}`;
      const seen = paidByItem.get(itemIdx) || new Set();
      const firstForItem = seen.size === 0;
      if (!seen.has(setKey())) {
        seen.add(setKey());
        paidByItem.set(itemIdx, seen);
      }

      if (!announced.has(key)) {
        announced.add(key);
        if (firstForItem) {
          const n = plate.length;
          let extra;
          if (guessCount === null) {
            extra = " Kiek pinigų lėkštėje?";
          } else if (n === guessCount) {
            extra = ` Spėjai ${guessCount}. Tiek pat, kiek lėkštėje.`;
          } else if (n < guessCount) {
            extra = ` Spėjai ${guessCount}, o lėkštėje ${n}. Didesni pinigai atstojo kelis mažesnius.`;
          } else {
            extra = ` Spėjai ${guessCount}, o lėkštėje ${n}. Ar gali sumokėti mažiau pinigų?`;
          }
          api.readout(joinText(sayLine("apmoketa"), `${fmt(price())}.`, extra));
          msgEl.textContent = "Suma ir kaina sutampa.";
          sayOnce("apmoketa");
          if (!progressed) {
            progressed = true;
            api.progress({ correct: true });
          }
          // Vienkartinė pastaba apie banknotą. Tekstas — tik iš config, kad
          // ekrane ir garse būtų tas pats sakinys (vienas šaltinis, LL-42).
          if (!toldNote && plate.some(isNote) && noteText) {
            toldNote = true;
            msgEl.textContent = `${msgEl.textContent} ${noteText}`;
            api.speak(noteText);
          }
        } else {
          api.readout(joinText(sayLine("kitaip"), `${fmt(price())}.`));
          msgEl.textContent = "Pinigų skaičius kitas, suma ta pati.";
          sayOnce("kitaip");
        }
      } else {
        api.readout(joinText(sayLine("apmoketa"), `${fmt(price())}.`));
        msgEl.textContent = "Juosta lygiai ties kainos žyma. Suma ir kaina sutampa.";
        lastSaid = "";
      }
    }

    function addPiece(v) {
      if (locked) return;
      plate.push(v);
      paint();
      feedback();
    }

    function removeAt(i) {
      if (locked) return;
      plate.splice(i, 1);
      lastSaid = "";
      paint(i);
      feedback();
    }

    function undo() {
      if (locked || !plate.length) return;
      plate.pop();
      lastSaid = "";
      paint();
      feedback();
    }

    function reset() {
      if (locked) return;
      plate = [];
      lastSaid = "";
      paint();
      feedback();
      msgEl.textContent = "Pradedam iš naujo. Lėkštė tuščia.";
    }

    /* --- prekės ------------------------------------------------------- */
    function chooseItem(i) {
      if (i === itemIdx) return;
      itemIdx = i;
      plate = [];
      locked = true;
      guessCount = null;
      lastSaid = "";
      controls.querySelectorAll(".pg-item").forEach((b, k) => {
        b.classList.toggle("secondary", k !== i);
        b.setAttribute("aria-pressed", String(k === i));
      });
      guessPanel.style.display = "flex";
      if (askRow) { askRow.style.display = ""; if (askBox.input) askBox.input.value = ""; }
      purseEl.style.opacity = ".8";
      purseEl.setAttribute("aria-disabled", "true");
      purseEl.querySelectorAll(".pg-piece").forEach((b) => { b.disabled = true; });
      toolsEl.style.display = "none";
      syncPrice();
      paint();
      feedback();
    }

    /* --- įėjimai ------------------------------------------------------ */
    purseEl.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => addPiece(Number(b.dataset.v)));
    });

    controls.querySelectorAll(".pg-item").forEach((b) => {
      b.addEventListener("click", () => chooseItem(Number(b.dataset.i)));
    });

    controls.querySelector("#pg-undo").addEventListener("click", undo);
    controls.querySelector("#pg-reset").addEventListener("click", reset);

    function hideGuess() {
      guessPanel.style.display = "none";
      if (askRow) askRow.style.display = "none";
    }

    function unlock(guess) {
      locked = false;
      hideGuess();
      purseEl.style.opacity = "1";
      purseEl.setAttribute("aria-disabled", "false");
      purseEl.querySelectorAll(".pg-piece").forEach((b) => { b.disabled = false; });
      toolsEl.style.display = "flex";
      guessCount = Number.isFinite(guess) && guess > 0 ? Math.round(guess) : null;
      api.note(guessCount !== null
        ? `Tavo spėjimas: ${guessCount} ${pieceWord(guessCount)}. Dabar dėk ir patikrink.`
        : "Dabar dėk pinigus ir žiūrėk į juostą.");
      paint();
      feedback();
      wrap.focus();
    }

    controls.querySelector("#pg-say").addEventListener("click", () => unlock(NaN));

    // Alternatyva balsui: vaikas gali įrašyti spėjimą, jei kalba negarsiai,
    // klasėje tylu arba mikrofonas nepasiekiamas. Žr. pamoką LL-11.
    // Tuščią lauką atmeta pats helperis (LL-252), o `n <= 0` čia yra modelio
    // taisyklė: spėjimas „0 monetų“ šiame modelyje neturi prasmės.
    const askBox = api.ask({
      label: "Kiek monetų ir banknotų?",
      type: "number",
      submitLabel: "Atsakyti",
      emptyNote: "Įrašyk skaičių, pavyzdžiui 2.",
      onValue: (value) => {
        const n = Number(String(value).replace(/[^0-9]/g, ""));
        if (!Number.isFinite(n) || n <= 0) {
          msgEl.textContent = "Įrašyk skaičių, pavyzdžiui 2.";
          return;
        }
        unlock(n);
      },
    });
    const askRow = askBox.input ? askBox.input.closest(".sim-ask") : null;
    if (askRow) guessPanel.after(askRow);

    // Klaviatūra turi veikti ir tada, kai fokusas yra piniginėje (valdikliuose),
    // ir tada, kai jis lėkštėje (scenoje) — todėl klausomės abiejų.

    function onKey(evt) {
      if (evt.key === "Backspace") {
        evt.preventDefault();
        undo();
        return;
      }
      if (evt.key !== "ArrowLeft" && evt.key !== "ArrowRight") return;
      const list = [...plateEl.querySelectorAll("button"), ...purseEl.querySelectorAll("button")];
      const at = list.indexOf(document.activeElement);
      if (at === -1) return;
      evt.preventDefault();
      const next = (at + (evt.key === "ArrowRight" ? 1 : -1) + list.length) % list.length;
      list[next].focus();
    }

    stage.addEventListener("keydown", onKey);
    controls.addEventListener("keydown", onKey);

    syncPrice();
    paint();
    const startText = sayLine("pradzia");
    api.readout(joinText(priceSentence(), startText || FALLBACK.pradzia));
    if (startText) api.speak(startText);

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 8. Vabaliukas ir kryptys                                            */
/* ------------------------------------------------------------------ */
// Modelio taikinys — nuostata „kairė visiems ta pati pusė“.
// Kairė žymima kortele, pritvirtinta prie kūno: ji sukasi kartu su vabaliuku
// ir atsiduria priešingoje ekrano pusėje, kai jis atsisuka į vaiką.
const vabaliukasIrKryptys = {
  mount({ stage, controls, api, config }) {
    const size = Math.max(2, Math.min(4, Number(config.size ?? 3)));
    const start = config.start || { col: 1, row: 1, facing: "up" };
    const leaf = config.leaf || { col: 0, row: 0 };
    const say = config.sentences || {};

    const CELL = 88;
    const GAP = 8;
    const BOARD = size * CELL + (size - 1) * GAP;
    const OFF = (320 - BOARD) / 2;
    const cellX = (col) => OFF + col * (CELL + GAP);
    const cellY = (row) => OFF + row * (CELL + GAP);
    const centerX = (col) => cellX(col) + CELL / 2;
    const centerY = (row) => cellY(row) + CELL / 2;

    // lx/ly — kūno kairės kryptis ekrane, kai veikėjas žiūri ta kryptimi.
    const DIRS = {
      up: { dx: 0, dy: -1, angle: 0, lx: -1, ly: 0 },
      right: { dx: 1, dy: 0, angle: 90, lx: 0, ly: -1 },
      down: { dx: 0, dy: 1, angle: 180, lx: 1, ly: 0 },
      left: { dx: -1, dy: 0, angle: 270, lx: 0, ly: 1 },
    };
    const ORDER = ["up", "right", "down", "left"];
    const FACING_TEXT = { up: "į viršų, nuo tavęs", right: "į dešinę", down: "į tave", left: "į kairę" };
    const STEP_TEXT = { up: "aukštyn", right: "į dešinę", down: "žemyn, link tavęs", left: "į kairę" };

    const DEFAULT_SAY = {
      "nuo-taves": "Vabaliukas žiūri nuo tavęs. Jo kairė — kairėje.",
      "i-desine": "Vabaliukas žiūri į dešinę. Jo kairė — viršuje.",
      "i-tave": "Vabaliukas žiūri į tave. Jo kairė — tavo dešinėje.",
      "i-kaire": "Vabaliukas žiūri į kairę. Jo kairė — apačioje.",
      zingsnis: "Žengė vieną langelį į priekį.",
      krastas: "Toliau tinklelio nėra.",
      lapas: "Pasiekei lapą.",
    };
    const line = (key) => say[key] || DEFAULT_SAY[key];

    let pos = { col: Number(start.col), row: Number(start.row) };
    let facing = DIRS[start.facing] ? start.facing : "up";
    let guess = null;       // vaiko spėjimas: "left" | "right"
    let compared = false;   // spėjimas lyginamas vieną kartą, kai vabaliukas atsisuka į vaiką
    let reported = false;
    let lastSaid = "";

    const reduceMotion = !!(window.matchMedia
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    stage.innerHTML = `
      <div id="vk-wrap" tabindex="0" role="group" aria-label="Vabaliukas ir kryptys"
           style="width:100%;max-width:22rem;margin:0 auto;text-align:center;outline-offset:4px">
        <svg id="vk-svg" viewBox="0 0 320 320" width="100%" role="img"
             aria-label="Tinklelis su lapu"></svg>
      </div>`;

    // Valdikliai buvo pamesti: kodas ieško #vk-left/#vk-right/#vk-step/#vk-reset,
    // o jų niekas nesukurdavo — todėl simuliacija krisdavo su „Cannot read
    // properties of null (reading 'addEventListener')" ir vaikas matydavo klaidą.
    controls.innerHTML = `
      <div id="vk-guess" style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;align-items:center;margin-bottom:.5rem">
        <p class="sim-note" id="vk-guess-prompt" style="width:100%;text-align:center;margin:0">Kur bus jo kairė, kai jis atsisuks į tave?</p>
        <button class="btn secondary" id="vk-guess-left" aria-pressed="false"
                aria-label="Spėju: jo kairė bus kairėje">Kairėje</button>
        <button class="btn secondary" id="vk-guess-right" aria-pressed="false"
                aria-label="Spėju: jo kairė bus dešinėje">Dešinėje</button>
      </div>
      <div id="vk-pad" style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;align-items:center">
        <button class="btn secondary" id="vk-left" aria-label="Pasukti į kairę">↺ Kairėn</button>
        <button class="btn" id="vk-step" aria-label="Žengti vieną langelį į priekį">Žengti ⤴</button>
        <button class="btn secondary" id="vk-right" aria-label="Pasukti į dešinę">Dešinėn ↻</button>
      </div>
      <div style="display:flex;justify-content:center;margin-top:.5rem">
        <button class="btn ghost" id="vk-reset">Iš naujo</button>
      </div>`;

    const wrap = stage.querySelector("#vk-wrap");
    const svg = stage.querySelector("#vk-svg");

    /* --- tinklelis ir lapas ------------------------------------------- */
    const cellsG = svgEl("g", { id: "vk-cells" });
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        cellsG.appendChild(svgEl("rect", {
          x: cellX(c), y: cellY(r), width: CELL, height: CELL, rx: 14,
          fill: "var(--paper-2)", stroke: "var(--line)", "stroke-width": 2,
        }));
      }
    }
    svg.appendChild(cellsG);

    const leafG = svgEl("g", { id: "vk-leaf", transform: `translate(${centerX(leaf.col)}, ${centerY(leaf.row)})` });
    leafG.appendChild(svgEl("path", {
      d: "M0 26 C -28 12, -28 -22, 0 -28 C 28 -22, 28 12, 0 26 Z",
      fill: "var(--mint)", stroke: "var(--ink)", "stroke-width": 2, opacity: 0.9,
    }));
    leafG.appendChild(svgEl("line", {
      x1: 0, y1: 24, x2: 0, y2: -20, stroke: "var(--ink)", "stroke-width": 3, "stroke-linecap": "round",
    }));
    svg.appendChild(leafG);

    /* --- vabaliukas ---------------------------------------------------- */
    const bugMove = svgEl("g", { id: "vk-bug" });
    const bugRot = svgEl("g", {});
    bugMove.style.transform = `translate(${centerX(pos.col)}px, ${centerY(pos.row)}px)`;
    bugRot.style.transform = `rotate(${DIRS[facing].angle}deg)`;
    bugMove.style.transition = reduceMotion ? "none" : "transform 200ms ease";
    bugRot.style.transition = reduceMotion ? "none" : "transform 200ms ease";

    // Kojos: trys poros. Kairioji pusė — ta, kurioje apyrankė.
    [-10, 1, 12].forEach((y) => {
      bugRot.appendChild(svgEl("line", {
        x1: -13, y1: y, x2: -28, y2: y - 6, stroke: "var(--ink)",
        "stroke-width": 2.5, "stroke-linecap": "round",
      }));
      bugRot.appendChild(svgEl("line", {
        x1: 13, y1: y, x2: 28, y2: y - 6, stroke: "var(--ink)",
        "stroke-width": 2.5, "stroke-linecap": "round",
      }));
    });
    bugRot.appendChild(svgEl("ellipse", {
      cx: 0, cy: 2, rx: 17, ry: 20, fill: "var(--sun)", stroke: "var(--ink)", "stroke-width": 2.5,
    }));
    bugRot.appendChild(svgEl("circle", {
      cx: 0, cy: -22, r: 10.5, fill: "var(--sun)", stroke: "var(--ink)", "stroke-width": 2.5,
    }));
    bugRot.appendChild(svgEl("path", {
      d: "M0 -46 l 7 9 h -14 z", fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 1.5,
    }));
    // apyrankė ant kairės priekinės kojos — žiedas, ne spalvos laukas
    bugRot.appendChild(svgEl("circle", {
      cx: -22, cy: -14, r: 6, fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 2.5,
    }));

    bugMove.appendChild(bugRot);
    svg.appendChild(bugMove);

    /* --- kairės kortelė, pritvirtinta prie kūno ----------------------- */
    const leftG = svgEl("g", { id: "vk-mark" });
    const leftLine = svgEl("line", {
      x1: 0, y1: 0, x2: 0, y2: 0, stroke: "var(--accent)", "stroke-width": 3, "stroke-linecap": "round",
    });
    leftG.appendChild(leftLine);
    leftG.appendChild(svgEl("rect", {
      x: -29, y: -13, width: 58, height: 26, rx: 9,
      fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 2,
    }));
    const leftText = svgEl("text", {
      x: 0, y: 5.5, "text-anchor": "middle", "font-size": 15, "font-weight": 900,
      fill: "var(--ink)", "font-family": "system-ui",
    });
    leftText.textContent = "kairė";
    leftG.appendChild(leftText);
    svg.appendChild(leftG);

    /* --- piešimas ------------------------------------------------------ */
    function paint() {
      const cx = centerX(pos.col);
      const cy = centerY(pos.row);
      const d = DIRS[facing];
      bugMove.style.transform = `translate(${cx}px, ${cy}px)`;
      bugRot.style.transform = `rotate(${d.angle}deg)`;

      /* Kortelė „kairė“ pritvirtinta prie kūno: centras — 62 vienetai nuo
         vabaliuko centro, o kraštai prispaudžiami prie 320 vienetų scenos.
         Linija piešiama GRUPĖS vietinėmis koordinatėmis: grupė jau pastumta
         į (tx, ty), todėl absoliučios reikšmės būdavo pastumtos antrą kartą —
         po posūkio į kairę linijos y pasiekdavo 423 iš 320 ir būdavo
         nukerpama 105,8 px (#93505). */
      const CARD_W = 58;
      const CARD_H = 26;
      const CARD_D = 62;   // kortelės centras nuo kūno centro
      const BODY_R = 26;   // linijos pradžia — už kojų, prie kūno krašto
      const tx = Math.max(CARD_W / 2 + 2, Math.min(320 - CARD_W / 2 - 2, cx + d.lx * CARD_D));
      const ty = Math.max(CARD_H / 2 + 2, Math.min(320 - CARD_H / 2 - 2, cy + d.ly * CARD_D));
      leftG.style.transform = `translate(${tx}px, ${ty}px)`;

      // Kryptis nuo kūno į kortelę: po prispaudimo ji nebūtinai lygi `d`.
      const dx = tx - cx;
      const dy = ty - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      // Kur linija atsimuša į kortelės kraštą (stačiakampis 58 × 26).
      const edge = Math.min(
        ux ? (CARD_W / 2) / Math.abs(ux) : Infinity,
        uy ? (CARD_H / 2) / Math.abs(uy) : Infinity,
      );
      leftLine.setAttribute("x1", ux * (BODY_R - dist));
      leftLine.setAttribute("y1", uy * (BODY_R - dist));
      leftLine.setAttribute("x2", -ux * edge);
      leftLine.setAttribute("y2", -uy * edge);

      const onLeaf = pos.col === leaf.col && pos.row === leaf.row;
      svg.setAttribute("aria-label",
        `Tinklelis su lapu viršutiniame kairiajame kampe. Vabaliukas ${onLeaf ? "ant lapo" : "tinklelyje"}, `
        + `žiūri ${FACING_TEXT[facing]}. Apyrankė ant kairės priekinės kojos.`);
    }

    /* --- grįžtamasis ryšys --------------------------------------------- */
    function speakState(key) {
      const t = line(key);
      if (!t || lastSaid === key) return;
      lastSaid = key;
      api.speak(t);
    }

    function feedback(kind) {
      if (kind === "edge") {
        api.readout(line("krastas"));
        api.note("Pasuk ir bandyk kita kryptimi.");
        speakState("krastas");
        return;
      }
      if (kind === "leaf") {
        api.readout(line("lapas"));
        api.note("Dabar pasuk jį į save ir pasakyk, kur jo kairė.");
        speakState("lapas");
        return;
      }
      if (kind === "step") {
        api.readout(line("zingsnis"));
        api.note("Žingsnis eina į priekį, ne į šoną.");
        speakState("zingsnis");
        return;
      }
      const map = {
        up: "nuo-taves",
        right: "i-desine",
        down: "i-tave",
        left: "i-kaire",
      };
      const key = map[facing];

      // Spėjimas lyginamas su tuo, kas įvyko, vieną kartą — kai vabaliukas
      // pirmą kartą atsisuka į vaiką (LL-15). Jei spėjimas neteisingas,
      // sakome, kad apyrankė kitoje pusėje, bet neatimame galimybės pastebėti.
      if (facing === "down" && guess && !compared) {
        compared = true;
        const guessText = guess === "right" ? "dešinėje" : "kairėje";
        if (guess === "right") {
          api.readout(`Spėjai: ${guessText}. Taip ir yra.`);
          api.note("Apyrankė atsidūrė ten, kur spėjai. Kairė sukasi kartu su kūnu.");
        } else {
          api.readout(`Spėjai: ${guessText}. Pažiūrėk į apyrankę — ji kitoje pusėje.`);
          api.note("Spėjimas ir tai, ką matai, ne visada sutampa. Pasuk ir palygink.");
        }
        speakState(key);
        return;
      }

      api.readout(line(key));
      api.note(facing === "down"
        ? "Jis žiūri į tave, todėl jo kairė yra kitoje pusėje."
        : `Pasisuko vietoje. Dabar „Žengti“ ves ${STEP_TEXT[facing]}.`);
      speakState(key);
    }

    function checkProgress() {
      const onLeaf = pos.col === leaf.col && pos.row === leaf.row;
      // Tikslas — pasiekti lapą ir atsisukti į vaiką. Būsena tikrinama dabar,
      // o ne „kada nors pasisuko į vaiką“: anksčiau vėliavėlė likdavo įjungta
      // ir pažanga buvo žymima vabaliukui ant lapo žiūrint į šoną.
      if (onLeaf && facing === "down" && !reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    /* --- veiksmai ------------------------------------------------------ */
    const stepBtn = controls.querySelector("#vk-step");

    function canStep() {
      const d = DIRS[facing];
      const nc = pos.col + d.dx;
      const nr = pos.row + d.dy;
      return nc >= 0 && nc < size && nr >= 0 && nr < size;
    }

    function syncStep() {
      const ok = canStep();
      stepBtn.disabled = !ok;
      stepBtn.setAttribute("aria-disabled", String(!ok));
    }

    function rotate(dir) {
      const i = ORDER.indexOf(facing);
      facing = ORDER[(i + (dir === "right" ? 1 : 3)) % 4];
      lastSaid = "";
      paint();
      syncStep();
      feedback("turn");
      checkProgress();
    }

    function step() {
      if (!canStep()) {
        feedback("edge");
        return;
      }
      const d = DIRS[facing];
      pos = { col: pos.col + d.dx, row: pos.row + d.dy };
      lastSaid = "";
      paint();
      syncStep();
      const onLeaf = pos.col === leaf.col && pos.row === leaf.row;
      feedback(onLeaf ? "leaf" : "step");
      checkProgress();
    }

    function reset() {
      pos = { col: Number(start.col), row: Number(start.row) };
      facing = DIRS[start.facing] ? start.facing : "up";
      guess = null;
      compared = false;
      reported = false;
      lastSaid = "";
      syncGuess(null);
      paint();
      syncStep();
      api.readout("Pradedam iš naujo. Vabaliukas žiūri nuo tavęs. Kas bus jo kairė?");
      api.note("Pirmiausia pasirink spėjimą, tada pasuk vabaliuką.");
    }

    function syncGuess(side) {
      const leftBtn = controls.querySelector("#vk-guess-left");
      const rightBtn = controls.querySelector("#vk-guess-right");
      const prompt = controls.querySelector("#vk-guess-prompt");
      leftBtn.setAttribute("aria-pressed", String(side === "left"));
      rightBtn.setAttribute("aria-pressed", String(side === "right"));
      prompt.textContent = side
        ? `Tavo spėjimas: ${side === "right" ? "dešinėje" : "kairėje"}.`
        : "Kur bus jo kairė, kai jis atsisuks į tave?";
    }

    function chooseGuess(side) {
      guess = side;
      compared = false;
      syncGuess(side);
      api.readout(`Spėjai: ${side === "right" ? "dešinėje" : "kairėje"}. Dabar pasuk jį į save.`);
      api.note("Pasukimas vyksta vietoje. Tada palygink su apyranke.");
    }

    /* --- įėjimai ------------------------------------------------------- */
    controls.querySelector("#vk-left").addEventListener("click", () => rotate("left"));
    controls.querySelector("#vk-right").addEventListener("click", () => rotate("right"));
    controls.querySelector("#vk-guess-left").addEventListener("click", () => chooseGuess("left"));
    controls.querySelector("#vk-guess-right").addEventListener("click", () => chooseGuess("right"));
    stepBtn.addEventListener("click", step);
    controls.querySelector("#vk-reset").addEventListener("click", reset);

    wrap.addEventListener("keydown", (evt) => {
      if (evt.target !== wrap) return;   // mygtukai savo klavišus apdoroja patys
      if (evt.key === "ArrowLeft") { evt.preventDefault(); rotate("left"); }
      else if (evt.key === "ArrowRight") { evt.preventDefault(); rotate("right"); }
      else if (evt.key === "ArrowUp" || evt.key === " ") { evt.preventDefault(); step(); }
      else if (evt.key === "r" || evt.key === "R") { evt.preventDefault(); reset(); }
    });

    paint();
    syncStep();
    api.readout("Vabaliukas žiūri nuo tavęs. Kur bus jo kairė, kai jis atsisuks į tave? Pasirink spėjimą, tada pasuk.");
    api.note("Pasukimas vyksta vietoje: jis lieka tame pačiame langelyje.");

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 9. Taškas, tiesė, spindulys, atkarpa                                 */
/* Skirtumas rodomas GALŲ SKAIČIUMI, ne ilgiu: atkarpą galima ištempti  */
/* per visą lapą, ir ji vis tiek turi du galus, o tiesė — nė vieno.     */
/* ------------------------------------------------------------------ */
const taskasTieseSpindulysAtkarpa = {
  mount({ stage, controls, api, config }) {
    const say = config.sentences || {};

    const DEFAULT_SAY = {
      "tiese": "Tai tiesė. Ji neturi galų: eina už lapo krašto.",
      "vienas": "Taškas ant tiesės. Du spinduliai, du galai.",
      "du": "Tarp taškų atkarpa su dviem galais. Tiesė neturi galo.",
      "salia": "Taškas šalia tiesės. Jis ne ant tiesės.",
      "ilgesne": "Atkarpa ilgesnė. Ji vis dar turi du galus.",
      "per-lapa": "Atkarpa per visą lapą. Ji vis tiek turi du galus.",
      "is-naujo": "Pradedam iš naujo. Padėk tašką ant tiesės.",
    };
    const line = (k) => say[k] || DEFAULT_SAY[k];

    const NOTE = {
      "tiese": "Bakstelėk tiesę ir pastatyk tašką.",
      "vienas": "Kiekvienas spindulys baigiasi tame taške. Už lapo jis eina toliau.",
      "du": "Už taškų liko du spinduliai. Ilgink atkarpą mygtuku.",
      "salia": "Tiesė eina pro šalį. Taškas jos nedalija.",
      "ilgesne": "Žiūrėk į galus: jie niekur nedingo.",
      "per-lapa": "Tiesė eina už lapo. Todėl ji neturi galo.",
      "is-naujo": "Bakstelėk tiesę ir pastatyk tašką.",
    };

    const W = 480;
    const H = 280;
    const LY = 150;          // tiesės aukštis
    const OVER = 20;         // kiek linija išeina už lapo krašto
    const MINX = 26;         // kiek atkarpa gali artėti prie krašto
    const MAXX = W - 26;

    let pts = [];            // taškai ANT tiesės (1 arba 2, surikiuoti)
    let off = null;          // taškas ŠALIA tiesės {x, y}
    let reported = false;
    let lastSaid = "";

    stage.innerHTML = `
      <div id="tt-wrap" tabindex="0" role="group"
           aria-label="Bakstelėk tiesę ir pastatyk tašką"
           style="width:100%;max-width:30rem;margin:0 auto;outline-offset:6px">
        <svg id="tt-svg" viewBox="0 0 ${W} ${H}" width="100%" role="img"
             aria-label="Tiesė per visą lapą"></svg>
      </div>`;

    controls.innerHTML = `
      <div style="display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;align-items:center">
        <button class="btn" id="tt-next" aria-label="Padėti tašką ant tiesės">Padėk tašką</button>
        <button class="btn secondary" id="tt-beside" aria-label="Padėti tašką šalia tiesės">Padėk tašką šalia</button>
      </div>
      <div style="display:flex;justify-content:center;margin-top:.6rem">
        <button class="btn ghost" id="tt-reset" aria-label="Pradėti iš naujo">Iš naujo</button>
      </div>`;

    const wrap = stage.querySelector("#tt-wrap");
    const svg = stage.querySelector("#tt-svg");

    const gLine = svgEl("g", {});
    const gSeg = svgEl("g", {});
    const gPts = svgEl("g", {});
    const gLab = svgEl("g", {});
    svg.append(gLine, gSeg, gPts, gLab);

    const bar = (x1, x2, color, width) => svgEl("line", {
      x1, y1: LY, x2, y2: LY, stroke: color, "stroke-width": width, "stroke-linecap": "butt",
    });

    const label = (text, x, y, color) => {
      const t = svgEl("text", {
        x, y, "text-anchor": "middle", "font-size": 28, "font-weight": 800,
        "font-family": "system-ui, sans-serif", fill: color || "var(--ink)",
      });
      t.textContent = text;
      gLab.appendChild(t);
      // Užrašas neturi liesti lapo krašto: ilgas žodis prie krašto buvo
      // apkarpomas (raidės „s“ nebematėsi).
      try {
        const b = t.getBBox();
        if (b.width) {
          if (b.x < 6) t.setAttribute("x", Number(x) + (6 - b.x));
          else if (b.x + b.width > W - 6) t.setAttribute("x", Number(x) + (W - 6 - b.x - b.width));
        }
      } catch { /* getBBox gali nepavykti, kol scena nematoma */ }
    };

    const dot = (x, y, fill) => {
      gPts.appendChild(svgEl("circle", {
        cx: x, cy: y, r: 12, fill: fill || "var(--ink)",
        stroke: "var(--paper-2)", "stroke-width": 5,
      }));
    };

    function isFull() {
      return pts.length === 2 && pts[0] <= MINX && pts[1] >= MAXX;
    }

    /* --- piešimas ---------------------------------------------------- */
    function paint() {
      gLine.innerHTML = "";
      gSeg.innerHTML = "";
      gPts.innerHTML = "";
      gLab.innerHTML = "";

      const a = pts.length > 0 ? pts[0] : null;
      const b = pts.length > 1 ? pts[1] : null;

      if (a === null) {
        gLine.appendChild(bar(-OVER, W + OVER, "var(--ink)", 11));
        label("tiesė", 66, LY - 26, "var(--ink-soft)");
      } else {
        // kairysis spindulys: nuo lapo krašto iki taško
        gLine.appendChild(bar(-OVER, a, "var(--sky)", 11));
        // dešinysis spindulys: nuo dešiniojo taško iki lapo krašto
        const rightFrom = b === null ? a : b;
        gLine.appendChild(bar(rightFrom, W + OVER, "var(--sky)", 11));

        if (a > 150) label("spindulys", (a - OVER) / 2, LY - 26, "var(--ink-soft)");
        if (W - rightFrom > 150) label("spindulys", (rightFrom + W + OVER) / 2, LY - 26, "var(--ink-soft)");

        if (b !== null) {
          gSeg.appendChild(svgEl("line", {
            x1: a, y1: LY, x2: b, y2: LY, stroke: "var(--accent)",
            "stroke-width": 20, "stroke-linecap": "butt",
          }));
          label("atkarpa", (a + b) / 2, LY - 28);
        }
      }

      pts.forEach((p) => dot(p, LY));
      if (off) {
        dot(off.x, off.y, "var(--ink-soft)");
        label("šalia", off.x, off.y + 40);
      }

      const parts = [];
      if (a === null) parts.push("Tiesė eina per visą lapą ir už jo krašto.");
      else if (b === null) parts.push("Vienas taškas ant tiesės. Nuo jo eina du spinduliai.");
      else parts.push("Du taškai ant tiesės. Tarp jų atkarpa.");
      if (off) parts.push("Vienas taškas šalia tiesės.");
      svg.setAttribute("aria-label", parts.join(" "));
    }

    function announce(key) {
      api.readout(line(key));
      api.note(NOTE[key] || "");
      if (lastSaid !== key) {
        lastSaid = key;
        api.speak(line(key));
      }
    }

    function sync() {
      const btn = controls.querySelector("#tt-next");
      if (pts.length === 0) {
        btn.textContent = "Padėk tašką";
        btn.setAttribute("aria-label", "Padėti tašką ant tiesės");
        btn.disabled = false;
      } else if (pts.length === 1) {
        btn.textContent = "Padėk antrą tašką";
        btn.setAttribute("aria-label", "Padėti antrą tašką ant tiesės");
        btn.disabled = false;
      } else if (isFull()) {
        btn.textContent = "Ilgesnė negali būti";
        btn.setAttribute("aria-label", "Atkarpa jau per visą lapą");
        btn.disabled = true;
      } else {
        btn.textContent = "Pratęsk atkarpą";
        btn.setAttribute("aria-label", "Pratęsti atkarpą į abi puses");
        btn.disabled = false;
      }
    }

    /* --- veiksmai ---------------------------------------------------- */
    function placeOn(x) {
      if (pts.length >= 2) {
        api.readout("Atkarpa jau turi du taškus. Spausk „Pratęsk atkarpą“.");
        api.note("Jei nori dėti kitaip, spausk „Iš naujo“.");
        return;
      }
      const nx = Math.max(MINX, Math.min(MAXX, Math.round(x)));
      pts = pts.concat(nx).sort((p, q) => p - q);
      paint();
      sync();
      announce(pts.length === 1 ? "vienas" : "du");
    }

    function placeBeside() {
      // Po du taškus atkarpa užbaigta — šalia esantis taškas nebeatlieka vaidmens.
      off = { x: 350, y: LY + 80 };
      paint();
      sync();
      announce("salia");
    }

    function extend() {
      if (pts.length < 2) return;
      const step = 70;
      const a = Math.max(MINX, pts[0] - step);
      const b = Math.min(MAXX, pts[1] + step);
      pts = [a, b];
      paint();
      sync();
      if (isFull()) {
        announce("per-lapa");
        // Tikslas pasiektas DABAR: atkarpa per visą lapą ir vis tiek su dviem galais.
        if (!reported) {
          reported = true;
          api.progress({ correct: true });
        }
      } else {
        announce("ilgesne");
      }
    }

    function next() {
      if (pts.length === 0) placeOn(170);
      else if (pts.length === 1) {
        const right = pts[0] + 190;
        placeOn(right <= MAXX ? right : pts[0] - 190);
      } else extend();
    }

    function reset() {
      pts = [];
      off = null;
      reported = false;
      lastSaid = "";
      paint();
      sync();
      announce("is-naujo");
    }

    /* --- bakstelėjimas ----------------------------------------------- */
    function onTap(evt) {
      const r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = ((evt.clientX - r.left) / r.width) * W;
      const y = ((evt.clientY - r.top) / r.height) * H;

      if (Math.abs(y - LY) <= 38) {
        placeOn(x);
        return;
      }
      // Taškas šalia: lieka ten, kur bakstelėta, bet ne per arti tiesės ir ne už lapo.
      const minY = 34;
      const maxY = H - 58;
      let py = y < LY ? Math.min(LY - 64, y) : Math.max(LY + 64, y);
      py = Math.max(minY, Math.min(maxY, py));
      const px = Math.max(40, Math.min(W - 40, x));
      off = { x: px, y: py };
      paint();
      sync();
      announce("salia");
    }

    /* --- įėjimai ------------------------------------------------------ */
    svg.addEventListener("click", onTap);
    controls.querySelector("#tt-next").addEventListener("click", next);
    controls.querySelector("#tt-beside").addEventListener("click", placeBeside);
    controls.querySelector("#tt-reset").addEventListener("click", reset);

    wrap.addEventListener("keydown", (evt) => {
      const arrows = { ArrowLeft: -20, ArrowRight: 20 };
      if (arrows[evt.key]) {
        if (!pts.length) return;          // kol nėra taško, rodyklės neturi ką judinti
        evt.preventDefault();
        const d = arrows[evt.key];
        let i = pts.length - 1;
        let v = pts[i] + d;
        if (pts.length === 2) {
          v = i === 1 ? Math.min(MAXX, Math.max(pts[0] + 40, v))
                      : Math.max(MINX, Math.min(pts[1] - 40, v));
        } else {
          v = Math.max(MINX, Math.min(MAXX, v));
        }
        pts[i] = v;
        paint();
        sync();
        return;
      }
      if (evt.key === "Enter" || evt.key === " ") {
        evt.preventDefault();
        next();
      }
    });

    paint();
    sync();
    api.readout(line("tiese"));
    api.note(NOTE["tiese"]);
    api.speak(line("tiese"));

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 10. Piktograma ir stulpelis (duomenys)                             */
/* ------------------------------------------------------------------ */

/**
 * Modelis: padėkle sumaišytos 3 didelės trikampės ir 7 mažos apvalios
 * figūros. Vaikas baksteli figūrą — ji įsiskaitoma į savo grupę, o tos
 * grupės stulpelis paauga lygiai vienu žingsniu. Suskaičiavęs visas
 * figūras jis pamato, kad aukštesnis stulpelis priklauso MAŽESNIEMS
 * daiktams, nes jų yra daugiau.
 *
 * Sąmoningai: stulpelis NĖRA sudėtas iš ikonėlių. Kaminski ir Sloutsky
 * (2013) parodė, kad 6–8 m. vaikai, kurių stulpelį sudaro skaičiuojami
 * paveikslėliai, ima skaičiuoti paveikslėlius ir nebeskaito aukščio.
 * Todėl stulpelis vientisas, o piktograma (vienas ženklas = viena
 * figūra) rodoma atskiru režimu — abu vaizdai rodo tą patį skaičių.
 */
const piktogramaIrStulpelis = {
  mount({ stage, controls, api, config }) {
    const S = config.sentences || {};

    /* Padėklas turi fiksuotą tvarką: tas pats modelis kiekvieną kartą
       atrodo taip pat, todėl vaikas gali grįžti ir palyginti. */
    const TRAY = [
      { g: "t", big: true }, { g: "a", big: false }, { g: "a", big: false },
      { g: "t", big: true }, { g: "a", big: false }, { g: "t", big: true },
      { g: "a", big: false }, { g: "a", big: false }, { g: "a", big: false },
      { g: "a", big: false },
    ];
    const GROUPS = [
      { id: "t", name: "Trikampiai", one: "trikampis", color: "#f0b24a", dark: "#8a5b12" },
      { id: "a", name: "Apskritimai", one: "apskritimas", color: "#6fb6e8", dark: "#1f5f85" },
    ];
    const UNIT = 15;   // vienas daiktas = 15 px stulpelio
    const PLOT_H = 150;

    const counted = TRAY.map(() => false);
    const count = { t: 0, a: 0 };
    let mode = "bar";       // bar | pict
    let guess = "";         // "" | "t" | "a"
    let done = false;

    const figure = (g, big) => (g === "t"
      ? `<svg viewBox="0 0 48 48" width="${big ? 40 : 30}" height="${big ? 40 : 30}" aria-hidden="true" focusable="false">
           <polygon points="24,5 44,41 4,41" fill="#f0b24a" stroke="#8a5b12" stroke-width="3" stroke-linejoin="round"/>
         </svg>`
      : `<svg viewBox="0 0 48 48" width="${big ? 34 : 21}" height="${big ? 34 : 21}" aria-hidden="true" focusable="false">
           <circle cx="24" cy="24" r="19" fill="#6fb6e8" stroke="#1f5f85" stroke-width="3"/>
         </svg>`);

    const icon = (g) => (g === "t"
      ? `<svg viewBox="0 0 26 26" width="24" height="24" aria-hidden="true" focusable="false">
           <polygon points="13,3 24,22 2,22" fill="#f0b24a" stroke="#8a5b12" stroke-width="2.4" stroke-linejoin="round"/>
         </svg>`
      : `<svg viewBox="0 0 26 26" width="16" height="16" aria-hidden="true" focusable="false">
           <circle cx="13" cy="13" r="10" fill="#6fb6e8" stroke="#1f5f85" stroke-width="2.4"/>
         </svg>`);

    /* `min-width:0` ir `container-type:inline-size` — ne dekoracija. Ši kortelė
       yra tinklelio (`#sim-stage`) vaikas, o be jų jos min-content plotis
       išaugdavo iki 417,5 px: dvi požymio etiketės („Trikampiai“,
       „Apskritimai“) prie 28,8 px šrifto netilpo į 295 px ir puslapis slinko
       63 px (#4741). Konteineris leidžia etikečių šriftą sieti su TIKRU
       kortelės pločiu (`cqw`), o ne su ekranu. */
    /* Tarpai ir paminkštinimas — PX, o ne rem (LL-133, LL-135, #32798). Prie
       200 % teksto (32 px šaknis) `.3rem` tarpai išauga iki 9,6 px, o `.4rem`
       paminkštinimas — iki 12,8 px; keturi tarpai ir abi paraštės atima
       25,6 + 38,4 = 64 px iš 301,2 px, ir penki langeliai telpa tik po
       (301,2 − 4 − 64) / 5 = 46,6 px — mažiau už standarto §4.6 48 px.
       Riba `min(.3rem, 5px)` / `min(.4rem, 7px)` 16 px šaknyje nieko
       nekeičia (4,8 ir 6,4 px → langelis 53,0 px), o prie 32 px laiko tarpą
       5 px, paminkštinimą 7 px ir palieka langeliui 52,6 px. Abi reikšmės
       matuotos @360 px; `min-height` jau buvo px, todėl jo keisti nereikėjo. */
    stage.innerHTML = `
      <div id="pk-wrap" style="width:100%;max-width:34rem;margin:0 auto;box-sizing:border-box;min-width:0;container-type:inline-size">
        <p class="sim-note" id="pk-lead" style="margin:0 0 .35rem;text-align:center">
          Bakstelėk figūrą. Ji įsiskaito į savo grupę.
        </p>
        <div id="pk-tray" role="group" aria-label="Padėklas su figūromis"
             style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:min(.3rem,5px);padding:min(.4rem,7px);box-sizing:border-box;border:2px dashed var(--line);border-radius:var(--r-m);background:var(--paper-2)"></div>

        <div style="margin-top:.5rem">
          <div id="pk-plot" role="img" aria-label="Stulpelinė diagrama"
               style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.75rem;align-items:end;height:${PLOT_H}px;box-sizing:border-box;border-bottom:3px solid var(--ink-faint);padding:0 .6rem"></div>
          <div id="pk-pict" role="img" aria-label="Piktograma" style="display:none"></div>
          <div id="pk-caps" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.75rem;padding:.3rem .6rem 0;text-align:center;font-weight:800;font-size:.9rem;line-height:1.2"></div>
        </div>

        <p class="sim-note" id="pk-msg" style="margin:.45rem 0 0;text-align:center;min-height:1.4rem"></p>
      </div>`;

    controls.innerHTML = `
      <div role="group" aria-label="Spėk, kuris stulpelis bus aukštesnis"
           style="display:flex;gap:.4rem;flex-wrap:wrap;justify-content:center;align-items:center">
        <span style="font-weight:800">Kaip manai?</span>
        <button class="btn secondary pk-guess" data-g="t" aria-pressed="false" aria-label="Spėju: aukštesnis bus trikampių stulpelis" style="min-height:48px">Trikampių</button>
        <button class="btn secondary pk-guess" data-g="a" aria-pressed="false" aria-label="Spėju: aukštesnis bus apskritimų stulpelis" style="min-height:48px">Apskritimų</button>
      </div>
      <div role="group" aria-label="Kaip rodyti skaičius"
           style="display:flex;gap:.4rem;flex-wrap:wrap;justify-content:center;align-items:center">
        <button class="btn pk-mode" data-mode="bar" aria-pressed="true" style="min-height:48px">Stulpelis</button>
        <button class="btn secondary pk-mode" data-mode="pict" aria-pressed="false" style="min-height:48px">Piktograma</button>
        <button class="btn ghost" id="pk-reset" style="min-height:48px">Iš naujo</button>
      </div>`;

    const trayEl = stage.querySelector("#pk-tray");
    const plotEl = stage.querySelector("#pk-plot");
    const pictEl = stage.querySelector("#pk-pict");
    const capsEl = stage.querySelector("#pk-caps");
    const msgEl = stage.querySelector("#pk-msg");

    /* --- diagrama ir piktograma --------------------------------------- */
    plotEl.innerHTML = GROUPS.map((g) => `
      <div style="display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;min-width:0">
        <span id="pk-n-${g.id}" style="font-family:var(--font-head);font-weight:900;font-size:1.1rem;line-height:1.15">0</span>
        <div id="pk-b-${g.id}" aria-hidden="true"
             style="width:68%;max-width:88px;height:3px;box-sizing:border-box;border-radius:8px 8px 0 0;background:${g.color};border:2px solid ${g.dark};border-bottom:none;transition:height .18s ease"></div>
      </div>`).join("");

    /* Požymio etiketė yra vienas žodis, tad jos negalima laužyti per vidurį
       (LL-51). Vietoj to šriftas ribojamas TIKRU kortelės pločiu: 5.5cqw
       palieka vietos ilgiausiam žodžiui, o 16 px šaknyje riba neveikia
       (14,4 px < 16,4 px), todėl įprastas vaizdas nepakinta. */
    capsEl.innerHTML = GROUPS.map((g) => `<span style="min-width:0;overflow-wrap:normal;font-size:min(.9rem,5.5cqw)">${g.name}</span>`).join("");

    /* Piktogramos eilutės surenkamos kaip dvi kolonos tame pačiame tinkle
       kaip ir stulpeliai — kad abu vaizdai stovėtų vienoje vietoje. */
    pictEl.innerHTML = `
      <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.75rem;padding:.5rem .6rem 0;box-sizing:border-box">
        ${GROUPS.map((g) => `<div id="pk-pi-${g.id}" aria-hidden="true"
             style="display:flex;flex-wrap:wrap;gap:.2rem;align-items:center;justify-content:flex-start;min-height:3rem;padding:.25rem;box-sizing:border-box;border:2px solid var(--line);border-radius:var(--r-s);background:var(--paper-2)"></div>`).join("")}
      </div>`;

    /* --- padėklas ------------------------------------------------------ */
    trayEl.innerHTML = TRAY.map((it, i) => {
      const dydis = it.big ? "Didelis" : "Mažas";
      const vardas = it.g === "t" ? "trikampis" : "apskritimas";
      return `<button type="button" class="btn ghost pk-item" data-i="${i}"
        aria-pressed="false" aria-label="${dydis} ${vardas} ${i + 1}"
        style="min-height:52px;min-width:0;padding:.1rem;display:flex;align-items:center;justify-content:center;box-sizing:border-box;background:var(--paper-2);border:2px solid var(--line);border-radius:var(--r-s)">
        ${figure(it.g, it.big)}
      </button>`;
    }).join("");

    const itemBtns = [...trayEl.querySelectorAll(".pk-item")];

    /* --- būsena -------------------------------------------------------- */
    function paint() {
      GROUPS.forEach((g) => {
        const n = count[g.id];
        stage.querySelector(`#pk-n-${g.id}`).textContent = String(n);
        stage.querySelector(`#pk-b-${g.id}`).style.height = `${Math.max(3, n * UNIT)}px`;
        stage.querySelector(`#pk-pi-${g.id}`).innerHTML = Array.from({ length: n }, () => icon(g.id)).join("");
      });
      plotEl.style.display = mode === "bar" ? "grid" : "none";
      pictEl.style.display = mode === "pict" ? "block" : "none";
      plotEl.setAttribute("aria-label", `Stulpinė diagrama: trikampių ${count.t}, apskritimų ${count.a}`);
      pictEl.setAttribute("aria-label", `Piktograma: trikampių ${count.t}, apskritimų ${count.a}`);
      api.readout(`Trikampiai: ${count.t}. Apskritimai: ${count.a}.`);
    }

    function guessLine() {
      if (!guess) return "";
      const g = GROUPS.find((x) => x.id === guess);
      return ` Tavo spėjimas: ${g.name.toLowerCase()}.`;
    }

    function finish() {
      if (done) return;
      done = true;
      const tall = count.t === count.a ? null : (count.t > count.a ? "t" : "a");
      const msg = S.baigta || "Suskaičiavai visas figūras.";
      msgEl.textContent = msg;
      if (tall === "a") {
        api.note(`Apskritimų daugiau (${count.a}), nors jie maži.${guessLine()}`);
      } else if (tall === "t") {
        api.note(`Trikampių daugiau (${count.t}), nors jie dideli.${guessLine()}`);
      } else {
        api.note(`Abiejų grupių po lygiai — ${count.t}.${guessLine()}`);
      }
      api.speak(msg);
      api.progress({ correct: true });
    }

    /* --- įėjimai ------------------------------------------------------- */
    itemBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.i);
        if (counted[i]) return;
        counted[i] = true;
        const g = TRAY[i].g;
        count[g] += 1;
        btn.setAttribute("aria-pressed", "true");
        btn.style.opacity = ".4";
        paint();
        if (counted.every(Boolean)) finish();
      });
    });

    controls.querySelectorAll(".pk-guess").forEach((btn) => {
      btn.addEventListener("click", () => {
        guess = btn.dataset.g;
        controls.querySelectorAll(".pk-guess").forEach((x) => {
          const on = x.dataset.g === guess;
          x.setAttribute("aria-pressed", String(on));
          x.className = on ? "btn pk-guess" : "btn secondary pk-guess";
          x.style.minHeight = "48px";
        });
      });
    });

    controls.querySelectorAll(".pk-mode").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.mode;
        controls.querySelectorAll(".pk-mode").forEach((x) => {
          const on = x.dataset.mode === mode;
          x.setAttribute("aria-pressed", String(on));
          x.className = on ? "btn pk-mode" : "btn secondary pk-mode";
          x.style.minHeight = "48px";
        });
        paint();
        api.note(mode === "bar"
          ? (S.stulpelis || "Stulpelio aukštis rodo skaičių.")
          : (S.piktograma || "Piktogramoje viena figūra atstoja vieną ženklą."));
      });
    });

    controls.querySelector("#pk-reset").addEventListener("click", () => {
      counted.fill(false);
      count.t = 0;
      count.a = 0;
      guess = "";
      done = false;
      itemBtns.forEach((b) => {
        b.setAttribute("aria-pressed", "false");
        b.style.opacity = "1";
      });
      controls.querySelectorAll(".pk-guess").forEach((x) => {
        x.setAttribute("aria-pressed", "false");
        x.className = "btn secondary pk-guess";
        x.style.minHeight = "48px";
      });
      msgEl.textContent = "";
      api.note(S.pradek || "Bakstelėk figūrą. Ji įsiskaito į savo grupę.");
      paint();
    });

    paint();
    api.note(S.pradek || "Bakstelėk figūrą. Ji įsiskaito į savo grupę.");
    api.speak(S.pradek || "Bakstelėk figūrą.");
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 11. Sudėtis per dešimtį — papildyk dešimtuką, paskui pridėk likusį */
/* ------------------------------------------------------------------ */

/**
 * Modelis: dešimtukas (dvi eilės po penkis langelius) ir du dėmenys.
 * Pirmas dėmuo jau guli dešimtuke, antras guli ant stalo. Vaikas spaudžia
 * „Papildyk dešimtuką“ — į dešimtuką persikelia BŪTENT tiek dėmių, kiek
 * trūksta iki dešimties, o likusios lieka ant stalo. Taip suma pati
 * susiskaido į „10 + likutis“, ir skaičiuoti po vieną nebereikia.
 *
 * Sąmoningai: antro dėmens skaidymas NĖRA paslėptas. Jei penkios dėmės
 * tiesiog dingtų nuo stalo, vaikas matytų 8 + 5 → 10 + 3 be jokio 5 —
 * dėmuo būtų suvartotas tyliai. Todėl po veiksmo rodoma lygybė
 * „5 = 2 + 3“, o likusios dėmės lieka matomos ant stalo.
 *
 * Sąmoningai: nėra laikmačio ir nėra „teisingo“ spėjimo baudimo. Spėjimas
 * lieka matomas ir po veiksmo — jis lyginamas su tuo, kas įvyko.
 */
const sudetisPerDesimti = {
  mount({ stage, controls, api, config }) {
    const S = config.sentences || {};
    const FIRST = Array.isArray(config.first) && config.first.length ? config.first : [7, 8, 9];
    const SECOND = Array.isArray(config.second) && config.second.length ? config.second : [4, 5, 6];

    let a = FIRST.includes(8) ? 8 : FIRST[0];
    let b = SECOND.includes(5) ? 5 : SECOND[0];
    let filledStep = false;   // ar dėmės jau persikėlė į dešimtuką
    let guess = 0;            // 0 — vaikas dar nespėjo
    let reported = false;

    const need = () => 10 - a;
    const moved = () => Math.min(need(), b);
    const restCount = () => b - (filledStep ? moved() : 0);

    const CELL = "aspect-ratio:1;min-width:0;border:2px solid var(--line);border-radius:12px;"
      + "background:var(--paper-2);display:flex;align-items:center;justify-content:center;box-sizing:border-box";
    const dot = (fill, edge) =>
      `<span aria-hidden="true" style="display:block;width:58%;aspect-ratio:1;border-radius:50%;`
      + `background:${fill};border:2px solid ${edge};box-sizing:border-box"></span>`;
    /* Skaičius su daiktavardžiu: „1 tuščias“, „2 tušti“, „1 geltonas“, „2 geltoni“. */
    const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;

    stage.innerHTML = `
      <div id="sp-wrap" style="width:100%;max-width:30rem;margin:0 auto;min-width:0">
        <p class="sim-note" id="sp-lead" style="margin:0 0 .25rem;text-align:center"></p>
        <div id="sp-eq" style="font-family:var(--font-head);font-weight:900;font-size:1.75rem;line-height:1.15;text-align:center"></div>
        <div id="sp-frame" role="img" aria-label="Dešimtukas"
             style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.3rem;max-width:19rem;margin:.45rem auto 0"></div>
        <p class="sim-note" id="sp-tray-label" style="margin:.55rem 0 .2rem;text-align:center"></p>
        <div id="sp-rest" role="img" aria-label="Dėmės ant stalo"
             style="display:flex;gap:.3rem;justify-content:center;align-items:center;flex-wrap:wrap;min-height:1.9rem"></div>
        <p class="sim-note" id="sp-split" style="margin:.35rem 0 0;text-align:center;min-height:1.4rem"></p>
      </div>`;

    controls.innerHTML = `
      <div role="group" aria-label="Pirmas dėmuo"
           style="display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;align-items:center">
        <span style="width:100%;text-align:center;font-weight:800;font-size:.95rem">Pirmas skaičius</span>
        ${FIRST.map((n) => `<button type="button" class="btn secondary sp-a" data-a="${n}"
            aria-pressed="${n === a}" aria-label="Pirmas skaičius ${n}"
            style="min-height:48px;min-width:3rem;padding:.4rem .6rem">${n}</button>`).join("")}
      </div>
      <div role="group" aria-label="Antras dėmuo"
           style="display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;align-items:center">
        <span style="width:100%;text-align:center;font-weight:800;font-size:.95rem">Antras skaičius</span>
        ${SECOND.map((n) => `<button type="button" class="btn secondary sp-b" data-b="${n}"
            aria-pressed="${n === b}" aria-label="Antras skaičius ${n}"
            style="min-height:48px;min-width:3rem;padding:.4rem .6rem">${n}</button>`).join("")}
      </div>
      <div role="group" aria-label="Kiek trūksta?"
           style="display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;align-items:center">
        <span style="width:100%;text-align:center;font-weight:800;font-size:.95rem">Kiek trūksta?</span>
        ${[1, 2, 3].map((n) => `<button type="button" class="btn secondary sp-g" data-g="${n}"
            aria-pressed="false" aria-label="Spėju, kad trūksta ${n}"
            style="min-height:48px;min-width:3rem;padding:.4rem .6rem">${n}</button>`).join("")}
      </div>
      <div style="display:flex;gap:.4rem;flex-wrap:wrap;justify-content:center">
        <button type="button" class="btn" id="sp-fill" style="min-height:48px">Papildyk dešimtuką</button>
        <button type="button" class="btn ghost" id="sp-reset" style="min-height:48px">Iš naujo</button>
      </div>`;

    const frameEl = stage.querySelector("#sp-frame");
    const eqEl = stage.querySelector("#sp-eq");
    const leadEl = stage.querySelector("#sp-lead");
    const trayLabel = stage.querySelector("#sp-tray-label");
    const restEl = stage.querySelector("#sp-rest");
    const splitEl = stage.querySelector("#sp-split");
    const fillBtn = controls.querySelector("#sp-fill");

    /* Antraštė — vienintelis šaltinis yra sim.config.sentences.pradek (LL-42).
       Anksčiau šis sakinys buvo įrašytas ir kode, ir JSON'e; JSON buvo taisytas
       („…, o antras laukia ant stalo.“), kodas liko senas („antras — ant
       stalo.“) — vaikas skaitė vieną, girdėjo kitą, o check_language.py ir
       check_audio.py mato tik JSON. Todėl kieto literalo čia nebėra: jei
       config eilutės nėra, pastraipa paslepiama, o ne rodoma tuščia. */
    function setLead() {
      const text = String(S.pradek || "").trim();
      leadEl.textContent = text;
      leadEl.hidden = !text;
    }

    /* Klausimas — tas pats, kurį taria balsas (`api.speak(S.klausk)`). Todėl
       ekrane rašoma config eilutė, o ne jos perrašyta kopija: anksčiau
       „Pasikeitė pirmas skaičius. Kiek dėmių dabar trūksta iki dešimties?“
       skyrėsi nuo tariamo sakinio, o atsarginis literalas žodis į žodį kartojo
       config reikšmę — trečias šaltinis be garso įrašo (LL-42, LL-68). */
    const ask = () => String(S.klausk || "").trim();

    const markPressed = (sel, key, value) => {
      controls.querySelectorAll(sel).forEach((x) => {
        const on = x.dataset[key] === String(value);
        const base = sel.replace(".", "");
        x.setAttribute("aria-pressed", String(on));
        x.className = on ? `btn ${base}` : `btn secondary ${base}`;
        x.style.minHeight = "48px";
        x.style.minWidth = "3rem";
      });
    };

    /* --- piešimas ------------------------------------------------------ */
    function paint() {
      const m = filledStep ? moved() : 0;
      const left = restCount();

      eqEl.textContent = filledStep ? `${a} + ${b} = ${a + b}` : `${a} + ${b} = ?`;

      frameEl.innerHTML = Array.from({ length: 10 }, (_, i) => {
        let inner = "";
        if (i < a) inner = dot("#5aa9e6", "#1f5f85");
        else if (i < a + m) inner = dot("#ffc94d", "#8a5b12");
        return `<div style="${CELL}">${inner}</div>`;
      }).join("");

      frameEl.setAttribute("aria-label", m
        ? `Dešimtukas: ${pl(a, "mėlynas langelis", "mėlyni langeliai")} ir `
          + `${pl(m, "geltonas", "geltoni")}, viso dešimt`
        : `Dešimtukas: ${pl(a, "langelis pilnas", "langeliai pilni")}, `
          + `${pl(10 - a, "tuščias", "tušti")}`);

      restEl.innerHTML = left > 0
        ? Array.from({ length: left }, () =>
          `<span aria-hidden="true" style="display:block;width:1.4rem;height:1.4rem;border-radius:50%;`
          + `background:#5aa9e6;border:2px solid #1f5f85;box-sizing:border-box"></span>`).join("")
        : "";

      trayLabel.textContent = filledStep
        ? `Ant stalo liko ${left}. ${b} = ${m} + ${left}.`
        : `Ant stalo: ${b}.`;
      restEl.setAttribute("aria-label", `Ant stalo ${left} dėmių`);

      splitEl.textContent = filledStep
        ? `${a} + ${m} = 10, paskui 10 + ${left} = ${a + b}.`
        : "";

      api.readout(filledStep
        ? `Dešimt ir dar ${left}. Viso ${a + b}.`
        : `Dešimtuke ${a}, ant stalo ${b}.`);
    }

    /* --- veiksmai ------------------------------------------------------ */
    function fill() {
      if (filledStep) {                      // pakartotinis paspaudimas nieko nekeičia
        api.note(`Dešimtukas jau pilnas. Ant stalo liko ${restCount()}.`);
        return;
      }
      filledStep = true;
      paint();
      const m = moved();
      const left = restCount();
      const spėjimas = guess
        ? (guess === m ? ` Tavo spėjimas sutapo: ${guess}.` : ` Tavo spėjimas: ${guess}. Šįkart reikėjo ${m}.`)
        : "";
      api.note(`Į dešimtuką nuėjo ${m} ${m === 1 ? "dėmė" : "dėmės"}. Ant stalo liko ${left}.${spėjimas}`);
      api.speak(S[`suma_${a}_${b}`] || "");
      if (a + m === 10 && left > 0 && !reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function reset({ keepAddends = false } = {}) {
      filledStep = false;
      guess = 0;
      if (!keepAddends) {
        a = FIRST.includes(8) ? 8 : FIRST[0];
        b = SECOND.includes(5) ? 5 : SECOND[0];
      }
      markPressed(".sp-a", "a", a);
      markPressed(".sp-b", "b", b);
      markPressed(".sp-g", "g", 0);
      paint();
      api.note(ask());
    }

    controls.querySelectorAll(".sp-a").forEach((btn) => {
      btn.addEventListener("click", () => {
        a = Number(btn.dataset.a);
        reset({ keepAddends: true });
        api.note(`Pasikeitė pirmas skaičius. ${ask()}`.trim());
        api.speak(ask());
      });
    });

    controls.querySelectorAll(".sp-b").forEach((btn) => {
      btn.addEventListener("click", () => {
        b = Number(btn.dataset.b);
        reset({ keepAddends: true });
        api.note(`Pasikeitė antras skaičius. ${ask()}`.trim());
        api.speak(ask());
      });
    });

    controls.querySelectorAll(".sp-g").forEach((btn) => {
      btn.addEventListener("click", () => {
        guess = Number(btn.dataset.g);
        markPressed(".sp-g", "g", guess);
        api.note(`Tavo spėjimas: ${guess}. Dabar spausk „Papildyk dešimtuką“.`);
      });
    });

    fillBtn.addEventListener("click", fill);
    controls.querySelector("#sp-reset").addEventListener("click", () => {
      reset();
      api.speak(S.naujas || "");
    });

    paint();
    setLead();
    api.note(ask());
    api.speak(S.pradek || "");
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 12. Du vardai vienam laikui (12 ir 24 valandų sistemos)             */
/*                                                                    */
/* Modelis: ciferblate yra dvylika skaičių, o paroje — dvidešimt       */
/* keturios valandos. Todėl ta pati rodyklės padėtis turi du vardus:   */
/* prieš pietus jie sutampa (9:00 ir 9:00), po 12 val. antrasis vardas  */
/* didėja (14:00). Vaikas perjungia sistemą ir mato, kad rodyklės      */
/* nejuda — keičiasi tik užrašas. Atimties iš 12 modelis nemoko:       */
/* parodo tapatumą, o ne perskaičiavimo taisyklę (NCETM perskaičiavimo */
/* aritmetiką priskiria 4 klasei, 8–9 m.).                             */
/* ------------------------------------------------------------------ */
const DV_GUESS = ["2:00", "14:00", "12:00"];

const DV_SAY = {
  spejimas: "Spėjimas įrašytas. Dabar perjunk 24 valandų sistemą.",
  "tas-pat-laikas": "Rodyklės liko vietoje. Tas pats laikas turi antrą vardą.",
  "kitas-spejimas": "Spėjai kitaip. Rodyklės liko vietoje, keitėsi tik užrašas.",
  "abu-vardai": "Prieš pietus abu vardai tokie patys.",
  "antras-vardas": "Po pietų tas pats laikas turi antrą vardą.",
  "dienos-riba": "Vidurnaktis yra tarp 23 ir 1 valandos. Apie jį kalbėsime kitą kartą.",
  baigta: "Kelios valandos po pietų. Kiekviena turi antrą vardą.",
  "is-naujo": "Pradedam iš naujo. Ciferblatas rodo 2 val. po pietų.",
};

const laikrodisDuVardai = {
  mount({ stage, controls, api, config }) {
    const say = config.sentences || {};
    const line = (key) => say[key] || DV_SAY[key] || "";
    const startHour = Math.min(23, Math.max(1, Number(config.startHour) || 14));

    let hour = startHour;
    let sys = 12;              // kurią sistemą rodo skaitmeninis laukas
    let guess = null;          // vaiko spėjimas: 0 — 2:00, 1 — 14:00, 2 — 12:00
    let compared = false;      // spėjimas lyginamas su įvykiu vieną kartą (LL-15)
    let reported = false;
    const seenAfterNoon = new Set(); // kurias popietės valandas vaikas jau matė 24 val. sistemoje

    const clockHour = (h) => ((h - 1) % 12) + 1;
    /* Užrašas be nulio priekyje: taip ryto atvejis (9:00 ir 9:00) lieka
       tiesiogiai palyginamas su 12 valandų užrašu. Skaitmeniniai laikrodžiai
       dažnai rašo 09:00 — tai tas pats laikas, ir tai pasakoma mokytojo
       skiltyje, o ne slepiama modelyje. */
    const nameIn = (h, s) => (s === 24 ? `${h}:00` : `${clockHour(h)}:00`);

    stage.innerHTML = `
      <div id="dv-wrap" style="width:100%;max-width:21rem;margin:0 auto;text-align:center;box-sizing:border-box">
        <svg id="dv-svg" viewBox="0 0 360 360" width="100%" role="img" tabindex="0"
             aria-label="Laikrodis su rodyklėmis" style="display:block;max-width:100%;outline-offset:4px"></svg>
        <div id="dv-plate" style="margin-top:.55rem;padding:.45rem .7rem;border:3px solid var(--ink);border-radius:var(--r-m);background:var(--paper)">
          <p id="dv-sys" style="margin:0;font-size:.84rem;font-weight:800;color:var(--ink-soft)">12 valandų sistema</p>
          <p id="dv-digital" style="margin:.1rem 0 0;font-family:var(--font-head);font-weight:900;font-size:clamp(1.8rem,8.6vw,2.4rem);line-height:1.1;font-variant-numeric:tabular-nums">2:00</p>
        </div>
      </div>`;

    controls.innerHTML = `
      <div id="dv-guess" style="display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center;width:100%">
        <button type="button" class="btn secondary" data-g="0" aria-label="Spėju: 2:00" style="min-height:48px">2:00</button>
        <button type="button" class="btn secondary" data-g="1" aria-label="Spėju: 14:00" style="min-height:48px">14:00</button>
        <button type="button" class="btn secondary" data-g="2" aria-label="Spėju: 12:00" style="min-height:48px">12:00</button>
      </div>
      <div id="dv-tools" style="display:none;gap:.6rem;flex-wrap:wrap;justify-content:center;width:100%">
        <button type="button" class="btn" id="dv-12" aria-pressed="true" style="min-height:48px">12 val. sistema</button>
        <button type="button" class="btn secondary" id="dv-24" aria-pressed="false" style="min-height:48px">24 val. sistema</button>
        <button type="button" class="btn secondary" id="dv-minus" aria-label="Viena valanda atgal" style="min-height:48px">− 1 val.</button>
        <button type="button" class="btn secondary" id="dv-plus" aria-label="Viena valanda pirmyn" style="min-height:48px">+ 1 val.</button>
        <button type="button" class="btn ghost" id="dv-reset" style="min-height:48px">Iš naujo</button>
      </div>`;

    const svg = stage.querySelector("#dv-svg");
    const plateSys = stage.querySelector("#dv-sys");
    const digital = stage.querySelector("#dv-digital");
    const tools = controls.querySelector("#dv-tools");
    const guessBox = controls.querySelector("#dv-guess");
    const sys12Btn = controls.querySelector("#dv-12");
    const sys24Btn = controls.querySelector("#dv-24");

    /* --- ciferblatas --------------------------------------------------- */
    svg.appendChild(svgEl("circle", { cx: 180, cy: 180, r: 156, fill: "var(--paper-2)", stroke: "var(--line)", "stroke-width": 6 }));

    for (let h = 1; h <= 12; h += 1) {
      const a = (h * 30 * Math.PI) / 180;
      svg.appendChild(svgEl("line", {
        x1: 180 + Math.sin(a) * 142, y1: 180 - Math.cos(a) * 142,
        x2: 180 + Math.sin(a) * 152, y2: 180 - Math.cos(a) * 152,
        stroke: "var(--ink-faint)", "stroke-width": 3, "stroke-linecap": "round",
      }));
      const label = svgEl("text", {
        x: 180 + Math.sin(a) * 116,
        y: 180 - Math.cos(a) * 116 + 8,
        "text-anchor": "middle",
        fill: "var(--ink-soft)",
        "font-size": 22,
        "font-family": "system-ui",
        "font-weight": 700,
      });
      label.textContent = h;
      svg.appendChild(label);
    }

    // Trumpoji rodo valandas (jos sukasi), ilgoji visą laiką stovi ties 12:
    // minutės yra 2 klasės turinys, todėl modelis jų nekeičia.
    const hourG = svgEl("g", {});
    hourG.appendChild(svgEl("line", {
      x1: 180, y1: 180, x2: 180, y2: 118,
      stroke: "var(--ink)", "stroke-width": 13, "stroke-linecap": "round",
    }));

    const minG = svgEl("g", {});
    minG.appendChild(svgEl("line", {
      x1: 180, y1: 180, x2: 180, y2: 84,
      stroke: "var(--accent)", "stroke-width": 5, "stroke-linecap": "round",
    }));
    minG.appendChild(svgEl("path", { d: "M180 70 L189 94 L171 94 Z", fill: "var(--accent)" }));

    svg.appendChild(hourG);
    svg.appendChild(minG);
    svg.appendChild(svgEl("circle", { cx: 180, cy: 180, r: 9, fill: "var(--ink)" }));

    /* --- būsena -------------------------------------------------------- */
    const speakKey = () => (hour >= 13 ? "antras-vardas" : "abu-vardai");

    function defaultNote() {
      if (guess === null) return "Pirma spėk. Tada perjunk sistemą ir pažiūrėk.";
      if (hour === 12) return "12:00 yra vidurdienis. Abu vardai tokie patys.";
      if (hour >= 13) {
        return sys === 24
          ? `Rodyklės liko ties ${clockHour(hour)}. Tas pats laikas — ${nameIn(hour, 24)}.`
          : `Rodyklės ties ${clockHour(hour)}. 12 valandų sistema rašo ${nameIn(hour, 12)}.`;
      }
      return `Prieš pietus abu vardai tokie patys: ${nameIn(hour, 24)}.`;
    }

    function update(extra, spoken) {
      const name = nameIn(hour, sys);
      digital.textContent = name;
      plateSys.textContent = sys === 24 ? "24 valandų sistema" : "12 valandų sistema";
      hourG.setAttribute("transform", `rotate(${(hour % 12) * 30} 180 180)`);
      svg.setAttribute("aria-label", sys === 24
        ? `Laikrodis ties ${clockHour(hour)} val. 24 valandų sistema rašo ${name}.`
        : `Laikrodis ties ${clockHour(hour)} val. 12 valandų sistema rašo ${name}.`);

      api.readout(guess === null
        ? `Ciferblatas rodo ${clockHour(hour)} val. po pietų. Kaip tą patį laiką parašytų 24 valandų sistema?`
        : `Ciferblatas ties ${clockHour(hour)}. ${sys} valandų sistema rašo ${name}.`);

      let note = extra || defaultNote();

      // Pažanga žymima tada, kai vaikas 24 val. sistemoje pamatė trečią
      // skirtingą popietės valandą — ne po pirmo perjungimo (LL-29).
      if (sys === 24 && hour >= 13) seenAfterNoon.add(hour);
      if (!reported && seenAfterNoon.size >= 3) {
        reported = true;
        api.progress({ correct: true });
        note = line("baigta");
      }

      api.note(note);
      if (spoken) api.speak(line(spoken));
    }

    function step(d) {
      const next = Math.max(1, Math.min(23, hour + d));
      if (next === hour) {
        update(line("dienos-riba"), "dienos-riba");
        return;
      }
      hour = next;
      update("", speakKey());
    }

    function setSys(next) {
      if (sys === next) {
        update("", speakKey());
        return;
      }
      sys = next;
      sys12Btn.setAttribute("aria-pressed", String(next === 12));
      sys24Btn.setAttribute("aria-pressed", String(next === 24));
      sys12Btn.classList.toggle("secondary", next !== 12);
      sys24Btn.classList.toggle("secondary", next !== 24);

      // Spėjimas lyginamas su tuo, kas įvyko per pirmą perjungimą į 24 val.
      // sistemą popietės valandą (LL-15). Vėliau nebekartojama.
      let extra = "";
      let spoken = speakKey();
      if (!compared && guess !== null && next === 24 && hour >= 13) {
        compared = true;
        extra = guess === 1
          ? `Spėjai ${DV_GUESS[guess]}. Taip ir yra: rodyklės liko ties ${clockHour(hour)}.`
          : `Spėjai ${DV_GUESS[guess]}. 24 valandų sistema rašo ${nameIn(hour, 24)}. Rodyklės liko ties ${clockHour(hour)}.`;
        spoken = guess === 1 ? "tas-pat-laikas" : "kitas-spejimas";
      }
      update(extra, spoken);
    }

    function reset() {
      hour = startHour;
      sys = 12;
      guess = null;
      compared = false;
      sys12Btn.setAttribute("aria-pressed", "true");
      sys24Btn.setAttribute("aria-pressed", "false");
      sys12Btn.classList.remove("secondary");
      sys24Btn.classList.add("secondary");
      tools.style.display = "none";
      guessBox.style.display = "flex";
      update("Pradedam iš naujo. Pirma spėk, ką parašys 24 valandų sistema.", "is-naujo");
      guessBox.querySelector("button").focus();
    }

    guessBox.querySelectorAll("[data-g]").forEach((b) => {
      b.addEventListener("click", () => {
        guess = Number(b.dataset.g);
        guessBox.style.display = "none";
        tools.style.display = "flex";
        update(line("spejimas"), "spejimas");
        sys24Btn.focus();
      });
    });

    controls.querySelector("#dv-plus").addEventListener("click", () => step(1));
    controls.querySelector("#dv-minus").addEventListener("click", () => step(-1));
    sys12Btn.addEventListener("click", () => setSys(12));
    sys24Btn.addEventListener("click", () => setSys(24));
    controls.querySelector("#dv-reset").addEventListener("click", reset);

    update("", null);
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 13. Šimto lentelė — dešinėn vienetai, žemyn dešimtys                */
/*                                                                    */
/* Modelis: 100 langelių lentelė, 10 eilučių po 10. Klaidinga          */
/* nuostata: lentelė skaitoma kaip knyga, eilutė po eilutės, todėl po   */
/* 19 vaikas laukia 20 — o žemiau stovi 29. Todėl žemyn judama į kitą  */
/* dešimtukų juostą ir keičiasi tik dešimtis, o dešinėn — tik pabaiga. */
/* Aukštis niekada nereiškia vertės: eilutė rodoma kaip juosta, o      */
/* pokytis paaiškinamas skaitmenimis (1 → 2), ne atstumu.              */
/* ------------------------------------------------------------------ */

const SHL_START = 19;
const SHL_GUESS = ["20", "29", "18"];
const SHL_DIR_KEY = { right: "desinen", left: "kairen", down: "zemyn", up: "aukstyn" };

const SHL_SAY = {
  spek: "Kas bus vienu langeliu žemyn?",
  spejimas: "Spėjai. Dabar spausk Žemyn.",
  desinen: "Dešinėn skaičius didėja vienu.",
  kairen: "Kairėn skaičius mažėja vienu.",
  zemyn: "Žemyn skaičius didėja dešimčia.",
  aukstyn: "Aukštyn skaičius mažėja dešimčia.",
  blokas: "Toliau lentelėje nieko nėra.",
  baigta: "Dešinėn keičiasi pabaiga. Žemyn keičiasi dešimtis.",
  "is-naujo": "Pradedam iš naujo. Pirma spėk.",
};

const simtoLentele = {
  mount({ stage, controls, api, config }) {
    const S = config.sentences || {};
    const line = (key) => S[key] || SHL_SAY[key] || "";
    const start = Math.min(100, Math.max(1, Number(config.start) || SHL_START));

    let n = start;          // pažymėtas langelis
    let prev = null;        // iš kur atėjome — punktyrinis žymeklis
    let guess = null;       // vaiko spėjimas: 0 — 20, 1 — 29, 2 — 18
    let compared = false;   // spėjimas lyginamas su įvykiu vieną kartą (LL-15)
    let reported = false;
    const used = new Set(); // kryptys, kuriomis vaikas jau ėjo

    const CELL = "min-width:0;min-height:44px;display:flex;align-items:center;justify-content:center;"
      + "font-family:var(--font-head);font-weight:800;line-height:1;font-variant-numeric:tabular-nums;"
      + "border-radius:6px;color:var(--ink-soft);background:var(--paper-2);"
      + "box-shadow:inset 0 0 0 2px transparent;box-sizing:border-box;overflow:hidden";

    stage.innerHTML = `
      <div id="shl-wrap" style="width:100%;max-width:34rem;margin:0 auto;box-sizing:border-box">
        <p class="sim-note" id="shl-lead" style="margin:0 0 .45rem;text-align:center">
          Vienas langelis pažymėtas. Pirma spėk, paskui judėk.
        </p>
        <div id="shl-grid" role="img" aria-label="Šimto lentelė"
             style="display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:2px;width:100%;max-width:100%;padding:.3rem;box-sizing:border-box;border:2px solid var(--line);border-radius:var(--r-m);background:var(--paper)"></div>
        <p class="sim-note" id="shl-info" style="margin:.45rem 0 0;text-align:center"></p>
        <p class="sim-note" id="shl-guess-line" style="margin:.2rem 0 0;text-align:center;font-weight:800;min-height:1.2rem"></p>
      </div>`;

    const grid = stage.querySelector("#shl-grid");
    const infoEl = stage.querySelector("#shl-info");
    const guessEl = stage.querySelector("#shl-guess-line");

    grid.innerHTML = Array.from({ length: 100 }, (_, i) => {
      /* 100 yra vienintelis triženklis skaičius: 320 px ekrane jis netelpa
         tokiu pačiu dydžiu kaip dviženkliai, todėl jo šriftas mažesnis. */
      const fs = i === 99 ? "clamp(.6rem,2.7vw,.84rem)" : "clamp(.74rem,3.35vw,.98rem)";
      return `<div class="shl-cell" data-n="${i + 1}" style="${CELL};font-size:${fs}">${i + 1}</div>`;
    }).join("");

    const cells = [...grid.querySelectorAll(".shl-cell")];
    const cellOf = (v) => cells[v - 1];
    const rowOf = (v) => Math.floor((v - 1) / 10) + 1;
    const colOf = (v) => ((v - 1) % 10) + 1;

    /* Judėjimo krypčių tinklelis. Takelio minimumas buvo min(100%,4.6rem):
       prie 200 % teksto (32 px šaknis) jis davė 147 px takelį, trys takeliai —
       467 px, kai valdikliams skirta 241 px, ir valdikliai išsikišdavo iš
       kortelės (#4741 — ta pati taisyklė kaip #dt-grid). minmax(0,1fr)
       leidžia takeliams susitraukti, o min-width:0 ant mygtukų — kad jų
       min-content (žodis „Dešinėn“) nesustumtų tinklelio atgal.
       Užrašų dydis rišamas prie TIKRO tinklelio pločio (cqw), nes rem seka
       šaknimi: 200 % tekste 1.35rem būtų 43 px ir vėl išstumtų. 16 px šaknyje
       riba neveikia ir išdėstymas lieka toks pat — mygtukas 81×56,
       ↑ 21,6 px, užrašas 11,52 px. */
    controls.innerHTML = `
      <div id="shl-guess" role="group" aria-label="Spėk, koks skaičius bus žemyn"
           style="display:flex;flex-wrap:wrap;gap:.45rem;justify-content:center;align-items:center;width:100%">
        <span style="width:100%;text-align:center;font-weight:800">Kas bus vienu langeliu žemyn?</span>
        ${SHL_GUESS.map((v, i) => `<button type="button" class="btn secondary" data-g="${i}"
            aria-label="Spėju, kad žemyn bus ${v}"
            style="min-height:48px;min-width:4.2rem">${v}</button>`).join("")}
      </div>
      <div id="shl-tools" style="display:none;width:100%">
        <div role="group" aria-label="Judėjimas lentelėje"
             style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.4rem;max-width:16rem;margin:0 auto;container-type:inline-size">
          <span aria-hidden="true"></span>
          <button type="button" class="btn secondary" data-dir="up" aria-label="Žingsnis aukštyn"
                  style="min-height:56px;min-width:0;display:flex;flex-direction:column;gap:.1rem;line-height:1.05;padding:.35rem">
            <span aria-hidden="true" style="font-size:min(1.35rem,10cqw);font-weight:900">↑</span>
            <span aria-hidden="true" style="font-size:min(.72rem,4.6cqw);font-weight:800">Aukštyn</span>
          </button>
          <span aria-hidden="true"></span>
          <button type="button" class="btn secondary" data-dir="left" aria-label="Žingsnis į kairę"
                  style="min-height:56px;min-width:0;display:flex;flex-direction:column;gap:.1rem;line-height:1.05;padding:.35rem">
            <span aria-hidden="true" style="font-size:min(1.35rem,10cqw);font-weight:900">←</span>
            <span aria-hidden="true" style="font-size:min(.72rem,4.6cqw);font-weight:800">Kairėn</span>
          </button>
          <span aria-hidden="true"></span>
          <button type="button" class="btn secondary" data-dir="right" aria-label="Žingsnis į dešinę"
                  style="min-height:56px;min-width:0;display:flex;flex-direction:column;gap:.1rem;line-height:1.05;padding:.35rem">
            <span aria-hidden="true" style="font-size:min(1.35rem,10cqw);font-weight:900">→</span>
            <span aria-hidden="true" style="font-size:min(.72rem,4.6cqw);font-weight:800">Dešinėn</span>
          </button>
          <span aria-hidden="true"></span>
          <button type="button" class="btn secondary" data-dir="down" aria-label="Žingsnis žemyn"
                  style="min-height:56px;min-width:0;display:flex;flex-direction:column;gap:.1rem;line-height:1.05;padding:.35rem">
            <span aria-hidden="true" style="font-size:min(1.35rem,10cqw);font-weight:900">↓</span>
            <span aria-hidden="true" style="font-size:min(.72rem,4.6cqw);font-weight:800">Žemyn</span>
          </button>
          <span aria-hidden="true"></span>
        </div>
        <div style="display:flex;justify-content:center;margin-top:.5rem">
          <button type="button" class="btn ghost" id="shl-reset" style="min-height:48px">Iš naujo</button>
        </div>
      </div>`;

    const guessBox = controls.querySelector("#shl-guess");
    const tools = controls.querySelector("#shl-tools");

    /* --- piešimas ------------------------------------------------------ */
    function paint() {
      const row = rowOf(n);
      const first = (row - 1) * 10 + 1;
      const last = row * 10;

      cells.forEach((c) => {
        const v = Number(c.dataset.n);
        const sameRow = rowOf(v) === row;
        c.style.background = sameRow
          ? "color-mix(in srgb, var(--sun) 20%, var(--paper-2))"
          : "var(--paper-2)";
        c.style.boxShadow = "inset 0 0 0 2px transparent";
        c.style.outline = "none";
        c.style.color = sameRow ? "var(--ink)" : "var(--ink-soft)";
        c.style.fontWeight = "800";
        if (v === n) {
          c.style.background = "var(--accent)";
          c.style.boxShadow = "inset 0 0 0 3px var(--accent-press)";
          c.style.color = "var(--ink)";
          c.style.fontWeight = "900";
        }
      });

      /* Iš kur atėjome — tik punktyras rėmelis, kad neužstotų skaičiaus (LL-24). */
      if (prev !== null && prev !== n) {
        const p = cellOf(prev);
        p.style.outline = "2px dashed var(--ink-faint)";
        p.style.outlineOffset = "-3px";
      }

      infoEl.textContent = `Eilutė ${row}: ${first}–${last}.`;
      grid.setAttribute("aria-label",
        `Šimto lentelė. Pažymėtas skaičius ${n}. Eilutė ${row}: ${first}–${last}.`);
      api.readout(`Dabar tavo langelis ${n}.`);
    }

    /* --- skaitmenų paaiškinimas --------------------------------------- */
    function digitLine(a, b, dir) {
      const t1 = Math.floor(a / 10);
      const t2 = Math.floor(b / 10);
      const o1 = a % 10;
      const o2 = b % 10;
      if (dir === "down" || dir === "up") {
        return o1 === o2
          ? `Pabaiga ta pati (${o2}), dešimtis kita (${t1} → ${t2}).`
          : `Pabaiga kita (${o1} → ${o2}), dešimtis kita (${t1} → ${t2}).`;
      }
      return t1 === t2
        ? `Dešimtis ta pati (${t2}), pabaiga kita (${o1} → ${o2}).`
        : `Pabaiga apsivertė (${o1} → ${o2}), dešimtis kita (${t1} → ${t2}).`;
    }

    function stopText(dir) {
      if (dir === "right" && colOf(n) === 10) return `Dešinėje nieko nėra. ${n} yra eilutės gale.`;
      if (dir === "left" && colOf(n) === 1) return `Kairėje nieko nėra. ${n} yra eilutės pradžioje.`;
      if (dir === "down" && n > 90) return `Žemiau nieko nėra. Lentelė baigiasi ties 100.`;
      if (dir === "up" && n <= 10) return `Aukščiau nieko nėra. Tai pirma eilutė.`;
      return "";
    }

    /* --- veiksmai ------------------------------------------------------ */
    function move(dir) {
      const stop = stopText(dir);
      if (stop) {
        api.note(stop);
        api.speak(line("blokas"));
        return;
      }

      const delta = { right: 1, left: -1, down: 10, up: -10 }[dir];
      const from = n;
      const to = n + delta;
      const firstTime = !used.has(dir);

      prev = from;
      n = to;
      used.add(dir);
      paint();

      let text = `${from} → ${to}. ${digitLine(from, to, dir)}`;

      /* Spėjimas lyginamas su tuo, kas iš tikrųjų įvyko (LL-15). */
      if (dir === "down" && !compared && guess !== null) {
        compared = true;
        const g = SHL_GUESS[guess];
        guessEl.textContent = guess === 1
          ? `Tavo spėjimas: ${g}. Sutapo.`
          : `Tavo spėjimas: ${g}. Žemyn yra ${start + 10}.`;
        text += guess === 1
          ? ` Spėjai ${g}. Tai sutapo.`
          : ` Spėjai ${g}. Žemyn nuo ${start} yra ${start + 10}.`;
      }

      /* Pažanga — tik po keturių krypčių, ne po pirmo žingsnio (LL-29). */
      if (used.size === 4 && !reported) {
        reported = true;
        api.progress({ correct: true });
        text += ` ${line("baigta")}`;
      }

      api.note(text);
      api.speak(firstTime ? line(SHL_DIR_KEY[dir]) : String(to));
    }

    function reset() {
      n = start;
      prev = null;
      guess = null;
      compared = false;
      used.clear();
      guessEl.textContent = "";
      tools.style.display = "none";
      guessBox.style.display = "flex";
      paint();
      api.note(line("is-naujo"));
      api.speak(line("spek"));
      guessBox.querySelector("button").focus();
    }

    /* --- įėjimai ------------------------------------------------------- */
    guessBox.querySelectorAll("[data-g]").forEach((b) => {
      b.addEventListener("click", () => {
        guess = Number(b.dataset.g);
        guessEl.textContent = `Tavo spėjimas: ${SHL_GUESS[guess]}. Dabar spausk Žemyn.`;
        guessBox.style.display = "none";
        tools.style.display = "block";
        api.note(line("spejimas"));
        api.speak(line("spejimas"));
        tools.querySelector('[data-dir="down"]').focus();
      });
    });

    tools.querySelectorAll("[data-dir]").forEach((b) => {
      b.addEventListener("click", () => move(b.dataset.dir));
    });

    controls.querySelector("#shl-reset").addEventListener("click", reset);

    paint();
    api.note(line("spek"));
    api.speak(line("spek"));
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 13. Skaičiavimas atgal per dešimtį                                  */
/*                                                                     */
/* Kodėl būtent taip: vaikas eina atgal po VIENĄ nuo 32 ir prie 30     */
/* pamato, kad dešimčių skaitmuo sumažėja, o vienetai prasideda iš      */
/* naujo nuo devynių. Vien skaičių tiesė to nepasako (ji rodo tik       */
/* „kairiau“), viena skaitmenų kortelė — irgi ne (ji rodo „3 → 2“, bet  */
/* ne vietą). Todėl abu vaizdai rodomi kartu: tiesė atsako „kur“,       */
/* kortelė — „kas pasikeitė“. Dešimtukų juostos leidžia pamatyti, kad   */
/* žymeklis pereina į kitą dešimtuką, o ne tik pasislenka per tašką.    */
/*                                                                     */
/* Klaidinga nuostata: „pabaiga mažėja iki nulio, o dešimtis            */
/* nesikeičia“ (32, 31, 30, 20). Modelis jos nepaneigia žodžiais —      */
/* jis parodo 29 ir skaitmenis 2 ir 9.                                 */
/*                                                                     */
/* Spėjimas (LL-15) lyginamas su tuo, kas įvyko, ir tik vieną kartą.    */
/* Pažanga (LL-29) — tik peržengus dešimtį į ABI puses, ne po pirmo     */
/* žingsnio.                                                           */
/* ------------------------------------------------------------------ */
const SDP_START = 32;
const SDP_MIN = 18;
const SDP_MAX = 42;

const SDP_GUESS = ["29", "20", "39"];

const SDP_SAY = {
  spek: "Kas bus, kai nuo 30 eisi atgal?",
  spejimas: "Spėjimas įrašytas. Dabar eik atgal.",
  atgal: "Peržengei dešimtį atgal. Vienetai vėl pradeda nuo devynių.",
  pirmyn: "Peržengei dešimtį pirmyn. Vienetai pradeda nuo nulio.",
  toliau: "Dabar eik pirmyn ir pažiūrėk, kas bus nuo 29.",
  krastas: "Toliau eiti negalima. Spausk Iš naujo.",
  "spejimas-sutapo": "Sutapo. Dešimtis sumažėjo, vienetai prasidėjo nuo devynių.",
  "spejimas-kitas": "Nesutapo. Dešimtis sumažėjo, vienetai prasidėjo nuo devynių.",
  baigta: "Perėjai dešimtį į abi puses.",
  "baigta-antra": "Dešimtis keičiasi, vienetai pradeda iš naujo.",
  "is-naujo": "Pradedam iš naujo. Vėl spėk, kas bus atgal.",
};

const skaiciavimasPerDesimti = {
  mount({ stage, controls, api, config }) {
    const S = config.sentences || {};
    const say = (key) => S[key] || SDP_SAY[key] || "";
    const start = Math.max(10, Math.min(99, Number(config.start) || SDP_START));
    const min = Math.max(0, Math.min(start, Number(config.min) || SDP_MIN));
    const max = Math.max(start, Number(config.max) || SDP_MAX);
    const guesses = Array.isArray(config.guesses) && config.guesses.length === 3
      ? config.guesses.map(String)
      : SDP_GUESS;

    /* Dešimtukas, apie kurį klausiame spėjimo: 32 → 30. */
    const bound = Math.floor(start / 10) * 10;
    const answerValue = String(bound - 1);

    let n = start;
    let guess = null;      // vaiko spėjimas (0–2)
    let compared = false;  // spėjimas lyginamas vieną kartą (LL-15)
    let down = false;      // peržengta dešimtį atgal
    let up = false;        // peržengta dešimtį pirmyn
    let reported = false;
    let trail = [];        // kur vaikas jau buvo
    let flash = null;      // kuri kortelė ką tik pasikeitė

    const W = 340;
    const H = 132;
    const PAD = 22;
    const Y = 80;
    const stepPx = (W - PAD * 2) / Math.max(1, max - min);
    const xOf = (v) => PAD + (v - min) * stepPx;
    const numFs = "clamp(26px,7vw,32px)";
    const capFs = "clamp(14px,3.6vw,15px)";
    const ring = "inset 0 0 0 2px transparent";

    /* Dvi skaitmenų kortelės. Geometrija išlieka flex (kortelės platėja pagal
       savo turinį), bet mažiausias plotis nebėra vien `4.4rem`.
       Buvo: kiekviena kortelė `min-width:4.4rem`, o rem seka šaknies šriftu —
       prie 200 % teksto (32 px šaknis) kortelė buvo 140,8 px, tad dvi kortelės
       su 16 px tarpu reikalavo 297,6 px, kai 320 px ekrane teturėjo 264 px:
       puslapis slinko 6 px (#33877, matuota `--viewports tiny --text-scale
       200`). Ataskaita kaltininku įvardijo `svg` todėl, kad jo tėvas
       išsitempia pagal kortelių eilutės min-content; pati kreivė telpa.
       Dabar mažiausias plotis — `min(4.4rem, 50% − 4px)`: 16 px šaknyje
       laimi 4.4rem ir vaizdas nepakinta (matuota identiškai @320/360/390/
       1024/1440), o prie 200 % teksto kortelė traukiasi nuo TURIMO ploto ir
       telpa tiksliai (2 × 128 + 8 = 264 px). Tarpas irgi ribojamas px
       (`min(.5rem,8px)`) — ta pati priežastis kaip #422 / LL-135. */
    const digitGap = "min(.5rem,8px)";
    const digitMin = "min(4.4rem, calc(50% - 4px))";

    stage.innerHTML = `
      <div style="width:100%;max-width:32rem;margin:0 auto;box-sizing:border-box">
        <div role="group" aria-label="Skaičiaus skaitmenys"
             style="display:flex;gap:${digitGap};justify-content:center;margin:0 0 .4rem">
          <div id="sdp-tens-box" style="min-width:${digitMin};padding:.3rem .55rem;text-align:center;border-radius:var(--r-m);background:var(--paper-2);box-shadow:${ring};box-sizing:border-box">
            <span id="sdp-tens" style="display:block;font-family:var(--font-head);font-weight:900;font-size:${numFs};line-height:1.05;font-variant-numeric:tabular-nums">–</span>
            <span style="display:block;font-size:${capFs};font-weight:700;color:var(--ink-soft)">dešimtys</span>
          </div>
          <div id="sdp-ones-box" style="min-width:${digitMin};padding:.3rem .55rem;text-align:center;border-radius:var(--r-m);background:var(--paper-2);box-shadow:${ring};box-sizing:border-box">
            <span id="sdp-ones" style="display:block;font-family:var(--font-head);font-weight:900;font-size:${numFs};line-height:1.05;font-variant-numeric:tabular-nums">–</span>
            <span style="display:block;font-size:${capFs};font-weight:700;color:var(--ink-soft)">vienetai</span>
          </div>
        </div>
        <svg id="sdp-svg" viewBox="0 0 ${W} ${H}" role="img"
             aria-label="Skaičių tiesė su dešimtukų juostomis"
             style="display:block;width:100%;height:auto"></svg>
      </div>`;

    const svg = stage.querySelector("#sdp-svg");
    const tensEl = stage.querySelector("#sdp-tens");
    const onesEl = stage.querySelector("#sdp-ones");
    const tensBox = stage.querySelector("#sdp-tens-box");
    const onesBox = stage.querySelector("#sdp-ones-box");

    /* --- dešimtukų juostos: 20–29, 30–39, 40–42 ----------------------- */
    let block = 0;
    for (let t = Math.ceil(min / 10) * 10; t <= max; t += 10) {
      const v1 = Math.max(min, t);
      const v2 = Math.min(max, t + 9);
      const x1 = Math.max(2, xOf(v1) - stepPx / 2);
      const x2 = Math.min(W - 2, xOf(v2) + stepPx / 2);
      svg.appendChild(svgEl("rect", {
        x: x1, y: Y - 16, width: Math.max(4, x2 - x1), height: 32, rx: 6,
        fill: block % 2
          ? "color-mix(in srgb, var(--sun) 16%, var(--paper-2))"
          : "var(--paper-2)",
      }));
      block += 1;
    }

    /* --- ašis ir žymės ------------------------------------------------- */
    svg.appendChild(svgEl("line", {
      x1: PAD - stepPx / 2, y1: Y, x2: W - PAD + stepPx / 2, y2: Y,
      stroke: "var(--line)", "stroke-width": 3, "stroke-linecap": "round",
    }));

    for (let v = min; v <= max; v += 1) {
      const x = xOf(v);
      const major = v % 10 === 0;
      svg.appendChild(svgEl("line", {
        x1: x, y1: major ? Y - 11 : Y - 6, x2: x, y2: major ? Y + 11 : Y + 6,
        stroke: major ? "var(--ink-faint)" : "var(--line)",
        "stroke-width": major ? 2.2 : 1.2,
      }));
      if (major) {
        const label = svgEl("text", {
          x, y: Y + 32, "text-anchor": "middle", fill: "var(--ink-soft)",
          "font-size": 16, "font-family": "system-ui", "font-weight": 800,
        });
        label.textContent = String(v);
        svg.appendChild(label);
      }
    }

    /* --- pėdsakai (kur vaikas jau buvo) -------------------------------- */
    const trailG = svgEl("g", {});
    svg.appendChild(trailG);

    /* --- žymeklis ------------------------------------------------------ */
    const marker = svgEl("g", {});
    marker.appendChild(svgEl("circle", {
      r: 16, fill: "var(--accent)", stroke: "var(--paper)", "stroke-width": 3,
    }));
    const numEl = svgEl("text", {
      "text-anchor": "middle", y: 5, fill: "#fff", "font-size": 15,
      "font-weight": 900, "font-family": "system-ui",
    });
    marker.appendChild(numEl);
    svg.appendChild(marker);

    /* --- valdikliai ---------------------------------------------------- */
    controls.innerHTML = `
      <div id="sdp-guess" role="group" aria-label="Spėk, kas bus, kai eisi atgal"
           style="display:flex;flex-wrap:wrap;gap:.45rem;justify-content:center;align-items:center;width:100%">
        <span id="sdp-guess-q" style="width:100%;text-align:center;font-weight:800"></span>
        ${guesses.map((v, i) => `<button type="button" class="btn secondary" data-g="${i}"
            aria-label="Spėju, kad bus ${v}"
            style="min-height:48px;min-width:4rem">${v}</button>`).join("")}
      </div>
      <div id="sdp-tools" style="display:none;width:100%">
        <div role="group" aria-label="Ėjimas skaičių tiese"
             style="display:flex;flex-wrap:wrap;gap:.45rem;justify-content:center;width:100%">
          <button type="button" class="btn secondary" id="sdp-back" aria-label="Vienu žingsniu atgal"
                  style="min-height:56px;min-width:5.6rem">← Atgal</button>
          <button type="button" class="btn" id="sdp-fwd" aria-label="Vienu žingsniu pirmyn"
                  style="min-height:56px;min-width:5.6rem">Pirmyn →</button>
          <button type="button" class="btn ghost" id="sdp-reset" style="min-height:48px">Iš naujo</button>
        </div>
      </div>`;

    const guessBox = controls.querySelector("#sdp-guess");
    const tools = controls.querySelector("#sdp-tools");
    controls.querySelector("#sdp-guess-q").textContent = say("spek");

    /* --- piešimas ------------------------------------------------------ */
    function paint() {
      const tens = Math.floor(n / 10);
      const ones = n % 10;
      tensEl.textContent = String(tens);
      onesEl.textContent = String(ones);

      /* Paryškinama TIK ta kortelė, kurios skaitmuo pasikeitė. */
      tensBox.style.boxShadow = flash === "tens" ? "inset 0 0 0 3px var(--accent)" : ring;
      onesBox.style.boxShadow = flash === "ones" ? "inset 0 0 0 3px var(--accent)" : ring;

      marker.setAttribute("transform", `translate(${xOf(n)},${Y})`);
      numEl.textContent = String(n);

      while (trailG.firstChild) trailG.removeChild(trailG.firstChild);
      trail.forEach((v) => {
        trailG.appendChild(svgEl("circle", {
          cx: xOf(v), cy: Y, r: 3.4, fill: "var(--ink-faint)",
        }));
      });

      svg.setAttribute("aria-label",
        `Skaičių tiesė. Pažymėtas skaičius ${n}: dešimtys ${tens}, vienetai ${ones}.`);
    }

    /* --- veiksmai ------------------------------------------------------ */
    function move(delta) {
      const to = n + delta;
      if (to < min || to > max) {
        api.note(say("krastas"));
        api.speak(say("krastas"));
        return;
      }

      const from = n;
      const t1 = Math.floor(from / 10);
      const t2 = Math.floor(to / 10);
      const o1 = from % 10;
      const o2 = to % 10;
      const crossed = t1 !== t2;

      trail.push(from);
      n = to;
      flash = crossed ? "tens" : "ones";
      paint();

      let text = crossed
        ? `${from} → ${to}. Dešimtis ${t1} → ${t2}, vienetai ${o1} → ${o2}.`
        : `${from} → ${to}. Dešimtis ta pati (${t2}), vienetai ${o1} → ${o2}.`;

      api.readout(crossed ? `Dabar ${to}. Dešimtis ${t2}, vienetai ${o2}.` : `Dabar ${to}.`);

      /* LL-15 — spėjimas lyginamas su įvykiu, tik pirmą kartą ir tik
         peržengus tą dešimtuką, apie kurį buvo klausiama. */
      if (delta < 0 && from === bound && !compared && guess !== null) {
        compared = true;
        const g = guesses[guess];
        text += ` Tavo spėjimas: ${g}. `
          + say(g === answerValue ? "spejimas-sutapo" : "spejimas-kitas");
      } else if (crossed) {
        text += ` ${say(delta < 0 ? "atgal" : "pirmyn")}`;
      }

      if (crossed && delta < 0) down = true;
      if (crossed && delta > 0) up = true;

      /* Pažanga — tik peržengus dešimtį į abi puses (LL-29). */
      if (down && up && !reported) {
        reported = true;
        text += ` ${say("baigta")} ${say("baigta-antra")}`;
        api.progress({ correct: true });
      } else if (down && !up) {
        text += ` ${say("toliau")}`;
      }

      api.note(text);
      if (crossed) api.speak(say(delta < 0 ? "atgal" : "pirmyn"));
      else api.speak(String(to));
    }

    function reset() {
      n = start;
      guess = null;
      compared = false;
      down = false;
      up = false;
      reported = false;
      trail = [];
      flash = null;
      paint();
      tools.style.display = "none";
      guessBox.style.display = "flex";
      api.readout(`Tu esi ties ${start}.`);
      api.note(say("is-naujo"));
      api.speak(say("is-naujo"));
      guessBox.querySelector("[data-g]").focus();
    }

    guessBox.querySelectorAll("[data-g]").forEach((b) => {
      b.addEventListener("click", () => {
        guess = Number(b.dataset.g);
        guessBox.style.display = "none";
        tools.style.display = "block";
        api.note(say("spejimas"));
        api.speak(say("spejimas"));
        /* LL-32 — fokusas perkeliamas į pirmą likusį veiksmą. */
        tools.querySelector("#sdp-back").focus();
      });
    });

    controls.querySelector("#sdp-back").addEventListener("click", () => move(-1));
    controls.querySelector("#sdp-fwd").addEventListener("click", () => move(1));
    controls.querySelector("#sdp-reset").addEventListener("click", reset);

    paint();
    api.readout(`Tu esi ties ${start}.`);
    api.note(say("spek"));
    api.speak(say("spek"));
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 14. Komandų seka tinklelyje                                         */
/*                                                                     */
/* Kodėl būtent taip: seka vykdoma PO VIENĄ, o posūkis sukamas roboto   */
/* kūno atžvilgiu. Todėl viena klaidinga komanda viduryje pakreipia     */
/* visas tolesnes — to nepamato nei paveikslėlis, nei sakinys. Modelis  */
/* palieka pėdsakus, kad vaikas matytų, NUO KURIOS vietos kelias        */
/* pasisuko, ir galėtų pakeisti vieną komandą, o ne perrašyti visą eilę. */
/*                                                                     */
/* Piešiama to paties failo priemonėmis kaip `vabaliukas-ir-kryptys`:   */
/* čia tinklelis ir robotas, o ne gamtos scena, todėl art.js dalys      */
/* (dangus, kalvos, augalai) netinka (žr. check_art.py LEGACY sąrašą).  */
/* ------------------------------------------------------------------ */
const komanduSeka = {
  mount({ stage, controls, api, config }) {
    const say = config.sentences || {};
    // LL-42: sakinys gyvena TIK config.sentences. Kode nėra nei kopijos,
    // nei atsarginio literalo — jei rakto nėra, tekstas neparodomas.
    const line = (key) => (typeof say[key] === "string" ? say[key] : "");
    const tell = (key) => { const t = line(key); if (t) api.speak(t); };

    const CMDS = {
      pirmyn: { label: "Pirmyn", glyph: "↑" },
      kairen: { label: "Kairėn", glyph: "↰" },
      desinen: { label: "Dešinėn", glyph: "↱" },
    };
    const CMDS_ORDER = ["pirmyn", "kairen", "desinen"];
    const DIRS = {
      up: { dx: 0, dy: -1, angle: 0 },
      right: { dx: 1, dy: 0, angle: 90 },
      down: { dx: 0, dy: 1, angle: 180 },
      left: { dx: -1, dy: 0, angle: 270 },
    };
    const DIR_ORDER = ["up", "right", "down", "left"];
    const FACING_TEXT = { up: "į viršų", right: "į dešinę", down: "į apačią", left: "į kairę" };
    const ORDINAL = ["Pirmoji", "Antroji", "Trečioji", "Ketvirtoji", "Penktoji",
      "Šeštoji", "Septintoji", "Aštuntoji", "Devintoji", "Dešimtoji",
      "Vienuoliktoji", "Dvyliktoji"];

    const clampInt = (value, lo, hi, dflt) => {
      const n = Number(value);
      if (!Number.isFinite(n)) return dflt;
      return Math.max(lo, Math.min(hi, Math.round(n)));
    };

    const cols = clampInt(config.cols, 3, 5, 4);
    const rows = clampInt(config.rows, 3, 5, 4);
    const maxLen = clampInt(config.max, 3, 12, 10);
    const cfgStart = config.start || {};
    const cfgFlag = config.flag || {};
    const start = {
      col: clampInt(cfgStart.col, 0, cols - 1, 0),
      row: clampInt(cfgStart.row, 0, rows - 1, rows - 1),
    };
    const startFacing = DIRS[cfgStart.facing] ? cfgStart.facing : "up";
    const flag = {
      col: clampInt(cfgFlag.col, 0, cols - 1, cols - 1),
      row: clampInt(cfgFlag.row, 0, rows - 1, 0),
    };
    const PRESET = (Array.isArray(config.preset) ? config.preset : [])
      .filter((key) => CMDS[key]).slice(0, maxLen);

    let seq = PRESET.slice();
    let pos = { col: start.col, row: start.row };
    let facing = startFacing;
    let trail = [{ col: pos.col, row: pos.row }];
    let active = -1;
    let running = false;
    let reported = false;
    let timers = [];

    const reduceMotion = !!(window.matchMedia
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    /* --- tinklelis ---------------------------------------------------- */
    const CELL = 66;
    const GAP = 6;
    const boardW = cols * CELL + (cols - 1) * GAP;
    const boardH = rows * CELL + (rows - 1) * GAP;
    const offX = (320 - boardW) / 2;
    const offY = (320 - boardH) / 2;
    const cellX = (col) => offX + col * (CELL + GAP);
    const cellY = (row) => offY + row * (CELL + GAP);
    const centerX = (col) => cellX(col) + CELL / 2;
    const centerY = (row) => cellY(row) + CELL / 2;

    stage.innerHTML = `
      <div id="ks-wrap" style="width:100%;max-width:100%;min-width:0;display:grid;justify-items:center;gap:.7rem">
        <svg id="ks-svg" viewBox="0 0 320 320" width="100%" role="img"
             style="display:block;width:100%;max-width:22rem;height:auto"
             aria-label="Tinklelis su robotu ir vėliava"></svg>
        <p id="ks-empty" class="sim-note" style="margin:0"></p>
        <ol id="ks-list" aria-label="Komandų seka"
            style="display:flex;flex-wrap:wrap;gap:.45rem;justify-content:center;align-items:center;list-style:none;margin:0;padding:0;width:100%;min-width:0"></ol>
      </div>`;

    const svg = stage.querySelector("#ks-svg");
    const list = stage.querySelector("#ks-list");
    const emptyEl = stage.querySelector("#ks-empty");

    const cellsG = svgEl("g", {});
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const isFlag = c === flag.col && r === flag.row;
        cellsG.appendChild(svgEl("rect", {
          x: cellX(c), y: cellY(r), width: CELL, height: CELL, rx: 14,
          fill: isFlag ? "var(--mint)" : "var(--paper-2)",
          "fill-opacity": isFlag ? 0.22 : 1,
          stroke: isFlag ? "var(--mint)" : "var(--line)", "stroke-width": 2,
        }));
      }
    }
    svg.appendChild(cellsG);

    const trailG = svgEl("g", { id: "ks-trail" });
    svg.appendChild(trailG);

    /* --- vėliava ------------------------------------------------------ */
    const flagG = svgEl("g", {
      transform: `translate(${centerX(flag.col)}, ${centerY(flag.row)})`,
    });
    flagG.appendChild(svgEl("line", {
      x1: -7, y1: 24, x2: -7, y2: -24, stroke: "var(--ink)", "stroke-width": 3.5,
      "stroke-linecap": "round",
    }));
    flagG.appendChild(svgEl("path", {
      d: "M-7 -24 L22 -15 L-7 -6 Z", fill: "var(--mint)", stroke: "var(--ink)", "stroke-width": 2.5,
      "stroke-linejoin": "round",
    }));
    svg.appendChild(flagG);

    /* --- robotas ------------------------------------------------------ */
    const robot = svgEl("g", { id: "ks-robot" });
    const robotRot = svgEl("g", {});
    robot.appendChild(robotRot);

    // Korpusas, akys ir nosis rodo į priekį; visas kūnas sukamas su kryptimi.
    robotRot.appendChild(svgEl("rect", {
      x: -17, y: -14, width: 34, height: 30, rx: 11,
      fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 2.5,
    }));
    robotRot.appendChild(svgEl("circle", { cx: -6.5, cy: -5, r: 3, fill: "var(--ink)" }));
    robotRot.appendChild(svgEl("circle", { cx: 6.5, cy: -5, r: 3, fill: "var(--ink)" }));
    robotRot.appendChild(svgEl("path", {
      d: "M0 -24 L7 -15 L-7 -15 Z", fill: "var(--ink)",
    }));
    robotRot.appendChild(svgEl("line", {
      x1: -21, y1: 8, x2: -17, y2: 8, stroke: "var(--ink)", "stroke-width": 2.5,
      "stroke-linecap": "round",
    }));
    robotRot.appendChild(svgEl("line", {
      x1: 17, y1: 8, x2: 21, y2: 8, stroke: "var(--ink)", "stroke-width": 2.5,
      "stroke-linecap": "round",
    }));
    robot.style.transition = reduceMotion ? "none" : "transform 220ms ease";
    robotRot.style.transition = reduceMotion ? "none" : "transform 220ms ease";
    svg.appendChild(robot);

    /* --- piešimas ------------------------------------------------------ */
    function paintTrail() {
      trailG.innerHTML = "";
      trail.forEach((cell, i) => {
        // Paskutinė langelis — po robotu, todėl pėdsako ten nepaliekame:
        // nulinio spindulio apskritimas tik klaidintų DOM skaitytojus.
        if (i === trail.length - 1) return;
        trailG.appendChild(svgEl("circle", {
          cx: centerX(cell.col), cy: centerY(cell.row), r: 5,
          fill: "var(--ink)", "fill-opacity": 0.22,
        }));
      });
    }

    function paint() {
      robot.style.transform = `translate(${centerX(pos.col)}px, ${centerY(pos.row)}px)`;
      robotRot.style.transform = `rotate(${DIRS[facing].angle}deg)`;
      paintTrail();
      const onFlag = pos.col === flag.col && pos.row === flag.row;
      svg.setAttribute("aria-label",
        `Tinklelis ${rows} eilučių ir ${cols} stulpelių. `
        + `Robotas ${pos.row + 1} eilutėje iš viršaus, ${pos.col + 1} stulpelyje iš kairės, `
        + `žiūri ${FACING_TEXT[facing]}. Vėliava ${flag.row + 1} eilutėje, ${flag.col + 1} stulpelyje.`
        + (onFlag ? " Robotas stovi prie vėliavos." : ""));
    }

    /* --- komandų juosta ------------------------------------------------ */
    function chipButton(index) {
      const btn = document.createElement("button");
      btn.type = "button";
      // flex-wrap + mažas horizontalus padding: 200 % tekste žodis lieka
      // savo dėžutėje, o ne išstumia visą puslapį (LL-41 šeima).
      btn.style.cssText = "display:inline-flex;flex-wrap:wrap;justify-content:center;"
        + "align-items:center;gap:.2rem .35rem;"
        + "min-height:48px;min-width:48px;padding:.3rem .5rem;border-radius:999px;"
        + "border:2px solid var(--line);background:var(--paper-2);color:var(--ink);"
        + "font-family:var(--font-head);font-weight:900;font-size:.95rem;line-height:1.15;cursor:pointer";
      btn.addEventListener("click", () => cycleCmd(Number(btn.dataset.i)));
      return btn;
    }

    function syncChips() {
      while (list.children.length > seq.length) list.removeChild(list.lastElementChild);
      while (list.children.length < seq.length) {
        const li = document.createElement("li");
        li.appendChild(chipButton(list.children.length));
        list.appendChild(li);
      }
      [...list.children].forEach((li, i) => {
        const btn = li.firstElementChild;
        const key = seq[i];
        btn.dataset.i = String(i);
        btn.dataset.key = key;
        btn.setAttribute("aria-label",
          `${ORDINAL[i] || `${i + 1}.`} komanda: ${CMDS[key].label}. Paliesk ir pakeisk.`);
        btn.setAttribute("aria-current", i === active ? "true" : "false");
        btn.innerHTML = `<span aria-hidden="true" style="opacity:.7">${i + 1}.</span>`
          + `<span aria-hidden="true">${CMDS[key].glyph}</span><span>${CMDS[key].label}</span>`;
        btn.style.background = i === active ? "var(--sun)" : "var(--paper-2)";
        btn.style.borderColor = i === active ? "var(--ink)" : "var(--line)";
      });
      emptyEl.textContent = seq.length ? "" : line("tuscia");
    }

    /* --- valdikliai ---------------------------------------------------- */
    // `padding-inline: clamp(…)` ir `flex-wrap: wrap` — kad 200 % tekste
    // mygtukas liktų savo pločio, o ne išstumtų simuliacijos rėmelį.
    const BTN_STYLE = "padding:.65rem clamp(.55rem,2.5vw,1.4rem);flex-wrap:wrap";
    const addButtons = CMDS_ORDER.map((key) => (
      `<button class="btn secondary" type="button" data-add="${key}" style="${BTN_STYLE}" `
      + `aria-label="Pridėti komandą ${CMDS[key].label}">`
      + `<span aria-hidden="true">${CMDS[key].glyph}</span> ${CMDS[key].label}</button>`
    )).join("");

    controls.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;width:100%;min-width:0">
        ${addButtons}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;width:100%;min-width:0">
        <button class="btn secondary" type="button" id="ks-run" style="${BTN_STYLE};border-color:var(--accent);box-shadow:0 3px 0 var(--accent-press);font-weight:900">
          Vykdyti <span aria-hidden="true">▶</span>
        </button>
        <button class="btn ghost" type="button" id="ks-undo" style="${BTN_STYLE}">Išbraukti</button>
        <button class="btn ghost" type="button" id="ks-reset" style="${BTN_STYLE}">Iš naujo</button>
      </div>`;

    /* --- būsena -------------------------------------------------------- */
    function clearTimers() {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    }

    function resetRobot() {
      clearTimers();
      running = false;
      active = -1;
      pos = { col: start.col, row: start.row };
      facing = startFacing;
      trail = [{ col: pos.col, row: pos.row }];
      paint();
      syncChips();
    }

    /* --- veiksmai ------------------------------------------------------ */
    function cycleCmd(index) {
      if (!Number.isInteger(index) || index < 0 || index >= seq.length) return;
      resetRobot();
      const next = CMDS_ORDER[(CMDS_ORDER.indexOf(seq[index]) + 1) % CMDS_ORDER.length];
      seq[index] = next;
      syncChips();
      api.readout(line("pakeista"));
      api.note(line("paliesk"));
      tell("pakeista");
    }

    function addCmd(key) {
      if (!CMDS[key]) return;
      if (running) clearTimers();
      if (seq.length >= maxLen) {
        running = false;
        api.readout(line("pilna"));
        tell("pilna");
        return;
      }
      resetRobot();
      seq.push(key);
      syncChips();
      api.readout(line("pridek"));
      api.note(line("paliesk"));
      tell("pridek");
    }

    function undo() {
      if (running) clearTimers();
      running = false;
      resetRobot();
      if (!seq.length) {
        api.readout(line("tuscia"));
        tell("tuscia");
        return;
      }
      seq.pop();
      syncChips();
      api.readout(line("isbraukta"));
      api.note(line("paliesk"));
      tell("isbraukta");
    }

    function resetAll() {
      resetRobot();
      seq = PRESET.slice();
      syncChips();
      const intro = PRESET.length ? "taisyk" : "pradzia";
      api.readout(line(intro));
      api.note(line("paliesk"));
      tell(intro);
    }

    function finish(visitedFlag, blocked) {
      running = false;
      active = -1;
      syncChips();
      if (!blocked && pos.col === flag.col && pos.row === flag.row) {
        api.readout(line("veliava"));
        api.note(line("paliesk"));
        tell("veliava");
        if (!reported) {
          reported = true;
          api.progress({ correct: true });
        }
        return;
      }
      const key = visitedFlag ? "praejo" : (blocked ? "krastas" : "kita");
      api.readout(line(key));
      api.note(line("kelias"));
      tell(key);
    }

    function execute() {
      if (running || !seq.length) {
        if (!seq.length) {
          api.readout(line("tuscia"));
          tell("tuscia");
        }
        return;
      }
      resetRobot();
      running = true;
      let visitedFlag = false;
      let blocked = false;
      let i = 0;
      api.note("");
      api.readout(line("vykdo"));
      tell("vykdo");

      const delay = reduceMotion ? 240 : 520;
      const stepOnce = () => {
        const key = seq[i];
        active = i;
        syncChips();
        const dir = DIRS[facing];
        if (key === "pirmyn") {
          const nc = pos.col + dir.dx;
          const nr = pos.row + dir.dy;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) {
            blocked = true;
            finish(visitedFlag, true);
            return;
          }
          pos = { col: nc, row: nr };
          trail.push({ col: nc, row: nr });
          if (pos.col === flag.col && pos.row === flag.row) visitedFlag = true;
        } else {
          const j = DIR_ORDER.indexOf(facing);
          facing = DIR_ORDER[(j + (key === "desinen" ? 1 : 3)) % 4];
        }
        paint();
        i += 1;
        if (i < seq.length) {
          timers.push(setTimeout(stepOnce, delay));
        } else {
          finish(visitedFlag, false);
        }
      };
      timers.push(setTimeout(stepOnce, delay));
    }

    // LL-32: mygtukai niekada neužrakinami — jei seka tuščia arba vykdoma,
    // pasakoma žodžiu, o ne tyliai išjungiamas valdiklis.
    controls.querySelectorAll("[data-add]").forEach((btn) => {
      btn.addEventListener("click", () => addCmd(btn.dataset.add));
    });
    controls.querySelector("#ks-run").addEventListener("click", execute);
    controls.querySelector("#ks-undo").addEventListener("click", undo);
    controls.querySelector("#ks-reset").addEventListener("click", resetAll);

    resetRobot();
    syncChips();
    const intro = PRESET.length ? "taisyk" : "pradzia";
    api.readout(line(intro));
    api.note(line("paliesk"));
    tell(intro);

    return () => { clearTimers(); };
  },
};

/* ------------------------------------------------------------------ */
/* 14. Skaičius ir skaitmuo: vietą keičia, ką skaitmuo reiškia        */
/*                                                                    */
/* Modelis: dešimtys — strypeliai po dešimt kubelių, vienetai —       */
/* atskiri kubeliai. Vaikas stato dviženklį skaičių ir sukeičia       */
/* skaitmenis vietomis. Paveikslėlyje kiekis pasikeičia, nors         */
/* skaitmenys tie patys — būtent tai griovė nuostatą „skaitmuo ir      */
/* skaičius yra tas pats“. Sudėties ir atimties sąmoningai nėra:      */
/* modulyje lieka viena sąvoka — pirmas skaitmuo skaičiuoja dešimtis, */
/* antras — vienetus. Dešimtys prasideda nuo vienos, kad nereikėtų    */
/* aiškinti nulio priekyje („05“): tai atskira sąvoka, ne šio modelio  */
/* dalis, todėl nulis vienetuose sukeitimą paaiškina, o ne apeina.    */
/* ------------------------------------------------------------------ */
const SKS_DEF = {
  start: "Pasirink, kiek dešimčių ir kiek vienetų.",
  askSwap: "Paspausk „Sukeisti skaitmenis“ ir pažiūrėk, kas pasikeis.",
  swapped: "Skaitmenys tie patys, o skaičius kitas.",
  same: "Skaitmenys vienodi, todėl skaičius nesikeičia.",
  again: "Pakeisk skaičių ir sukeisk dar kartą.",
  reset: "Pradedam iš naujo.",
  zeroOnes: "Kai vienetų nulis, sukeitus priekyje atsidurtų nulis. Nulio priekyje nerašome — pakeisk vienetus.",
  tensFloor: "Mažiau negu viena dešimtis — tada skaičius būtų vienaženklis.",
  tensCeil: "Skaitmenų yra dešimt: nuo 0 iki 9. Didesnio skaitmens nėra.",
  onesFloor: "Mažiau negu nulis vienetų nebūna.",
  onesCeil: "Dešimt vienetų jau būtų nauja dešimtis.",
};

const SKS_LBL = {
  groupTens: "Dešimtys",
  groupOnes: "Vienetai",
  less: "viena mažiau",
  more: "viena daugiau",
  swap: "Sukeisti skaitmenis",
  reset: "Iš naujo",
  tensPlace: "dešimtys",
  onesPlace: "vienetai",
  was: "Prieš sukeitimą buvo",
  rodsAria: "Dešimčių strypeliai, kiekvienas po dešimt kubelių",
  onesAria: "Vienetų kubeliai",
};

/* Skaičiuojama žodžiais: vienas vienetas, dvi dešimtys, penkios dešimtys. */
const SKS_TENS = ["", "viena dešimtis", "dvi dešimtys", "trys dešimtys", "keturios dešimtys",
  "penkios dešimtys", "šešios dešimtys", "septynios dešimtys", "aštuonios dešimtys", "devynios dešimtys"];
const SKS_ONES = ["nė vieno vieneto", "vienas vienetas", "du vienetai", "trys vienetai", "keturi vienetai",
  "penki vienetai", "šeši vienetai", "septyni vienetai", "aštuoni vienetai", "devyni vienetai"];

const skaiciusIrSkaitmuo = {
  mount({ stage, controls, api, config }) {
    const L = { ...SKS_LBL, ...(config.labels || {}) };
    const S = { ...SKS_DEF, ...(config.sentences || {}) };
    const startCfg = config.start || {};
    const whole = (v, lo, hi, fallback) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= lo && n <= hi ? n : fallback;
    };
    const START_T = whole(startCfg.tens, 1, 9, 1);
    const START_O = whole(startCfg.ones, 0, 9, 3);

    let tens = START_T;
    let ones = START_O;
    let reported = false;

    /* Kubelio matmuo rišamas prie scenos pločio (cqw), o ne prie šaknies
       šrifto: prie 200 % teksto kubelis neturi išstumti scenos iš kortelės.
       360 px ekrane --u = 14 px, 9 strypeliai ir 9 kubeliai telpa į 217 px. */
    stage.innerHTML = `
      <div id="sk-wrap" style="container-type:inline-size;width:100%;max-width:34rem;margin:0 auto;box-sizing:border-box;--u:clamp(16px,4.6cqw,22px)">
        <div style="display:flex;justify-content:center;align-items:flex-end;gap:.7rem">
          <div style="text-align:center">
            <div id="sk-t" style="width:2.7rem;min-height:2.9rem;display:flex;align-items:center;justify-content:center;border:2px solid var(--line);border-radius:14px;background:var(--paper-2);font-family:var(--font-head);font-weight:900;font-size:2.1rem;line-height:1;font-variant-numeric:tabular-nums">1</div>
            <div style="font-size:.78rem;font-weight:800;margin-top:.15rem">${L.tensPlace}</div>
          </div>
          <div style="text-align:center">
            <div id="sk-o" style="width:2.7rem;min-height:2.9rem;display:flex;align-items:center;justify-content:center;border:2px solid var(--line);border-radius:14px;background:var(--paper-2);font-family:var(--font-head);font-weight:900;font-size:2.1rem;line-height:1;font-variant-numeric:tabular-nums">3</div>
            <div style="font-size:.78rem;font-weight:800;margin-top:.15rem">${L.onesPlace}</div>
          </div>
        </div>
        <div style="display:flex;justify-content:center;align-items:flex-end;gap:calc(var(--u) * 1.2);margin-top:.7rem;padding:.55rem;border-radius:var(--r-m);background:color-mix(in srgb, var(--sky) 10%, var(--paper));box-sizing:border-box">
          <div style="text-align:center;min-width:0">
            <div id="sk-rods" role="img" style="display:flex;align-items:flex-end;justify-content:center;flex-wrap:wrap;gap:calc(var(--u) * .3);min-height:calc(var(--u) * 4.2)"></div>
            <div style="font-size:.75rem;font-weight:800;margin-top:.2rem">${L.tensPlace}</div>
          </div>
          <div style="text-align:center;min-width:0">
            <div id="sk-ones" role="img" style="display:grid;grid-template-columns:repeat(3,var(--u));gap:calc(var(--u) * .3);justify-content:center;align-content:end;min-height:calc(var(--u) * 4.2)"></div>
            <div style="font-size:.75rem;font-weight:800;margin-top:.2rem">${L.onesPlace}</div>
          </div>
        </div>
        <p class="sim-note" id="sk-count" style="margin:.45rem 0 0;text-align:center;min-height:1.3rem;font-weight:700"></p>
        <p class="sim-note" id="sk-was" style="margin:.1rem 0 0;text-align:center;min-height:1.2rem"></p>
      </div>`;

    controls.innerHTML = `
      <div role="group" aria-label="${L.groupTens}"
           style="display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center">
        <span style="width:100%;text-align:center;font-weight:800;font-size:.95rem">${L.groupTens}</span>
        <button type="button" class="btn secondary" data-place="tens" data-step="-1"
                aria-label="${L.groupTens}, ${L.less}" style="min-height:48px;min-width:48px">−</button>
        <button type="button" class="btn secondary" data-place="tens" data-step="1"
                aria-label="${L.groupTens}, ${L.more}" style="min-height:48px;min-width:48px">+</button>
      </div>
      <div role="group" aria-label="${L.groupOnes}"
           style="display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center">
        <span style="width:100%;text-align:center;font-weight:800;font-size:.95rem">${L.groupOnes}</span>
        <button type="button" class="btn secondary" data-place="ones" data-step="-1"
                aria-label="${L.groupOnes}, ${L.less}" style="min-height:48px;min-width:48px">−</button>
        <button type="button" class="btn secondary" data-place="ones" data-step="1"
                aria-label="${L.groupOnes}, ${L.more}" style="min-height:48px;min-width:48px">+</button>
      </div>
      <div style="display:flex;gap:.4rem;flex-wrap:wrap;justify-content:center;width:100%">
        <button type="button" class="btn" id="sk-swap" style="min-height:48px">${L.swap}</button>
        <button type="button" class="btn ghost" id="sk-reset" style="min-height:48px">${L.reset}</button>
      </div>`;

    const tEl = stage.querySelector("#sk-t");
    const oEl = stage.querySelector("#sk-o");
    const rodsEl = stage.querySelector("#sk-rods");
    const onesEl = stage.querySelector("#sk-ones");
    const countEl = stage.querySelector("#sk-count");
    const wasEl = stage.querySelector("#sk-was");

    /* Strypelis — dešimt atskirų kubelių vienoje juostoje. Segmentai
       brėžiami, o ne rašomas skaičius 10: vaikas turi matyti, kad
       dešimtis yra dešimt vienetų, o ne vienas didelis kubas (LL-13). */
    const rodHtml = () => {
      let segs = "";
      for (let i = 0; i < 10; i += 1) {
        segs += `<span style="display:block;border-radius:1.5px;background:#f6c86e;`
          + `border:1px solid #b9863a;box-sizing:border-box"></span>`;
      }
      return `<div aria-hidden="true" style="width:var(--u);height:calc(var(--u) * 4.2);`
        + `display:grid;grid-template-rows:repeat(10,minmax(0,1fr));gap:1px">${segs}</div>`;
    };

    const cubeHtml = () => `<span aria-hidden="true" style="display:block;width:var(--u);height:var(--u);`
      + `border-radius:3px;background:#f6c86e;border:1px solid #b9863a;box-sizing:border-box"></span>`;

    const num = () => `${tens}${ones}`;

    function paint() {
      tEl.textContent = String(tens);
      oEl.textContent = String(ones);
      rodsEl.innerHTML = Array.from({ length: tens }, rodHtml).join("");
      onesEl.innerHTML = Array.from({ length: ones }, cubeHtml).join("");
      rodsEl.setAttribute("aria-label", `${L.rodsAria}: ${tens}`);
      onesEl.setAttribute("aria-label", `${L.onesAria}: ${ones}`);
      countEl.textContent = `${SKS_TENS[tens]} ir ${SKS_ONES[ones]}.`;
      api.readout(`${num()} — ${SKS_TENS[tens]} ir ${SKS_ONES[ones]}.`);
    }

    function step(place, delta) {
      const isTens = place === "tens";
      const cur = isTens ? tens : ones;
      const next = cur + delta;
      if (next < (isTens ? 1 : 0)) {
        api.note(isTens ? S.tensFloor : S.onesFloor);
        api.speak(isTens ? S.tensFloor : S.onesFloor);
        return;
      }
      if (next > 9) {
        api.note(isTens ? S.tensCeil : S.onesCeil);
        api.speak(isTens ? S.tensCeil : S.onesCeil);
        return;
      }
      if (isTens) tens = next; else ones = next;
      wasEl.textContent = "";
      paint();
      api.note(`Dabar ${num()}. ${S.askSwap}`);
      api.speak(`${tens}${ones}`);
    }

    function swap() {
      if (ones === 0) {
        /* Nulis vienetuose sukeitus atsidurtų priekyje: „03“ nerašomas.
           Pasakoma, ką daryti, o ne tyliai nieko neįvyksta (LL-04). */
        api.note(S.zeroOnes);
        api.speak(S.zeroOnes);
        return;
      }
      if (tens === ones) {
        wasEl.textContent = "";
        api.note(S.same);
        api.speak(S.same);
        return;
      }
      const before = num();
      tens = Number(before[1]);
      ones = Number(before[0]);
      paint();
      wasEl.textContent = `${L.was} ${before}.`;
      api.note(`${S.swapped} ${S.again}`);
      api.speak(S.swapped);
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function reset() {
      tens = START_T;
      ones = START_O;
      wasEl.textContent = "";
      paint();
      api.note(S.reset);
      api.speak(S.reset);
    }

    controls.querySelectorAll("[data-place]").forEach((btn) => {
      btn.addEventListener("click", () => step(btn.dataset.place, Number(btn.dataset.step)));
    });
    controls.querySelector("#sk-swap").addEventListener("click", swap);
    controls.querySelector("#sk-reset").addEventListener("click", reset);

    paint();
    api.note(S.start);
    api.speak(S.start);
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 14. Atimtis per dešimtį: kiek imti iš dešimtuko (13 − 9)             */
/*                                                                    */
/* Klaidinga nuostata (LL-28): „dešimtuko liesti negalima — atimk      */
/* mažesnį iš didesnio“. Todėl modelis sąmoningai leidžia pasirinkti   */
/* NULĮ dėmių iš dešimtuko ir parodyti, kad tada lieka dešimt, o ne    */
/* šešios: atsakymas nesutampa su dėmėmis, kurias vaikas mato.         */
/* Apie sąskaitą (13 = 10 + 3, 9 = 3 + 6) kalba tik šis modulis, tad   */
/* tekstai imami iš `sim.config.sentences`, o ne rašomi kode (LL-42).  */
/* ------------------------------------------------------------------ */
const desimtukasIrAtimtis = {
  mount({ stage, controls, api, config }) {
    const S = config.sentences || {};
    const WHOLE = Number(config.whole) || 13;
    const TEN = Number(config.ten) || 10;
    const TAKE = Number(config.take) || 9;
    const LOOSE = Math.max(0, WHOLE - TEN); // kiek dėmių yra šalia dešimtuko

    let fromTen = 0;        // kiek dėmių vaikas pasirinko imti iš dešimtuko
    let committed = false;  // ar pasirinkimas jau įvykdytas
    let reported = false;

    const BLUE = "#5aa9e6";
    const BLUE_EDGE = "#1f5f85";
    const YELLOW = "#ffc94d";
    const YELLOW_EDGE = "#8a5b12";
    const CELL = "aspect-ratio:1;min-width:0;border:2px solid var(--line);border-radius:12px;"
      + "background:var(--paper-2);display:flex;align-items:center;justify-content:center;box-sizing:border-box";
    const dot = (fill, edge) =>
      `<span aria-hidden="true" style="display:block;width:58%;aspect-ratio:1;border-radius:50%;`
      + `background:${fill};border:2px solid ${edge};box-sizing:border-box"></span>`;
    const pill = (fill, edge) =>
      `<span aria-hidden="true" style="display:block;width:1.4rem;height:1.4rem;border-radius:50%;`
      + `background:${fill};border:2px solid ${edge};box-sizing:border-box"></span>`;
    const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;

    stage.innerHTML = `
      <div id="da-wrap" style="width:100%;max-width:30rem;margin:0 auto;min-width:0">
        <div id="da-eq" style="font-family:var(--font-head);font-weight:900;font-size:1.75rem;line-height:1.15;text-align:center"></div>
        <p class="sim-note" id="da-ten-label" style="margin:.35rem 0 .2rem;text-align:center"></p>
        <div id="da-frame" role="img"
             style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.3rem;max-width:19rem;margin:0 auto"></div>
        <p class="sim-note" id="da-loose-label" style="margin:.55rem 0 .2rem;text-align:center"></p>
        <div id="da-loose" role="img"
             style="display:flex;gap:.3rem;justify-content:center;align-items:center;min-height:1.6rem"></div>
        <p class="sim-note" id="da-taken-label" style="margin:.55rem 0 .2rem;text-align:center"></p>
        <div id="da-taken" role="img"
             style="display:flex;gap:.3rem;justify-content:center;align-items:center;flex-wrap:wrap;min-height:1.6rem"></div>
        <p class="sim-note" id="da-split" style="margin:.35rem 0 0;text-align:center;min-height:1.4rem"></p>
      </div>`;

    controls.innerHTML = `
      <div role="group" aria-label="Kiek dėmių imti iš dešimtuko"
           style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.35rem;width:100%;max-width:22rem;margin:0 auto">
        ${Array.from({ length: TEN + 1 }, (_, n) => `<button type="button" class="btn secondary da-n" data-n="${n}"
            aria-pressed="false" aria-label="Imti ${n} iš dešimtuko"
            style="min-height:48px;min-width:0;padding:.3rem .15rem;font-size:1.05rem">${n}</button>`).join("")}
      </div>
      <div style="display:flex;gap:.4rem;flex-wrap:wrap;justify-content:center">
        <button type="button" class="btn" id="da-take" style="min-height:48px">Imk</button>
        <button type="button" class="btn ghost" id="da-reset" style="min-height:48px">Iš naujo</button>
      </div>`;

    const eqEl = stage.querySelector("#da-eq");
    const frameEl = stage.querySelector("#da-frame");
    const tenLabel = stage.querySelector("#da-ten-label");
    const looseEl = stage.querySelector("#da-loose");
    const looseLabel = stage.querySelector("#da-loose-label");
    const takenEl = stage.querySelector("#da-taken");
    const takenLabel = stage.querySelector("#da-taken-label");
    const splitEl = stage.querySelector("#da-split");
    const takeBtn = controls.querySelector("#da-take");

    /* --- piešimas ------------------------------------------------------ */
    function paint() {
      const fromTenTaken = committed ? fromTen : 0;
      const looseTaken = committed ? LOOSE : 0;
      const taken = looseTaken + fromTenTaken;
      const left = WHOLE - taken;

      eqEl.textContent = committed && taken === TAKE
        ? `${WHOLE} − ${TAKE} = ${left}`
        : `${WHOLE} − ${TAKE} = ?`;

      frameEl.innerHTML = Array.from({ length: TEN }, (_, i) =>
        `<div style="${CELL}">${i < TEN - fromTenTaken ? dot(BLUE, BLUE_EDGE) : ""}</div>`).join("");
      tenLabel.textContent = `Dešimtukas: ${TEN - fromTenTaken}`;
      frameEl.setAttribute("aria-label", `Dešimtukas: liko ${pl(TEN - fromTenTaken, "dėmė", "dėmių")}`);

      /* Šalia buvusios dėmės po atėmimo ne dingsta, o persikelia į „Atimta“
         eilę (LL-27): vaikas mato, kad 9 = 3 + 6, o ne kad dėmės išgaravo. */
      looseEl.innerHTML = committed ? "" : Array.from({ length: LOOSE }, () => pill(BLUE, BLUE_EDGE)).join("");
      looseLabel.textContent = committed ? "Šalia: 0" : `Šalia: ${LOOSE}`;
      looseEl.setAttribute("aria-label", committed ? "Šalia neliko nė vienos dėmės" : `Šalia ${LOOSE} dėmės`);

      const parts = [];
      for (let i = 0; i < looseTaken; i += 1) parts.push(pill(BLUE, BLUE_EDGE));
      for (let i = 0; i < fromTenTaken; i += 1) parts.push(pill(YELLOW, YELLOW_EDGE));
      takenEl.innerHTML = parts.join("");
      takenEl.setAttribute("aria-label", committed
        ? `Atimta ${pl(taken, "dėmė", "dėmės")}`
        : "Dar nieko neatimta");

      takenLabel.textContent = committed
        ? `Atimta ${looseTaken} + ${fromTenTaken} = ${taken}`
        : `Iš dešimtuko imsi: ${fromTen}`;
      splitEl.textContent = committed && taken === TAKE ? `${TAKE} = ${LOOSE} + ${fromTen}` : "";

      api.readout(committed
        ? `Atimta ${taken}. Liko ${left}.`
        : `Viso ${WHOLE}. Iš dešimtuko imsi ${fromTen}.`);
    }

    function markSelection() {
      controls.querySelectorAll(".da-n").forEach((b) => {
        const on = Number(b.dataset.n) === fromTen;
        b.setAttribute("aria-pressed", String(on));
        b.className = on ? "btn da-n" : "btn secondary da-n";
        b.style.minHeight = "48px";
        b.style.minWidth = "0";
        b.style.padding = ".3rem .15rem";
        b.style.fontSize = "1.05rem";
      });
    }

    /* --- veiksmai ------------------------------------------------------ */
    function take() {
      committed = true;
      paint();
      const taken = LOOSE + fromTen;

      if (taken === TAKE) {
        if (S.done) api.speak(S.done);
        api.note(S.done || "");
        if (!reported) {
          reported = true;
          api.progress({ correct: true });
        }
        return;
      }
      if (taken < TAKE) {
        if (fromTen === 0) {
          /* Būtent klaidingos nuostatos atvejis: dešimtukas nepaliestas. */
          if (S.empty) api.speak(S.empty);
          api.note(S.empty || "");
        } else {
          if (S.more) api.speak(S.more);
          api.note(`${S.more || ""} Dar trūksta ${TAKE - taken}.`.trim());
        }
        return;
      }
      if (S.many) api.speak(S.many);
      api.note(`${S.many || ""} Atėmei ${taken}, o reikėjo ${TAKE}.`.trim());
    }

    controls.querySelectorAll(".da-n").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = Number(btn.dataset.n);
        const wasCommitted = committed;
        fromTen = next;
        committed = false;
        markSelection();
        paint();
        api.note(wasCommitted
          ? `Dėmės grąžintos. Imsi ${next} iš dešimtuko.`
          : `Iš dešimtuko imsi ${next}. Spausk „Imk“.`);
      });
    });

    takeBtn.addEventListener("click", take);
    controls.querySelector("#da-reset").addEventListener("click", () => {
      fromTen = 0;
      committed = false;
      markSelection();
      paint();
      if (S.again) api.speak(S.again);
      api.note(S.again || "");
    });

    markSelection();
    paint();
    api.note(S.ask || "");
    api.speak(S.start || "");
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 15. Sukamas ratas: posūkis pagal / prieš laikrodžio rodyklę         */
/*                                                                    */
/* Modelis: kortelė su rodykle guli ant rato. Vaikas suka ja po vieną  */
/* tašką į abi puses ir stebi, į kurią vietą ratu keliauja raudona     */
/* žymė. Posūkio dydis vadinamas „iki kito taško“ (ne ketvirčiu) —     */
/* 1 klasės programa posūkio dydžio neskaičiuoja, tai 2 klasės turinys.*/
/* Būtent judėjimas (o ne viena pusė) atskleidžia klaidingą nuostatą   */
/* „prieš laikrodžio rodyklę — tai į kairę“: nuo apačios ta pati       */
/* kryptis veda į dešinę. Sąmoningai nėra pusės rato posūkio ir        */
/* simetrijos — tai kitos sąvokos (T1.2).                              */
/* ------------------------------------------------------------------ */
const sukamasRatas = {
  mount({ stage, controls, api, config }) {
    const say = config.sentences || {};
    // LL-42: sakinys gyvena TIK config.sentences, kode atsarginio literalo nėra.
    const line = (key) => (typeof say[key] === "string" ? say[key] : "");
    const tell = (key) => { const t = line(key); if (t) api.speak(t); };

    // 0 — viršus, 1 — dešinė, 2 — apačia, 3 — kairė (pagal laikrodžio rodyklę).
    const PLACE = [
      { loc: "viršuje", dir: "į viršų" },
      { loc: "dešinėje", dir: "į dešinę" },
      { loc: "apačioje", dir: "į apačią" },
      { loc: "kairėje", dir: "į kairę" },
    ];
    const CX = 160;
    const CY = 160;

    let quarter = 0;
    let visited = new Set([0]);
    let reported = false;

    stage.innerHTML = `
      <div style="width:100%;max-width:100%;min-width:0;display:grid;justify-items:center;gap:.6rem">
        <svg id="sr-svg" viewBox="0 0 320 320" width="100%" role="img"
             style="display:block;width:100%;max-width:22rem;height:auto"
             aria-label="Ratas su kortele ir rodykle"></svg>
      </div>`;

    const svg = stage.querySelector("#sr-svg");

    /* --- nejudanti lėkštė ---------------------------------------------- */
    svg.appendChild(svgEl("circle", {
      cx: CX, cy: CY, r: 132, fill: "var(--paper-2)", stroke: "var(--line)", "stroke-width": 3,
    }));
    // Keturi taškai žymi tas pačias vietas, kuriomis keliauja žymė.
    [[CX, CY - 118], [CX + 118, CY], [CX, CY + 118], [CX - 118, CY]].forEach(([x, y]) => {
      svg.appendChild(svgEl("circle", {
        cx: x, cy: y, r: 4.5, fill: "var(--ink)", "fill-opacity": 0.28,
      }));
    });
    // Rodyklė ant lėkštės parodo, kuria kryptimi sukasi laikrodžio rodyklė.
    svg.appendChild(svgEl("path", {
      d: "M231 89 A100 100 0 0 1 260 160",
      fill: "none", stroke: "var(--ink)", "stroke-opacity": 0.32,
      "stroke-width": 4, "stroke-linecap": "round",
    }));
    svg.appendChild(svgEl("path", {
      d: "M260 160 L250 141 L270 143 Z",
      fill: "var(--ink)", "fill-opacity": 0.32,
    }));

    /* --- sukama kortelė ----------------------------------------------- */
    const card = svgEl("g", { id: "sr-card" });
    card.appendChild(svgEl("rect", {
      x: CX - 58, y: CY - 58, width: 116, height: 116, rx: 16,
      fill: "var(--sun)", "fill-opacity": 0.55, stroke: "var(--ink)", "stroke-width": 3,
    }));
    card.appendChild(svgEl("line", {
      x1: CX, y1: CY + 16, x2: CX, y2: CY - 34,
      stroke: "var(--ink)", "stroke-width": 9, "stroke-linecap": "round",
    }));
    // Raudonas antgalis — tai žymė, kurią vaikas seka.
    card.appendChild(svgEl("path", {
      d: `M${CX} ${CY - 54} L${CX + 13} ${CY - 34} L${CX - 13} ${CY - 34} Z`,
      fill: "var(--accent)", stroke: "var(--ink)", "stroke-width": 2.5, "stroke-linejoin": "round",
    }));
    svg.appendChild(card);

    function paint() {
      // Sukama SVG atributu, o ne CSS `transform`, kad būsena būtų ta pati
      // ir be perėjimo (prefers-reduced-motion), ir DOM skaitytojui.
      card.setAttribute("transform", `rotate(${quarter * 90} ${CX} ${CY})`);
      svg.setAttribute("aria-label",
        `Ratas su kortele. Žymė ${PLACE[quarter].loc}. Rodyklė rodo ${PLACE[quarter].dir}.`);
    }

    /* --- valdikliai ---------------------------------------------------- */
    // `flex-wrap: wrap` ir `max-width: 100%` — ilgas užrašas 360 px ekrane
    // lūžta savo dėžutėje, o ne išstumia simuliaciją (LL-30, LL-40).
    const BTN = "padding:.65rem clamp(.5rem,2.2vw,1.2rem);flex-wrap:wrap;max-width:100%;"
      + "text-align:center;line-height:1.2";
    controls.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;width:100%;min-width:0">
        <button class="btn secondary" type="button" id="sr-cw" style="${BTN}"
                aria-label="Suk iki kito taško pagal laikrodžio rodyklę">
          <span><span aria-hidden="true">↻</span> Pagal laikrodžio rodyklę</span>
        </button>
        <button class="btn secondary" type="button" id="sr-ccw" style="${BTN}"
                aria-label="Suk iki kito taško prieš laikrodžio rodyklę">
          <span><span aria-hidden="true">↺</span> Prieš laikrodžio rodyklę</span>
        </button>
        <button class="btn ghost" type="button" id="sr-reset" style="${BTN}">Iš naujo</button>
      </div>`;

    function turn(step) {
      quarter = (quarter + step + 4) % 4;
      visited.add(quarter);
      paint();

      // Didelis užrašas keičiasi tik po veiksmo (LL-14), o balsas taria
      // statinį sakinį iš config — dinaminis tekstas lieka ekrane.
      api.readout(`Žymė ${PLACE[quarter].loc}.`);
      tell(step === 1 ? "pagal" : "pries");

      if (step === -1 && quarter === 2) {
        // Būtent čia griūva nuostata „prieš laikrodžio rodyklę = į kairę“.
        api.note(line("toliau"));
        tell("toliau");
      } else if (quarter === 0 && visited.size === 4) {
        api.note(line("ratas"));
        tell("ratas");
      } else {
        api.note("");
      }

      if (visited.size === 4 && !reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function reset() {
      quarter = 0;
      visited = new Set([0]);
      paint();
      api.readout(`Žymė ${PLACE[0].loc}.`);
      api.note("");
      tell("isnaujo");
    }

    controls.querySelector("#sr-cw").addEventListener("click", () => turn(1));
    controls.querySelector("#sr-ccw").addEventListener("click", () => turn(-1));
    controls.querySelector("#sr-reset").addEventListener("click", reset);

    paint();
    api.readout(`Žymė ${PLACE[0].loc}.`);
    api.note("");
    tell("pradzia");

    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 18. Du rėmeliai: tas pats kiekis, keli užrašai                      */
/*                                                                    */
/* Modelis: 18 kubelių visada telpa į du rėmelius. Perkėlus vieną      */
/* kubelį pasikeičia ABU skaičiai, o suma lieka ta pati. Todėl         */
/* nuostata „uždavinyje vienas atsakymas — radau ir baigiau“ tampa     */
/* matoma klaida: sąrašas prašo trijų skirtingų užrašų, o jau įrašytą  */
/* atmeta. Būtent ši nuostata paaiškina, kodėl 1–6 kl. mokiniai iš      */
/* uždavinių su keliais sprendiniais teisingai atsako tik 30,3 %       */
/* (Jimenez ir Verschaffel, 2014).                                     */
/*                                                                    */
/* Konfigūracija (visi laukai neprivalomi):                            */
/*   whole     — kiek kubelių iš viso (18);                            */
/*   start     — kiek jų pradžioje kairiame rėmelyje (9);              */
/*   target    — kiek skirtingų užrašų reikia įrašyti (3);             */
/*   sentences — tariami sakiniai (perkelta, rasta, kartojasi, visi,   */
/*               isnaujo, pradzia).                                    */
/* ------------------------------------------------------------------ */
const duRemeliaiDemuo = {
  mount({ stage, controls, api, config }) {
    const whole = Math.max(4, Math.min(20, Number(config.whole ?? 18)));
    const start = Math.max(0, Math.min(whole, Number(config.start ?? Math.floor(whole / 2))));
    const target = Math.max(2, Math.min(5, Number(config.target ?? 3)));
    const say = config.sentences || {};

    // Rėmelio vidus turi sutilpti VISUS kubelius: jei visi persikeltų į vieną
    // pusę, nė vienas kubelis neturi išlipti iš rėmelio.
    const COLS = Math.max(4, Math.ceil(whole / 3));
    const ROWS = Math.ceil(whole / COLS);
    const FRAME_W = 152;
    const PAD = 12;
    const PITCH = Math.max(10, Math.min(22, Math.floor((FRAME_W - PAD * 2) / COLS)));
    const CUBE = PITCH - 4;
    const FRAME_H = ROWS * PITCH - 4 + PAD * 2;
    const FRAME_Y = 10;
    const FX = [8, 200];
    const VIEW_H = FRAME_Y + FRAME_H + 44;

    let left = start;          // kubeliai kairiame rėmelyje
    let found = [start];       // įrašyti užrašai (kairiojo rėmelio skaičiai)
    let reported = false;
    let movesSaid = false;
    let lastSaid = "";

    const right = () => whole - left;

    stage.innerHTML = `
      <div id="dr-wrap" tabindex="0" role="group" aria-label="Du rėmeliai su kubeliais"
           style="width:100%;max-width:24rem;margin:0 auto;text-align:center;outline-offset:4px">
        <svg id="dr-svg" viewBox="0 0 360 ${VIEW_H}" width="100%" role="img"
             aria-label="Du rėmeliai su kubeliais"></svg>
        <p id="dr-card" style="font-family:var(--font-head);font-weight:900;font-size:1.8rem;margin:.45rem 0 0;letter-spacing:.02em">${start} + ${whole - start} = ${whole}</p>
        <p id="dr-found" style="font-size:var(--fs-s,1rem);color:var(--ink-soft);margin:.25rem 0 0"></p>
        <p class="sim-note" id="dr-msg"></p>
      </div>`;

    controls.innerHTML = `
      <div id="dr-tools" style="display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center;align-items:center">
        <button class="btn" id="dr-right">Perkelk kubelį į dešinį</button>
        <button class="btn secondary" id="dr-left">Perkelk kubelį į kairį</button>
        <button class="btn" id="dr-save">Įrašau užrašą</button>
        <button class="btn ghost" id="dr-reset">Iš naujo</button>
      </div>`;

    const wrap = stage.querySelector("#dr-wrap");
    const svg = stage.querySelector("#dr-svg");
    const card = stage.querySelector("#dr-card");
    const foundEl = stage.querySelector("#dr-found");
    const msg = stage.querySelector("#dr-msg");

    /* --- pastatymas --------------------------------------------------- */
    const frame = (fx) => svgEl("rect", {
      x: fx, y: FRAME_Y, width: FRAME_W, height: FRAME_H, rx: 14,
      fill: "var(--paper-2)", stroke: "var(--line)", "stroke-width": 3,
    });
    const counter = (fx) => svgEl("text", {
      x: fx + FRAME_W / 2, y: FRAME_Y + FRAME_H + 32, "text-anchor": "middle",
      "font-family": "system-ui, sans-serif", "font-size": 28, "font-weight": 800,
      fill: "var(--ink)",
    });

    const groups = [];
    const counters = [];
    FX.forEach((fx) => {
      svg.appendChild(frame(fx));
      const g = svgEl("g", {});
      svg.appendChild(g);
      groups.push(g);
      const c = counter(fx);
      svg.appendChild(c);
      counters.push(c);
    });

    function drawInto(g, n, fx) {
      while (g.firstChild) g.removeChild(g.firstChild);
      for (let i = 0; i < n; i += 1) {
        g.appendChild(svgEl("rect", {
          x: fx + PAD + (i % COLS) * PITCH,
          y: FRAME_Y + PAD + Math.floor(i / COLS) * PITCH,
          width: CUBE, height: CUBE, rx: 3, fill: "var(--sky)",
        }));
      }
    }

    /* --- būsena ------------------------------------------------------- */
    // Ekrane rodomas TAS PATS sakinys, kurį ištaria balsas (LL-42): vienas
    // šaltinis yra config, todėl negali atsirasti dviejų nuomonių apie tą
    // patį įvykį, o check_audio.py mato būtent šiuos tekstus.
    const line = (key) => String(say[key] || "").trim();

    function tell(key) {
      const t = line(key);
      if (!t || lastSaid === key) return;
      lastSaid = key;
      api.speak(t);
    }

    function paint() {
      drawInto(groups[0], left, FX[0]);
      drawInto(groups[1], right(), FX[1]);
      counters[0].textContent = String(left);
      counters[1].textContent = String(right());
      card.textContent = `${left} + ${right()} = ${whole}`;
      svg.setAttribute("aria-label",
        `Kairiame rėmelyje ${left} kubelių, dešiniame ${right()}. Iš viso ${whole}.`);
      foundEl.textContent = found.length
        ? `Rasti užrašai (${found.length} iš ${target}): ${found.map((n) => `${n} + ${whole - n}`).join(", ")}.`
        : "Rastų užrašų dar nėra.";
    }

    function move(toRight) {
      // `toRight` — kubelis KELIAUJA į dešinį rėmelį, todėl kairiajame mažėja.
      if (toRight && left === 0) {
        msg.textContent = "Kairys rėmelis tuščias. Perkelti nėra ko.";
        return;
      }
      if (!toRight && right() === 0) {
        msg.textContent = "Dešinys rėmelis tuščias. Perkelti nėra ko.";
        return;
      }
      left += toRight ? -1 : 1;
      paint();
      api.readout(`${left} ir ${right()}. Iš viso ${whole}.`);
      msg.textContent = line("perkelta");
      if (!movesSaid) {
        movesSaid = true;
        tell("perkelta");
      }
    }

    function save() {
      if (found.includes(left)) {
        msg.textContent = line("kartojasi");
        tell("kartojasi");
        return;
      }
      found.push(left);
      paint();
      if (found.length >= target) {
        // Paaiškinimas pagal tai, kas įvyko DABAR, o ne pagal pirmą įrašą (LL-33).
        msg.textContent = line("visi");
        api.readout(`Įrašyti ${found.length} užrašai. Visų suma ${whole}.`);
        api.note(line("visi"));
        tell("visi");
        if (!reported) {
          reported = true;
          api.progress({ correct: true });
        }
      } else {
        msg.textContent = line("rasta");
        api.readout(`Įrašytas užrašas. Iš viso ${found.length} iš ${target}.`);
        tell("rasta");
      }
    }

    function reset() {
      left = start;
      found = [start];
      reported = false;
      movesSaid = false;
      paint();
      api.readout(`${left} ir ${right()}. Iš viso ${whole}.`);
      msg.textContent = line("isnaujo");
      tell("isnaujo");
    }

    /* --- įėjimai ------------------------------------------------------ */
    controls.querySelector("#dr-right").addEventListener("click", () => move(true));
    controls.querySelector("#dr-left").addEventListener("click", () => move(false));
    controls.querySelector("#dr-save").addEventListener("click", save);
    controls.querySelector("#dr-reset").addEventListener("click", reset);

    wrap.addEventListener("keydown", (evt) => {
      if (evt.key === "ArrowRight") { evt.preventDefault(); move(true); }
      else if (evt.key === "ArrowLeft") { evt.preventDefault(); move(false); }
    });

    paint();
    msg.textContent = line("pradzia");
    api.readout(`${left} ir ${right()}. Iš viso ${whole}.`);
    tell("pradzia");

    // Laikmačių nėra, bet sutartis reikalauja grąžinti valymo funkciją.
    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 19. Dvi juostos: dviženklis + dviženklis be perėjimo per dešimtį    */
/*                                                                    */
/* Modelis: du skaičiai išrikiuoti kaip dešimčių strypeliai ir vienetų */
/* kubeliai. Vaikas pirma SPĖJA sumą, paskui spaudžia „Sudėk“ ir mato,  */
/* kad strypeliai susideda į dešimtis, o kubeliai — į vienetus, ir kad */
/* kubelių aštuoni, o ne dešimt.                                       */
/*                                                                    */
/* Klaidinga nuostata (LL-28), kurią modelis turi parodyti priešingai  */
/* nei 22-sudetis-per-desimti: „vienetai visada sudaro naują dešimtį“. */
/* Todėl po sudėjimo vienetai rodomi dešimties langelių rėmelyje —      */
/* aštuoni pilni, du tušti, ir naujas strypelis NESUSIDARO. Antra      */
/* klaidinga nuostata — „antras skaičius yra tik vienetai“ (16 + 2 =   */
/* 18): abu skaičiai prieš sudėjimą rodomi vienodai išsamiai.           */
/*                                                                    */
/* Sąmoningai: be perėjimo per dešimtį (tą atvejį moko 22 ir 29) ir be */
/* sudėties stulpeliu (2 klasė). Poros, kurių vienetai peržengia        */
/* dešimtį, atmetamos su `console.warn`, o ne tyliai (LL-37).           */
/* ------------------------------------------------------------------ */
const DJ_ONES_W = ["", "vienas", "du", "trys", "keturi", "penki", "šeši", "septyni", "aštuoni", "devyni"];
const DJ_TEEN_W = ["dešimt", "vienuolika", "dvylika", "trylika", "keturiolika", "penkiolika",
  "šešiolika", "septyniolika", "aštuoniolika", "devyniolika"];
const DJ_TENS_W = ["", "", "dvidešimt", "trisdešimt", "keturiasdešimt", "penkiasdešimt",
  "šešiasdešimt", "septyniasdešimt", "aštuoniasdešimt", "devyniasdešimt"];

/** Skaičius žodžiu (0–99) skaitytojui ir balsui skirtam tekstui. */
function djWord(n) {
  if (n < 10) return DJ_ONES_W[n];
  if (n < 20) return DJ_TEEN_W[n - 10];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${DJ_TENS_W[t]} ${DJ_ONES_W[o]}` : DJ_TENS_W[t];
}

/** Skaičius žodžiu sakiniui pradžioje (pirma raidė didžioji). */
const djUpper = (text) => (text ? text[0].toUpperCase() + text.slice(1) : text);

/** Dešimčių ir vienetų pavadinimai su derinamuoju žodžiu: „dvi dešimtys“. */
const DJ_TENS_DECL = ["", "viena dešimtis", "dvi dešimtys", "trys dešimtys", "keturios dešimtys",
  "penkios dešimtys", "šešios dešimtys", "septynios dešimtys", "aštuonios dešimtys", "devynios dešimtys"];
const DJ_ONES_DECL = ["", "vienas vienetas", "du vienetai", "trys vienetai", "keturi vienetai",
  "penki vienetai", "šeši vienetai", "septyni vienetai", "aštuoni vienetai", "devyni vienetai"];
/* Kilmininkas: „trūksta dviejų“, o ne „trūksta 2“ (LL-80: skaičius be savo formos). */
const DJ_ONES_GEN = ["", "vieno", "dviejų", "trijų", "keturių", "penkių",
  "šešių", "septynių", "aštuonių", "devynių"];

const dviJuostos = {
  mount({ stage, controls, api, config }) {
    const L = config.labels || {};
    const S = config.sentences || {};

    const wanted = (Array.isArray(config.pairs) && config.pairs.length ? config.pairs : [[16, 12]]);
    const pairs = wanted
      .map((p) => [Number(p && p[0]), Number(p && p[1])])
      .filter((p) => {
        const fits = Number.isInteger(p[0]) && Number.isInteger(p[1])
          && p[0] >= 10 && p[1] >= 10 && p[0] < 100 && p[1] < 100
          && (p[0] % 10) + (p[1] % 10) < 10;
        if (!fits) console.warn("dvi-juostos: pora netinka (reikia dviejų dviženklių be perėjimo per dešimtį)", p);
        return fits;
      });
    if (!pairs.length) pairs.push([16, 12]);

    let at = 0;
    let guess = null;        // vaiko spėjimas (null — dar nespėjo)
    let merged = false;
    let reported = false;

    const ROB_ROWS = 10;
    const rodHtml = () => {
      let segs = "";
      for (let i = 0; i < ROB_ROWS; i += 1) segs += "<span style=\"display:block;border-radius:1px;"
        + "background:#f6c86e;border:1px solid #b9863a;box-sizing:border-box\"></span>";
      return "<div aria-hidden=\"true\" style=\"width:var(--u);height:calc(var(--u) * 4.2);"
        + `display:grid;grid-template-rows:repeat(${ROB_ROWS},minmax(0,1fr));gap:1px\">${segs}</div>`;
    };
    const cubeHtml = () => "<span aria-hidden=\"true\" style=\"display:block;width:var(--u);height:var(--u);"
      + "border-radius:2px;background:#f6c86e;border:1px solid #b9863a;box-sizing:border-box\"></span>";

    const num = (n) => String(n);
    const tens = (n) => Math.floor(n / 10);
    const ones = (n) => n % 10;

    const juosta = (n, idx) => `
      <div class="dj-item" style="display:flex;flex-direction:column;align-items:center;gap:.15rem;min-width:0">
        <div style="font-family:var(--font-head);font-weight:900;font-size:1.6rem;line-height:1;font-variant-numeric:tabular-nums">${num(n)}</div>
        <div role="img" data-role="be-${idx}" aria-label="${L.rodsAria || "Dešimčių strypeliai"}: ${tens(n)} · ${L.onesAria || "Vienetų kubeliai"}: ${ones(n)}"
             style="display:flex;align-items:flex-end;justify-content:center;gap:calc(var(--u) * .35);min-height:calc(var(--u) * 4.2)">
          ${Array.from({ length: tens(n) }, rodHtml).join("")}
          ${Array.from({ length: ones(n) }, cubeHtml).join("")}
        </div>
      </div>`;

    /* Sąrašas žodžiu po abiem skaičiais: skaitmenį vaikas jau perskaitė, o
       „viena dešimtis ir šeši vienetai“ pasako, ką tie strypeliai reiškia.
       Viename sakinyje — ne daugiau kaip du skaičiai (LL-155: du skaičiai
       be daiktavardžio atrodo kaip prieštaravimas). */
    const skaiciuZodziais = (n) => (ones(n) === 0
      ? DJ_TENS_DECL[tens(n)]
      : `${DJ_TENS_DECL[tens(n)]} ir ${DJ_ONES_DECL[ones(n)]}`);

    stage.innerHTML = `
      <div id="dj-wrap" style="container-type:inline-size;width:100%;max-width:32rem;margin:0 auto;box-sizing:border-box;--u:clamp(16px,4.6cqw,22px)">
        <div id="dj-before" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.5rem"></div>
        <div id="dj-after" hidden></div>
        <p class="sim-note" id="dj-room" style="margin:.35rem 0 0;text-align:center;min-height:1.3rem;font-weight:700"></p>
      </div>`;

    controls.innerHTML = `
      <div role="group" data-role="guess" aria-label="${L.guess || "Kiek bus iš viso"}"
           style="display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center;width:100%">
        <span style="width:100%;text-align:center;font-weight:800;font-size:.95rem">${L.guess || "Kiek bus iš viso"}</span>
      </div>
      <div style="display:flex;gap:.4rem;flex-wrap:wrap;justify-content:center;width:100%">
        <button type="button" class="btn" id="dj-merge" style="min-height:48px">${L.merge || "Sudėk"}</button>
        <button type="button" class="btn secondary" id="dj-next" style="min-height:48px">${L.next || "Kiti skaičiai"}</button>
        <button type="button" class="btn ghost" id="dj-reset" style="min-height:48px">${L.reset || "Iš naujo"}</button>
      </div>`;

    const beforeEl = stage.querySelector("#dj-before");
    const afterEl = stage.querySelector("#dj-after");
    const roomEl = stage.querySelector("#dj-room");
    const guessBox = controls.querySelector("[data-role='guess']");
    const mergeBtn = controls.querySelector("#dj-merge");

    /* Spėjimas — trys būdingiausios klaidos tame pačiame skaičių poroje:
       „pridėjau tik vienetus“ (+18), „vienetai sudarė naują dešimtį“ (+10)
       ir teisinga suma. Tvarka sukama pagal poros numerį, kad teisingas
       variantas nebūtų visada toje pačioje vietoje (standartas §3). */
    function guessesFor(a, b) {
      const sum = a + b;
      const onlyOnes = a + (b % 10);
      const extraTen = sum + 10;
      const pool = [sum, onlyOnes, extraTen].filter((v, i, arr) => arr.indexOf(v) === i);
      const shift = at % pool.length;
      return pool.slice(shift).concat(pool.slice(0, shift));
    }

    /* Mygtukai statomi vieną kartą porai ir daugiau NElaužomi: jei juos
       perrinktume po sudėjimo, naršyklė numestų fokusą nuo paspausto
       valdiklio (LL-32), o vaikas nematytų, kur stovi. Todėl būsena keičiama
       vietoje (`aria-pressed`, `aria-disabled`), o ne per `innerHTML`. */
    function buildGuess() {
      const [a, b] = pairs[at];
      guessBox.querySelectorAll("button").forEach((n) => n.remove());
      guessesFor(a, b).forEach((v) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn secondary dj-g";
        btn.dataset.v = String(v);
        btn.style.minHeight = "48px";
        btn.style.minWidth = "3rem";
        btn.textContent = String(v);
        btn.addEventListener("click", () => {
          // Po sudėjimo spėjimas nebekečiamas: kitaip jį būtų galima pataisyti
          // pamąčius atsakymą, ir spėjimo palyginimas nieko nebereikštų (LL-17).
          if (merged) return;
          guess = v;
          syncGuess();
          api.note(S.spejimas || "");
          api.speak(S.spejimas || "");
        });
        guessBox.appendChild(btn);
      });
      syncGuess();
    }

    function syncGuess() {
      guessBox.querySelectorAll("button").forEach((btn) => {
        const v = Number(btn.dataset.v);
        const on = guess === v;
        btn.className = on ? "btn dj-g" : "btn secondary dj-g";
        btn.setAttribute("aria-pressed", String(on));
        if (merged) {
          // Užrakinimas paaiškinamas, o ne tyliai išjungiamas (LL-04).
          btn.setAttribute("aria-disabled", "true");
          btn.style.opacity = ".55";
          btn.setAttribute("aria-label", `Spėjimas įrašytas prieš sudedant: ${v}. Spausk „Kiti skaičiai“.`);
        } else {
          btn.removeAttribute("aria-disabled");
          btn.style.opacity = "1";
          btn.setAttribute("aria-label", `${L.guess || "Kiek bus iš viso"}: ${v}`);
        }
      });
    }

    /* --- piešimas ------------------------------------------------------ */
    function paint() {
      const [a, b] = pairs[at];
      const sum = a + b;
      const onesSum = ones(a) + ones(b);
      const tensSum = tens(a) + tens(b);

      if (!merged) {
        beforeEl.hidden = false;
        afterEl.hidden = true;
        beforeEl.innerHTML = `${juosta(a, 0)}
          <div aria-hidden="true" style="font-family:var(--font-head);font-weight:900;font-size:1.6rem;line-height:1">+</div>
          ${juosta(b, 1)}
          <p class="sim-note" style="flex-basis:100%;margin:.15rem 0 0;text-align:center">
            <span style="display:block">${a} — ${skaiciuZodziais(a)}.</span>
            <span style="display:block">${b} — ${skaiciuZodziais(b)}.</span>
          </p>`;
        beforeEl.setAttribute("aria-label",
          `${djUpper(djWord(a))} yra ${skaiciuZodziais(a)}. ${djUpper(djWord(b))} yra ${skaiciuZodziais(b)}.`);
        roomEl.textContent = "";
        return;
      }

      beforeEl.hidden = true;
      afterEl.hidden = false;
      const cells = Array.from({ length: 10 }, (_, i) =>
        `<div style="aspect-ratio:1;min-width:0;border:2px solid var(--line);border-radius:8px;`
        + `background:var(--paper-2);display:flex;align-items:center;justify-content:center;box-sizing:border-box">`
        + `${i < onesSum ? cubeHtml() : ""}</div>`).join("");
      afterEl.innerHTML = `
        <div style="text-align:center;font-family:var(--font-head);font-weight:900;font-size:1.5rem;line-height:1.1;font-variant-numeric:tabular-nums">${a} + ${b} = ${sum}</div>
        <div style="display:flex;flex-wrap:wrap;gap:.9rem;justify-content:center;align-items:flex-end;margin-top:.45rem">
          <div style="text-align:center;min-width:0">
            <div role="img" style="display:flex;align-items:flex-end;justify-content:center;gap:calc(var(--u) * .35);min-height:calc(var(--u) * 4.2)"
                 aria-label="${L.tens || "Dešimtys"}: ${tensSum}">${Array.from({ length: tensSum }, rodHtml).join("")}</div>
            <div style="font-size:var(--fs-s);font-weight:800;margin-top:.2rem">${L.tens || "Dešimtys"}: ${tensSum}</div>
          </div>
          <div style="text-align:center;min-width:0">
            <div role="img" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:calc(var(--u) * .25);width:calc(var(--u) * 8.5);max-width:100%"
                 aria-label="${L.ones || "Vienetai"}: ${onesSum} iš 10">${cells}</div>
            <div style="font-size:var(--fs-s);font-weight:800;margin-top:.2rem">${L.ones || "Vienetai"}: ${onesSum}</div>
          </div>
        </div>
        <p class="sim-note" style="margin:.3rem 0 0;text-align:center;font-weight:700">
          ${onesSum >= 10
            ? "Vienetų dešimt ar daugiau — susidaro nauja dešimtis."
            : onesSum === 0
              ? "Vienetų nėra. Nauja dešimtis nesusidaro."
              : `Iki naujos dešimties trūksta ${DJ_ONES_GEN[10 - onesSum]}. Nauja dešimtis nesusidaro.`}
        </p>`;
      roomEl.textContent = onesSum === 0
        ? `${djUpper(DJ_TENS_DECL[tensSum])}. Viso ${djWord(sum)}.`
        : `${djUpper(DJ_TENS_DECL[tensSum])} ir ${DJ_ONES_DECL[onesSum]}. Viso ${djWord(sum)}.`;
      afterEl.setAttribute("aria-label", `${a} ir ${b} yra ${sum}. ${djUpper(djWord(sum))}.`);
    }

    /* --- veiksmai ------------------------------------------------------ */
    function merge() {
      if (merged) {
        api.note(S.jau || "");
        api.speak(S.jau || "");
        return;
      }
      const [a, b] = pairs[at];
      const sum = a + b;
      merged = true;
      paint();
      syncGuess();
      const said = S[`suma_${a}_${b}`] || "";
      /* Spėjimo palyginimas yra šio modelio pedagoginis branduolys, todėl jis
         turi būti GIRDIMAS, ne tik skaitomas (LL-11 atvirkštinė pusė: tekstas
         be garso). Kad būtų vienas `api.speak` kvietimas (antras nutrauktų
         pirmą — LL-145), sakinys rašomas `sim.config` kaip visas statinis
         variantas (`…_sutapo`, `…_kitaip`), o ne sujungiamas kode: tik taip
         `generate_audio.py` jį randa ir įrašo (LL-42). */
      const cmp = guess === null ? "" : guess === sum ? "_sutapo" : "_kitaip";
      const spoken = S[`suma_${a}_${b}${cmp}`] || said;
      api.readout(`${a} + ${b} = ${sum}. ${djUpper(djWord(sum))}.`);
      api.note(spoken);
      if (spoken) api.speak(spoken);
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function next() {
      at = (at + 1) % pairs.length;
      merged = false;
      guess = null;
      paint();
      buildGuess();
      const [a, b] = pairs[at];
      api.readout(`${a} ir ${b}.`);
      api.note(S.kiti || "");
      api.speak(S.kiti || "");
    }

    function reset() {
      at = 0;
      merged = false;
      guess = null;
      reported = false;
      paint();
      buildGuess();
      const [a, b] = pairs[at];
      api.readout(`${a} ir ${b}.`);
      api.note(S.isnaujo || "");
      api.speak(S.isnaujo || "");
    }

    mergeBtn.addEventListener("click", merge);
    controls.querySelector("#dj-next").addEventListener("click", next);
    controls.querySelector("#dj-reset").addEventListener("click", reset);

    paint();
    buildGuess();
    const [a0, b0] = pairs[at];
    api.readout(`${a0} ir ${b0}.`);
    api.note(S.pradzia || "");
    api.speak(S.pradzia || "");

    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 19. Taisyklė, o ne lempa (loginės operacijos IR / ARBA / NE)        */
/*                                                                    */
/* Du jungikliai ir viena lempa nekinta nė per pikselį — keičiasi tik  */
/* kortelė, kuri pasako taisyklę. Todėl „kodėl dega?“ turi antrą dalį: */
/* „pagal kurią kortelę?“ (M-17, programa B2.3). Lempos būsena         */
/* išvedama iš kortelės `op` (lit), o ne įrašyta konfigūracijoje —     */
/* lentelė ir lempa negali išsiskirti.                                */
/*                                                                    */
/* Scena sąmoningai sudaryta iš HTML valdiklių, o ne iš art.js: čia    */
/* piešiamas prietaiso skydas (jungikliai, lemputė, lentelė), o ne    */
/* gamtos scena, ir kiekvienas jo elementas yra tikras mygtukas su     */
/* 48 px taikiniu. `matematika.js` lieka LEGACY sąraše (`check_art.py`)*/
/* būtent todėl, kad kitos šio failo scenos dar neperkeltos.           */
/* ------------------------------------------------------------------ */
const taisykleIrLempa = {
  mount({ stage, controls, api, config }) {
    const S = config.sentences || {};
    const L = config.labels || {};
    const SWITCHES = Array.isArray(config.switches) ? config.switches : [];
    const CARDS = Array.isArray(config.cards) ? config.cards : [];
    const CASES = Array.isArray(config.cases) ? config.cases : [];

    /* Proza imama tik iš `config.sentences` (LL-42): kode nėra nė vieno
       sakinio, kurio negirdėtų balsas ir nematytų `check_audio.py`. */
    const line = (key) => String(S[key] || "").trim();
    const lab = (key, fallback) => String(L[key] || fallback || "").trim();

    let on = [false, false];        // jungiklių padėtis: [kairys, dešinys]
    let cardAt = 0;                 // kuri kortelė įstatyta
    let guess = null;               // "on" | "off" | null — vaiko spėjimas
    let powered = false;            // ar lempa rodo rezultatą
    let reported = false;
    const rows = new Map();         // kortelės raktas -> Map(atvejo raktas -> { guess, lit })
    const marked = new Set();       // kortelės, kurių lentelė kada nors buvo pilna
                                    // (požymiai lieka ir po „Iš naujo“ — LL-16)

    const card = () => CARDS[cardAt] || {
      key: "", label: "", op: "", gloss: "", rule: "", done: "",
    };
    const matchCase = (values) => CASES.find((c) => Array.isArray(c.in)
      && Boolean(c.in[0]) === Boolean(values[0])
      && Boolean(c.in[1]) === Boolean(values[1])) || null;

    /* Vienintelė modelio taisyklė. Neatpažintas `op` — matoma klaida, o ne
       tyliai tamsi lempa: kitaip vaikas manytų, kad taisyklė neleidžia degti. */
    function litOf(c, values) {
      const [x, y] = values;
      if (c.op === "IR") return x && y;
      if (c.op === "ARBA") return x || y;
      if (c.op === "NE") return !(x && y);
      console.error(`taisykle-ir-lempa: nežinoma kortelės taisyklė „${c.op}“`);
      return null;
    }

    const rowsOf = (key) => {
      if (!rows.has(key)) rows.set(key, new Map());
      return rows.get(key);
    };
    const doneRow = (cKey, atvejis) => rowsOf(cKey).get(atvejis.key) || null;
    const cardDone = (cKey) => CASES.length > 0 && CASES.every((c) => rowsOf(cKey).has(c.key));
    const startCase = () => CASES.find((c) => Array.isArray(c.in)
      && !c.in[0] && !c.in[1]) || null;

    /* Pirmoji lentelės eilutė („abu išjungti“) — tai padėtis, kurią vaikas
       randa įėjęs, todėl ji įrašoma be spėjimo. Ji įrašoma KIEKVIENAI
       kortelei, o ne tik pirmajai: kitaip antros ir trečios kortelės lentelė
       natūraliu keliu niekada netaptų pilna (trys bandomi deriniai + ši
       eilutė), požymis nepasirodytų ir `api.progress` neateitų — vaikas
       matytų tuščią eilutę ir nežinotų, ko dar trūksta (LL-17, LL-29). */
    function ensureStart(c) {
      const sc = startCase();
      if (!sc || !c || !c.key) return;
      if (doneRow(c.key, sc)) return;
      const lit = litOf(c, [false, false]);
      if (lit === null) return;
      rowsOf(c.key).set(sc.key, { guess: "start", lit: Boolean(lit) });
    }

    /* --- scena -------------------------------------------------------- */
    stage.innerHTML = `
      <div id="tl-wrap" style="width:100%;max-width:328px;margin:0 auto;min-width:0;box-sizing:border-box">
        <div style="border:3px solid var(--ink);border-radius:14px;background:var(--paper-2);padding:.4rem .55rem;text-align:center">
          <p id="tl-card-label" style="margin:0;font-family:var(--font-head);font-weight:900;font-size:1.22rem;line-height:1.15"></p>
          <p id="tl-card-gloss" style="margin:.1rem 0 0;font-size:var(--fs-s);color:var(--ink-soft);line-height:1.25"></p>
        </div>
        <div style="display:flex;justify-content:center;margin:.35rem 0 0">
          <div style="text-align:center">
            <div id="tl-lamp" role="img"></div>
            <p id="tl-lamp-state" style="margin:.1rem 0 0;font-size:var(--fs-s);font-weight:800"></p>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;gap:.75rem;padding:0 .7rem;margin:.3rem 0 0"></div>
        <div aria-hidden="true" style="height:10px;margin:.2rem auto 0;border-radius:5px;
             background:linear-gradient(#c9a877,#a9855a);box-shadow:0 2px 0 #8a6a44"></div>
        <table id="tl-table" style="width:100%;border-collapse:collapse;font-size:var(--fs-s);margin:.5rem 0 0;table-layout:fixed">
          <caption class="sr-only">Lentelė: jungikliai, spėjimas ir lempa</caption>
          <thead></thead><tbody></tbody>
        </table>
        <ul id="tl-marks" style="margin:.4rem 0 0;padding-left:1.1rem;font-size:var(--fs-s);line-height:1.3"></ul>
      </div>`;

    const lampEl = stage.querySelector("#tl-lamp");
    const lampStateEl = stage.querySelector("#tl-lamp-state");
    const cardLabelEl = stage.querySelector("#tl-card-label");
    const cardGlossEl = stage.querySelector("#tl-card-gloss");
    const switchRow = stage.querySelector("#tl-wrap > div:nth-of-type(3)");
    const tableHead = stage.querySelector("#tl-table thead");
    const tableBody = stage.querySelector("#tl-table tbody");
    const marksEl = stage.querySelector("#tl-marks");

    switchRow.innerHTML = SWITCHES.slice(0, 2).map((sw, i) => `
      <div style="text-align:center">
        <button type="button" class="btn secondary" id="tl-sw-${i}" aria-pressed="false"
                style="width:72px;min-width:72px;height:72px;min-height:72px;padding:0;display:flex;
                       align-items:center;justify-content:center"></button>
        <p id="tl-sw-label-${i}" style="margin:.15rem 0 0;font-size:var(--fs-s);line-height:1.2"></p>
      </div>`).join("");

    controls.innerHTML = `
      <div role="group" aria-label="Pirma spėk, kas bus su lempa"
           style="display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap;width:100%">
        <button type="button" class="btn secondary" id="tl-g-on" aria-pressed="false"
                style="min-height:48px;min-width:8rem">${lab("on", "Degs")}</button>
        <button type="button" class="btn secondary" id="tl-g-off" aria-pressed="false"
                style="min-height:48px;min-width:8rem">${lab("off", "Nedegs")}</button>
      </div>
      <button type="button" class="btn" id="tl-power" style="min-height:56px;width:100%">${lab("test", "Įjunk")}</button>
      <div role="group" aria-label="Kortelė"
           style="display:flex;flex-direction:column;gap:.4rem;width:100%">${CARDS.map((c, i) => `
        <button type="button" class="btn secondary" id="tl-card-${i}" aria-pressed="false"
                style="min-height:56px;width:100%;padding:.35rem .5rem;line-height:1.25">
          <span style="font-weight:900">${c.label || ""}</span>
          <span style="font-weight:600"> · ${c.gloss || ""}</span>
        </button>`).join("")}</div>
      <button type="button" class="btn ghost" id="tl-reset" style="min-height:48px">${lab("again", "Iš naujo")}</button>`;

    const guessOn = controls.querySelector("#tl-g-on");
    const guessOff = controls.querySelector("#tl-g-off");
    const powerBtn = controls.querySelector("#tl-power");
    const resetBtn = controls.querySelector("#tl-reset");
    const switchBtns = [0, 1].map((i) => stage.querySelector(`#tl-sw-${i}`));
    const cardBtns = CARDS.map((_, i) => controls.querySelector(`#tl-card-${i}`));

    const guessLabel = (g) => (g === "on" ? lab("on", "Degs") : g === "off" ? lab("off", "Nedegs") : "");
    const switchText = (i) => `${SWITCHES[i] ? SWITCHES[i].label : ""}, `
      + (on[i] ? lab("swOn", "įjungtas") : lab("swOff", "išjungtas"));

    /* --- lemputė ------------------------------------------------------- */
    function lampMarkup(state) {
      const lit = state === "on";
      const live = state !== "power";
      const glass = lit ? "#ffe08a" : "#e9e2d3";
      const edge = lit ? "#d99a1f" : live ? "#9c927e" : "#b6ad9d";
      const wire = lit ? "#b8741a" : live ? "#7d7464" : "#a79e8e";
      const glow = lit
        ? `<circle cx="48" cy="46" r="42" fill="#ffd75e" opacity=".38"/>`
          + `<circle cx="48" cy="46" r="34" fill="#ffe08a" opacity=".35"/>`
        : "";
      const filament = live
        ? `<path d="M38 54 Q43 40 48 50 Q53 60 58 44" fill="none" stroke="${wire}"
                 stroke-width="3.4" stroke-linecap="round"/>`
        : `<path d="M38 54 L58 44" fill="none" stroke="${wire}" stroke-width="3.4"
                 stroke-linecap="round" stroke-dasharray="5 5"/>`;
      return `<svg viewBox="0 0 96 122" width="84" height="107" aria-hidden="true"
                   focusable="false" style="display:block">${glow}
        <circle cx="48" cy="46" r="30" fill="${glass}" stroke="${edge}" stroke-width="4"
                ${live ? "" : 'stroke-dasharray="7 6"'}/>
        <ellipse cx="38" cy="34" rx="7" ry="9" fill="#ffffff" opacity="${lit ? ".75" : ".4"}"
                 transform="rotate(-22 38 34)"/>
        ${filament}
        <rect x="36" y="78" width="24" height="7" rx="3.5" fill="${edge}"/>
        <rect x="37" y="86" width="22" height="6" rx="3" fill="${edge}" opacity=".8"/>
        <rect x="39" y="93" width="18" height="6" rx="3" fill="${edge}" opacity=".65"/>
        <rect x="42" y="100" width="12" height="9" rx="4.5" fill="${edge}"/>
      </svg>`;
    }

    const lever = (isOn) => `<svg viewBox="0 0 56 56" width="40" height="40" aria-hidden="true"
        focusable="false" style="display:block">
        <rect x="17" y="6" width="22" height="44" rx="11" fill="var(--paper)" stroke="var(--ink-soft)" stroke-width="2.5"/>
        <rect x="20" y="${isOn ? 9 : 27}" width="16" height="20" rx="7" fill="${isOn ? "var(--accent)" : "var(--line)"}"
              stroke="var(--ink-soft)" stroke-width="2"/>
      </svg>`;

    /* --- piešimas ------------------------------------------------------ */
    function paintScene() {
      const c = card();
      cardLabelEl.textContent = c.label || "";
      cardGlossEl.textContent = c.gloss || "";

      const lit = litOf(c, on);
      const state = lit === null ? "off" : (!powered ? "power" : (lit ? "on" : "off"));
      lampEl.innerHTML = lampMarkup(state);
      lampStateEl.textContent = lit === null ? lab("broken", "Kortelė nesuderinta.")
        : state === "on" ? lab("on", "Degs")
          : state === "off" ? lab("off", "Nedegs") : lab("powerOff", "Neįjungta");
      lampEl.setAttribute("aria-label", `${lab("tableLamp", "Lempa")}: ${lampStateEl.textContent}`);

      switchBtns.forEach((btn, i) => {
        if (!btn) return;
        btn.innerHTML = lever(on[i]);
        btn.setAttribute("aria-pressed", String(on[i]));
        btn.setAttribute("aria-label", switchText(i));
        btn.className = on[i] ? "btn" : "btn secondary";
        btn.style.width = "72px";
        btn.style.minWidth = "72px";
        btn.style.height = "72px";
        btn.style.minHeight = "72px";
        btn.style.padding = "0";
        btn.style.display = "flex";
        btn.style.alignItems = "center";
        btn.style.justifyContent = "center";
        const labelEl = stage.querySelector(`#tl-sw-label-${i}`);
        if (labelEl) labelEl.textContent = SWITCHES[i] ? SWITCHES[i].label : "";
      });

      cardBtns.forEach((btn, i) => {
        if (!btn) return;
        const isOnCard = i === cardAt;
        btn.setAttribute("aria-pressed", String(isOnCard));
        btn.className = isOnCard ? "btn" : "btn secondary";
        btn.style.minHeight = "56px";
        btn.style.width = "100%";
      });

      guessOn.setAttribute("aria-pressed", String(guess === "on"));
      guessOff.setAttribute("aria-pressed", String(guess === "off"));
      guessOn.className = guess === "on" ? "btn" : "btn secondary";
      guessOff.className = guess === "off" ? "btn" : "btn secondary";
      guessOn.style.minHeight = "48px";
      guessOff.style.minHeight = "48px";
      guessOn.style.minWidth = "8rem";
      guessOff.style.minWidth = "8rem";
      powerBtn.style.minHeight = "56px";
      resetBtn.style.minHeight = "48px";
    }

    function paintTable() {
      const cKey = card().key;
      tableHead.innerHTML = `<tr>
        <th scope="col" style="text-align:left;padding:.3rem;border-bottom:2px solid var(--line);font-size:var(--fs-s)">${lab("tableCase", "Jungikliai")}</th>
        <th scope="col" style="padding:.3rem;border-bottom:2px solid var(--line);font-size:var(--fs-s)">${lab("tableGuess", "Spėjai")}</th>
        <th scope="col" style="padding:.3rem;border-bottom:2px solid var(--line);font-size:var(--fs-s)">${lab("tableLamp", "Lempa")}</th>
      </tr>`;
      tableBody.innerHTML = CASES.map((atvejis) => {
        const row = doneRow(cKey, atvejis);
        const guessText = !row ? "—" : row.guess === "start" ? lab("start", "Pradžia") : guessLabel(row.guess);
        const lampText = !row ? "—" : (row.lit ? lab("on", "Degs") : lab("off", "Nedegs"));
        return `<tr>
          <td style="padding:.3rem;border-bottom:1px solid var(--line)">${atvejis.label || ""}</td>
          <td style="padding:.3rem;border-bottom:1px solid var(--line);text-align:center">${guessText}</td>
          <td style="padding:.3rem;border-bottom:1px solid var(--line);text-align:center;font-weight:700">${lampText}</td>
        </tr>`;
      }).join("");
    }

    function paintMarks() {
      const done = CARDS.filter((c) => marked.has(c.key)).map((c) => c.done);
      marksEl.innerHTML = done.map((key) => `<li>${line(key)}</li>`).join("");
      marksEl.hidden = done.length === 0;
    }

    const paint = () => { paintScene(); paintTable(); paintMarks(); };

    /* --- veiksmai ------------------------------------------------------ */
    function say(text, spoken) {
      if (!text) return;
      api.readout(text);
      api.note(spoken || text);
      api.speak(spoken || text);
    }

    function report() {
      if (reported) return;
      if (!CARDS.length || !CARDS.every((c) => cardDone(c.key))) return;
      reported = true;
      api.progress({ correct: true });
      api.note(line("visos"));
      api.speak(line("visos"));
    }

    function toggleSwitch(i) {
      on[i] = !on[i];
      powered = false;           // lempos rezultatas buvo senajai padėčiai
      guess = null;
      paint();
      const text = line("switched") || line("guess");
      api.readout(text);
      api.note(text);
      api.speak(text);
    }

    function pickGuess(kind) {
      guess = kind;
      paintScene();
      say(line("chosen"), line("chosen"));
      powerBtn.focus();
    }

    function nextUntestedCase() {
      return CASES.find((c) => !rowsOf(card().key).has(c.key)) || null;
    }

    function power() {
      const c = card();
      const atvejis = matchCase(on);
      if (!atvejis) {                          // neturėtų atsitikti, bet ne tyliai
        api.note(lab("broken", "Pora nesuderinta."));
        return;
      }
      const known = doneRow(c.key, atvejis);
      if (!guess && !known) {
        const text = line("locked") || line("guess");
        api.readout(line("guess") || text);
        api.note(text);
        api.speak(text);
        guessOn.focus();
        return;
      }

      const lit = litOf(c, on);
      if (lit === null) {
        api.note(lab("broken", "Kortelė nesuderinta."));
        return;
      }
      powered = true;
      if (!known) rowsOf(c.key).set(atvejis.key, { guess, lit });
      paint();

      const text = line(`${atvejis.key}${lit ? "Dega" : "Tamsu"}`);
      if (text) {
        api.readout(text);
        /* Pirmoji eilutė įrašyta be vaiko spėjimo („Pradžia“). Jei jis ją
           paspaudžia, sakyti „jau bandei“ būtų netiesa — jis nebandė, o
           rado. Todėl tokiai eilutei paaiškinama kortelės taisyklė. */
        const given = known && known.guess === "start";
        api.note(given ? (line(c.rule) || line(c.why) || text)
          : known ? line("repeated") || text : line(c.why) || text);
        api.speak(text);
      }

      /* Kortelė baigta būtent dabar: požymis įrašomas ir pasakomas vieną
         kartą, o antroji pilna lentelė duoda palyginimo sakinį (M-17:
         „du požymiai vienas šalia kito“). Požymis lieka ir po „Iš naujo“. */
      const finishedNow = cardDone(c.key) && !marked.has(c.key);
      if (finishedNow) {
        marked.add(c.key);
        paintMarks();
        const doneLine = line(c.done);
        const compare = CARDS.filter((x) => marked.has(x.key)).length === 2
          ? line("lyginu") : "";
        if (doneLine) {
          api.readout(compare || doneLine);
          api.note(compare || line(c.why) || doneLine);
          api.speak(compare || doneLine);
        }
      }

      report();
      if (reported) return;

      if (cardDone(c.key)) {
        const nextCard = CARDS.findIndex((x) => !cardDone(x.key));
        if (nextCard >= 0) cardBtns[nextCard]?.focus();
        else resetBtn.focus();
        return;
      }
      const next = nextUntestedCase();
      if (next) {
        const diff = on[0] !== Boolean(next.in[0]) ? 0 : 1;
        switchBtns[diff]?.focus();
      }
    }

    function pickCard(i) {
      cardAt = i;
      powered = false;
      guess = null;
      ensureStart(card());      // kiekvienos kortelės lentelė pradeda pilna
      paint();
      const rule = line(card().rule);
      if (rule) {
        api.readout(rule);
        api.note(rule);
        api.speak(rule);
      }
    }

    function reset() {
      on = [false, false];
      guess = null;
      rows.clear();
      ensureStart(card());      // lentelė vėl pilna taip, kaip vaikas ją rado
      /* Lempa rodo tos pačios eilutės būseną: kitaip lentelė sakytų
         „Degs“, o virš jos kabėtų „Neįjungta“ (LL-42). */
      powered = Boolean(startCase());
      paint();
      const text = line("vel");
      if (text) {
        api.readout(text);
        api.note(text);
        api.speak(text);
      }
      switchBtns[0]?.focus();
    }

    switchBtns.forEach((btn, i) => btn?.addEventListener("click", () => toggleSwitch(i)));
    cardBtns.forEach((btn, i) => btn?.addEventListener("click", () => pickCard(i)));
    guessOn.addEventListener("click", () => pickGuess("on"));
    guessOff.addEventListener("click", () => pickGuess("off"));
    powerBtn.addEventListener("click", power);
    resetBtn.addEventListener("click", reset);

    /* --- pradinė būsena ------------------------------------------------ */
    /* Abu jungikliai išjungti ir lempa jau rodo rezultatą: tai padėtis,
       kurią vaikas randa įėjęs, todėl ji įrašoma į lentelę be spėjimo.
       Be jos lentelė turėtų tris eilutes ir ketvirtą nepaaiškintą lempą. */
    const firstCase = startCase();
    if (firstCase && CARDS.length) {
      ensureStart(CARDS[0]);
      powered = true;                          // lempa dega/nedega pagal kortelę
    }
    paint();
    const first = line("start");
    if (first) {
      api.readout(first);
      api.speak(first);
    }
    api.note(line(card().rule) || line("rule"));

    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 23. Dviženklis plius vienaženklis per antrą dešimtuką (16 + 7)      */
/*                                                                    */
/* Modelis: pirmas dešimtukas visą laiką pilnas (10 mėlynų dėmių),     */
/* antrame yra a = 10 + ones (6 mėlynos), ant stalo — b geltonų.       */
/* Vaikas spėja, kiek trūksta iki antro dešimtuko (guesses), spaudžia  */
/* „Papildyk antrą dešimtuką“: need = 10 − ones geltonų persikelia,    */
/* antras dešimtukas pilnas (20), ant stalo lieka left = b − need.     */
/* Skaidymas: a + need = 20, paskui 20 + left = sum. M-23.             */
/* ------------------------------------------------------------------ */
const antrasDesimtukas = {
  mount({ stage, controls, api, config }) {
    const S = config.sentences || {};
    const GUESSES = Array.isArray(config.guesses) && config.guesses.length
      ? config.guesses.map(Number)
      : [2, 3, 4, 6];
    const RAW = Array.isArray(config.pairs) ? config.pairs : [];
    const PAIRS = [];
    RAW.forEach((p, i) => {
      if (!Array.isArray(p) || p.length !== 2) {
        console.error(`antras-desimtukas: pora #${i + 1} turi būti [a, b]`);
        return;
      }
      const a = Number(p[0]);
      const b = Number(p[1]);
      const ones = a % 10;
      const need = 10 - ones;
      const ok = Number.isInteger(a) && Number.isInteger(b)
        && a >= 11 && a <= 19 && b >= 1 && b <= 9
        && ones + b > 10 && GUESSES.includes(need);
      if (!ok) {
        console.error(`antras-desimtukas: pora ${a} + ${b} netinka `
          + "(reikia 11–19 + 1–9 su perėjimu per 20 ir trūkstamu kiekiu spėjimuose)");
        return;
      }
      PAIRS.push({ a, b, ones, need, left: b - need, sum: a + b });
    });
    if (!PAIRS.length) {
      console.error("antras-desimtukas: nėra nė vienos tinkamos poros");
      stage.innerHTML = "";
      controls.innerHTML = "";
      return null;
    }

    let idx = 0;
    let filledStep = false;
    let guess = 0;
    let reported = false;
    const filled = new Set();
    const listeners = [];
    const on = (el, ev, fn) => { el.addEventListener(ev, fn); listeners.push([el, ev, fn]); };

    const BLUE = "#5aa9e6";
    const BLUE_EDGE = "#1f5f85";
    const YELLOW = "#ffc94d";
    const YELLOW_EDGE = "#8a5b12";
    const CELL = "aspect-ratio:1;min-width:0;border:2px solid var(--line);border-radius:8px;"
      + "background:var(--paper-2);display:flex;align-items:center;justify-content:center;box-sizing:border-box";
    const dot = (fill, edge) =>
      `<span aria-hidden="true" style="display:block;width:62%;aspect-ratio:1;border-radius:50%;`
      + `background:${fill};border:2px solid ${edge};box-sizing:border-box"></span>`;
    const pill = (fill, edge) =>
      `<span aria-hidden="true" style="display:block;width:1.4rem;height:1.4rem;border-radius:50%;`
      + `background:${fill};border:2px solid ${edge};box-sizing:border-box"></span>`;

    const cur = () => PAIRS[idx];

    stage.innerHTML = `
      <div id="ad-wrap" style="width:100%;max-width:min(100%,30rem);margin:0 auto;min-width:0">
        <p class="sim-note" id="ad-lead" style="margin:0 0 .25rem;text-align:center"></p>
        <div id="ad-eq" style="font-family:var(--font-head);font-weight:900;font-size:1.75rem;line-height:1.15;text-align:center"></div>
        <div id="ad-boxes" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:.45rem">
          <div>
            <p class="sim-note" style="margin:0 0 .2rem;text-align:center;font-weight:800">Pirmas dešimtukas</p>
            <div id="ad-first" role="img" aria-label="Pirmas dešimtukas pilnas: 10 mėlynų dėmių"
                 style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px"></div>
          </div>
          <div>
            <p class="sim-note" style="margin:0 0 .2rem;text-align:center;font-weight:800">Antras dešimtukas</p>
            <div id="ad-second" role="img" aria-label="Antras dešimtukas"
                 style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px"></div>
          </div>
        </div>
        <p class="sim-note" id="ad-tray-label" style="margin:.55rem 0 .2rem;text-align:center"></p>
        <div id="ad-tray" role="img" aria-label="Ant stalo dėmės"
             style="display:flex;gap:.3rem;justify-content:center;align-items:center;flex-wrap:wrap;min-height:1.6rem"></div>
        <p class="sim-note" id="ad-split" style="margin:.35rem 0 0;text-align:center;min-height:1.4rem"></p>
      </div>`;

    controls.innerHTML = `
      <div role="group" aria-label="Kiek dėmių trūksta?"
           style="display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;align-items:center">
        <span style="width:100%;text-align:center;font-weight:800;font-size:.95rem">Kiek dėmių trūksta?</span>
        ${GUESSES.map((n) => `<button type="button" class="btn secondary ad-g" data-g="${n}"
            aria-pressed="false" aria-label="Spėju, kad trūksta ${n}"
            style="min-height:48px;min-width:3rem;padding:.4rem .6rem">${n}</button>`).join("")}
      </div>
      <div style="display:flex;gap:.4rem;flex-wrap:wrap;justify-content:center">
        <button type="button" class="btn" id="ad-fill" style="min-height:48px">Papildyk antrą dešimtuką</button>
        <button type="button" class="btn ghost" id="ad-next" style="min-height:48px">Kiti skaičiai</button>
        <button type="button" class="btn ghost" id="ad-reset" style="min-height:48px">Iš naujo</button>
      </div>`;

    const leadEl = stage.querySelector("#ad-lead");
    const eqEl = stage.querySelector("#ad-eq");
    const firstEl = stage.querySelector("#ad-first");
    const secondEl = stage.querySelector("#ad-second");
    const trayLabel = stage.querySelector("#ad-tray-label");
    const trayEl = stage.querySelector("#ad-tray");
    const splitEl = stage.querySelector("#ad-split");
    const fillBtn = controls.querySelector("#ad-fill");

    function paint() {
      const p = cur();
      const moved = filledStep ? p.need : 0;
      const left = filledStep ? p.left : p.b;

      eqEl.textContent = filledStep ? `${p.a} + ${p.b} = ${p.sum}` : `${p.a} + ${p.b} = ?`;

      firstEl.innerHTML = Array.from({ length: 10 }, () => `<div style="${CELL}">${dot(BLUE, BLUE_EDGE)}</div>`).join("");
      firstEl.setAttribute("aria-label", "Pirmas dešimtukas pilnas: 10 mėlynų dėmių");

      secondEl.innerHTML = Array.from({ length: 10 }, (_, i) => {
        let inner = "";
        if (i < p.ones) inner = dot(BLUE, BLUE_EDGE);
        else if (i < p.ones + moved) inner = dot(YELLOW, YELLOW_EDGE);
        return `<div style="${CELL}">${inner}</div>`;
      }).join("");
      secondEl.setAttribute("aria-label", filledStep
        ? `Antras dešimtukas pilnas: ${p.ones} mėlynos ir ${p.need} geltonos dėmės`
        : `Antras dešimtukas: ${p.ones} langeliai pilni, ${p.need} tušti`);

      trayLabel.textContent = `Ant stalo: ${left}`;
      trayEl.innerHTML = Array.from({ length: left }, () => pill(YELLOW, YELLOW_EDGE)).join("");
      trayEl.setAttribute("aria-label", `Ant stalo ${left} dėmės`);

      splitEl.textContent = filledStep
        ? `${p.a} + ${p.need} = 20, paskui 20 + ${p.left} = ${p.sum}.`
        : "";

      api.readout(filledStep
        ? `Dvidešimt ir dar ${p.left}. Viso ${p.sum}.`
        : `Skaičiai ${p.a} ir ${p.b}. Pirmas dešimtukas pilnas, antrame ${p.ones}. Ant stalo ${p.b}.`);
    }

    function markControls() {
      controls.querySelectorAll(".ad-g").forEach((btn) => {
        const pressed = Number(btn.dataset.g) === guess;
        btn.setAttribute("aria-pressed", String(pressed));
        btn.setAttribute("aria-disabled", String(filledStep));
        btn.className = pressed ? "btn ad-g" : "btn secondary ad-g";
        btn.style.minHeight = "48px";
        btn.style.minWidth = "3rem";
        btn.style.padding = ".4rem .6rem";
        btn.style.borderStyle = filledStep ? "dashed" : "solid";
      });
      fillBtn.style.borderStyle = (filledStep || guess) ? "solid" : "dashed";
    }

    function fill() {
      const p = cur();
      if (filledStep) {
        api.note(S.jau || "");
        api.speak(S.jau || "");
        return;
      }
      if (!guess) {
        const firstGuess = controls.querySelector(".ad-g");
        if (firstGuess) firstGuess.focus();
        api.note(S.pirmaSpek || "");
        api.speak(S.pirmaSpek || "");
        return;
      }
      filledStep = true;
      filled.add(idx);
      paint();
      markControls();
      let note = `Į antrą dešimtuką nuėjo ${p.need} dėmės. Ant stalo liko ${p.left}.`;
      note += guess === p.need
        ? ` Tavo spėjimas sutapo: ${guess}.`
        : ` Tavo spėjimas: ${guess}. Šįkart reikėjo ${p.need}.`;
      api.note(note);
      api.speak(S[`suma_${p.a}_${p.b}`] || "");
      if (filled.size >= PAIRS.length && !reported) {
        reported = true;
        api.progress({ correct: true });
        if (S.baigta) api.note(`${note} ${S.baigta}`);
      }
    }

    controls.querySelectorAll(".ad-g").forEach((btn) => {
      on(btn, "click", () => {
        if (filledStep) {
          api.note(S.jau || "");
          api.speak(S.jau || "");
          return;
        }
        guess = Number(btn.dataset.g);
        markControls();
        api.note(S.spejimas || "");
        api.speak(S.spejimas || "");
      });
    });

    on(fillBtn, "click", fill);

    on(controls.querySelector("#ad-next"), "click", () => {
      idx = (idx + 1) % PAIRS.length;
      filledStep = false;
      guess = 0;
      paint();
      markControls();
      api.note(S.kiti || "");
      api.speak(S.kiti || "");
    });

    on(controls.querySelector("#ad-reset"), "click", () => {
      idx = 0;
      filledStep = false;
      guess = 0;
      paint();
      markControls();
      api.note(S.isnaujo || "");
      api.speak(S.isnaujo || "");
    });

    const leadText = String(S.pradzia || "").trim();
    leadEl.textContent = leadText;
    leadEl.hidden = !leadText;
    paint();
    markControls();
    api.note(S.klausk || "");
    api.speak(S.klausk || "");

    return () => {
      listeners.forEach(([el, ev, fn]) => el.removeEventListener(ev, fn));
    };
  },
};

export const SIMS = {
  "dvi-juostos": dviJuostos,
  "du-remeliai-demuo": duRemeliaiDemuo,
  "skaiciu-tiese": skaiciuTiese,
  "sukamas-ratas": sukamasRatas,
  desimtukas,
  figuros,
  desningumai,
  "seka-pagal-taisykle": sekaPagalTaisykle,
  "laikrodis-sujungtos-rodykles": laikrodisSujungtosRodykles,
  "laikrodis-du-vardai": laikrodisDuVardai,
  "svarstykles-lygybe": svarstyklesLygybe,
  "pinigine-ir-kaina": pinigineIrKaina,
  "vabaliukas-ir-kryptys": vabaliukasIrKryptys,
  "taskas-tiese-spindulys-atkarpa": taskasTieseSpindulysAtkarpa,
  "piktograma-ir-stulpelis": piktogramaIrStulpelis,
  "sudetis-per-desimti": sudetisPerDesimti,
  "desimtukas-ir-atimtis": desimtukasIrAtimtis,
  "simto-lentele": simtoLentele,
  "skaiciavimas-per-desimti": skaiciavimasPerDesimti,
  "komandu-seka": komanduSeka,
  "skaicius-ir-skaitmuo": skaiciusIrSkaitmuo,
  "taisykle-ir-lempa": taisykleIrLempa,
  "antras-desimtukas": antrasDesimtukas,
};
