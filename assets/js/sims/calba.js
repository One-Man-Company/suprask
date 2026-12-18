/**
 * Kalbinio ugdymo simuliacijos (1 klasė).
 * Principas: vaikas girdi, mato, spaudžia — ir pats atranda ryšį tarp garso ir raidės.
 */

import { art } from "./art.js";

const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

/* ------------------------------------------------------------------ */
/* 1. Pirmas garsas → raidė                                            */
/* ------------------------------------------------------------------ */
const garsoRaides = {
  mount({ stage, controls, api, config }) {
    let items = shuffle(config.items || []);
    let i = 0;               // kuris žodis rodomas; keičiamas TIK advance()
    let current = null;      // žodis, kuris DABAR yra scenoje (vienas šaltinis)
    /* Perėjimo langas (LL-275). Po teisingo atsakymo kitas žodis parodomas po
       1,4 s, o tą laiką ekrane dar stovi senojo žodžio raidės — mygtukai lieka
       DOM'e ir aktyvūs. Antras vaiko paspaudimas (6–7 m. vaikui tai įprastas
       gestas) turi būti ATMETAMAS, o ne įskaitomas antrą kartą: kitaip būsena
       pašoktų per vieną žodį, tas žodis dingtų tyliai, o pabaigoje vis tiek
       būtų pasakyta „Įveikei visas raides!“ (#73529). Todėl `i` keičiamas TIK
       atidėtoje funkcijoje (`advance()`), o `busy` vėliava uždedama toje
       pačioje vietoje ir nuimama `draw()` — t. y. tik tada, kai naujas žodis
       tikrai yra ekrane. Užraktas nėra `disabled` (LL-32), o jo ženklas
       matomas: mygtukas lieka pažymėtas teisingu rėmeliu, `api.note` sako
       „Palauk akimirką“. */
    let busy = false;
    let transition = null;   // vienintelis atidėtas perėjimas
    let emojiEl = null;
    let wordEl = null;
    let hintEl = null;
    let lettersWrap = null;
    let reported = false; // api.progress — tik įveikus visas raides (§4)

    function paintStage() {
      stage.innerHTML = `
        <div style="text-align:center;max-width:34rem">
          <button class="picture" data-tap style="border:0;background:transparent;cursor:pointer;padding:.5rem">
            <span id="gr-emoji" style="font-size:clamp(4rem,18vw,7rem);line-height:1"></span>
            <span id="gr-word" style="display:block;font-family:var(--font-head);font-weight:900;font-size:clamp(1.4rem,6vw,2rem);margin-top:.4rem;min-height:2.2rem"></span>
          </button>
          <p class="sim-note" id="gr-hint">Spausk paveikslėlį ir paklausyk žodžio. Tada pasirink pirmą raidę.</p>
        </div>`;
      controls.innerHTML = `<div id="gr-letters" style="display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center"></div>`;
      emojiEl = stage.querySelector("#gr-emoji");
      wordEl = stage.querySelector("#gr-word");
      hintEl = stage.querySelector("#gr-hint");
      lettersWrap = controls.querySelector("#gr-letters");
      api.note("");
      stage.querySelector(".picture").addEventListener("click", () => {
        /* Garsas tariamas žodžio, kuris DABAR yra scenoje (`current`), o ne
           `items[i]`: per perėjimo langą `i` jau rodo kitą žodį, o ekrane dar
           stovi senasis — kitaip vaikas girdėtų vieną žodį, o matytų „…“ prie
           kito paveikslėlio (LL-25). Perėjimo lange žodis NEuždengiamas
           daugtaškiu: tai grįžtamasis ryšys apie ką tik atsakytą raidę. */
        const item = current || items[0];
        api.speak(item.word, { rate: .8 });
        if (!busy) wordEl.textContent = "…";
        hintEl.textContent = "Klausykis pirmo garso. Kokia raidė jį žymi?";
      });
    }

    function draw() {
      const item = items[i % items.length];
      current = item;
      /* Naujas žodis jau ekrane — perėjimo langas baigtas, mygtukai vėl
         priima paspaudimus. Atblokuojama TIK čia, nes iki šio kvietimo
         ekrane dar stovi senojo žodžio raidės. */
      busy = false;
      transition = null;
      emojiEl.textContent = item.emoji;
      wordEl.textContent = "?";
      api.readout(`Žodis ${i + 1} iš ${items.length}`);
      const opts = shuffle(item.options || [item.letter, "M", "S", "L"].filter((l, idx, a) => a.indexOf(l) === idx).slice(0, 4));
      lettersWrap.innerHTML = opts.map((l) => `<button class="btn secondary" data-letter="${l}" style="min-width:4.2rem;font-size:1.5rem;font-weight:900">${l}</button>`).join("");
      lettersWrap.querySelectorAll("[data-letter]").forEach((b) => {
        b.addEventListener("click", () => {
          /* Antras paspaudimas per perėjimo langą (1,4 s) NĖRA antras
             atsakymas: žodis jau įskaitytas, o kitas dar nerodomas. Jis
             atmetamas ir paaiškinamas, o ne vykdomas antrą kartą (LL-04,
             LL-275). */
          if (busy) {
            api.note("Palauk akimirką — tuoj pasirodys kitas žodis.");
            return;
          }
          if (b.dataset.letter === item.letter) {
            b.classList.add("correct");
            b.style.borderColor = "var(--ok)";
            api.readout(`${item.letter} — ${item.word}`);
            api.note("Teisingai! Pasakyk žodį garsiai ir parodyk raidę.");
            wordEl.textContent = item.word;
            api.speak(item.word);
            /* Pažanga čia nežymima: tai dar viena raidė iš kelių (§4). */
            advance();
          } else {
            api.note("Paklausyk dar kartą ir atkreipk dėmesį į pirmą garsą.");
            api.speak(item.word, { rate: .8 });
            b.classList.add("wiggle");
            setTimeout(() => b.classList.remove("wiggle"), 500);
          }
        });
      });
    }

    /* Vienintelė vieta, kur `i` didėja, ir vienintelis atidėtas perėjimas.
       `i += 1` perkeltas į atidėtos funkcijos vidų: kol ekranas rodo senąjį
       žodį, modelio būsena nepajuda nė per vieną, todėl nėra lango, kuriame
       du paspaudimai duotų du žingsnius. */
    function advance() {
      if (transition) return;
      busy = true;
      transition = setTimeout(() => {
        transition = null;
        i += 1;
        if (i < items.length) draw();
        else finish();
      }, 1400);
    }

    /* Pabaigos ekranas rodo sąrašą to, ką vaikas ką tik įveikė, ir klausimą
       apie TĄ PATĮ sąrašą. Klausimas nėra įrašytas tekstu: jis
       apskaičiuojamas iš `config.items`. Ankstesnė versija klausė „kurie du
       žodžiai prasideda ta pačia raide?“, nors visi šeši žodžiai prasidėjo
       skirtingomis raidėmis — vaikas ieškojo atsakymo, kurio nebuvo (#20854).
       Sąrašas ekrane reikalingas ir dėl atminties: 7 žodžių poros vaikas
       neprisimins, o raidę prie žodžio mato kiekvieną kartą (§T3.2). */
    function finish() {
      const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
      const byLetter = new Map();
      items.forEach((it, idx) => {
        const letter = String(it.letter ?? "").trim();
        if (!letter) return;
        const key = letter.toUpperCase();
        if (!byLetter.has(key)) byLetter.set(key, []);
        byLetter.get(key).push(idx);
      });
      const pair = [...byLetter.values()].find((list) => list.length > 1) || [];

      stage.innerHTML = `<div style="text-align:center;padding:1rem;max-width:34rem;margin:0 auto">
        <div style="font-size:4rem" aria-hidden="true">🎉</div>
        <p style="margin:0;font-family:var(--font-head);font-weight:900;font-size:1.4rem">Įveikei visas raides!</p>
        <ul style="list-style:none;display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;padding:0;margin:.7rem 0 0">
          ${items.map((it, idx) => `<li id="gr-fin-${idx}" style="display:flex;align-items:center;gap:.35rem;padding:.3rem .65rem;border:2px solid var(--line);border-radius:999px;background:var(--paper)">
            <span aria-hidden="true">${esc(it.emoji)}</span>
            <span style="font-weight:800">${esc(it.word)}</span>
            <span style="font-family:var(--font-head);font-weight:900;color:var(--ink-soft)">${esc(it.letter)}</span>
          </li>`).join("")}
        </ul>
        <p id="gr-fin-q" style="margin:.8rem 0 0;font-family:var(--font-head);font-weight:900;font-size:clamp(1.05rem,4vw,1.25rem)">${
          pair.length
            ? "Kurie du žodžiai prasideda ta pačia raide?"
            : "Kuris žodis tau buvo sunkiausias? Pasakyk jį ir pirmą raidę."
        }</p>
        <p class="sim-note" id="gr-fin-a" style="margin:.35rem 0 0;min-height:2.6rem"></p>
      </div>`;
      api.readout("Visos raidės įveiktos");
      /* Tikslas pasiektas DABAR — visos raidės, o ne viena (§4). */
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
      controls.innerHTML = `${pair.length ? `<button class="btn secondary" id="gr-pair">Rodyti porą</button>` : ""}<button class="btn" id="gr-again">Bandyti dar kartą</button>`;
      if (pair.length) {
        controls.querySelector("#gr-pair").addEventListener("click", () => {
          const a = items[pair[0]];
          const b = items[pair[1]];
          pair.forEach((idx) => {
            const chip = stage.querySelector(`#gr-fin-${idx}`);
            if (chip) chip.style.boxShadow = "inset 0 0 0 3px var(--ok)";
          });
          const answerEl = stage.querySelector("#gr-fin-a");
          if (answerEl) answerEl.textContent = `„${a.word}“ ir „${b.word}“ prasideda raide ${a.letter}.`;
          api.readout(`„${a.word}“ ir „${b.word}“ — raide ${a.letter}`);
          api.speak(`${a.word}. ${b.word}`);
          api.note("Ta pati raidė reiškia tą patį pirmą garsą.");
        });
      } else {
        api.note("Sąraše visi žodžiai prasideda skirtingomis raidėmis.");
      }
      controls.querySelector("#gr-again").addEventListener("click", () => {
        i = 0;
        /* Būsena atstatoma VISA, ne tik `i` (LL-280): pasenusi `busy`
           vėliava ar neįvykęs perėjimas antrą žaidimą padarytų tylų. */
        busy = false;
        if (transition) { clearTimeout(transition); transition = null; }
        items = shuffle(items);
        paintStage();
        draw();
      });
    }

    paintStage();
    draw();
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 2. Skiemenų jungimas                                                */
/*                                                                     */
/* Modelis: tarpas tarp skiemenų yra PAUZĖ, o ne žodžio dalis. Vaikas   */
/* pats perskaito skiemenis iš kairės į dešinę; kai perskaito paskutinį,*/
/* plytelės suartėja, pauzės ženklai dingsta ir vietoje jų atsiranda    */
/* vienas žodis. Taip taisoma modulio `teacher.misconceptions` pirma    */
/* nuostata — „skaitant skiemenimis daroma pauzė, todėl žodis lieka     */
/* nesuprastas“.                                                     */
/*                                                                     */
/* Kodėl ne mygtukas „Skaityk kartu“: jungimą sukelia pats skaitymas.  */
/* Ankstesnė versija leido vaikui spausti vieną mygtuką ir stebėti      */
/* animaciją — tai demonstracija, ne modelis (foundations: „simuliacija */
/* leidžia nuspręsti, kas nutiks“). Mygtukas liko tik tam, kad būtų     */
/* galima pakartoti tą patį žodį.                                       */
/*                                                                     */
/* Tekstai: kiekvienas sakinys rašomas vienoje vietoje (LL-42), o      */
/* žodžiai ir skiemenys imami tik iš `config.words` (LL-61/LL-92).      */
/* ------------------------------------------------------------------ */
const SK_KIEKIS = ["", "vienas skiemuo", "du skiemenys", "trys skiemenys", "keturi skiemenys", "penki skiemenys"];
const skKiekis = (n) => SK_KIEKIS[n] || `${n} skiemenų`;
const skCap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const skJunginys = (syl) =>
  syl.length === 1 ? `„${syl[0]}“`
    : syl.slice(0, -1).map((s) => `„${s}“`).join(", ") + ` ir „${syl[syl.length - 1]}“`;

const skiemenuJungimas = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const words = (Array.isArray(config.words) ? config.words : [])
      .filter((it) => it && typeof it.word === "string" && Array.isArray(it.syllables) && it.syllables.length > 0)
      .map((it) => ({ word: it.word, syllables: it.syllables.map(String) }));

    if (!words.length) {
      stage.innerHTML = `<p class="sim-note" style="margin:0">Žodžių sąrašo nėra.</p>`;
      controls.innerHTML = "";
      api.readout("Žodžių sąrašo nėra.");
      api.note("");
      return () => {};
    }

    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers = [];
    const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
    const stopTimers = () => { while (timers.length) clearTimeout(timers.pop()); };

    let w = 0;          // kuris žodis
    let step = 0;       // kiek skiemenų perskaityta iš eilės
    let joined = false; // ar žodis jau sujungtas
    let reported = false;

    stage.innerHTML = `
      <div style="text-align:center;max-width:34rem;margin:0 auto">
        <div id="sj-strip" style="display:flex;flex-wrap:wrap;gap:.9rem;row-gap:.6rem;justify-content:center;align-items:center;min-height:5rem"></div>
        <p id="sj-word" style="min-height:2.6rem;margin:.4rem 0 0;font-family:var(--font-head);font-weight:900;font-size:clamp(1.6rem,7vw,2.2rem)"></p>
        <p id="sj-caption" class="sim-note" style="margin:.2rem 0 0"></p>
      </div>`;
    controls.innerHTML = `
      <button class="btn secondary" id="sj-again" type="button">Skaityk iš naujo</button>`;

    const stripEl = stage.querySelector("#sj-strip");
    const wordEl = stage.querySelector("#sj-word");
    const captionEl = stage.querySelector("#sj-caption");
    let nextBtn = null;

    const item = () => words[w];

    function setNext(label, handler) {
      if (!label) {
        if (nextBtn) { nextBtn.remove(); nextBtn = null; }
        return;
      }
      if (!nextBtn) {
        nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "btn";
        nextBtn.id = "sj-next";
        controls.appendChild(nextBtn);
      }
      nextBtn.textContent = label;
      nextBtn.onclick = handler;
    }

    function paint() {
      const it = item();
      step = 0;
      joined = false;
      // Tarpas tarp plytelių yra matuojamas, o ne dekoratyvus: jis rodo pauzę.
      stripEl.style.transition = "none";
      stripEl.style.gap = ".9rem";
      stripEl.innerHTML = it.syllables.map((s, i) => `
        ${i ? `<span class="sj-pause" aria-hidden="true" style="width:2px;height:2.2rem;border-left:2px dashed var(--line)"></span>` : ""}
        <button class="btn secondary" type="button" data-i="${i}" aria-label="Skiemenis ${esc(s)}"
          style="position:relative;min-height:48px;padding:.7rem 1.2rem;font-size:clamp(1.4rem,6vw,1.9rem);font-weight:900">
          ${esc(s)}<span aria-hidden="true" data-num
            style="position:absolute;top:.15rem;right:.4rem;font-size:clamp(.75rem,2.6vw,.95rem);color:var(--ink-faint)"></span>
        </button>`).join("");
      stripEl.querySelectorAll("[data-i]").forEach((b) => b.addEventListener("click", () => tap(Number(b.dataset.i))));
      wordEl.textContent = "";
      captionEl.textContent = "Tarpai tarp plytelių — pauzės.";
      setNext(null);
      api.readout(it.syllables.length === 1
        ? `Žodis ${w + 1} iš ${words.length}. Vienas skiemuo jau yra žodis. Spausk jį.`
        : `Žodis ${w + 1} iš ${words.length}. ${skCap(skKiekis(it.syllables.length))}, vienas žodis. Spausk pirmą skiemenį.`);
      api.note("");
    }

    function tap(i) {
      const it = item();
      const btn = stripEl.querySelector(`[data-i="${i}"]`);
      if (!btn) return;

      if (joined) { api.speak(it.syllables[i], { rate: .8 }); return; }
      if (i < step) {
        api.speak(it.syllables[i], { rate: .8 });
        api.note("Šį skiemenį jau perskaitei. Skaityk toliau.");
        return;
      }
      if (i > step) {
        api.note(`Skaityk iš kairės į dešinę: dabar „${it.syllables[step]}“.`);
        return;
      }

      api.speak(it.syllables[i], { rate: .8 });
      btn.dataset.read = "1";
      btn.style.borderColor = "var(--ok)";
      btn.querySelector("[data-num]").textContent = String(step + 1);
      btn.setAttribute("aria-label", `Skiemenis ${it.syllables[i]}, ${step + 1}`);
      step += 1;
      const left = it.syllables.length - step;
      if (left > 0) {
        api.note("");
        api.readout(`Perskaitei „${it.syllables[i]}“. Liko ${skKiekis(left)}.`);
      } else {
        joinWord();
      }
    }

    function joinWord() {
      const it = item();
      const last = w === words.length - 1;
      joined = true;
      stripEl.querySelectorAll(".sj-pause").forEach((p) => { p.style.display = "none"; });
      if (!reduced) stripEl.style.transition = "gap 420ms ease";
      stripEl.style.gap = ".12rem";
      wordEl.textContent = it.word;
      captionEl.textContent = "Pauzių nebėra: skiemenys susilieja į vieną žodį.";
      later(() => api.speak(it.word, { rate: .85 }), reduced ? 0 : 430);
      api.note("Tarpas buvo pauzė. Be pauzės skiemenys susilieja į žodį.");
      setNext(last ? "Nuo pradžių" : "Kitas žodis →", last ? restart : nextWord);
      api.readout(`${skJunginys(it.syllables)} — ${it.word}. ${last ? "Perskaitei visus žodžius." : "Vienas žodis."}`);
      if (last && !reported) {
        reported = true;
        api.progress({ words: words.length });
      }
      if (nextBtn && stage.contains(document.activeElement)) nextBtn.focus({ preventScroll: true });
    }

    function focusFirst() {
      const b = stripEl.querySelector("[data-i]");
      if (b) b.focus({ preventScroll: true });
    }

    function nextWord() {
      stopTimers();
      const hadFocus = nextBtn && nextBtn === document.activeElement;
      w += 1;
      if (w >= words.length) w = 0;
      paint();
      // LL-32: pašalintas mygtukas negrąžina fokuso į dokumento pradžią.
      if (hadFocus) focusFirst();
    }

    function restart() {
      stopTimers();
      const hadFocus = nextBtn && nextBtn === document.activeElement;
      w = 0;
      paint();
      if (hadFocus) focusFirst();
    }

    controls.querySelector("#sj-again").addEventListener("click", () => {
      stopTimers();
      paint();
      api.note("Tas pats žodis iš naujo.");
      focusFirst();
    });

    paint();
    return () => { stopTimers(); };
  },
};

/* ------------------------------------------------------------------ */
/* 3. Sakinio žodžiai: kas? ką veikia?                                 */
/* ------------------------------------------------------------------ */
/* Modelis: vienintelis keičiamas dalykas — žodžių tvarka. Vaikas žymi
   žodį, atsakantį į „kas?“, paskui į „ką veikia?“. Perstačius žodžius
   tie patys žodžiai lieka veikėju ir veiksmu, todėl klaidinga nuostata
   „veikėjas yra pirmas žodis“ griūna pačioje simuliacijoje (LL-28).
   Sąraše yra sakinių, kuriuose veikėjas ne pirmas — be jų modelis
   neįrodytų, kad tvarka nieko nelemia.
   Pažanga žymima tik peržiūrėjus visus sakinius (KURINIO-STANDARTAS §4). */
const sakinioZodziai = {
  mount({ stage, controls, api, config }) {
    const sentences = Array.isArray(config.sentences) ? config.sentences : [];
    if (!sentences.length) {
      stage.innerHTML = `<p class="error-box">Sakinių nėra.</p>`;
      return null;
    }

    let s = 0;                                   // sakinio eilė
    let order = 0;                               // 0 — įprasta, 1 — kita tvarka
    let step = "kas";                            // kas | veikia | baigta
    let found = { doer: false, action: false };
    let reported = false;

    stage.innerHTML = `
      <div style="width:100%;min-width:0;max-width:min(36rem, 100%)">
        <p id="sz-q" style="margin:0 0 .6rem;text-align:center;font-family:var(--font-head);font-weight:900;font-size:clamp(1.1rem,4.4vw,1.45rem);overflow-wrap:anywhere"></p>
        <div id="sz-words" role="group" aria-label="Sakinio žodžiai" style="display:flex;gap:.55rem;flex-wrap:wrap;justify-content:center;padding:.75rem;border:2px dashed var(--line);border-radius:var(--r-m);background:var(--paper)"></div>
        <p class="sim-note" id="sz-msg" style="min-height:2.6rem;margin-top:.6rem"></p>
      </div>`;
    controls.innerHTML = `
      <button class="btn secondary" id="sz-order">Kita tvarka</button>
      <button class="btn" id="sz-next" disabled>Kitas sakinys</button>`;

    const qEl = stage.querySelector("#sz-q");
    const wordsEl = stage.querySelector("#sz-words");
    const msgEl = stage.querySelector("#sz-msg");
    const orderBtn = controls.querySelector("#sz-order");
    const nextBtn = controls.querySelector("#sz-next");

    const cur = () => sentences[s % sentences.length];

    /* Žodžių eilė. `variant_order` yra tų pačių žodžių permutacija:
       žodžių tekstai nesikeičia, keičiasi tik jų vieta. */
    function permutation() {
      const sent = cur();
      const base = Array.isArray(sent.words) ? sent.words : [];
      const alt = Array.isArray(sent.variant_order) ? sent.variant_order : [];
      const valid = alt.length === base.length
        && alt.every((i) => Number.isInteger(i) && i >= 0 && i < base.length)
        && new Set(alt).size === base.length;
      return order === 1 && valid ? alt : base.map((_, i) => i);
    }

    function roleOf(index, sent) {
      if (found.doer && index === sent.doer) return "kas?";
      if (found.action && index === sent.action) return "ką veikia?";
      return "";
    }

    function drawWords() {
      const sent = cur();
      const base = Array.isArray(sent.words) ? sent.words : [];
      wordsEl.innerHTML = permutation().map((bi) => {
        const role = roleOf(bi, sent);
        const label = role ? ` — ${role}` : "";
        return `<button class="btn secondary" data-bi="${bi}" aria-label="${base[bi]}${label}" style="display:flex;flex-direction:column;align-items:center;gap:.2rem;min-width:5.5rem">
          <span aria-hidden="true" style="font-size:.78em;font-weight:800;line-height:1;min-height:1em;color:${role ? "var(--ok)" : "var(--ink-faint)"}">${role || "\u00a0"}</span>
          <span style="font-size:1.05em;font-weight:900">${base[bi]}</span>
        </button>`;
      }).join("");
      wordsEl.querySelectorAll("[data-bi]").forEach((b) => {
        b.addEventListener("click", () => pick(Number(b.dataset.bi)));
      });
    }

    function pick(index) {
      const sent = cur();
      const base = Array.isArray(sent.words) ? sent.words : [];
      const word = base[index] || "";

      /* Jau rastas žodis — tik pakartojam garsą, būsena nesikeičia. */
      if (roleOf(index, sent)) { api.speak(word, { rate: .85 }); return; }

      if (step === "kas" && index !== sent.doer) {
        msgEl.textContent = `„${word}“ — ne. ${sent.ask_cas}`;
        api.readout("Dar ne. Paklausk sakinio, kas atlieka veiksmą.");
        return;
      }
      if (step === "veikia" && index !== sent.action) {
        msgEl.textContent = `„${word}“ — ne. ${sent.ask_veikia}`;
        api.readout("Dar ne. Ieškok žodžio, kuris sako, ką veikėjas daro.");
        return;
      }

      api.speak(word, { rate: .85 });

      if (step === "kas") {
        found.doer = true;
        step = "veikia";
        qEl.textContent = sent.ask_veikia;
        msgEl.textContent = `„${word}“ — veikėjas. Dabar ieškok veiksmo.`;
        api.readout(`Kas? — ${word}. Dabar ką veikia?`);
        api.speak(sent.ask_veikia, { rate: .85 });
        drawWords();
        return;
      }

      found.action = true;
      step = "baigta";
      qEl.textContent = "Sakinys surinktas";
      const rest = base.filter((_, i) => i !== sent.doer && i !== sent.action);
      msgEl.textContent = rest.length
        ? `Liko žodis „${rest[0]}“. Ir jam galima užduoti klausimą.`
        : `Radai abu žodžius: ${base[sent.doer]} ir ${base[sent.action]}.`;
      api.note(`Perskaityk visą sakinį: „${sent.text}“.`);
      api.readout("Sakinys surinktas");
      api.speak(sent.text, { rate: .8 });
      nextBtn.disabled = false;
      drawWords();

      /* Tikslas pasiektas DABAR — paskutinis sakinys, o ne pirmas (§4). */
      if (!reported && s === sentences.length - 1) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    function draw() {
      const sent = cur();
      step = "kas";
      order = 0;
      found = { doer: false, action: false };
      nextBtn.disabled = true;
      qEl.textContent = sent.ask_cas;
      msgEl.textContent = "Spausk žodį, kuris atsako į klausimą.";
      api.note("");
      drawWords();
      api.readout(`Sakinys ${s + 1} iš ${sentences.length}`);
      api.speak(sent.ask_cas, { rate: .85 });
    }

    /* Ta pati mintis kita tvarka: klausimai ir atsakymai nesikeičia. */
    orderBtn.addEventListener("click", () => {
      const sent = cur();
      order = order === 0 ? 1 : 0;
      step = "kas";
      found = { doer: false, action: false };
      nextBtn.disabled = true;
      qEl.textContent = sent.ask_cas;
      msgEl.textContent = "Žodžiai persirikiavo. Klausimai tie patys, atsakymai tie patys.";
      api.note("");
      drawWords();
      api.readout("Žodžiai persirikiavo kita tvarka.");
      api.speak(sent.ask_cas, { rate: .85 });
    });

    nextBtn.addEventListener("click", () => {
      s = (s + 1) % sentences.length;
      draw();
    });

    draw();
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 4. Kalbos vartojimo tyrimas: „Kaip žmonės sveikinasi?“              */
/* ------------------------------------------------------------------ */
/* Modelis: du kintamieji — pastebėjimų skaičius ir vaiko PASIRINKTA
   išvada. Simuliacija pati išvados nerašo (#20856, auditas R4/R5): ji
   pasako tik, ką vaikas kol kas žino („Kol kas žinai tik apie vieną
   žmogų“), o tris galimus teiginius vaikas pasirenka pats.
   Teiginiai skiriasi TIK apimtimi, o teisingas apskaičiuojamas iš
   lentelės kiekvieną akimirką:
     all  — „Visi žmonės…“  — nepagrįsta: pastebėti žmonės nėra visi žmonės;
     seen — „Visi žmonės, kuriuos sutikai…“ — teisinga, kol visi pastebėtieji vienodi;
     most — „Daugiausia…“   — teisinga, kai pastebėtieji sveikinasi įvairiai;
     tie  — „Dvi grupės lygios…“ — kai dviejų grupių skaičiai vienodi.
   Todėl nėra spėjimo, kurį modelis pameta (LL-15), ir nėra klaidingo
   varianto, kuris gyvenime teisingas (LL-18): kiekvienas netinkamas
   teiginys prieštarauja LENTELĖS duomenims, ne vaiko nuomonei.
   Žmonių eilė fiksuota sąmoningai (jokio Math.random): tas pats tyrimas
   visada atkuriamas, o prieštaraujantys atvejai įterpti sąmoningai.

   Du modelio įvykiai, kurių anksčiau nebuvo matyti:
   1. LYDERIS KEIČIASI. Seka sukonstruota taip, kad pirmi pastebėjimai
      duotų „daugiausia linkteli“, septintas — lygybę, o paskutinis
      apverstų išvadą į „daugiausia sveikinasi žodžiu“. Be šito vaikas
      matydavo tik apimties pokytį (seen → most), o modulio antroji
      klaidinga nuostata („pirmą išvadą laikau galutine“) likdavo
      nepaneigta. Dabar kiekvienas posūkis pasakomas žodžiu: „Pasikeitė:
      anksčiau daugiausia buvo „Linktelėjo“, dabar — „Žodžiu“.“
   2. BŪSENA TURI TEKSTINĮ ATITIKMENĮ. Lyderis įvardijamas `#kz-lead`
      eilutėje ir `api.readout` — todėl modelis veikia be garso ir be
      spalvos, o įkėlus modulį readout nebėra tuščias (LL-11). */
const kaipZmonesSveikinasi = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const groups = (Array.isArray(config.groups) ? config.groups : []).filter((g) => g && g.id);
    const people = Array.isArray(config.people) ? config.people : [];
    const ORDINALS = ["Pirmas", "Antras", "Trečias", "Ketvirtas", "Penktas", "Šeštas", "Septintas", "Aštuntas"];

    /* Kortelė rodo `label`, o balsas taria `say` (V4, #20857). Anksčiau abu
       buvo vienas laukas, todėl vaikas, pamatęs linktelėjimą, girdėdavo
       žodį „Linktelėjo“ — veiksmo pavadinimą vietoj pasveikinimo. Trys
       atvejai, ir jie sąmoningai skiriasi:
         `say` eilutė   → žmogus taip pasakė (žodinis sveikinimas);
         `say: ""`      → žmogus nieko nesakė: tyla, o kortelėje parašoma,
                          kad sveikinimasis buvo be žodžių (tyla be
                          paaiškinimo atrodytų kaip sugedęs garsas, LL-04);
         `say` nėra     → tardomas `label` (sena sutartis, kad modulis be
                          `say` nekartotų to paties teksto dviejuose laukuose).
       Todėl tikrinama, ar savybė YRA, o ne ar reikšmė „netuščia“:
       `person.say || person.label` tylą pakeistų atgal į veiksmo pavadinimą. */
    const quietText = String(config.quiet ?? "").trim();

    function spokenText(person, group) {
      if (Object.prototype.hasOwnProperty.call(person, "say")) {
        return typeof person.say === "string" ? person.say.trim() : "";
      }
      return String(person.label || group.label || "").trim();
    }

    if (!groups.length || !people.length) {
      stage.innerHTML = `<p class="error-box">Tyrimo duomenų nėra.</p>`;
      return null;
    }

    /* Trys galimos išvados kiekvienai grupei. Jos skiriasi TIK apimtimi,
       todėl vaikui nereikia sugalvoti sakinio — reikia pasirinkti, kiek
       duomenų leidžia pasakyti. Tekstai imami iš `sim.config` (LL-61). */
    const STATEMENTS = {};
    groups.forEach((g) => {
      STATEMENTS[g.id] = {
        all: String(g.all ?? "").trim(),
        seen: String(g.seen ?? "").trim(),
        most: String(g.most ?? "").trim(),
      };
    });
    const textsReady = groups.every((g) => STATEMENTS[g.id].all && STATEMENTS[g.id].seen && STATEMENTS[g.id].most);

    const counts = {};
    groups.forEach((g) => { counts[g.id] = 0; });

    let seen = 0;        // vienintelis modelio kintamasis: pastebėjimų skaičius
    let pick = "";       // vaiko PASIRINKTA išvada, ne simuliacijos sukurta
    let first = null;    // pirma teisinga vaiko išvada { text, at }
    let currentOptions = [];
    let reported = false;
    let leadChanged = ""; // šio žingsnio lyderio pasikeitimas, "" jei nepasikeitė

    /* „apie 1 žmogų“, „apie 2 žmones“, „apie 11 žmonių“ — lietuviškas
       skaičiuotinis, kad tekstas nevirstų „1 žmones“. */
    function zmones(n) {
      const d = n % 10;
      const h = n % 100;
      if (d === 1 && h !== 11) return `${n} žmogų`;
      if (d >= 2 && d <= 9 && !(h >= 11 && h <= 19)) return `${n} žmones`;
      return `${n} žmonių`;
    }

    /* „po 1 pastebėjimo“, „po 3 pastebėjimų“ (auditas S4). */
    function po(n) {
      return n % 10 === 1 && n % 100 !== 11 ? `po ${n} pastebėjimo` : `po ${n} pastebėjimų`;
    }

    function total() {
      return groups.reduce((sum, g) => sum + counts[g.id], 0);
    }

    function summary() {
      return groups.map((g) => `${g.label} — ${counts[g.id]}`).join(" · ");
    }

    function activeGroups() {
      return groups.filter((g) => counts[g.id] > 0);
    }

    function topGroups() {
      const best = groups.reduce((m, g) => Math.max(m, counts[g.id]), 0);
      return groups.filter((g) => counts[g.id] === best);
    }

    /* Kas dabar pirmauja — modelio būsena, kuri iki šiol buvo rodoma TIK
       juostų ilgiu ir skaičiumi prie jų. Vaikas, kuris nemato spalvos ar
       skaito ekrano skaitytuvu, neturėjo jokio sakinio apie daugumą, o
       būtent dauguma yra šio modelio išvada. Todėl lyderis įvardijamas
       žodžiais toje pačioje scenoje (`#kz-lead`) ir `api.readout`.
       Reikšmės: "" — dar nieko nepastebėta; "tie" — kelios grupės lygios;
       kita — grupės id. */
    function leadKey() {
      if (!seen) return "";
      const top = topGroups();
      if (top.length > 1) return "tie";
      return counts[top[0].id] > 0 ? top[0].id : "";
    }

    const leadName = (key) => {
      const g = groups.find((x) => x.id === key);
      return g ? `„${g.label}“` : "";
    };

    function leadText() {
      const key = leadKey();
      if (!key) return "";
      if (key === "tie") {
        return `Dvi grupės lygios: ${topGroups().map((g) => `„${g.label}“`).join(" ir ")}.`;
      }
      return `Daugiausia — ${leadName(key)}.`;
    }

    /* Pasikeitimas įvardijamas tik tada, kai tikrai pasikeitė lyderis
       (grupė arba lygybė). To paties sakinio kartoti kas žingsnį negalima:
       jis taptų fonu, o ne žinia (LL-14). */
    function leadChange(before, after) {
      if (!before || !after || before === after) return "";
      if (after === "tie") return "Pasikeitė: dabar dvi grupės lygios.";
      if (before === "tie") return `Pasikeitė: anksčiau buvo lygu, dabar daugiausia ${leadName(after)}.`;
      return `Pasikeitė: anksčiau daugiausia buvo ${leadName(before)}, dabar — ${leadName(after)}.`;
    }

    /* Teisinga išvada — ne tekstas iš sąrašo, o skaičiavimas iš duomenų:
       kol pastebėtieji vienodi, galima kalbėti apie visus pastebėtus žmones;
       kai jie sveikinasi įvairiai, belieka palyginti. */
    function correctKind() {
      if (!seen || !textsReady) return "";
      const top = topGroups();
      if (top.length > 1) return "tie";
      return activeGroups().length === 1 ? "seen" : "most";
    }

    function correctText() {
      const kind = correctKind();
      if (!kind) return "";
      if (kind === "tie") return String(config.tie ?? "").trim();
      return STATEMENTS[topGroups()[0].id][kind];
    }

    function options() {
      if (!seen || !textsReady) return [];
      const top = topGroups();
      const list = [];
      const add = (text, kind, gid) => {
        const t = String(text ?? "").trim();
        if (!t || list.some((o) => o.text === t)) return;
        list.push({ text: t, kind, gid });
      };
      if (top.length === 1) {
        const g = top[0];
        add(STATEMENTS[g.id].all, "all", g.id);
        add(STATEMENTS[g.id].seen, "seen", g.id);
        add(STATEMENTS[g.id].most, "most", g.id);
      } else {
        add(config.tie, "tie", "");
        const g = top[0];
        add(STATEMENTS[g.id].all, "all", g.id);
        add(STATEMENTS[g.id].seen, "seen", g.id);
      }
      /* Be teisingo teiginio pasirinkimo nerodome: geriau jokio pasirinkimo,
         nei sąrašas, kuriame nė vienas variantas nėra teisingas. */
      return list.some((o) => o.text === correctText()) ? list : [];
    }

    function rightText() {
      const kind = correctKind();
      if (kind === "most") return `Tinka. Lentelėje: ${summary()}. Tai dažniausias būdas.`;
      if (kind === "tie") return `Tinka. Dvi grupės lygios: ${summary()}.`;
      return "Tinka. Visi žmonės, kuriuos sutikai, sveikinasi vienodai. Apie kitus dar nežinai.";
    }

    function wrongText(opt) {
      if (opt.kind === "all") return `Netinka. Matei ${zmones(seen)}, o ne visus žmones prie mokyklos.`;
      if (opt.kind === "seen") {
        return topGroups().length > 1
          ? `Netinka. Dvi grupės lygios: ${summary()}.`
          : `Netinka. Lentelėje: ${summary()}. Žmonės, kuriuos sutikai, sveikinasi įvairiai.`;
      }
      if (opt.kind === "most") {
        return activeGroups().length <= 1
          ? "Netinka. Kol kas visi žmonės, kuriuos sutikai, sveikinasi vienodai. Ar jau su kuo palyginti?"
          : `Netinka. Lentelėje: ${summary()}. Palygink, kuri grupė didžiausia.`;
      }
      if (opt.kind === "tie") return `Netinka. Viena grupė didžiausia: ${summary()}.`;
      return "Netinka. Pažiūrėk į lentelę ir palygink skaičius.";
    }

    function barsMarkup() {
      return groups.map((g) => `
        <div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap">
          <span style="flex:0 0 auto;min-width:6.6rem;font-weight:800;font-size:clamp(.98rem,3.6vw,1.1rem)">${g.label}</span>
          <span aria-hidden="true" style="flex:1 1 4.5rem;min-width:3rem;height:.85rem;display:block;overflow:hidden;border-radius:999px;background:var(--line)">
            <span id="kz-bar-${g.id}" style="display:block;height:100%;width:0%;border-radius:999px;background:var(--accent)"></span>
          </span>
          <strong id="kz-n-${g.id}" style="flex:0 0 1.5rem;text-align:right;font-size:clamp(1rem,3.8vw,1.15rem)">0</strong>
        </div>`).join("");
    }

    stage.innerHTML = `
      <div style="width:100%;min-width:0;max-width:min(36rem, 100%)">
        <p id="kz-question" style="margin:0 0 .6rem;text-align:center;font-family:var(--font-head);font-weight:900;font-size:clamp(1rem,3.6vw,1.2rem)"></p>
        <div style="display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.7rem .6rem;border:2px dashed var(--line);border-radius:var(--r-m);background:var(--paper)">
          <div id="kz-emoji" aria-hidden="true" style="font-size:clamp(2.4rem,11vw,3.4rem);line-height:1">🏫</div>
          <div id="kz-said" style="font-family:var(--font-head);font-weight:900;font-size:clamp(1.06rem,4vw,1.3rem);text-align:center;overflow-wrap:anywhere">Dar nieko</div>
          <div id="kz-quiet" aria-live="off" hidden style="font-size:clamp(.95rem,3.4vw,1.06rem);font-weight:800;color:var(--ink-soft);text-align:center;overflow-wrap:anywhere"></div>
          <div id="kz-who" style="font-size:var(--fs-s);color:var(--ink-soft);text-align:center">Spausk „Sekantis žmogus“</div>
        </div>
        <div style="display:grid;gap:.4rem;margin-top:.8rem">${barsMarkup()}</div>
        <p id="kz-lead" style="margin:.5rem 0 0;text-align:center;font-weight:800;
           font-size:clamp(.98rem,3.6vw,1.1rem);line-height:1.25;overflow-wrap:anywhere"></p>
        <div style="margin-top:.8rem;padding:.6rem .8rem;border-left:4px solid var(--sun);border-radius:var(--r-s);background:var(--paper)">
          <p style="margin:0;font-size:clamp(.98rem,3.6vw,1.1rem)">Pastebėjimų: <strong id="kz-total">0</strong></p>
          <p id="kz-known" style="margin:.25rem 0 0;font-size:clamp(.98rem,3.6vw,1.1rem);font-weight:800">Kol kas nieko nepastebėjai.</p>
          <p id="kz-pick" style="margin:.3rem 0 0;font-size:clamp(.95rem,3.4vw,1.06rem);color:var(--ink-soft)"></p>
          <div id="kz-options" role="group" aria-label="Galimos išvados" style="display:grid;gap:.45rem;margin-top:.5rem"></div>
          <p id="kz-verdict" role="status" style="margin:.5rem 0 0;font-size:clamp(.95rem,3.4vw,1.06rem);min-height:2.4rem"></p>
          <p id="kz-first" hidden style="margin:.35rem 0 0;font-size:clamp(.95rem,3.4vw,1.06rem);color:var(--ink-soft)"></p>
        </div>
      </div>`;
    controls.innerHTML = `
      <button class="btn" id="kz-next" type="button">Sekantis žmogus</button>`;

    const emojiEl = stage.querySelector("#kz-emoji");
    const saidEl = stage.querySelector("#kz-said");
    const quietEl = stage.querySelector("#kz-quiet");
    const whoEl = stage.querySelector("#kz-who");
    const totalEl = stage.querySelector("#kz-total");
    const knownEl = stage.querySelector("#kz-known");
    const pickEl = stage.querySelector("#kz-pick");
    const optionsEl = stage.querySelector("#kz-options");
    const verdictEl = stage.querySelector("#kz-verdict");
    const firstEl = stage.querySelector("#kz-first");
    const nextEl = controls.querySelector("#kz-next");
    const barEls = {};
    const countEls = {};
    groups.forEach((g) => {
      barEls[g.id] = stage.querySelector(`#kz-bar-${g.id}`);
      countEls[g.id] = stage.querySelector(`#kz-n-${g.id}`);
    });

    const questionEl = stage.querySelector("#kz-question");
    const leadEl = stage.querySelector("#kz-lead");
    if (questionEl) questionEl.textContent = config.question || "Kaip žmonės sveikinasi?";

    /* Ką vaikas kol kas žino — ne išvada apie žmones, o faktas apie
       pastebėjimus (R4: po vieno žmogaus negali būti „Visi…“). */
    function knownText() {
      if (!seen) return "Kol kas nieko nepastebėjai.";
      if (seen === 1) return "Kol kas žinai tik apie vieną žmogų.";
      return `Kol kas žinai apie ${zmones(seen)}.`;
    }

    function drawFirst() {
      firstEl.hidden = !first;
      firstEl.textContent = first ? `Pirma tavo išvada (${po(first.at)}): „${first.text}“` : "";
    }

    /* Teiginiai rodomi kiekvieną kartą iš naujo, o tvarka sukama pagal
       pastebėjimų skaičių: teisingas teiginys nelieka toje pačioje vietoje,
       todėl jo negalima atspėti pagal padėtį. */
    function renderOptions() {
      if (!seen) {
        currentOptions = [];
        optionsEl.innerHTML = `<p class="sim-note" style="margin:0">Kol kas nėra iš ko rinktis. Pirma pažiūrėk, kaip sveikinasi vienas žmogus.</p>`;
        return;
      }
      const list = options();
      if (!list.length) {
        currentOptions = [];
        optionsEl.innerHTML = `<p class="sim-note" style="margin:0">Išvadų variantų nėra. Pasakyk savo išvadą žodžiu.</p>`;
        return;
      }
      const shift = seen % list.length;
      currentOptions = list.slice(shift).concat(list.slice(0, shift));
      const good = correctText();
      optionsEl.innerHTML = currentOptions.map((o, i) => {
        /* Varnelė rodo ne „šį variantą pasirinkai“, o „šis variantas TINKA
           DABAR“. Pavadinimas pasenus po naujo pastebėjimo, todėl varnelė
           negali likti ant teiginio, kuris nebegalioja. */
        const on = pick === o.text;
        const ok = on && o.text === good;
        return `
        <button class="btn secondary" type="button" data-opt="${i}" aria-pressed="${on ? "true" : "false"}"
          style="display:flex;justify-content:flex-start;align-items:center;gap:.5rem;width:100%;min-height:48px;padding:.6rem .9rem;text-align:left;white-space:normal;overflow-wrap:anywhere;font-size:clamp(.98rem,3.7vw,1.08rem);line-height:1.3">
          <span data-mark aria-hidden="true" style="flex:0 0 auto;font-weight:900;color:${ok ? "var(--ok)" : "var(--ink-faint)"}">${ok ? "✓" : "•"}</span>
          <span>${esc(o.text)}</span>
        </button>`;
      }).join("");
      optionsEl.querySelectorAll("[data-opt]").forEach((b) => {
        b.addEventListener("click", () => choose(Number(b.dataset.opt)));
      });
    }

    function markPicked() {
      const good = correctText();
      optionsEl.querySelectorAll("[data-opt]").forEach((b) => {
        const o = currentOptions[Number(b.dataset.opt)];
        const on = !!o && pick === o.text;
        const ok = on && o.text === good;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        const mark = b.querySelector("[data-mark]");
        if (mark) {
          mark.textContent = ok ? "✓" : "•";
          mark.style.color = ok ? "var(--ok)" : "var(--ink-faint)";
        }
      });
    }

    function render() {
      totalEl.textContent = String(total());
      knownEl.textContent = knownText();
      groups.forEach((g) => {
        if (barEls[g.id]) barEls[g.id].style.width = `${Math.round((counts[g.id] / people.length) * 100)}%`;
        if (countEls[g.id]) countEls[g.id].textContent = String(counts[g.id]);
      });
      pickEl.textContent = pick ? `Tavo pasirinkimas: „${pick}“` : "Išvados dar nepasirinkai.";
      /* Lyderis — tai, ką modelis sako apie daugumą DABAR. Šio žingsnio
         pasikeitimas rodomas vietoj nuolatinio sakinio, o ne šalia jo:
         tas pats sakinys du kartus tame pačiame ekrane yra triukšmas. */
      if (leadEl) leadEl.textContent = leadChanged || leadText();
      renderOptions();
      drawFirst();
      nextEl.textContent = seen >= people.length ? "Pradėti iš naujo" : "Sekantis žmogus";
    }

    /* Sėkmės sąlyga tikrinama iš DABARTINĖS būsenos (§4): visi žmonės
       pastebėti IR dabartinė vaiko išvada atitinka duomenis. Ankstesnė
       išvada, kuri nebegalioja, pažangos nepadaro (LL-17). */
    function maybeProgress() {
      if (reported) return;
      if (seen < people.length) return;
      if (!pick || pick !== correctText()) return;
      reported = true;
      api.progress({ correct: true });
    }

    /* Vaikas pasirenka teiginį — simuliacija tikrina, ar jis remiasi
       LENTELĖS duomenimis, ir paaiškina, ką rodo skaičiai (T3.1/T3.2). */
    function choose(i) {
      const opt = currentOptions[i];
      if (!opt) return;
      const ok = opt.text === correctText();
      pick = opt.text;
      markPicked();
      pickEl.textContent = `Tavo pasirinkimas: „${pick}“`;
      if (ok) {
        const changed = !!first && first.text !== opt.text;
        if (!first) first = { text: opt.text, at: seen };
        verdictEl.textContent = rightText();
        drawFirst();
        api.readout("Išvada remiasi duomenimis.");
        api.note(changed
          ? `Pirma tavo išvada: „${first.text}“. Dabar: „${opt.text}“. Taip nutinka, kai pamatai daugiau žmonių.`
          : (seen >= people.length ? "Ši išvada remiasi visais pastebėtais žmonėmis." : "Išvada užrašyta. Stebėk toliau: ar ji išlieka?"));
      } else {
        verdictEl.textContent = wrongText(opt);
        api.readout("Ši išvada duomenų neatitinka.");
        api.note("Pažiūrėk į lentelę ir pabandyk kitą teiginį.");
      }
      maybeProgress();
    }

    function reset() {
      seen = 0;
      groups.forEach((g) => { counts[g.id] = 0; });
      pick = "";
      first = null;
      leadChanged = "";
      emojiEl.textContent = "🏫";
      saidEl.textContent = "Dar nieko";
      quietEl.hidden = true;
      quietEl.textContent = "";
      whoEl.textContent = "Spausk „Sekantis žmogus“";
      verdictEl.textContent = "";
      api.readout("Tyrimas pradėtas iš naujo. Spausk „Sekantis žmogus“.");
      api.note("Spausk „Sekantis žmogus“ ir skaičiuok.");
      render();
    }

    nextEl.addEventListener("click", () => {
      if (seen >= people.length) { reset(); return; }
      const person = people[seen];
      const group = groups.find((g) => g.id === person.group);
      if (!group) { api.note("Šio žmogaus grupė nerasta."); return; }
      /* Lyderis skaičiuojamas PRIEŠ ir PO pastebėjimo: pasikeitimas yra
         modelio įvykis, kurio vaikas be šio palyginimo nepastebėtų
         (juosta pailgėja tik keliais pikseliais). */
      const leadBefore = leadKey();
      seen += 1;
      counts[group.id] += 1;
      leadChanged = leadChange(leadBefore, leadKey());
      emojiEl.textContent = group.emoji || "";
      saidEl.textContent = person.label || group.label;
      /* Tyla — ne „nieko“, o įvardytas pastebėjimas (LL-04): kortelė pasako,
         kad šis žmogus sveikinosi be žodžių, o ne palieka vaiką manyti, kad
         garsas sugedo. */
      const said = spokenText(person, group);
      quietEl.hidden = said !== "";
      quietEl.textContent = said !== "" ? "" : quietText;
      whoEl.textContent = `${ORDINALS[seen - 1] || seen} sutiktas žmogus`;
      if (said) api.speak(said);
      render();
      /* Readout yra kiekvienos būsenos tekstinis atitikmuo: jame yra ir ką
         žmogus padarė, ir kiek jau pastebėta, ir kas dabar dauguma — todėl
         modelis veikia ir be garso, ir be spalvos. */
      const observed = said || (quietText || "Nieko nesakė");
      /* „Nieko nesakė“ neturi sakinio pabaigos, o „Labas!“ turi savo —
         todėl taškas pridedamas tik tada, kai jo nėra (be šito readout
         skaitytų „Nieko nesakė Jau sutikai…“). */
      const observedLine = /[.!?]$/.test(observed) ? observed : `${observed}.`;
      api.readout(`${observedLine} Jau sutikai ${zmones(seen)} iš ${people.length}.`
        + (leadChanged ? ` ${leadChanged}` : leadText() ? ` ${leadText()}` : ""));
      /* Duomenys pasikeitė — todėl vaiko pasirinkimas tikrinamas iš naujo,
         o ne laikomas galiojančiu (LL-17). */
      if (pick) {
        verdictEl.textContent = pick === correctText()
          ? rightText()
          : "Tavo išvada dabar netinka: duomenys pasikeitė.";
      }
      if (seen === people.length) {
        api.note("Pastebėjai visus žmones. Pasirink išvadą, kuri remiasi visais pastebėjimais.");
      } else if (pick) {
        api.note(pick === correctText() ? "Išvada tebėtinka." : "Duomenys pasikeitė — ar tavo išvada dar tinka?");
      } else {
        api.note("Dar vienas pastebėjimas. Ką dabar gali pasakyti?");
      }
      maybeProgress();
    });

    render();
    verdictEl.textContent = "";
    api.note("Spausk „Sekantis žmogus“ ir skaičiuok. Išvadą pasirinksi pats.");
    /* Pradinė būsena taip pat turi tekstinį atitikmenį: iki šiol įkėlus
       modulį `#sim-readout` buvo tuščias, todėl vaikas be garso negirdėjo
       net to, ką reikia daryti (LL-11). */
    api.readout("Pastebėjimų dar nėra. Spausk „Sekantis žmogus“ ir žiūrėk, kaip žmonės sveikinasi.");
    return null;
  },
};

/* ------------------------------------------------------------------ */
/* 5. Plakatas: kur ieškoti atsakymo                                   */
/* ------------------------------------------------------------------ */
/* Skaitymo sritis B: B.1.2 (randa tekste aiškiai pateiktą informaciją)
   ir B.3.1 (remiasi iliustracijomis). Modelis: vaikas ieško ne atsakymo
   iš atminties, o tos plakato dalies, kurioje atsakymas pateiktas.
   Parametras — piešinių rodymas: juos paslėpus, dalis klausimų nebe-
   atsakoma, todėl vaikas pats pamato, kad piešinys neša informaciją,
   o ne tik puošia. Skaitliukas skaičiuoja ne „taškus“, o tai, KUR
   informacija buvo rasta. */

/** Berniukas tamsoje, priekis į žiūrovą: du atšvaitai (prie kojos, ant kuprinės). */
const plakatasBerniukas = () => `<svg viewBox="70 88 110 80" role="img" aria-hidden="true"
  style="display:block;width:100%;max-width:16rem;height:auto;margin:0 auto;max-height:9rem">
  ${art.defs("pi-boy")}
  ${art.kid(104, 158, 1.4, "#3f5d8a", "#f2c9a0")}
  <path d="M114 128 q18 4 24 -8" stroke="#3f5d8a" stroke-width="6" stroke-linecap="round" fill="none"/>
  ${art.block(132, 116, 30, "#b9552c", "")}
  <path d="M140 116 q6 -10 14 0" stroke="#7c3a1d" stroke-width="3" fill="none" stroke-linecap="round"/>
  <line x1="92" y1="120" x2="92" y2="133" stroke="#7c8894" stroke-width="2"/>
  ${art.ball(92, 141, 8, "#eef3f8", "#8fa3b3")}
  ${art.ball(147, 128, 7, "#eef3f8", "#8fa3b3")}
</svg>`;

/** Dviratis iš šono: baltas žibintas prie vairo (priekyje), raudonas atšvaitas gale. */
const plakatasDviratis = () => `<svg viewBox="34 54 152 106" role="img" aria-hidden="true"
  style="display:block;width:100%;max-width:16rem;height:auto;margin:0 auto;max-height:9rem">
  ${art.ball(62, 126, 22, "#3c424a", "#23282e")}
  ${art.ball(158, 126, 22, "#3c424a", "#23282e")}
  <circle cx="62" cy="126" r="4" fill="#e8eef3"/>
  <circle cx="158" cy="126" r="4" fill="#e8eef3"/>
  <g stroke="#2f5d8a" stroke-width="5" fill="none" stroke-linecap="round">
    <path d="M62 126 L104 88 L146 86"/>
    <path d="M62 126 L112 126"/>
    <path d="M104 88 L112 126"/>
    <path d="M112 126 L146 86"/>
    <path d="M146 86 L158 126"/>
    <path d="M146 86 L146 70"/>
    <path d="M137 68 L157 68"/>
    <path d="M96 84 L112 84"/>
  </g>
  <g stroke="#ffd24d" stroke-width="2.6" stroke-linecap="round">
    <line x1="164" y1="70" x2="175" y2="66"/>
    <line x1="165" y1="75" x2="177" y2="75"/>
    <line x1="164" y1="80" x2="175" y2="84"/>
  </g>
  ${art.ball(156, 75, 7, "#ffffff", "#96a3ad")}
  <line x1="56" y1="112" x2="60" y2="104" stroke="#8f2626" stroke-width="2"/>
  <polygon points="60,96 68,104 60,112 52,104" fill="#d64545" stroke="#8f2626" stroke-width="2"/>
</svg>`;

const PLAKATAS_PIESINIAI = {
  berniukas: plakatasBerniukas,
  dviratis: plakatasDviratis,
};

const plakatasIrInformacija = {
  mount({ stage, controls, api, config }) {
    const poster = (config && config.poster) || {};
    const zones = Array.isArray(poster.zones) ? poster.zones : [];
    const questions = Array.isArray(poster.questions) ? poster.questions : [];

    if (!zones.length || !questions.length) {
      stage.innerHTML = `<p class="error-box">Plakato duomenų nėra.</p>`;
      return null;
    }

    const timers = [];
    let qi = 0;
    let hidden = false;      // piešiniai paslėpti — modelio parametras
    let answered = false;    // dabartinis klausimas jau atsakytas
    let reported = false;
    const tally = { uzrasas: 0, piesinys: 0 };

    const zoneById = {};
    zones.forEach((z) => { zoneById[z.id] = z; });

    const posterTitle = poster.title || "Plakatas";

    let zonesEl = null;
    let questionEl = null;
    let countEl = null;
    let toggleEl = null;
    let nextEl = null;

    /* Pasiekiamas vardas — IŠ BŪSENOS, ne iš momentinio kadro (LL-276).
       Kol piešinys matomas, vardas pasako, kas jame nupiešta. Kai piešinys
       paslėptas, tas pats vardas NETURI kartoti `alt` aprašo: būtent jame
       yra antrojo klausimo atsakymas („du atšvaitai“), tad paliktas senas
       vardas reikštų, kad ekrano skaitytuvui piešinys niekada nesislepia. */
    function zoneAriaLabel(z, isHidden) {
      const kindWord = z.kind === "piesinys" ? "Piešinys" : "Užrašas";
      const base = z.label || kindWord;
      if (z.kind === "piesinys" && isHidden) return `${base}. Piešinys paslėptas.`;
      return z.alt ? `${base}. ${z.alt}` : base;
    }

    function syncZoneLabels() {
      zonesEl.querySelectorAll("[data-zone]").forEach((btn) => {
        const z = zoneById[btn.dataset.zone];
        if (z) btn.setAttribute("aria-label", zoneAriaLabel(z, hidden));
      });
    }

    function zoneMarkup(z) {
      const kindWord = z.kind === "piesinys" ? "Piešinys" : "Užrašas";
      const body = z.kind === "piesinys"
        ? `<span class="pi-pic" data-pic="${z.id}" style="display:block;margin-top:.3rem">${
          (PLAKATAS_PIESINIAI[z.art] || (() => `<span style="display:block;min-height:4.6rem"></span>`))()
        }</span>`
        : `<span style="display:block;margin-top:.25rem;font-family:var(--font-head);font-weight:700;font-size:clamp(.98rem,3.6vw,1.1rem);line-height:1.32">${z.text || ""}</span>`;
      return `<button type="button" class="pi-zone" data-zone="${z.id}"
        aria-label="${zoneAriaLabel(z, hidden)}"
        style="display:block;width:100%;${z.kind === "piesinys" ? "grid-column:1 / -1;" : ""}min-height:4.8rem;text-align:left;padding:.5rem .55rem;border:2px solid var(--line);border-radius:var(--r-s);background:var(--paper);cursor:pointer;font:inherit;color:inherit">
        <span style="display:block;font-size:.875rem;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-soft)">${kindWord}</span>
        ${body}
      </button>`;
    }

    function plural(n, one, few, many) {
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) return one;
      if (mod10 >= 2 && mod10 <= 9 && !(mod100 >= 11 && mod100 <= 19)) return few;
      return many;
    }

    function resetMarks() {
      zonesEl.querySelectorAll("[data-zone]").forEach((b) => { b.style.boxShadow = ""; });
    }

    function renderCount() {
      if (!tally.uzrasas && !tally.piesinys) {
        countEl.textContent = "Atsakymo ieškok abiejose dalyse: užrašuose ir piešiniuose.";
        return;
      }
      countEl.textContent = `Užraše rasta: ${tally.uzrasas} · piešinyje rasta: ${tally.piesinys}`;
    }

    function current() {
      return questions[qi % questions.length];
    }

    function showQuestion() {
      answered = false;
      resetMarks();
      const q = current();
      questionEl.textContent = q.label;
      nextEl.style.display = "none";
      api.readout(q.label);
      api.speak(q.label);
      api.note("Spausk tą plakato dalį, kuri atsako į klausimą.");
      renderCount();
    }

    function applyHidden() {
      zones.forEach((z) => {
        if (z.kind !== "piesinys") return;
        const wrap = zonesEl.querySelector(`[data-pic="${z.id}"]`);
        if (!wrap) return;
        if (hidden) {
          wrap.innerHTML = `<span style="display:flex;align-items:center;justify-content:center;min-height:4.6rem;border:2px dashed var(--line);border-radius:var(--r-s);color:var(--ink-soft);font-size:.95rem;text-align:center;padding:.3rem">Piešinys paslėptas</span>`;
        } else {
          wrap.innerHTML = (PLAKATAS_PIESINIAI[z.art] || (() => ""))();
        }
      });
      toggleEl.textContent = hidden ? "Rodyti piešinius" : "Slėpti piešinius";
      toggleEl.setAttribute("aria-pressed", hidden ? "true" : "false");
      /* Vaizdas ir pasiekiamas vardas keičiami toje pačioje funkcijoje ir iš
         tos pačios būsenos (LL-276): kitaip skaitytuvas toliau skaito seną
         `alt` aprašą ir piešinys jam niekada nepasislepia. */
      syncZoneLabels();
    }

    function onZoneClick(event) {
      const btn = event.target.closest("[data-zone]");
      if (!btn || answered) return;
      const zone = zoneById[btn.dataset.zone];
      if (!zone) return;

      if (hidden && zone.kind === "piesinys") {
        api.note("Piešinys paslėptas. Spausk „Rodyti piešinius“ ir pažiūrėk.");
        return;
      }

      const q = current();
      if (zone.id === q.zone) {
        answered = true;
        tally[zone.kind] += 1;
        btn.style.boxShadow = "inset 0 0 0 4px var(--ok)";
        api.readout(`Atsakymas rastas: ${zone.label}`);
        api.speak(zone.label);
        api.note(q.result || "Atsakymas yra šioje dalyje.");
        nextEl.style.display = "";
        nextEl.textContent = qi + 1 < questions.length ? "Kitas klausimas →" : "Baigti";
        renderCount();
        return;
      }

      const miss = (q.miss && q.miss[zone.id]) || "Ši plakato dalis į klausimą neatsako. Ieškok toliau.";
      /* Klaidos paaiškinimas turi pasiekti vaiką. `.sim-note` nėra gyvasis
         srautas — `aria-live` turi tik `#sim-readout`, todėl konkretus
         paaiškinimas rašomas ir ten. Klausimas lieka matomas plakato
         viršuje, tad jis nepradingsta. Po jo — ta pati strategija kiekvieną
         kartą: palygink, apie ką dalis, su tuo, ko klausia klausimas
         (LL-34: modelio tekstas ir grįžtamasis ryšys sutaria). */
      api.readout(miss);
      api.note("Ne ši dalis. Apie ką ji? O ko klausia klausimas?");
      btn.style.boxShadow = "inset 0 0 0 3px var(--sun)";
      timers.push(setTimeout(() => { btn.style.boxShadow = ""; }, 1100));
    }

    function onNext() {
      if (qi + 1 < questions.length) {
        qi += 1;
        showQuestion();
      } else {
        finish();
      }
    }

    function onToggle() {
      hidden = !hidden;
      applyHidden();
      /* `.sim-note` (`#sim-note`) nėra `aria-live` — tai jau aprašyta to paties
         modulio klaidos kelyje (`onZoneClick`). Todėl vien pastaba būsenos
         nepasakytų ekrano skaitytuvo vaikui: būsena rašoma ir į gyvąjį srautą
         `#sim-readout`, o klausimas lieka matomas virš plakato. */
      const stateText = hidden
        ? "Piešiniai paslėpti. Pabandyk atsakyti toliau — ar visada pavyksta?"
        : "Piešiniai vėl matomi. Ar atsakymas atsirado?";
      api.readout(stateText);
      api.note(stateText);
    }

    function paint() {
      /* `#sim-stage` yra grid su `place-items:center`, todėl vaikas išsitempia
         iki savo min-content, o `min-width:auto` neleidžia jam susitraukti
         (200 % tekste @360 px: blokas 313 px tarp 241 px dėžės → 13 px
         horizontalios slinkties). Todėl `min-width:0` ir lubos nuo tėvo,
         o ne tik `44rem`: 16 px šaknyje matmenys nekinta (298,4 → 298,4). */
      stage.innerHTML = `
        <div style="width:100%;min-width:0;max-width:min(44rem, 100%)">
          <p id="pi-question" style="margin:0 0 .5rem;text-align:center;font-family:var(--font-head);font-weight:900;font-size:clamp(1.02rem,4vw,1.25rem);line-height:1.3"></p>
          <div style="border:3px solid var(--line);border-radius:var(--r-m);background:#fffdf6;padding:.55rem .55rem .7rem">
            <p style="margin:0 0 .5rem;text-align:center;font-family:var(--font-head);font-weight:900;letter-spacing:.04em;font-size:clamp(.9rem,3.4vw,1rem);text-transform:uppercase;color:var(--ink-soft)">${posterTitle}</p>
            <div id="pi-zones" style="display:grid;gap:.5rem;grid-template-columns:repeat(auto-fit,minmax(min(100%, 14rem), 1fr))"></div>
          </div>
          <p id="pi-count" style="margin:.55rem 0 0;text-align:center;font-size:clamp(.95rem,3.5vw,1.05rem);color:var(--ink-soft)"></p>
        </div>`;
      controls.innerHTML = `
        <button class="btn secondary" id="pi-toggle" aria-pressed="false">Slėpti piešinius</button>
        <button class="btn" id="pi-next" style="display:none">Kitas klausimas →</button>`;

      zonesEl = stage.querySelector("#pi-zones");
      questionEl = stage.querySelector("#pi-question");
      countEl = stage.querySelector("#pi-count");
      toggleEl = controls.querySelector("#pi-toggle");
      nextEl = controls.querySelector("#pi-next");

      zonesEl.innerHTML = zones.map(zoneMarkup).join("");
      zonesEl.addEventListener("click", onZoneClick);
      nextEl.addEventListener("click", onNext);
      toggleEl.addEventListener("click", onToggle);

      applyHidden();
      showQuestion();
    }

    function finish() {
      stage.innerHTML = `
        <div style="text-align:center;padding:.4rem;min-width:0;max-width:min(34rem, 100%)">
          <p style="margin:0;font-family:var(--font-head);font-weight:900;font-size:clamp(1.1rem,4.2vw,1.35rem)">Atsakymus radai abiejose dalyse.</p>
          <p style="margin:.4rem 0 0">Užraše: ${tally.uzrasas} ${plural(tally.uzrasas, "atsakymą", "atsakymus", "atsakymų")}.</p>
          <p style="margin:.15rem 0 0">Piešinyje: ${tally.piesinys} ${plural(tally.piesinys, "atsakymą", "atsakymus", "atsakymų")}.</p>
          <p class="sim-note" style="margin-top:.6rem">Plakate informacija būna ir užrašyta, ir nupiešta. Atsakymo ieškok abiejose vietose.</p>
        </div>`;
      controls.innerHTML = `<button class="btn" id="pi-again">Bandyti dar kartą</button>`;
      controls.querySelector("#pi-again").addEventListener("click", () => {
        qi = 0;
        tally.uzrasas = 0;
        tally.piesinys = 0;
        hidden = false;
        paint();
      });
      api.readout("Atsakymus radai ir užrašuose, ir piešiniuose.");
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    paint();
    return () => timers.forEach(clearTimeout);
  },
};

/* ------------------------------------------------------------------ */
/* 6. Garso trukmė: vieną garsą gali tempti, kitas nutrūksta           */
/* ------------------------------------------------------------------ */
/* Modelis: vienintelis keičiamas dalykas — GARSAS, o ne laikymo
   trukmė. Vaikas gali spausti ilgiau, bet trumpo garso juosta sustoja
   po pirmo langelio: būtent tai ir yra modelio teiginys, kurio
   nepaneigia jokia iliustracija (gairės P2).
   Juostos ilgis išvedamas iš `sounds[].stretch` (8 arba 1), o ne iš
   atskiro `cells` lauko: ekrane esantis teiginys turi būti
   perskaičiuojamas iš tų pačių duomenų, kuriuos mato vaikas (LL-21).
   Pavieniai garsai sąmoningai NETARIAMI: sintezatorius „s“ perskaitytų
   kaip raidės vardą „es“ — būtent tą klaidą, kurią modelis griauna.
   Garsą taria vaikas, o juosta matuoja jo paspaudimą; tai pasakyta
   `api.note`, kad modelio riba nebūtų nutylėta.
   Spėjimas (LL-15) yra vienas, prieš pirmą bandymą, ir lieka ekrane
   kaip įrašas „Tu spėjai… Įvyko…“, niekada nevadinamas klaida. */

const GJ_CELLS = 8;
const GJ_TICK = 200;

const garsoJuosta = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const raw = Array.isArray(config.sounds) ? config.sounds : [];
    const sounds = raw.map((s) => ({ sound: String((s && s.sound) ?? "").trim(), stretch: Boolean(s && s.stretch === true) }));
    const invalid = raw.length < 4 || raw.some((s) => !s || typeof s.sound !== "string" || !s.sound.trim() || typeof s.stretch !== "boolean");
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const REQUIRED = ["start", "ask", "hold", "full", "stop", "sort"];
    const missing = REQUIRED.filter((k) => !String(S[k] ?? "").trim());

    if (invalid || missing.length) {
      console.error("[garso-juosta] reikia bent 4 garsų su „sound“ ir „stretch“ bei tekstų:", REQUIRED.join(", "), config);
      stage.innerHTML = `<p class="error-box">Garsų duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Garsų duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const spoken = new Set();
    let fillTimer = null;
    let holding = false;
    let picked = -1;              // kuri plytelė pasirinkta
    let guess = "";               // vaiko spėjimas, ne modelio išvada
    let guessDone = false;
    const tried = new Map();      // plytelė → kiek langelių prisipildė
    let sortOn = false;           // ar jau galima dėlioti į dvi eiles
    const placement = new Map();  // plytelė → "long" | "short"
    const marked = new Set();     // po „Palygink“ ne savo eilėje
    let reported = false;

    function say(key) {
      const text = String(S[key] ?? "").trim();
      if (!text || spoken.has(key)) return;
      spoken.add(key);
      api.speak(text, { rate: .85 });
    }

    stage.innerHTML = `
      <div style="width:100%;min-width:0;max-width:min(32rem, 100%);margin:0 auto">
        <div id="gj-tiles" role="group" aria-label="Garsų plytelės"
          style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem;min-height:4rem"></div>
        <div id="gj-guesswrap" style="margin-top:.7rem;padding:.55rem .7rem;border:2px dashed var(--line);border-radius:var(--r-s);background:var(--paper)">
          <p style="margin:0;font-size:clamp(.98rem,3.6vw,1.1rem);font-weight:800">Ar juosta prisipildys iki galo?</p>
          <div id="gj-guess" style="display:flex;gap:.5rem;margin-top:.4rem;flex-wrap:wrap">
            <button class="btn secondary" type="button" data-guess="taip" aria-pressed="false" style="min-height:48px;min-width:5rem">Taip</button>
            <button class="btn secondary" type="button" data-guess="ne" aria-pressed="false" style="min-height:48px;min-width:5rem">Ne</button>
          </div>
          <p id="gj-trace" role="status" style="margin:.35rem 0 0;font-size:clamp(.94rem,3.4vw,1.05rem);min-height:1.3rem"></p>
        </div>
        <div style="margin-top:.85rem">
          <div id="gj-bar" aria-hidden="true"
            style="display:grid;grid-template-columns:repeat(${GJ_CELLS},minmax(0,1fr));gap:2px;height:40px"></div>
          <p id="gj-under" style="margin:.3rem 0 0;font-size:var(--fs-s);color:var(--ink-soft);min-height:1.2rem"></p>
        </div>
        <div id="gj-compare" hidden style="margin-top:.9rem"></div>
        <div id="gj-sort" hidden style="margin-top:.9rem"></div>
      </div>`;
    controls.innerHTML = `
      <button class="btn" id="gj-hold" type="button" style="min-height:56px">Tark ir laikyk</button>
      <button class="btn secondary" id="gj-reset" type="button" style="min-height:48px">Iš naujo</button>`;

    const barEl = stage.querySelector("#gj-bar");
    const underEl = stage.querySelector("#gj-under");
    const traceEl = stage.querySelector("#gj-trace");
    const tilesEl = stage.querySelector("#gj-tiles");
    const sortEl = stage.querySelector("#gj-sort");
    const compareEl = stage.querySelector("#gj-compare");
    const holdBtn = controls.querySelector("#gj-hold");
    const cells = [];
    for (let k = 0; k < GJ_CELLS; k += 1) {
      const c = document.createElement("span");
      c.style.cssText = "display:block;border-radius:4px;background:var(--line)" + (reduced ? "" : ";transition:background 120ms linear");
      barEl.appendChild(c);
      cells.push(c);
    }

    function fill(n) {
      cells.forEach((c, i) => { c.style.background = i < n ? "var(--accent)" : "var(--line)"; });
    }

    function miniMarkup(i) {
      const n = tried.get(i) || 0;
      const inner = Array.from({ length: GJ_CELLS }, (_, k) =>
        `<span style="display:block;border-radius:1px;background:${k < n ? "var(--accent)" : "var(--line)"}"></span>`).join("");
      return `<span data-mini="${i}" aria-hidden="true"
        style="display:grid;grid-template-columns:repeat(${GJ_CELLS},minmax(0,1fr));gap:1px;width:3.2rem;max-width:100%;height:.45rem;margin-top:.2rem">${inner}</span>`;
    }

    function paintMini(i, n) {
      const host = stage.querySelector(`[data-mini="${i}"]`);
      if (!host) return;
      [...host.children].forEach((c, k) => { c.style.background = k < n ? "var(--accent)" : "var(--line)"; });
    }

    /* Plytelė: raidė ir vaiko paties išmatuota juosta. Nematavus juosta
       tuščia — tai ne užuomina, o sąžiningas „dar nežinau“. */
    function tileMarkup(i, where) {
      const s = sounds[i];
      const inner = where === "box"
        ? `<button class="btn secondary" type="button" data-out="${i}" aria-pressed="false"
             aria-label="Plytelė ${esc(s.sound)}, grąžinti į sąrašą"
             style="min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.05rem;padding:.3rem .45rem">
             <span style="font-family:var(--font-head);font-weight:900;font-size:clamp(1.1rem,4.4vw,1.4rem);line-height:1">${esc(s.sound)}</span>
             ${miniMarkup(i)}
             ${marked.has(i) ? `<span style="font-size:.6rem;line-height:1.1;color:var(--ink-soft)">ne čia</span>` : ""}
           </button>`
        : `<button class="btn secondary" type="button" data-tile="${i}" aria-pressed="false"
             aria-label="Garsas ${esc(s.sound)}"
             style="min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1rem;padding:.3rem">
             <span style="font-family:var(--font-head);font-weight:900;font-size:clamp(1.15rem,4.6vw,1.5rem);line-height:1">${esc(s.sound)}</span>
             ${miniMarkup(i)}
           </button>`;
      return inner;
    }

    function applyPick() {
      stage.querySelectorAll("[data-tile], [data-out]").forEach((b) => {
        const i = Number(b.dataset.tile ?? b.dataset.out);
        const on = i === picked;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.style.borderColor = on ? "var(--accent)" : "";
      });
    }

    function renderTiles() {
      const ids = sounds.map((_, i) => i).filter((i) => !placement.has(i));
      tilesEl.innerHTML = ids.map((i) => tileMarkup(i, "row")).join("");
      tilesEl.querySelectorAll("[data-tile]").forEach((b) => {
        b.addEventListener("click", () => pick(Number(b.dataset.tile)));
      });
      applyPick();
    }

    function renderBoxes() {
      if (!sortOn) return;
      [["long", "#gj-long"], ["short", "#gj-short"]].forEach(([grp, sel]) => {
        const host = stage.querySelector(sel);
        if (!host) return;
        const ids = sounds.map((_, i) => i).filter((i) => placement.get(i) === grp);
        host.innerHTML = ids.length
          ? ids.map((i) => tileMarkup(i, "box")).join("")
          : `<span style="font-size:var(--fs-s);color:var(--ink-soft)">tuščia</span>`;
        host.querySelectorAll("[data-out]").forEach((b) => {
          b.addEventListener("click", () => removeChip(Number(b.dataset.out)));
        });
      });
      applyPick();
    }

    function clearVerdict() {
      const v = stage.querySelector("#gj-verdict");
      if (v) v.textContent = "";
    }

    function pick(i) {
      picked = i;
      applyPick();
      if (!sortOn) holdBtn.focus({ preventScroll: true });
      api.readout(sortOn ? `Plytelė ${sounds[i].sound}. Spausk eilę.` : `Garsas ${sounds[i].sound}. Laikyk mygtuką.`);
      api.note(sortOn
        ? "Pasirinkta plytelė. Spausk eilę, į kurią ją dedi."
        : "Laikyk „Tark ir laikyk“ ir tark garsą balsu. Juosta matuoja tavo paspaudimą.");
      if (!guessDone) say("ask");
    }

    function removeChip(i) {
      placement.delete(i);
      marked.clear();
      clearVerdict();
      renderTiles();
      renderBoxes();
      const back = tilesEl.querySelector(`[data-tile="${i}"]`);
      if (back) back.focus({ preventScroll: true });
      api.readout(`Plytelė ${sounds[i].sound} grįžo į sąrašą.`);
    }

    function plural(n) {
      if (n === 1) return "Viena plytelė";
      if (n % 10 >= 2 && n % 10 <= 9 && !(n % 100 >= 11 && n % 100 <= 19)) return `${n} plytelės`;
      return `${n} plytelių`;
    }

    function settleGuess(wasLong) {
      if (guessDone) return;
      guessDone = true;
      const row = stage.querySelector("#gj-guess");
      if (row) row.remove();
      traceEl.textContent = guess
        ? `Tu spėjai: ${guess}. Įvyko: ${wasLong ? "juosta pilna" : "juosta sustojo"}.`
        : `Nespėjai. Įvyko: ${wasLong ? "juosta pilna" : "juosta sustojo"}.`;
    }

    function startTrial() {
      if (holding) return;
      if (picked < 0) {
        api.readout("Pasirink garsą.");
        api.note("Pirmiausia pasirink plytelę, tada laikyk mygtuką.");
        return;
      }
      /* Spėjimas yra metodo žingsnis („prieš pirmą bandymą“), ne dekoracija:
         be jo P2 seka (veiksmas → paaiškinimas) virsta bandymu be klausimo.
         Todėl pirmas laikymas neįvyksta tyliai — jis pasako, ko trūksta, ir
         nukreipia fokusą į spėjimo mygtuką (LL-04: ne užraktas, o paaiškinimas). */
      if (!guessDone && !guess) {
        const wrap = stage.querySelector("#gj-guesswrap");
        const yes = stage.querySelector('[data-guess="taip"]');
        api.readout("Pirmiausia spėk: ar juosta prisipildys iki galo?");
        api.note("Spėk „Taip“ arba „Ne“, tada laikyk mygtuką. Spėjimas nėra atsakymas — jį palyginsi su tuo, kas įvyks.");
        if (wrap) {
          wrap.style.borderColor = "var(--accent)";
          setTimeout(() => { wrap.style.borderColor = ""; }, 1400);
        }
        if (yes) yes.focus({ preventScroll: true });
        return;
      }
      holding = true;
      fill(0);
      underEl.textContent = "";
      api.readout("Laikai. Garsas teka.");
      say("hold");
      const target = sounds[picked].stretch ? GJ_CELLS : 1;
      let n = 0;
      const finish = () => {
        holding = false;
        if (fillTimer) { clearTimeout(fillTimer); fillTimer = null; }
        tried.set(picked, n);
        paintMini(picked, n);
        const wasLong = n > 1;
        underEl.textContent = wasLong
          ? `${n} langeliai be tarpų — vienas garsas.`
          : "Vienas langelis, paskui tarpas — garsas nutrūko.";
        api.readout(wasLong ? "Juosta pilna. Garsas vienas." : "Juosta sustojo. Garsas nesitęsia.");
        api.note(wasLong
          ? "Laikei ir juosta pildėsi iki galo. Šį garsą gali tempti kiek nori."
          : "Laikei ilgiau, o juosta neilgėja. Garsas baigėsi iškart. Garsą tariai tu, o juosta matuoja tavo paspaudimą.");
        say(wasLong ? "full" : "stop");
        settleGuess(wasLong);
        const hasLong = sounds.some((s, i) => s.stretch && tried.has(i));
        const hasShort = sounds.some((s, i) => !s.stretch && tried.has(i));
        if (!sortOn && hasLong && hasShort) {
          sortOn = true;
          showCompare();
          buildSort();
          say("sort");
          api.note(wasLong
            ? "Šį garsą gali tempti, todėl juosta pilna. Kito garso juosta liko viena — palygink abi."
            : "Laikei ilgiau, o juosta neilgėjo. Abi juostos skiriasi — palygink jas.");
        }
      };
      const step = () => {
        n += 1;
        fill(n);
        if (n >= target) { finish(); return; }
        fillTimer = setTimeout(step, GJ_TICK);
      };
      if (reduced) { n = target; fill(n); finish(); return; }
      step();
    }

    function compareRow(i, label) {
      if (i === undefined) return "";
      const n = tried.get(i) || 0;
      const inner = Array.from({ length: GJ_CELLS }, (_, k) =>
        `<span style="display:block;border-radius:2px;background:${k < n ? "var(--accent)" : "var(--line)"}"></span>`).join("");
      return `
        <div style="margin-top:.4rem">
          <p style="margin:0 0 .2rem;font-size:clamp(.94rem,3.4vw,1.04rem);font-weight:800">${label}: „${esc(sounds[i].sound)}“</p>
          <div aria-hidden="true" style="display:grid;grid-template-columns:repeat(${GJ_CELLS},minmax(0,1fr));gap:2px;height:18px">${inner}</div>
        </div>`;
    }

    function showCompare() {
      const ids = [...tried.keys()];
      const longIdx = ids.filter((i) => sounds[i].stretch).pop();
      const shortIdx = ids.filter((i) => !sounds[i].stretch).pop();
      compareEl.hidden = false;
      compareEl.innerHTML = `
        <p style="margin:0;font-size:clamp(.95rem,3.4vw,1.06rem);font-weight:800">Abi juostas matei vienu metu.</p>
        ${compareRow(longIdx, "Ilgas garsas")}
        ${compareRow(shortIdx, "Trumpas garsas")}
        <p style="margin:.4rem 0 0;font-size:var(--fs-s);color:var(--ink-soft)">Abi laikei vienodai. Juostos skiriasi.</p>`;
    }

    function buildSort() {
      sortEl.hidden = false;
      sortEl.innerHTML = `
        <p style="margin:0 0 .2rem;font-family:var(--font-head);font-weight:900;font-size:clamp(1rem,3.6vw,1.15rem)">Padėk plyteles į dvi eiles.</p>
        <p style="margin:0 0 .5rem;font-size:clamp(.94rem,3.4vw,1.04rem);color:var(--ink-soft)">Pasirink plytelę, tada spausk eilę.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 8.5rem),1fr));gap:.6rem">
          <div style="min-width:0">
            <button class="btn secondary" type="button" data-box="long"
              aria-label="Dėti pasirinktą plytelę į eilę Ilgas garsas"
              style="width:100%;min-height:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1rem;min-width:0;overflow-wrap:anywhere">
              Ilgas garsas<span style="font-size:.72rem;font-weight:600;color:var(--ink-soft)">dėti čia</span>
            </button>
            <div id="gj-long" role="group" aria-label="Eilė Ilgas garsas"
              style="display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.4rem;min-height:2rem"></div>
          </div>
          <div style="min-width:0">
            <button class="btn secondary" type="button" data-box="short"
              aria-label="Dėti pasirinktą plytelę į eilę Trumpas garsas"
              style="width:100%;min-height:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1rem;min-width:0;overflow-wrap:anywhere">
              Trumpas garsas<span style="font-size:.72rem;font-weight:600;color:var(--ink-soft)">dėti čia</span>
            </button>
            <div id="gj-short" role="group" aria-label="Eilė Trumpas garsas"
              style="display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.4rem;min-height:2rem"></div>
          </div>
        </div>
        <button class="btn" type="button" id="gj-check" style="width:100%;min-height:48px;margin-top:.7rem">Palygink</button>
        <p id="gj-verdict" role="status" style="margin:.5rem 0 0;font-size:clamp(.95rem,3.4vw,1.06rem);min-height:2.4rem"></p>`;
      sortEl.querySelectorAll("[data-box]").forEach((b) => {
        b.addEventListener("click", () => place(b.dataset.box));
      });
      sortEl.querySelector("#gj-check").addEventListener("click", compare);
      renderBoxes();
    }

    function place(grp) {
      if (picked < 0) {
        api.readout("Pirmiausia pasirink plytelę.");
        api.note("Pasirink plytelę iš viršaus, tada spausk eilę.");
        return;
      }
      placement.set(picked, grp);
      marked.clear();
      clearVerdict();
      renderTiles();
      renderBoxes();
      api.readout(`Plytelė ${sounds[picked].sound} — eilėje „${grp === "long" ? "Ilgas garsas" : "Trumpas garsas"}“.`);
      api.note("Jei persigalvojai, spausk plytelę eilėje — ji grįš į sąrašą.");
    }

    function compare() {
      const unplaced = sounds.map((_, i) => i).filter((i) => !placement.has(i));
      const verdict = stage.querySelector("#gj-verdict");
      if (unplaced.length) {
        api.readout(`Sąraše dar liko ${unplaced.length}.`);
        if (verdict) verdict.textContent = `Dar ne visos plytelės eilėse: liko ${unplaced.length}.`;
        api.note("Padėk visas plyteles, tada spausk „Palygink“.");
        return;
      }
      const wrong = sounds.map((_, i) => i).filter((i) => placement.get(i) !== (sounds[i].stretch ? "long" : "short"));
      marked.clear();
      wrong.forEach((i) => marked.add(i));
      renderBoxes();
      if (wrong.length) {
        api.readout(`${plural(wrong.length)} ne savo eilėje.`);
        if (verdict) verdict.textContent = `Ne savo eilėje: ${wrong.map((i) => `„${sounds[i].sound}“`).join(", ")}. Pažiūrėk į jų juostas.`;
        api.note("Plytelė su ilga juosta eina į „Ilgas garsas“, su vienu langeliu — į „Trumpas garsas“.");
        return;
      }
      api.readout("Tinka. Visos plytelės savo eilėse.");
      if (verdict) verdict.textContent = "Tinka: visos plytelės savo eilėse.";
      api.note("Vieni garsai tęsiasi, kiti nutrūksta iškart. Tai priklauso nuo garso, o ne nuo raidės formos.");
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
    }

    stage.querySelectorAll("[data-guess]").forEach((b) => {
      b.addEventListener("click", () => {
        if (picked < 0) {
          api.readout("Pasirink garsą.");
          api.note("Pirmiausia pasirink plytelę, tada spėk.");
          return;
        }
        if (guessDone) return;
        guess = b.dataset.guess === "taip" ? "taip, bus pilna" : "ne, sustos";
        stage.querySelectorAll("[data-guess]").forEach((x) => {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        api.readout(`Spėjai: ${guess}. Dabar laikyk mygtuką.`);
        api.note("Spėjimas nėra atsakymas — palyginsi jį su tuo, kas įvyks.");
        /* Po spėjimo fokusas grįžta į veiksmą: klaviatūra neturi ieškoti
           mygtuko iš naujo, o žingsnių seka lieka „spėk → laikyk“. */
        holdBtn.focus({ preventScroll: true });
      });
    });

    holdBtn.addEventListener("click", startTrial);
    controls.querySelector("#gj-reset").addEventListener("click", () => {
      placement.clear();
      marked.clear();
      clearVerdict();
      renderTiles();
      renderBoxes();
      const first = tilesEl.querySelector("[data-tile]");
      if (first) first.focus({ preventScroll: true });
      api.readout("Pradedam iš naujo. Juostos išlieka.");
      api.note("Tavo juostos liko, o eilės tuščios. Bandyk dar kartą.");
    });

    fill(0);
    renderTiles();
    api.readout("Pasirink garsą.");
    api.note("Pirmiausia pasirink plytelę. Tada laikyk „Tark ir laikyk“ ir tark garsą balsu.");
    say("start");

    return () => {
      if (fillTimer) { clearTimeout(fillTimer); fillTimer = null; }
    };
  },
};

/* ------------------------------------------------------------------ */
/* 7. Oro kelias: kliūtis ar laisvas kelias                            */
/* ------------------------------------------------------------------ */
/* Modelis turi VIENĄ kintamąjį (garso kliūtį burnoje) ir du
   NEPRIKLAOMUS požymius, iš kurių visas darbas ir kyla:
     `obstacle` — ar orui kelyje kas nors užstoja (lūpos, dantys, liežuvis);
     `long`     — ar garsą galima tempti;
     `air`      — kas orui nutinka po kliūties: `free` (nieko nebuvo),
                  `around` (kliūtis yra, bet oras eina toliau — m pro nosį,
                  s pro plyšį), `blocked` (oras sustoja — k, t).
   Būtent todėl „m“ ir „s“ gali būti ilgi IR turėti kliūtį. Tai
   prieštaraujantis pavyzdys, be kurio modelis neįrodytų nieko (LL-28), o
   klaidinga nuostata „ką galiu tempti, tas balsis“ liktų nepaliesta.
   Būsenų yra TRYS, ne dvi (LL-238): tekstas „Oras sustojo“ negali būti
   tariamas garsui, kuris tęsiasi — kitaip vaikas apie tą patį „mmm“ girdi
   du prieštaraujančius teiginius ir modelis įtvirtina netiesą „kliūtis
   visada sustabdo orą“. Todėl `underEl`, `api.readout`, klaidų sąrašas ir
   `api.speak` ima būseną iš `air`, o ne iš dvejetainės `obstacle === "none"`.
   Krūvos lieka dvi: kliūtis yra arba ne — tai skirstymo požymis, o `air`
   pasako, kas po kliūties nutinka orui.
   Ekrane kliūtis yra pertvara tarp oro langelių: laisvas kelias užpildo
   visus šešis, oras, einantis toliau, — penkis, o sustojęs — tris.
   Prieš bandymą pertvara rodo „?“, o ne savo padėtį — kitaip vaikas
   perskaitytų atsakymą prieš spėjimą (LL-15). Po bandymo ji arba išnyksta
   (kelias laisvas), arba pastorėja (oras sustojo), arba virsta brūkšniuota
   juosta (oras eina toliau kitu keliu); tekstas po ja pasako, kuri kūno
   dalis užstoja kelią ir kur oras išeina, todėl forma nėra vienintelis
   informacijos nešėjas.
   Pavieniai garsai sąmoningai NETARIAMI: sintezatorius „s“ perskaitytų
   kaip raidės vardą „es“ ir sukurtų būtent tą painiavą, kurią modelis
   griauna. Tariami tik sakiniai iš `sim.config.sentences`, o garsą taria
   pats vaikas — delnu prie lūpų arba prieš veidrodį.
   Spėjimas yra vienas vienam garsui, prieš bandymą, ir lieka ekrane kaip
   įrašas „Tu spėjai… Įvyko…“, niekada nevadinamas klaida (P3).
   Pažanga žymima tik tada, kai visos plytelės savo krūvose (§4, LL-29):
   viena teisingai padėta plytelė dar nėra įveiktas modelis. */

const OK_SLOTS = 6;
const OK_TICK = 170;

const oroKelias = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    const raw = Array.isArray(config.sounds) ? config.sounds : [];
    const parts = config.parts && typeof config.parts === "object" ? config.parts : {};
    const piles = config.piles && typeof config.piles === "object" ? config.piles : {};
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const PART_KEYS = ["lips", "teeth", "tongue"];
    const OBSTACLES = new Set(["none"].concat(PART_KEYS));
    /* Trys oro būsenos (LL-238). `air` yra atskiras laukas, o ne išvedamas
       iš `long`: ilgis pasako, ar garsą galima tempti, o `air` — kas nutinka
       orui. Abu sutampa (m, s — ilgi ir oras eina toliau), bet juos sutapatinti
       reikštų, kad modelis nebegalėtų turėti ilgo garso su kliūtimi. */
    const AIR = new Set(["free", "around", "blocked"]);
    const REQUIRED = ["start", "pick", "test", "free", "around", "blocked", "place", "wrong", "done"];

    const sounds = raw.map((s) => ({
      sound: String((s && s.sound) ?? "").trim(),
      obstacle: String((s && s.obstacle) ?? "").trim(),
      long: Boolean(s && s.long === true),
      air: String((s && s.air) ?? "").trim(),
      via: String((s && s.via) ?? "").trim(),
    }));

    let invalid = raw.length < 4;
    raw.forEach((s) => {
      if (!s || typeof s.sound !== "string" || !s.sound.trim()) invalid = true;
      if (!s || typeof s.obstacle !== "string" || !OBSTACLES.has(s.obstacle)) invalid = true;
      if (!s || typeof s.long !== "boolean") invalid = true;
      if (!s || typeof s.air !== "string" || !AIR.has(s.air)) invalid = true;
    });
    const missing = REQUIRED.filter((k) => !String(S[k] ?? "").trim());
    if (!String(piles.free ?? "").trim()) missing.push("piles.free");
    if (!String(piles.blocked ?? "").trim()) missing.push("piles.blocked");
    PART_KEYS.forEach((k) => { if (!String(parts[k] ?? "").trim()) missing.push(`parts.${k}`); });

    if (invalid || missing.length) {
      console.error("[oro-kelias] reikia bent 4 garsų su „sound“, „obstacle“, „long“ ir tekstų:", REQUIRED.join(", "), missing, config);
      stage.innerHTML = `<p class="error-box">Garsų duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Garsų duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const spoken = new Set();
    const tested = new Map();      // plytelė → ar kelias buvo laisvas
    const guessed = new Map();     // plytelė → vaiko spėjimas „free“ | „blocked“
    const placement = new Map();   // plytelė → „free“ | „blocked“
    const marked = new Set();      // po „Palygink“ ne savo krūvoje
    let picked = -1;
    let timer = null;
    let testing = false;
    let reported = false;

    function say(key) {
      const text = String(S[key] ?? "").trim();
      if (!text || spoken.has(key)) return;
      spoken.add(key);
      api.speak(text, { rate: .85 });
    }

    stage.innerHTML = `
      <div style="width:100%;min-width:0;max-width:min(34rem, 100%);margin:0 auto">
        <p style="margin:0 0 .5rem;font-family:var(--font-head);font-weight:900;font-size:clamp(1rem,3.8vw,1.15rem)">Pasirink plytelę, tada spausk „Tark ir pūsk“.</p>
        <div id="ok-tiles" role="group" aria-label="Garsų plytelės"
          style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 3.2rem),1fr));gap:.5rem"></div>
        <div style="margin-top:.8rem;padding:.6rem .7rem;border:2px solid var(--line);border-radius:var(--r-s);background:var(--paper)">
          <p style="margin:0;font-size:clamp(.98rem,3.6vw,1.08rem);font-weight:800">Ar šiam garsui kelyje kas nors užstoja?</p>
          <div style="display:flex;gap:.5rem;margin-top:.4rem;flex-wrap:wrap">
            <button class="btn secondary" type="button" data-guess="free" aria-pressed="false" style="min-height:48px;min-width:0;max-width:100%;overflow-wrap:anywhere">${esc(piles.free)}</button>
            <button class="btn secondary" type="button" data-guess="blocked" aria-pressed="false" style="min-height:48px;min-width:0;max-width:100%;overflow-wrap:anywhere">${esc(piles.blocked)}</button>
          </div>
          <p id="ok-trace" role="status" style="margin:.4rem 0 0;font-size:clamp(.94rem,3.4vw,1.04rem);min-height:1.4rem"></p>
          <div id="ok-path" aria-hidden="true" style="display:grid;grid-template-columns:1fr 1fr 1fr auto 1fr 1fr 1fr;gap:3px;align-items:center;height:38px;margin-top:.45rem">
            ${[0, 1, 2].map((k) => `<span data-slot="${k}" style="display:block;height:14px;border-radius:999px;background:var(--line)"></span>`).join("")}
            <span id="ok-gate"></span>
            ${[3, 4, 5].map((k) => `<span data-slot="${k}" style="display:block;height:14px;border-radius:999px;background:var(--line)"></span>`).join("")}
          </div>
          <p id="ok-under" style="margin:.3rem 0 0;font-size:var(--fs-s);color:var(--ink-soft);min-height:1.5rem"></p>
        </div>
        <div style="margin-top:.8rem">
          <p style="margin:0 0 .35rem;font-size:clamp(.95rem,3.4vw,1.05rem)">Pasirink plytelę, tada spausk krūvą.</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 8.5rem),1fr));gap:.6rem">
            <div>
              <button class="btn secondary" type="button" data-box="free"
                aria-label="Dėti pasirinktą plytelę į krūvą ${esc(piles.free)}"
                style="width:100%;min-height:64px">${esc(piles.free)}</button>
              <div id="ok-free" role="group" aria-label="Krūva ${esc(piles.free)}"
                style="display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.4rem;min-height:2rem"></div>
            </div>
            <div>
              <button class="btn secondary" type="button" data-box="blocked"
                aria-label="Dėti pasirinktą plytelę į krūvą ${esc(piles.blocked)}"
                style="width:100%;min-height:64px">${esc(piles.blocked)}</button>
              <div id="ok-blocked" role="group" aria-label="Krūva ${esc(piles.blocked)}"
                style="display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.4rem;min-height:2rem"></div>
            </div>
          </div>
          <button class="btn" type="button" id="ok-check" style="width:100%;min-height:48px;margin-top:.7rem">Palygink</button>
          <p id="ok-verdict" role="status" style="margin:.5rem 0 0;font-size:clamp(.95rem,3.4vw,1.06rem);min-height:2.6rem"></p>
        </div>
      </div>`;
    controls.innerHTML = `
      <button class="btn" id="ok-blow" type="button" style="min-height:56px">Tark ir pūsk</button>
      <button class="btn secondary" id="ok-reset" type="button" style="min-height:48px">Iš naujo</button>`;

    const tilesEl = stage.querySelector("#ok-tiles");
    const freeEl = stage.querySelector("#ok-free");
    const blockedEl = stage.querySelector("#ok-blocked");
    const gateEl = stage.querySelector("#ok-gate");
    const underEl = stage.querySelector("#ok-under");
    const traceEl = stage.querySelector("#ok-trace");
    const verdictEl = stage.querySelector("#ok-verdict");
    const slots = [...stage.querySelectorAll("[data-slot]")].sort((a, b) => Number(a.dataset.slot) - Number(b.dataset.slot));
    const blowBtn = controls.querySelector("#ok-blow");

    function fill(n) {
      slots.forEach((c, i) => { c.style.background = i < n ? "var(--accent)" : "var(--line)"; });
    }

    /* Keturios pertvaros būsenos: „unknown“ — dar nebandyta (klausimas),
       „free“ — kelias atviras (pertvara išnyksta), „around“ — kliūtis yra,
       bet oras eina toliau (pertvara virsta brūkšniuota juosta),
       „blocked“ — oras sustoja (pertvara pastorėja). Spalva niekada nėra
       vienintelė žinia: po ja esantis tekstas pasako tą patį žodžiais
       (standartas §4.4), o oro langelių skaičius trečią būseną skiria ir
       forma. */
    function setGate(state) {
      gateEl.textContent = state === "unknown" ? "?" : "";
      gateEl.style.display = "block";
      gateEl.style.boxSizing = "border-box";
      gateEl.style.margin = "0 .15rem";
      gateEl.style.borderRadius = "4px";
      if (state === "blocked") {
        gateEl.style.width = ".5rem";
        gateEl.style.height = "30px";
        gateEl.style.border = "0";
        gateEl.style.background = "var(--ink-soft)";
      } else if (state === "around") {
        gateEl.style.width = ".5rem";
        gateEl.style.height = "30px";
        gateEl.style.border = "0";
        gateEl.style.background = "repeating-linear-gradient(to bottom, var(--ink-soft) 0 4px, transparent 4px 8px)";
      } else if (state === "free") {
        gateEl.style.width = "0";
        gateEl.style.height = "0";
        gateEl.style.border = "0";
        gateEl.style.background = "transparent";
        gateEl.style.margin = "0";
      } else {
        gateEl.style.width = "1.4rem";
        gateEl.style.height = "24px";
        gateEl.style.border = "2px dashed var(--ink-faint)";
        gateEl.style.background = "transparent";
        gateEl.style.color = "var(--ink-soft)";
        gateEl.style.fontSize = ".72rem";
        gateEl.style.textAlign = "center";
        gateEl.style.lineHeight = "20px";
      }
    }

    /* Kiek oro langelių užpildo kiekviena būsena: laisvas kelias — visus,
       oras, einantis toliau, — penkis (vienas lieka kitoje pusėje), o
       sustojęs — tris (iki pertvaros ir ne toliau). */
    const FILL = { free: OK_SLOTS, around: OK_SLOTS - 1, blocked: 3 };

    function tileMarkup(i, inBox) {
      const s = sounds[i];
      return `<button class="btn secondary" type="button" ${inBox ? `data-out="${i}"` : `data-tile="${i}"`}
        aria-label="${inBox ? `Plytelė ${esc(s.sound)}, grąžinti į sąrašą` : `Plytelė ${esc(s.sound)}`}"
        aria-pressed="${i === picked ? "true" : "false"}"
        style="${i === picked ? "border-color:var(--accent);" : ""}min-height:56px;min-width:3.2rem;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.05rem;padding:.25rem .4rem">
        <span style="font-family:var(--font-head);font-weight:900;font-size:clamp(1.15rem,4.6vw,1.5rem);line-height:1">${esc(s.sound)}</span>
        ${inBox && marked.has(i) ? `<span style="font-size:.66rem;line-height:1.1;color:var(--ink-soft)">ne čia</span>` : ""}
      </button>`;
    }

    function renderTiles() {
      const ids = sounds.map((_, i) => i).filter((i) => !placement.has(i));
      tilesEl.innerHTML = ids.map((i) => tileMarkup(i, false)).join("");
      tilesEl.querySelectorAll("[data-tile]").forEach((b) => {
        b.addEventListener("click", () => pick(Number(b.dataset.tile)));
      });
    }

    function renderBoxes() {
      [["free", freeEl], ["blocked", blockedEl]].forEach(([grp, host]) => {
        const ids = sounds.map((_, i) => i).filter((i) => placement.get(i) === grp);
        host.innerHTML = ids.length
          ? ids.map((i) => tileMarkup(i, true)).join("")
          : `<span style="font-size:var(--fs-s);color:var(--ink-soft)">tuščia</span>`;
        host.querySelectorAll("[data-out]").forEach((b) => {
          b.addEventListener("click", () => takeBack(Number(b.dataset.out)));
        });
      });
    }

    function cancelTest() {
      if (timer) { clearTimeout(timer); timer = null; }
      testing = false;
      fill(0);
      setGate("unknown");
      underEl.textContent = "";
      traceEl.textContent = "";
    }

    function pick(i) {
      if (testing) cancelTest();
      picked = i;
      const s = sounds[i];
      renderTiles();
      renderBoxes();
      api.readout(`Plytelė ${s.sound}. Tark garsą balsu.`);
      api.note(guessed.has(i)
        ? "Šį garsą jau bandei. Spausk krūvą arba iš naujo „Tark ir pūsk“."
        : "Pirmiau spėk, ar orui kelyje kas nors užstoja. Tada spausk „Tark ir pūsk“ ir tark garsą balsu.");
      if (!guessed.has(i)) say("pick");
    }

    function takeBack(i) {
      placement.delete(i);
      marked.clear();
      verdictEl.textContent = "";
      renderTiles();
      renderBoxes();
      const back = tilesEl.querySelector(`[data-tile="${i}"]`);
      if (back) back.focus({ preventScroll: true });
      api.readout(`Plytelė ${sounds[i].sound} grįžo į sąrašą.`);
    }

    function plural(n) {
      if (n === 1) return "Viena plytelė";
      if (n % 10 >= 2 && n % 10 <= 9 && !(n % 100 >= 11 && n % 100 <= 19)) return `${n} plytelės`;
      return `${n} plytelių`;
    }

    function runTest() {
      if (picked < 0) {
        api.readout("Pirmiausia pasirink plytelę.");
        api.note("Pasirink plytelę iš sąrašo, tada spausk „Tark ir pūsk“.");
        const first = tilesEl.querySelector("[data-tile]");
        if (first) first.focus({ preventScroll: true });
        return;
      }
      if (testing) return;
      const s = sounds[picked];
      const free = s.obstacle === "none";
      const air = s.air;
      const target = FILL[air];

      testing = true;
      setGate("unknown");
      fill(0);
      underEl.textContent = "";
      traceEl.textContent = "";
      api.readout(`Garsas ${s.sound}. Oras eina per burną.`);
      say("test");

      const finish = () => {
        testing = false;
        if (timer) { clearTimeout(timer); timer = null; }
        fill(target);
        setGate(air === "free" ? "free" : air === "around" ? "around" : "blocked");
        tested.set(picked, free);
        underEl.textContent = air === "free"
          ? "Oras ėjo iki galo — kelyje nieko nebuvo."
          : air === "around"
            ? `Oras ėjo toliau. Kelią užstoja ${parts[s.obstacle]}, bet oras eina ${s.via}.`
            : `Oras sustojo: kelią užstoja ${parts[s.obstacle]}.`;
        const guess = guessed.get(picked);
        traceEl.textContent = guess
          ? `Tu spėjai: „${piles[guess]}“. Įvyko: „${piles[free ? "free" : "blocked"]}“.`
          : `Nespėjai. Įvyko: „${piles[free ? "free" : "blocked"]}“.`;
        api.readout(air === "free"
          ? "Oras ėjo iki galo."
          : air === "around"
            ? `Oras ėjo toliau ${s.via}.`
            : "Oras sustojo ties kliūtimi.");
        api.note("Dabar pasirink plytelę ir spausk krūvą, į kurią ją dedi.");
        /* Tariama būsena, o ne krūva: būtent „mmm“ atveju vaikas privalo
           girdėti, kad oras ėjo toliau — kitaip balsas prieštarauja tekstui
           (LL-238). */
        say(air === "free" ? "free" : air === "around" ? "around" : "blocked");
      };

      if (reduced) { finish(); return; }
      let n = 0;
      const step = () => {
        n += 1;
        fill(n);
        if (n >= target) { finish(); return; }
        timer = setTimeout(step, OK_TICK);
      };
      timer = setTimeout(step, OK_TICK);
    }

    function place(grp) {
      if (picked < 0) {
        api.readout("Pirmiausia pasirink plytelę.");
        api.note("Pasirink plytelę iš sąrašo viršuje, tada spausk krūvą.");
        return;
      }
      placement.set(picked, grp);
      marked.clear();
      verdictEl.textContent = "";
      const idx = picked;
      const s = sounds[idx];
      picked = -1;
      renderTiles();
      renderBoxes();
      api.readout(`Plytelė ${s.sound} — krūvoje „${piles[grp]}“.`);
      api.note(tested.has(idx)
        ? "Jei persigalvojai, spausk plytelę krūvoje — ji grįš į sąrašą."
        : "Šios plytelės dar nebandei. Gali pirmiau pasirinkti ją ir spausti „Tark ir pūsk“.");
      const next = tilesEl.querySelector("[data-tile]");
      if (next) next.focus({ preventScroll: true });
      say("place");
    }

    function compare() {
      const unplaced = sounds.map((_, i) => i).filter((i) => !placement.has(i));
      if (unplaced.length) {
        verdictEl.textContent = `Dar ne visos plytelės krūvose: liko ${unplaced.length} iš ${sounds.length}.`;
        api.readout(`Dar liko ${unplaced.length}.`);
        api.note("Padėk visas plyteles, tada spausk „Palygink“.");
        return;
      }
      const wrong = sounds.map((_, i) => i).filter((i) =>
        placement.get(i) !== (sounds[i].obstacle === "none" ? "free" : "blocked"));
      marked.clear();
      wrong.forEach((i) => marked.add(i));
      renderBoxes();

      if (wrong.length) {
        const facts = wrong.map((i) => {
          const s = sounds[i];
          if (!tested.has(i)) return `„${s.sound}“ — dar neišbandei`;
          if (s.air === "free") return `„${s.sound}“ — bandyme kelias buvo laisvas`;
          if (s.air === "around") return `„${s.sound}“ — bandyme oras ėjo toliau ${s.via}`;
          return `„${s.sound}“ — bandyme oras sustojo, kelią užstoja ${parts[s.obstacle]}`;
        });
        verdictEl.textContent = `${plural(wrong.length)} ne savo krūvoje. ${facts.join("; ")}.`;
        api.readout(`${plural(wrong.length)} ne savo krūvoje.`);
        api.note("Spausk plytelę krūvoje — ji grįš į sąrašą. Perkelk tas, kurių bandymas rodė ką kita.");
        say("wrong");
        return;
      }

      /* Krūvos teisingos — dabar modelis parodo, kad ilgis ir kliūtis
         nepriklauso vienas nuo kito. Sąrašai skaičiuojami iš tų pačių
         duomenų, kuriuos matė vaikas (LL-21), o jei prieštaraujančio
         pavyzdžio nėra — sakoma tiesiai, o ne apsimetama įrodymu. */
      const longFree = sounds.filter((s) => s.obstacle === "none" && s.long).map((s) => s.sound);
      const longBlocked = sounds.filter((s) => s.obstacle !== "none" && s.long).map((s) => s.sound);
      const around = sounds.filter((s) => s.air === "around").map((s) => s.sound);
      const stops = sounds.filter((s) => s.air === "blocked").map((s) => s.sound);
      const names = (list) => list.map((x) => `„${x}“`).join(", ");
      verdictEl.textContent = "Tinka: kiekviena plytelė savo krūvoje.";
      if (longFree.length && longBlocked.length) {
        api.note(`Abiejose krūvose yra garsų, kuriuos gali tempti: „${piles.free}“ — ${names(longFree)}, „${piles.blocked}“ — ${names(longBlocked)}. Todėl ilgis nepasako, kuriai krūvai garsas priklauso.`
          + (around.length && stops.length
            ? ` O kliūtis ne visada sustabdo orą: ${names(around)} oras eina toliau, o ${names(stops)} sustoja.`
            : ""));
        api.readout("Tinka. Abiejose krūvose yra ilgų garsų.");
      } else {
        console.warn("[oro-kelias] modelyje nėra prieštaraujančio pavyzdžio: ilgų garsų yra tik vienoje krūvoje", { longFree, longBlocked });
        api.note("Tinka: kiekviena plytelė savo krūvoje. Šioje užduotyje ilgi garsai yra tik vienoje krūvoje, todėl ilgis čia dar nieko neįrodo.");
        api.readout("Tinka. Visos plytelės savo krūvose.");
      }
      /* Trečios būsenos prieštaravimas: jei kliūtis visada sustabdytų orą,
         modelis mokytų netiesą. Sakome, kad tokio pavyzdžio nėra, o ne
         apsimetame, kad jis įrodytas (LL-37). */
      if (!around.length) {
        console.warn("[oro-kelias] modelyje nėra „oras eina toliau“ pavyzdžio: visi kliūties garsai sustabdo orą", { sounds });
      }
      if (!reported) {
        reported = true;
        api.progress({ correct: true });
      }
      say("done");
    }

    stage.querySelectorAll("[data-guess]").forEach((b) => {
      b.addEventListener("click", () => {
        if (picked < 0) {
          api.readout("Pirma pasirink plytelę.");
          api.note("Pasirink plytelę iš sąrašo, tada spėk.");
          const first = tilesEl.querySelector("[data-tile]");
          if (first) first.focus({ preventScroll: true });
          return;
        }
        if (tested.has(picked)) {
          api.readout("Šis garsas jau išbandytas.");
          api.note("Šio garso spėjimas jau palygintas su bandymu. Pasirink kitą plytelę.");
          return;
        }
        const value = b.dataset.guess;
        guessed.set(picked, value);
        stage.querySelectorAll("[data-guess]").forEach((x) => {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        api.readout(`Spėjai: „${piles[value]}“.`);
        api.note("Spėjimas nėra atsakymas — palyginsi jį su tuo, ką parodys bandymas.");
        blowBtn.focus({ preventScroll: true });
      });
    });

    stage.querySelectorAll("[data-box]").forEach((b) => {
      b.addEventListener("click", () => place(b.dataset.box));
    });
    stage.querySelector("#ok-check").addEventListener("click", compare);
    blowBtn.addEventListener("click", runTest);
    controls.querySelector("#ok-reset").addEventListener("click", () => {
      placement.clear();
      marked.clear();
      verdictEl.textContent = "";
      renderTiles();
      renderBoxes();
      const first = tilesEl.querySelector("[data-tile]");
      if (first) first.focus({ preventScroll: true });
      api.readout("Pradedam iš naujo. Bandymai išlieka.");
      api.note("Tavo bandymai liko, o krūvos tuščios. Dėk plyteles iš naujo.");
    });

    fill(0);
    setGate("unknown");
    renderTiles();
    renderBoxes();
    api.readout("Pasirink garsą.");
    api.note("Pasirink plytelę, spėk, tada spausk „Tark ir pūsk“ ir tark garsą balsu.");
    say("start");

    return () => {
      if (timer) { clearTimeout(timer); timer = null; }
    };
  },
};

/* ------------------------------------------------------------------ */
/* 8. Garsinė sandara: du balsiai, vienas skiemuo                      */
/* ------------------------------------------------------------------ */
/* Modelis: vienintelis keičiamas dalykas — KUR vaikas stato pauzę, o
   rezultatas lyginamas su žodžio sandara, kuri imama iš
   `config.words[].syllables`. Skirtukas tarp raidžių yra vaiko
   sprendimas; dalių skaičius ekrane išvedamas iš tų pačių duomenų,
   kuriuos mato vaikas (LL-21), o ne įrašytas tekstu.
   Nuostata, kurią modelis griauna: „du balsiai greta — du skiemenys“.
   Sąmoningai NĖRA teiginio „du balsiai — vienas balsas“: bendrinėje
   lietuvių kalboje ai, au, ei, ui yra DU garsai tame pačiame skiemenyje
   (VLE „dvibalsiai“), o vienu balsu tariami tik ie ir uo. Todėl visi
   tekstai sako „skiemuo“, ne „balsas“ — kitaip vaikas, girdintis a ir u
   atskirai, išgirstų netiesą būtent tada, kai spaudžia teisingą ribą
   (#99164, LL-318).
   Todėl sąraše yra penki žodžiai, kuriuose balsių pora telpa viename
   skiemenyje (sau-lė, lai-kas, duo-na, zui-kis, pie-nas), IR vienas
   prieštaraujantis žodis (pa-ė-mė), kuriame greta esantys balsiai
   priklauso skirtingiems skiemenims (LL-28: be priešpavyzdžio modelis
   teigtų netiesą „pora visada sulimpa“).
   Pavieniai garsai NETARIAMI: sintezatorius „s“ perskaitytų kaip raidės
   vardą „es“. Tariami tik sakiniai iš `sim.config.sentences`, o žodį ir
   jo dalis vaikas taria pats.
   Pažanga žymima tik peržiūrėjus VISUS žodžius, o ne teisingai
   sudėjus pirmą (§4, LL-17). */

const DT_VOWELS = new Set("aąeęėiįyouųū".split(""));

/* SkieMENŲ formos — tos pačios, kaip `skiemenu-jungimas` modulyje: vaikas
   tame pačiame sraute neturi išgirsti dviejų pavadinimų tam pačiam dalykui
   (LL-34 šeima). */
const DT_KIEKIS = ["", "vienas skiemuo", "du skiemenys", "trys skiemenys", "keturi skiemenys", "penki skiemenys"];
const DtPlural = (n) => DT_KIEKIS[n] || `${n} skiemenų`;

const dvibalsiuTakas = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const raw = Array.isArray(config.words) ? config.words : [];
    const words = raw
      .filter((it) => it && typeof it.word === "string" && Array.isArray(it.syllables) && it.syllables.length >= 2)
      .map((it) => {
        const letters = Array.from(it.word);
        const syl = it.syllables.map(String);
        /* SkieMENŲ RIBOS išvedamos iš dalių ilgio, o ne iš atskiro lauko,
           kuris galėtų išsiderinti su pačiu žodžiu. */
        const bounds = [];
        let at = 0;
        syl.slice(0, -1).forEach((s) => { at += Array.from(s).length; bounds.push(at); });
        return { word: it.word, letters, syl, bounds, joins: syl.join("") === it.word };
      })
      .filter((it) => it.joins && it.bounds.every((b) => b > 0 && b < it.letters.length));

    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const REQUIRED = ["start", "place", "more", "less", "glued", "miss", "right", "done", "again"];
    const missing = REQUIRED.filter((k) => !String(S[k] ?? "").trim());

    if (words.length < 3 || missing.length) {
      console.error("[dvibalsiu-takas] reikia bent 3 žodžių su „word“ ir „syllables“ bei tekstų:", REQUIRED.join(", "), missing, config);
      stage.innerHTML = `<p class="error-box">Žodžių duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Žodžių duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    const tried = new Set();     // kurių žodžių patikra jau buvo
    let w = 0;
    let pauses = new Set();      // skirtukų vietos: tarp raidžių i ir i+1
    let reported = false;

    stage.innerHTML = `
      <div style="width:100%;min-width:0;max-width:min(38rem, 100%);margin:0 auto;text-align:center">
        <p id="dt-word" style="margin:0 0 .35rem;font-family:var(--font-head);font-weight:900;font-size:clamp(1.4rem,6.2vw,1.9rem);overflow-wrap:anywhere"></p>
        <div id="dt-strip" role="group" aria-label="Žodžio raidės ir skiemenų ribos"
          style="display:flex;flex-wrap:wrap;gap:.15rem;justify-content:center;align-items:stretch;min-height:4.2rem"></div>
        <p id="dt-hear" style="margin:.6rem 0 0;font-family:var(--font-head);font-weight:900;font-size:clamp(1.05rem,4.2vw,1.3rem);min-height:2rem;overflow-wrap:anywhere"></p>
        <p id="dt-note" class="sim-note" style="margin:.3rem 0 0;min-height:3.4rem"></p>
      </div>`;
    controls.innerHTML = `
      <button class="btn" id="dt-check" type="button" style="min-height:52px">Tikrink</button>
      <button class="btn secondary" id="dt-next" type="button" style="min-height:48px;display:none">Kitas žodis →</button>
      <button class="btn secondary" id="dt-reset" type="button" style="min-height:48px">Iš naujo</button>`;

    const stripEl = stage.querySelector("#dt-strip");
    const wordEl = stage.querySelector("#dt-word");
    const hearEl = stage.querySelector("#dt-hear");
    const noteEl = stage.querySelector("#dt-note");
    const checkBtn = controls.querySelector("#dt-check");
    const nextBtn = controls.querySelector("#dt-next");
    const resetBtn = controls.querySelector("#dt-reset");

    const at = () => words[w];

    function pieces() {
      const it = at();
      const out = [];
      let cur = "";
      it.letters.forEach((ch, i) => {
        cur += ch;
        if (pauses.has(i)) { out.push(cur); cur = ""; }
      });
      out.push(cur);
      return out;
    }

    function paint() {
      const it = at();
      wordEl.textContent = it.word;
      stripEl.innerHTML = it.letters.map((ch, i) => {
        const tile = `<span style="display:flex;align-items:center;justify-content:center;min-width:2.2rem;min-height:56px;padding:.1rem .25rem;border:2px solid var(--line);border-radius:var(--r-s);background:var(--paper);font-family:var(--font-head);font-weight:900;font-size:clamp(1.25rem,5.4vw,1.6rem)">${esc(ch)}</span>`;
        if (i === it.letters.length - 1) return tile;
        const on = pauses.has(i);
        const label = on
          ? `Nuimti skiemens ribą tarp ${it.letters[i]} ir ${it.letters[i + 1]}`
          : `Dėti skiemens ribą tarp ${it.letters[i]} ir ${it.letters[i + 1]}`;
        return `${tile}<button class="btn secondary" type="button" data-slot="${i}" aria-pressed="${on}" aria-label="${esc(label)}"
          style="min-width:48px;min-height:56px;align-self:stretch;padding:.1rem;font-size:clamp(1rem,4vw,1.15rem);font-weight:900;line-height:1"
          >${on ? "|" : "·"}</button>`;
      }).join("");
      stripEl.querySelectorAll("[data-slot]").forEach((b) => {
        b.addEventListener("click", () => tapSlot(Number(b.dataset.slot)));
      });
      hearEl.textContent = pieces().join(" · ");
      api.readout(`${it.word}. ${DtPlural(pauses.size + 1)}.`);
      api.note(String(S.start ?? "") + " " + String(S.place ?? ""));
      nextBtn.style.display = "none";
      checkBtn.style.display = "";
    }

    function tapSlot(i) {
      if (pauses.has(i)) pauses.delete(i); else pauses.add(i);
      const focusBack = `${i}`;
      paint();
      api.readout(`${at().word}. ${DtPlural(pauses.size + 1)}.`);
      api.note(String(S.place ?? ""));
      const again = stripEl.querySelector(`[data-slot="${focusBack}"]`);
      if (again) again.focus({ preventScroll: true });
    }

    /* Pirmas skirtukas, kertantis skiemens vidų. Būtent ten žodis
       nesustoja, todėl ši vieta ir paaiškinama. */
    function firstInside() {
      const it = at();
      return [...pauses].sort((a, b) => a - b).find((i) => !it.bounds.includes(i + 1));
    }

    function check() {
      const it = at();
      const inside = firstInside();
      const exact = pauses.size === it.bounds.length && inside === undefined;

      if (exact) {
        tried.add(w);
        hearEl.textContent = it.syl.join(" · ");
        api.readout(`${it.syl.join("-")} — ${DtPlural(it.syl.length)}.`);
        noteEl.textContent = `${String(S.right ?? "")} ${it.syl.join("-")}.`;
        api.note(`${String(S.right ?? "")} ${it.syl.join("-")}.`);
        checkBtn.style.display = "none";
        nextBtn.style.display = "";
        nextBtn.focus({ preventScroll: true });
        if (tried.size === words.length && !reported) {
          reported = true;
          api.progress({ words: words.length });
          noteEl.textContent = String(S.done ?? "");
          api.note(String(S.done ?? ""));
        }
        return;
      }

      /* Trys skirtingos priežastys, trys skirtingi sakiniai. Ankstesnė
         versija „per mažai / per daug“ rinkosi tik iš skaičiaus ir
         teigdavo netiesą, kai skiemenų skaičius jau buvo teisingas, o
         netinkama buvo tik ribos vieta (duon|a). Antra — „ši pora
         priklauso dviem skiemenims“ buvo sakoma ir apie n|a, kuri nėra
         balsių pora (LL-33 šeima: tekstas rašytas pagal pirmą pavyzdį). */
      const want = it.syl.length;
      const counted = pauses.size + 1;
      let text = counted > want ? String(S.more ?? "") : (counted < want ? String(S.less ?? "") : "");
      if (inside !== undefined) {
        const a = it.letters[inside];
        const b = it.letters[inside + 1];
        const gluedPair = DT_VOWELS.has(a) && DT_VOWELS.has(b);
        const extra = gluedPair ? String(S.glued ?? "") : String(S.miss ?? "");
        text = text ? `${text} ${extra}` : extra;
      }
      hearEl.textContent = pieces().join(" · ");
      noteEl.textContent = `${text} Žodis skyla ${it.syl.join("-")}.`.trim();
      api.readout(`${DtPlural(counted)}. Žodis skyla ${it.syl.join("-")}.`);
      api.note(`${text} Žodis skyla ${it.syl.join("-")}.`.trim());
    }

    function nextWord() {
      w = (w + 1) % words.length;
      pauses = new Set();
      paint();
      const first = stripEl.querySelector("[data-slot]");
      if (first) first.focus({ preventScroll: true });
    }

    checkBtn.addEventListener("click", check);
    nextBtn.addEventListener("click", nextWord);
    resetBtn.addEventListener("click", () => {
      w = 0;
      pauses = new Set();
      paint();
      api.readout("Pradedam iš naujo.");
      api.note(String(S.again ?? ""));
    });

    paint();
    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 9. Teksto supratimas: klausimas pasako, kuriame sakinyje atsakymas  */
/* ------------------------------------------------------------------ */
/* Modelis: vienintelis keičiamas dalykas — KLAUSIMAS. Tas pats tekstas
   lieka ekrane, o atsakymas persikelia į kitą sakinį. Todėl vaikas pats
   atranda, kad „pirmas sakinys“ ar „ilgiausias sakinys“ nėra taisyklė
   (gairės P2).
   Klaidinga nuostata, kurią modelis turi parodyti: atsakymo ieškoma
   sakinyje, kuriame pakartotas klausimo žodis. Kiekvienam klausimui
   `misses` paaiškina BUTENT tą sakinį — todėl vaikas pamato, kad žodis
   sakinyje dar nereiškia atsakymo, o klausimo prasmė reiškia.
   Pažanga žymima įveikus VISUS klausimus, o ne po pirmo (§4, LL-29).
   Sakinių NEtariame automatiškai: juos taria vaikas arba mokytojas, o
   balsas skamba tik paspaudus sakinį — kad modelis netaptų klausymo
   užduotimi (LL-11). */

const tekstoKlausimas = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const sentences = Array.isArray(config.sentences)
      ? config.sentences.map((s) => String(s ?? "").trim()).filter(Boolean)
      : [];
    const questions = Array.isArray(config.questions) ? config.questions : [];
    const F = config.feedback && typeof config.feedback === "object" ? config.feedback : {};
    const title = String(config.title ?? "").trim();

    const valid = sentences.length >= 2
      && questions.length >= 2
      && questions.every((q) => q
        && typeof q.label === "string" && q.label.trim()
        && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < sentences.length);

    if (!valid) {
      console.error("[teksto-klausimas] reikia bent 2 sakinių ir 2 klausimų su „label“ bei „answer“", config);
      stage.innerHTML = `<p class="error-box">Teksto duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Teksto duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    const timers = [];
    let qi = 0;
    let answered = false;
    let reported = false;
    const foundIn = [];           // kuriame sakinyje rastas atsakymas (kiekvienam klausimui)

    let questionEl = null;
    let listEl = null;
    let nextEl = null;

    const cur = () => questions[qi % questions.length];

    function paint() {
      stage.innerHTML = `
        <div style="width:100%;min-width:0;max-width:min(40rem, 100%)">
          <p id="tk-question" style="margin:0 0 .6rem;text-align:center;font-family:var(--font-head);font-weight:900;font-size:clamp(1.05rem,4vw,1.28rem);line-height:1.3;overflow-wrap:anywhere"></p>
          <div style="border:3px solid var(--line);border-radius:var(--r-m);background:#fffdf6;padding:.65rem .65rem .3rem">
            ${title ? `<p style="margin:0 0 .45rem;text-align:center;font-family:var(--font-head);font-weight:900;letter-spacing:.04em;font-size:clamp(.9rem,3.4vw,1rem);text-transform:uppercase;color:var(--ink-soft);overflow-wrap:anywhere">${esc(title)}</p>` : ""}
            <div id="tk-lines" role="group" aria-label="Teksto sakiniai" style="display:grid;gap:.45rem"></div>
          </div>
          <p class="sim-note" id="tk-msg" style="margin:.55rem 0 0;min-height:2.6rem"></p>
        </div>`;
      controls.innerHTML = `
        <button class="btn secondary" id="tk-again" type="button">Iš naujo</button>
        <button class="btn" id="tk-next" type="button" style="display:none">Kitas klausimas →</button>`;

      questionEl = stage.querySelector("#tk-question");
      listEl = stage.querySelector("#tk-lines");
      nextEl = controls.querySelector("#tk-next");
      controls.querySelector("#tk-again").addEventListener("click", reset);
      nextEl.addEventListener("click", next);
      paintQuestion();
    }

    function paintQuestion() {
      answered = false;
      const q = cur();
      questionEl.textContent = q.label;
      listEl.innerHTML = sentences.map((text, i) => `
        <button class="btn secondary" type="button" data-line="${i}"
          aria-label="Sakinys ${i + 1}: ${esc(text)}"
          style="display:block;width:100%;min-height:52px;text-align:left;padding:.55rem .7rem;line-height:1.35;white-space:normal;overflow-wrap:anywhere">
          <span aria-hidden="true" style="display:inline-block;margin-right:.45rem;font-weight:900;color:var(--ink-soft)">${i + 1}</span>${esc(text)}
        </button>`).join("");
      listEl.querySelectorAll("[data-line]").forEach((b) => {
        b.addEventListener("click", () => pick(Number(b.dataset.line), b));
      });
      nextEl.style.display = "none";
      msgEl().textContent = String(F.start ?? "");
      api.readout(q.label);
      /* Klausimas tariamas: 6–7 metų vaikas jo dar neperskaito sklandžiai, o
         klausimas yra vienintelė užduotis. Įrašas jau yra (raktas „label“),
         todėl tai ne naujas garsas, o esamo prijungimas (LL-104). */
      api.speak(q.label, { rate: .85 });
      api.note(String(F.start ?? ""));
      const first = listEl.querySelector("[data-line]");
      if (first) first.focus({ preventScroll: true });
    }

    function msgEl() {
      return stage.querySelector("#tk-msg");
    }

    function clearMarks() {
      listEl.querySelectorAll("[data-line]").forEach((b) => { b.style.boxShadow = ""; });
    }

    function pick(i, btn) {
      const q = cur();
      if (answered) return;

      if (i === q.answer) {
        answered = true;
        foundIn[qi % questions.length] = i;
        btn.style.boxShadow = "inset 0 0 0 4px var(--ok)";
        const result = String(q.result ?? "").trim() || `Atsakymas yra ${i + 1} sakinyje.`;
        api.readout(result);
        api.speak(sentences[i], { rate: .85 });
        api.note(result);
        msgEl().textContent = result;
        nextEl.style.display = "";
        nextEl.textContent = qi + 1 < questions.length ? "Kitas klausimas →" : "Baigti";
        nextEl.focus({ preventScroll: true });
        return;
      }

      /* Klaidos paaiškinimas turi būti apie TĄ sakinį, o ne bendras. Jei
         konfigūracijoje jo nėra, sakome tą pačią strategiją kiekvieną
         kartą: palygink, apie ką sakinys, su tuo, ko klausia klausimas
         (LL-33: tekstas rašomas pagal kiekvieną pavyzdį, ne pagal pirmą). */
      const miss = q.misses && typeof q.misses === "object" ? q.misses[String(i)] : "";
      const text = String(miss ?? "").trim() || "Šis sakinys į klausimą neatsako.";
      api.readout(text);
      api.note("Ne šis sakinys. Apie ką jis? O ko klausia klausimas?");
      msgEl().textContent = "Ne šis sakinys. Apie ką jis? O ko klausia klausimas?";
      btn.style.boxShadow = "inset 0 0 0 3px var(--sun)";
      timers.push(setTimeout(() => { btn.style.boxShadow = ""; }, 1200));
      btn.focus({ preventScroll: true });
    }

    function next() {
      if (qi + 1 < questions.length) {
        qi += 1;
        clearMarks();
        paintQuestion();
        return;
      }
      finish();
    }

    function finish() {
      /* Skaičius ekrane skaičiuojamas iš to, ką vaikas tikrai atrado, o ne
         įrašomas ranka (LL-21). Jei visi atsakymai buvo tame pačiame
         sakinyje, sakinys formuluojamas kitaip — tekstas neturi teigti
         daugiau, nei rodo duomenys. */
      const distinct = new Set(foundIn.filter((n) => Number.isInteger(n)));
      const where = distinct.size === sentences.length
        ? "Atsakymai buvo visuose sakiniuose."
        : (distinct.size === 1
          ? "Šiame tekste visi atsakymai buvo viename sakinyje."
          : `Atsakymai buvo ${distinct.size} skirtinguose sakiniuose.`);
      stage.innerHTML = `
        <div style="text-align:center;padding:.4rem;min-width:0;max-width:min(34rem, 100%)">
          <p style="margin:0;font-family:var(--font-head);font-weight:900;font-size:clamp(1.1rem,4.2vw,1.35rem);overflow-wrap:anywhere">Perskaitei tekstą ir radai atsakymus.</p>
          <p style="margin:.45rem 0 0">${esc(where)}</p>
          <p class="sim-note" style="margin-top:.6rem">Klausimas pasako, kuriame sakinyje ieškoti. Tas pats sakinys atsako ne į visus klausimus.</p>
        </div>`;
      controls.innerHTML = `<button class="btn" id="tk-restart" type="button">Bandyti dar kartą</button>`;
      controls.querySelector("#tk-restart").addEventListener("click", reset);
      api.readout(`${String(F.done ?? "")} ${where}`.trim());
      api.note(String(F.done ?? ""));
      if (!reported) {
        reported = true;
        api.progress({ questions: questions.length });
      }
    }

    function reset() {
      qi = 0;
      answered = false;
      foundIn.length = 0;
      paint();
      api.readout(String(F.again ?? "Pradedam iš naujo."));
      api.note(String(F.again ?? ""));
    }

    paint();
    return () => timers.forEach(clearTimeout);
  },
};

/* ------------------------------------------------------------------ */
/* 10. Pasakojimo vidurys: įvykis, kuris sujungia pradžią ir pabaigą   */
/* ------------------------------------------------------------------ */
/* Modelis: trys kadrai, bet vidurinis yra TUŠČIAS. Vaikas įdeda vieną
   iš trijų kortelių arba ją išima, o močiutė telefonu perpasakoja TIK
   tai, kas kadruose yra. Kai vidurinio įvykio nėra, jos perpasakojimas
   nutrūksta klausimu „O kaip?“ — pasekmė matoma ir girdima, o ne
   paaiškinama tekste (LL-13: piešinys ir sakinys sutaria).
   Klaidingos kortelės sąmoningai mini tuos pačius daiktus (stiklinę,
   kamuolį), todėl atsakyti vien pagal žodį negalima — reikia suprasti,
   kas paaiškina pasikeitimą (LL-18, LL-28). Jokios baudos: kortelę
   galima išimti ir įdėti kitą be galo, laikmačių nėra. */
const PV_PICTURES = {
  "berniukas-su-kamuoliu": () => `
    ${art.kid(34, 86, 1.2, "#3f5d8a", "#f2c9a0")}
    ${art.ball(94, 76, 11, "#f2cf94", "#a9793f")}`,
  "stikline-nuvirtusi": () => `
    ${art.plank(8, 72, 104, 9)}
    ${art.plank(20, 98, 7, 26)}
    ${art.plank(93, 98, 7, 26)}
    <g transform="rotate(76 48 62)">${art.pictogram("stikline", 28, 42, 1)}</g>
    ${art.spot(58, 58, 54, 14, "#7cc6ec")}
    ${art.drops(84, 72, 4, "#5fb3e0")}`,
};

const pasakojimoVidurys = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const start = config.start && typeof config.start === "object" ? config.start : null;
    const end = config.end && typeof config.end === "object" ? config.end : null;
    const cards = shuffle((Array.isArray(config.cards) ? config.cards : []).filter((c) => c && c.id && c.label));
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const title = String(config.title ?? "").trim();
    const correct = cards.find((c) => c.ok === true) || null;

    if (!start || !end || cards.length < 2 || !correct || !S.gap) {
      stage.innerHTML = `<p class="error-box">Pasakojimo kadrų duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Pasakojimo kadrų duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    let placed = null;
    let reported = false;

    /* Močiutė perpasakoja VIENU sakiniu: garso įrašas groja vieną failą,
       o keli `api.speak` kvietimai vienas kitą nutrauktų (tik paskutinis
       būtų girdimas). Todėl kiekvienos būsenos tekstas yra viena eilutė. */
    const lineOf = (card) => {
      const key = card ? String(card.line ?? "") : "";
      const text = key ? String(S[key] ?? "") : "";
      return (text || String(S.gap)).trim();
    };

    function frameHtml(f) {
      const pic = PV_PICTURES[String(f.picture ?? "")];
      return `<figure style="margin:0;display:flex;flex-direction:column;gap:.3rem;min-width:0">
        <div style="border:3px solid var(--line);border-radius:12px;overflow:hidden;background:#fffdf6;line-height:0">
          <svg viewBox="0 0 120 100" role="img" aria-label="${esc(f.alt || f.label)}" style="display:block;width:100%;height:auto">${pic ? pic() : ""}</svg>
        </div>
        <figcaption style="font-size:clamp(.86rem,3.4vw,1rem);line-height:1.3;overflow-wrap:anywhere">${esc(f.label)}</figcaption>
      </figure>`;
    }

    function slotHtml() {
      if (!placed) {
        return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.25rem;min-width:0;min-height:88px;padding:.4rem;border:3px dashed var(--line);border-radius:12px;background:#fff">
          <p style="margin:0;text-align:center;font-weight:800;font-size:clamp(.86rem,3.4vw,1rem);line-height:1.3;overflow-wrap:anywhere">Kas čia nutiko?</p>
          <p style="margin:0;text-align:center;color:var(--ink-soft);font-size:clamp(.82rem,3.1vw,.9rem);line-height:1.25">Trūksta vidurinio kadro</p>
        </div>`;
      }
      return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;min-height:88px;padding:.4rem;border:3px solid var(--ok);border-radius:12px;background:#f2faf0">
        <p style="margin:0;text-align:center;font-weight:800;font-size:clamp(.86rem,3.4vw,1rem);line-height:1.3;overflow-wrap:anywhere">${esc(placed.label)}</p>
      </div>`;
    }

    function paint(focusId) {
      stage.innerHTML = `
        <div style="width:100%;min-width:0;max-width:44rem">
          ${title ? `<p style="margin:0 0 .55rem;text-align:center;font-family:var(--font-head);font-weight:900;letter-spacing:.03em;font-size:clamp(.76rem,3vw,.9rem);text-transform:uppercase;color:var(--ink-soft);overflow-wrap:anywhere">${esc(title)}</p>` : ""}
          <div id="pv-strip" role="group" aria-label="Trys pasakojimo kadrai" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem;align-items:stretch">
            ${frameHtml(start)}
            ${slotHtml()}
            ${frameHtml(end)}
          </div>
          <div style="margin-top:.7rem;border:3px solid var(--line);border-radius:12px;background:#fffdf6;padding:.6rem .7rem;min-width:0">
            <p style="margin:0 0 .2rem;font-size:clamp(.76rem,3vw,.88rem);font-weight:800;letter-spacing:.03em;text-transform:uppercase;color:var(--ink-soft)">Močiutė klauso telefono</p>
            <p id="pv-say" style="margin:0;font-size:clamp(.95rem,3.6vw,1.08rem);line-height:1.4;overflow-wrap:anywhere">${esc(lineOf(placed))}</p>
          </div>
        </div>`;

      controls.innerHTML = `
        <div id="pv-tray" role="group" aria-label="Vidurinio kadro kortelės" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.5rem;width:100%;max-width:44rem;margin-inline:auto">
          ${cards.map((c) => {
            const on = placed && placed.id === c.id;
            return `<button class="btn secondary" type="button" data-card="${esc(c.id)}" aria-pressed="${on ? "true" : "false"}"
              aria-label="${on ? "Išimti vidurinį kadrą" : "Įdėti vidurinį kadrą"}: ${esc(c.label)}"
              style="min-height:52px;height:auto;white-space:normal;line-height:1.35;font-size:clamp(.9rem,3.4vw,1rem);${on ? "box-shadow:inset 0 0 0 3px var(--ok)" : ""}">${esc(c.label)}</button>`;
          }).join("")}
        </div>
        <button class="btn secondary" id="pv-again" type="button" style="min-height:48px">Paklausyk vėl</button>
        <button class="btn" id="pv-out" type="button" style="min-height:48px;${placed ? "" : "display:none"}">Išimti vidurinį kadrą</button>`;

      controls.querySelectorAll("[data-card]").forEach((b) => {
        b.addEventListener("click", () => {
          const card = cards.find((c) => c.id === b.dataset.card);
          if (!card) return;
          if (placed && placed.id === card.id) removeMiddle();
          else placeMiddle(card);
        });
      });
      controls.querySelector("#pv-again").addEventListener("click", () => api.speak(lineOf(placed)));
      controls.querySelector("#pv-out").addEventListener("click", removeMiddle);

      const target = focusId ? controls.querySelector(`#${focusId}`) : null;
      if (target && typeof target.focus === "function") target.focus({ preventScroll: true });
    }

    /* Grįžtamasis ryšys apie VEIKSMA, ne apie vaiką (T5.1): pasakoma, ko
       močiutė negirdėjo, bet teisinga kortelė neįvardijama (T3.1–T3.2). */
    function announce() {
      const holds = placed && placed.id === correct.id;
      api.speak(lineOf(placed));
      if (holds) {
        api.readout("Močiutė suprato pasakojimą.");
        api.note("Vidurinis įvykis paaiškino, kaip pradžia virto pabaiga. Todėl perpasakojimas sueina.");
      } else {
        api.readout("Močiutė vėl klausia: o kaip?");
        api.note(placed
          ? "Ši kortelė pasakoja įvykį, bet nepaaiškina pabaigos. Klausk savęs: kas pasikeitė tarp pirmo ir trečio kadro?"
          : "Vidurinio kadro nėra, todėl močiutė girdi tik pradžią ir pabaigą. Įdėk kortelę į vidurį.");
      }
    }

    function placeMiddle(card) {
      placed = card;
      paint("pv-out");
      announce();
      /* Tikslas pasiektas DABAR: kai vidurinis įvykis paaiškina pabaigą,
         perpasakojimas sueina (KURINIO-STANDARTAS §4). Užrašoma kartą. */
      if (!reported && placed.id === correct.id) {
        reported = true;
        api.progress({ middle: placed.id });
      }
    }

    function removeMiddle() {
      placed = null;
      paint("pv-out");
      const first = controls.querySelector("[data-card]");
      if (first && typeof first.focus === "function") first.focus({ preventScroll: true });
      announce();
    }

    paint(null);
    api.readout("Trys kadrai, o vidurio nėra.");
    api.note("Močiutė girdi tik tai, kas kadruose yra. Paklausyk, ko jai trūksta.");
    /* Nepilnas perpasakojimas tariamas iškart: 6–7 metų vaikas ilgo sakinio
       ekrane neskaito sklandžiai, o būtent jo klausymas yra modelio pradžia. */
    api.speak(lineOf(null));
    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 11. Žinutė: skaitytojas žino tik tai, kas parašyta                  */
/* ------------------------------------------------------------------ */
/* Modelis: ant durų pakabintas lapelis „Ateik!“, o mama (skaitytoja)
   daro TIK tai, kas jame parašyta. Ji negali atspėti, kad kvietimas
   skirtas jai, kad laikas — šiandien po pietų, o vieta — kiemas.
   Todėl kiekviena trūkstama dalis paverčiama KLAUSIMU, o ne paaiškinimu
   (LL-33: kiekviena būsena turi savo eilutę). Nuėmus kortelę klausimas
   grįžta — sėkmės sąlyga tikrinama dabartinę būseną, o ne praeitį
   (LL-17). Kortelės su „ten“ ir „kada nors“ atrodo kaip informacija,
   bet skaitytojui nepasako nei vietos, nei laiko (LL-28: modelis turi
   prieštaraujančių pavyzdžių). Jokio teksto lauko: 6–7 m. vaikui
   nereikia klaviatūros, visos kortelės yra ištisi žodžiai su garsu. */
const ZS_SLOTS = ["kam", "kada", "kur"];

/* Medžio padėtis skaičiuojama nuo rėmo krašto, ne įrašoma apytikriai:
   vasaros vainiko dešinysis kamuolys yra x + (24 + 10) · s, o rėmas baigiasi
   ties 320. Rašant x = 300 medis išlindo 15,7 rėmo vieneto ir buvo kerpamas
   (LL-124, LL-207). 4 vienetai — paraštė, kad vainikas neliestų rėmo.
   `baseY` taip pat perkeltas nuo kalvos linijos (132) ant žemės (150):
   kitaip vainikas užkloja saulę ir vaikas mato ne medį, o žalią apskritimą. */
const ZS_TREE_S = 1.05;
const ZS_TREE_X = 320 - 34 * ZS_TREE_S - 4;   // 280,3
const ZS_TREE_BASE_Y = 150;

function zsScene(moved) {
  const mx = moved ? 240 : 74;
  return `${art.defs("zs")}
    <rect x="0" y="0" width="320" height="170" rx="14" fill="url(#zs-sky)"/>
    ${art.sun(268, 36, 12, "zs", 0.95)}
    ${art.cloud(58, 34, 0.7)}
    ${art.hills(320, 118)}
    ${art.plank(46, 158, 78, 12, 90)}
    ${art.plank(114, 158, 78, 12, 90)}
    ${art.plank(30, 80, 84, 12, 0)}
    <rect x="46" y="80" width="56" height="78" fill="#e8d3ae"/>
    ${art.plank(30, 164, 90, 8, 0)}
    ${art.grass(24, 156, 1)}
    ${art.grass(150, 158, 0.9)}
    ${art.grass(196, 155, 0.95)}
    ${art.tree(ZS_TREE_X, ZS_TREE_BASE_Y, ZS_TREE_S, "vasara")}
    ${art.kid(mx, 158, 1.2, "#6c5bb0", "#f2c9a0")}
    ${art.birds(200, 56)}`;
}

const zinuteSkaitytojui = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const noteText = String(config.note ?? "").trim();
    const cards = (Array.isArray(config.cards) ? config.cards : [])
      .filter((c) => c && c.id && c.label)
      .map((c) => ({ id: String(c.id), label: String(c.label), slot: c.slot ? String(c.slot) : "", vague: c.vague === true }));
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const title = String(config.title ?? "").trim();
    const byId = new Map(cards.map((c) => [c.id, c]));

    const need = { kam: S.askKam, kada: S.askKada, kur: S.askKur };
    const vagueLine = { kada: S.vagueKada, kur: S.vagueKur };
    const valid = noteText
      && cards.length >= 3
      && ZS_SLOTS.every((slot) => cards.some((c) => c.slot === slot))
      && ZS_SLOTS.every((slot) => String(need[slot] ?? "").trim())
      && String(S.go ?? "").trim();

    if (!valid) {
      console.error("[zinute-skaitytojui] reikia „note“, bent 3 kortelių su „slot“ ir sentences.askKam/askKada/askKur/go", config);
      stage.innerHTML = `<p class="error-box">Žinutės duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Žinutės duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    let placed = [];              // kortelių id įdėjimo tvarka
    let reported = false;

    const placedCards = () => placed.map((id) => byId.get(id)).filter(Boolean);
    const inSlot = (slot) => placedCards().find((c) => c.slot === slot) || null;

    /* Skaitytoja atsako į TAI, ko žinutėje nėra, ir tik tokia tvarka,
       kokia skaitydama susiduria: kam → kada → kur. Būsena skaičiuojama
       iš dabartinės `placed` būsenos, todėl nuėmus kortelę klausimas
       grįžta pats (LL-17). */
    function state() {
      for (const slot of ZS_SLOTS) {
        const card = inSlot(slot);
        if (!card) return { key: slot, text: String(need[slot] ?? "").trim(), ok: false };
        if (card.vague) {
          return { key: `${slot}-vague`, text: String(vagueLine[slot] ?? need[slot] ?? "").trim(), ok: false };
        }
      }
      return { key: "go", text: String(S.go ?? "").trim(), ok: true };
    }

    /* Žinutėje eilutės rikiuojamos ne pagal spaudimo tvarką, o pagal
       tai, kaip žinutė skaitoma: kam → kada → kur, o po to visi kiti
       priedai. Taip ta pati žinutė atrodo taip pat, nesvarbu, kuria
       kortele vaikas pradėjo. */
    function noteLines() {
      const out = [];
      ZS_SLOTS.forEach((slot) => {
        const card = inSlot(slot);
        if (card) out.push(card.label);
      });
      placedCards().filter((c) => !ZS_SLOTS.includes(c.slot)).forEach((c) => out.push(c.label));
      return out;
    }

    function sceneAlt(ok) {
      return ok
        ? "Mama su lapeliu rankoje išeina iš namų ir eina per kiemą."
        : "Mama stovi namų durų angoje su lapeliu rankoje ir laukia.";
    }

    function paint(focusId) {
      const st = state();
      const lines = noteLines();
      stage.innerHTML = `
        <div style="width:100%;min-width:0;max-width:40rem">
          <div style="border:3px solid var(--line);border-radius:14px;overflow:hidden;line-height:0">
            <svg viewBox="0 0 320 170" role="img" aria-label="${esc(sceneAlt(st.ok))}" style="display:block;width:100%;height:auto">${zsScene(st.ok)}</svg>
          </div>
          <div style="margin-top:.6rem;border:3px solid var(--line);border-radius:12px;background:#fffdf6;padding:.6rem .75rem;min-width:0">
            <p style="margin:0 0 .25rem;font-size:clamp(.88rem,3.3vw,1rem);font-weight:800;letter-spacing:.03em;text-transform:uppercase;color:var(--ink-soft)">Mama sako</p>
            <p id="zs-say" style="margin:0;font-size:clamp(.98rem,3.8vw,1.12rem);line-height:1.4;overflow-wrap:anywhere">${esc(st.text)}</p>
          </div>
          <div style="margin-top:.6rem;border:3px solid var(--line);border-radius:12px;background:#fff;padding:.6rem .75rem;min-width:0">
            <p style="margin:0 0 .3rem;font-size:clamp(.88rem,3.3vw,1rem);font-weight:800;letter-spacing:.03em;text-transform:uppercase;color:var(--ink-soft)">${esc(title || "Žinutė")}</p>
            <p style="margin:0;font-family:var(--font-head);font-weight:900;font-size:clamp(1.05rem,4.4vw,1.3rem);line-height:1.3;overflow-wrap:anywhere">${esc(noteText)}</p>
            ${lines.length
              ? `<ul style="list-style:none;margin:.35rem 0 0;padding:0;display:grid;gap:.2rem">
                  ${lines.map((l) => `<li style="font-size:clamp(.95rem,3.7vw,1.08rem);line-height:1.35;overflow-wrap:anywhere">${esc(l)}</li>`).join("")}
                </ul>`
              : `<p class="sim-note" style="margin:.3rem 0 0">Kol kas parašyta tik tai.</p>`}
          </div>
        </div>`;

      controls.innerHTML = `
        <div role="group" aria-label="Kortelės žinutei" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.5rem;width:100%;max-width:40rem;margin-inline:auto">
          ${cards.map((c) => {
            const on = placed.includes(c.id);
            return `<button class="btn secondary" type="button" data-card="${esc(c.id)}" aria-pressed="${on ? "true" : "false"}"
              aria-label="${on ? "Nuimti kortelę" : "Pridėti kortelę"}: ${esc(c.label)}"
              style="min-height:52px;height:auto;white-space:normal;line-height:1.3;font-size:clamp(.9rem,3.4vw,1rem);${on ? "box-shadow:inset 0 0 0 3px var(--ok)" : ""}">${esc(c.label)}</button>`;
          }).join("")}
        </div>
        <button class="btn secondary" id="zs-hear" type="button" style="min-height:48px">Paklausyk mamos</button>
        <button class="btn secondary" id="zs-clear" type="button" style="min-height:48px">Nuimti visas korteles</button>`;

      controls.querySelectorAll("[data-card]").forEach((b) => {
        b.addEventListener("click", () => toggle(byId.get(b.dataset.card), b.dataset.card));
      });
      controls.querySelector("#zs-hear").addEventListener("click", () => api.speak(state().text, { rate: .9 }));
      controls.querySelector("#zs-clear").addEventListener("click", clearAll);

      if (focusId) {
        const again = controls.querySelector(`[data-card="${focusId}"]`);
        if (again && typeof again.focus === "function") again.focus({ preventScroll: true });
      }
    }

    function toggle(card, focusId) {
      if (!card) return;
      let swapped = "";
      if (placed.includes(card.id)) {
        placed = placed.filter((id) => id !== card.id);
      } else {
        /* Vienoje vietoje — viena kortelė: nauja tos pačios rūšies kortelė
           pakeičia senąją. Priešingu atveju žinutėje atsirastų ir „šiandien
           po pietų“, ir „kada nors“, ir skaitytojos elgesys taptų
           nepaaiškinamas. Apie pakeitimą pasakoma žodžiu, kad sena eilutė
           nepradingtų tyliai (LL-27). */
        if (card.slot) {
          const old = inSlot(card.slot);
          if (old && old.id !== card.id) swapped = " Ankstesnė tokia kortelė nuimta.";
          placed = placed.filter((id) => {
            const other = byId.get(id);
            return !(other && other.slot === card.slot);
          });
        }
        placed.push(card.id);
      }
      paint(focusId);
      announce(swapped);
      const st = state();
      if (st.ok && !reported) {
        reported = true;
        api.progress({ slots: ZS_SLOTS.length });
      }
    }

    /* Grįžtamasis ryšys — apie veiksmą ir apie skaitytojos klausimą, ne
       apie vaiką (T5.1). Teisinga kortelė neįvardijama: sakoma, ką mama
       dar nori sužinoti, o ne ką pridėti (T3.1, T3.2). */
    function announce(suffix = "") {
      const st = state();
      const extra = placedCards().find((c) => !c.slot) ? " Kortelė, kuri nepasako nei kam, nei kada, nei kur, mamai nepadėjo." : "";
      api.readout(st.text);
      api.speak(st.text, { rate: .9 });
      api.note(`${st.ok
        ? "Mama suprato žinutę ir išeina. Pabandyk nuimti vieną kortelę — pamatysi, kada klausimas grįžta."
        : `${String(S.hint ?? "Mama daro tik tai, kas parašyta.")}${extra}`}${suffix}`);
    }

    function clearAll() {
      placed = [];
      paint(null);
      announce();
      const first = controls.querySelector("[data-card]");
      if (first && typeof first.focus === "function") first.focus({ preventScroll: true });
    }

    paint(null);
    const first = state();
    api.readout(first.text);
    api.note(String(S.start ?? "Mama daro tik tai, kas parašyta. Pridėk kortelę ir paklausyk, ar ji suprato."));
    api.speak(first.text, { rate: .9 });
    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 12. Veikėjas: apibūdinimą pasako sakinys, o ne paveikslėlis          */
/* ------------------------------------------------------------------ */
/* Modelis: PAVEIKSLĖLIS NEKINTA — tas pats vaikas, ta pati katė ir tas
   pats krepšys lieka ekrane visą laiką. Keičiasi TIK vienas sakinys, o
   nuo jo pasikeičia apibūdinimas: „pasidalijo“ duoda dosnumą,
   „paslėpė“ — gobšumą. Jei atsakymas ateitų iš piešinio, jis būtų
   toks pat abiem atvejais — o jis nėra. Todėl piešinys čia yra
   KONTROLINIS dydis, o ne atsakymo šaltinis (LL-28: modelyje turi būti
   prieštaraujančių pavyzdžių, ne vienas tvirtinantis paveikslėlis).
   Klaidinga nuostata, kurią modelis parodo: „ką veikėjas daro, jau
   matau paveikslėlyje, todėl apibūdinti nereikia“.
   Kiekvienas netinkamas žodis turi paaiškinimą apie TĄ PATĮ sakinį
   (LL-33), o teisingas žodis niekada nerodomas automatiškai (T3.2).
   Pažanga žymima įveikus VISUS sakinius, o ne po pirmo (LL-29). */

function vptScene() {
  return `${art.defs("vpt")}
    <rect x="0" y="0" width="320" height="170" rx="14" fill="url(#vpt-sky)"/>
    ${art.sun(268, 34, 12, "vpt", 0.95)}
    ${art.cloud(52, 32, 0.66)}
    ${art.hills(320, 118)}
    ${art.grass(20, 156, 1)}
    ${art.grass(302, 157, 0.9)}
    ${art.basket(168, 156, 42, 26)}
    ${art.kid(92, 158, 1.2, "#3f5d8a", "#f2c9a0")}
    ${art.cat(236, 156, 1.1)}`;
}

const veikejasPagalTeksta = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const sentences = (Array.isArray(config.sentences) ? config.sentences : [])
      .map((s) => String(s ?? "").trim()).filter(Boolean);
    const known = new Set((Array.isArray(config.words) ? config.words : [])
      .map((w) => String(w ?? "").trim()).filter(Boolean));
    const cases = (Array.isArray(config.cases) ? config.cases : []).filter((c) => c
      && Number.isInteger(c.sentence) && c.sentence >= 0 && c.sentence < sentences.length
      && Array.isArray(c.options) && c.options.length >= 2
      && Number.isInteger(c.answer) && c.answer >= 0 && c.answer < c.options.length
      && c.options.every((o) => known.has(String(o))));
    const F = config.feedback && typeof config.feedback === "object" ? config.feedback : {};
    const title = String(config.title ?? "").trim();

    /* `words` tikrinamas, nes būtent iš šio sąrašo `generate_audio.py` ima
       garso įrašus: žodis, kurio sąraše nėra, ekrane būtų, o ausyje — ne
       (LL-34). Todėl atvejis su nežinomu žodžiu čia atmetamas sąmoningai. */
    const valid = sentences.length >= 2 && cases.length >= 2;

    if (!valid) {
      console.error("[veikejas-pagal-teksta] reikia bent 2 sakinių ir 2 atvejų su „sentence“, „options“, „answer“ bei žodžių sąrašo „words“", config);
      stage.innerHTML = `<p class="error-box">Veikėjo duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Veikėjo duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    const timers = [];
    let ci = 0;
    let answered = false;
    let reported = false;

    let sentenceEl = null;
    let wordsEl = null;
    let nextEl = null;

    const cur = () => cases[ci];

    function paint() {
      stage.innerHTML = `
        <div style="width:100%;min-width:0;max-width:min(40rem, 100%);display:grid;gap:.55rem">
          <svg viewBox="0 0 320 170" role="img" aria-label="Paveikslėlis: vaikas, katė ir krepšys"
            style="display:block;width:100%;height:auto">${vptScene()}</svg>
          <p style="margin:0;text-align:center;color:var(--ink-soft);font-size:clamp(.95rem,3.4vw,1.02rem)">Paveikslėlis nesikeičia.</p>
          <div style="border:3px solid var(--line);border-radius:var(--r-m);background:#fffdf6;padding:.6rem .7rem">
            ${title ? `<p style="margin:0 0 .35rem;text-align:center;font-family:var(--font-head);font-weight:900;letter-spacing:.04em;font-size:clamp(.9rem,3.4vw,1rem);text-transform:uppercase;color:var(--ink-soft);overflow-wrap:anywhere">${esc(title)}</p>` : ""}
            <p id="vpt-sentence" style="margin:0;text-align:center;font-family:var(--font-head);font-weight:900;font-size:clamp(1.05rem,4vw,1.28rem);line-height:1.3;overflow-wrap:anywhere"></p>
          </div>
          <p class="sim-note" id="vpt-msg" style="margin:0;min-height:2.6rem"></p>
        </div>`;
      controls.innerHTML = `
        <div id="vpt-words" role="group" aria-label="Žodžiai apie vaiką"
          style="display:flex;gap:.55rem;flex-wrap:wrap;justify-content:center;width:100%"></div>
        <button class="btn secondary" id="vpt-again" type="button">Iš naujo</button>
        <button class="btn" id="vpt-next" type="button" style="display:none">Kitas sakinys →</button>`;

      sentenceEl = stage.querySelector("#vpt-sentence");
      wordsEl = controls.querySelector("#vpt-words");
      nextEl = controls.querySelector("#vpt-next");
      controls.querySelector("#vpt-again").addEventListener("click", reset);
      nextEl.addEventListener("click", next);
      paintCase();
    }

    function msgEl() {
      return stage.querySelector("#vpt-msg");
    }

    function paintCase() {
      answered = false;
      const c = cur();
      sentenceEl.textContent = sentences[c.sentence];
      msgEl().textContent = String(F.start ?? "");
      wordsEl.innerHTML = c.options.map((o, i) => `
        <button class="btn secondary" type="button" data-opt="${i}"
          aria-label="Žodis: ${esc(o)}"
          style="min-height:52px;padding:.6rem 1rem;font-size:clamp(1rem,3.8vw,1.1rem);overflow-wrap:anywhere">${esc(o)}</button>`).join("");
      wordsEl.querySelectorAll("[data-opt]").forEach((b) => {
        b.addEventListener("click", () => pick(Number(b.dataset.opt), b));
      });
      nextEl.style.display = "none";
      /* Klausimas rodomas dideliu tekstu, o sakinys — atskirai, kad vaikas
         skirtų, ką skaityti, ir ką rinktis. Sakinys tariamas: 6–7 metų
         vaikas jo dar neskaito sklandžiai, o būtent sakinys yra visa
         užduotis (LL-11). */
      api.readout("Koks vaikas šiame sakinyje?");
      api.note(String(F.start ?? ""));
      api.speak(sentences[c.sentence], { rate: .85 });
      const first = wordsEl.querySelector("[data-opt]");
      if (first && typeof first.focus === "function") first.focus({ preventScroll: true });
    }

    function pick(i, btn) {
      if (answered) return;
      const c = cur();

      if (i === c.answer) {
        answered = true;
        btn.style.boxShadow = "inset 0 0 0 4px var(--ok)";
        const result = String(c.result ?? "").trim()
          || `Žodis „${c.options[c.answer]}“ tinka šiam sakiniui.`;
        api.readout(result);
        api.note(result);
        msgEl().textContent = result;
        api.speak(String(c.options[c.answer]), { rate: .85 });
        nextEl.style.display = "";
        nextEl.textContent = ci + 1 < cases.length ? "Kitas sakinys →" : "Baigti";
        nextEl.focus({ preventScroll: true });
        return;
      }

      /* Paaiškinimas — apie TĄ PATĮ sakinį, ne bendras „neteisingai“
         (LL-33). Jei konfigūracijoje jo nėra, sakoma ta pati strategija. */
      const miss = c.misses && typeof c.misses === "object" ? c.misses[String(i)] : "";
      const text = String(miss ?? "").trim() || "Šis žodis sakiniui netinka. Perskaityk, ką vaikas padarė.";
      api.readout(text);
      api.note("Perskaityk sakinį dar kartą. Ką vaikas padarė?");
      msgEl().textContent = text;
      btn.style.boxShadow = "inset 0 0 0 3px var(--sun)";
      timers.push(setTimeout(() => { btn.style.boxShadow = ""; }, 1200));
      btn.focus({ preventScroll: true });
    }

    function next() {
      if (ci + 1 < cases.length) {
        ci += 1;
        paintCase();
        return;
      }
      finish();
    }

    function finish() {
      if (!reported) {
        reported = true;
        api.progress({ cases: cases.length });
      }
      stage.innerHTML = `
        <div style="text-align:center;padding:.4rem;min-width:0;max-width:min(34rem, 100%)">
          <svg viewBox="0 0 320 170" role="img" aria-label="Paveikslėlis: vaikas, katė ir krepšys"
            style="display:block;width:100%;height:auto">${vptScene()}</svg>
          <p style="margin:.6rem 0 0;font-family:var(--font-head);font-weight:900;font-size:clamp(1.05rem,4vw,1.25rem);line-height:1.3">${esc(String(F.done ?? "Tas pats paveikslėlis, skirtingi sakiniai."))}</p>
          <p style="margin:.5rem 0 0;line-height:1.4">Paveikslėlis buvo tas pats. Todėl apibūdinimą pasakė sakinys.</p>
        </div>`;
      controls.innerHTML = `<button class="btn secondary" id="vpt-again" type="button">Iš naujo</button>`;
      controls.querySelector("#vpt-again").addEventListener("click", reset);
      api.readout("Paveikslėlis buvo tas pats, o žodžiai skyrėsi.");
      api.note(String(F.done ?? "Tas pats paveikslėlis, skirtingi sakiniai."));
      const again = controls.querySelector("#vpt-again");
      if (again && typeof again.focus === "function") again.focus({ preventScroll: true });
    }

    function reset() {
      ci = 0;
      paint();
      api.readout("Koks vaikas šiame sakinyje?");
      api.note(String(F.again ?? ""));
    }

    paint();
    return () => { timers.forEach(clearTimeout); };
  },
};

/* ------------------------------------------------------------------ */
/* 12. Nežinomas žodis: kuri pagalba atsako į tavo klausimą            */
/* ------------------------------------------------------------------ */
/* Modelis: tame pačiame tekste du pilki žodžiai, o po ranka trys
   pagalbos kortelės. Vaikas pasirenka, KOKIOS pagalbos klausti, ir tame
   pačiame kadre mato pasekmę: žodis įgyja prasmę arba tebelieka pilkas.
   Pagalba pritaikoma visam tekstui, ne vien pasirinktam žodžiui, todėl
   modelis nemeluoja: paveikslėlis tikrai paaiškina skėtį, nors vaikas
   jo klausė apie trukmę — ir būtent tai yra pamoka.

   Klaidingos nuostatos, kurias modelis laužo:
     1) „kiekvieną nežinomą žodį paaiškins paveikslėlis“ — paveikslėlyje
        matomas skėtis, bet ne tai, kiek laiko lijo;
     2) „jei perskaičiau žodį, tai jau supratau“ — balsas duoda skambesį,
        ne prasmę, todėl garsas nėra nė vieno žodžio sprendimas;
     3) „viena pagalba tinka visiems žodžiams“ — du to paties teksto
        žodžiai reikalauja skirtingų pagalbų.

   Ko modelis nedaro: nevaizduoja paveikslėlio kaip nereikalingo (B.3.1:
   iliustracija padeda skaityti) — jis tikrai paaiškina daiktą. Todėl
   daikto žodis sprendžiamas paveikslėliu, o trukmės — kitu sakiniu, ir
   abu keliai lieka teisingi, tik skirtingiems žodžiams.
   Pažanga žymima, kai paaiškėja ABU žodžiai (LL-29), o sėkmės sąlyga
   skaičiuojama iš dabartinės `solved` būsenos, todėl „Iš naujo“ tikrai
   grąžina abu žodžius į pilką (LL-17). */

const NZ_STYLE_ID = "cc-nezinomas-zodis-style";

const NZ_CSS = `
.nz-wrap { width: 100%; max-width: 40rem; margin: 0 auto; display: flex; flex-direction: column; gap: .5rem; min-width: 0; }
.nz-text {
  display: grid; gap: .3rem; padding: .55rem .7rem; border: 3px solid var(--line);
  border-radius: var(--r-m); background: #fffdf6; color: #3a342b;
  font-size: 1.06rem; line-height: 1.5; overflow-wrap: anywhere;
}
.nz-line { margin: 0; padding: .1rem .25rem; border-radius: 8px; }
.nz-line.is-open {
  background: #ffe9d6;
  box-shadow: inset 0 0 0 3px #ff8a3d;
}
.nz-mark {
  padding: 0 .12em; border-bottom: 3px dashed #8b8175; background: #efe7d8;
  color: #3a342b; font-weight: 800;
}
.nz-mark.is-done { border-bottom-style: solid; border-bottom-color: #2f9e6e; background: #dff2e8; }
.nz-q { margin: .1rem 0 0; font-weight: 800; font-size: 1rem; line-height: 1.3; text-align: center; }
.nz-words { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
.nz-word {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 48px; min-width: 5.5rem; padding: .3rem .95rem;
  border: 3px solid var(--line); border-radius: 999px; background: var(--paper-2);
  color: var(--ink); font: inherit; font-weight: 800; font-size: 1.06rem; cursor: pointer;
}
.nz-word[aria-pressed="true"] { border-color: var(--ink); }
.nz-word.is-done { border-color: #2f9e6e; background: #dff2e8; color: #1f5f45; }
.nz-word.is-done::after { content: " ✓"; font-weight: 900; }
.nz-word:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.nz-pic { margin: 0; border: 3px solid var(--line); border-radius: var(--r-m); overflow: hidden; line-height: 0; }
.nz-pic[hidden] { display: none; }
.nz-pic svg { display: block; width: 100%; height: auto; }
.nz-help { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
.nz-help .btn { min-height: 48px; }
`;

function ensureNzStyle() {
  if (document.getElementById(NZ_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = NZ_STYLE_ID;
  style.textContent = NZ_CSS;
  document.head.appendChild(style);
}

/* Trys pagalbos. `id` sutampa su `unknown[].by`, todėl modulio JSON
   pasako, kuri pagalba kurį žodį išsprendžia. "garsas" nesprendžia nė
   vieno žodžio sąmoningai: balsas duoda skambesį, o ne prasmę. */
const NZ_HELP = [
  { id: "paveikslas", label: "Paveikslėlis" },
  { id: "sakinys", label: "Kitas sakinys" },
  { id: "garsas", label: "Paklausyk žodžio" },
];

/* Scena: berniukas po atidarytu skėčiu lyjant. Skėtis yra TAS daiktas,
   kurį paaiškina paveikslėlis — todėl jis didelis ir centre, o lietaus
   linijos neša tik „lyja“, ne „kiek laiko“. */
function nzScene(id) {
  const rain = [22, 52, 82, 112, 142, 172, 202, 232, 262, 292]
    .map((x, i) => {
      const y = 70 + ((i * 19) % 42);
      return `<line x1="${x}" y1="${y}" x2="${x - 6}" y2="${y + 22}"`
        + ` stroke="#7fb6d6" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;
    }).join("");
  return `${art.defs(id)}
    <rect x="0" y="0" width="320" height="190" rx="14" fill="url(#${id}-sky)"/>
    ${art.cloud(62, 34, 1.05, 0.98)}
    ${art.cloud(212, 26, 0.9, 0.95)}
    ${rain}
    ${art.hills(320, 148)}
    ${art.grass(34, 186, 1.1)}
    ${art.grass(94, 188, 1)}
    ${art.grass(258, 186, 1.05)}
    ${art.kid(146, 188, 1.5, "#3f5d8a", "#f2c9a0")}
    ${art.umbrella(168, 96, 1.25, "#c8503f")}`;
}

const nezinomasZodis = {
  mount({ stage, controls, api, config }) {
    ensureNzStyle();
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const lines = Array.isArray(config.lines) ? config.lines.map((k) => String(k)) : [];
    const words = Array.isArray(config.word) ? config.word.map((w) => String(w ?? "").trim()) : [];
    const unknown = Array.isArray(config.unknown) ? config.unknown : [];
    const alt = String(config.aprasas ?? "").trim();

    const lineText = (i) => String(S[lines[i]] ?? "").trim();
    const helpIds = new Set(NZ_HELP.map((h) => h.id));

    /* Kiekvienas nežinomas žodis turi būti TIKRAI tame sakinyje, o jo
       pagalba — egzistuoti. Kitu atveju modelis ieškotų elemento, kurio
       pats nesukūrė (LL-03), ir vaikas spaustų kortelę be pasekmės. */
    const valid = lines.length >= 2
      && words.length >= 1
      && unknown.length === words.length
      && Boolean(alt)
      && unknown.every((u, i) => u
        && Number.isInteger(u.line) && u.line >= 0 && u.line < lines.length
        && words[i] && lineText(u.line).includes(words[i])
        && helpIds.has(String(u.by ?? ""))
        /* Žodis, kurį sprendžia „kitas sakinys“, turi turėti tą sakinį:
           paskutinėje eilutėje jis liktų neišsprendžiamas ir modelio
           užbaigti nebūtų įmanoma (LL-03 šeima). */
        && (u.by !== "sakinys" || u.line + 1 < lines.length)
        && String(S[String(u.done ?? "")] ?? "").trim());

    if (!valid) {
      console.error("[nezinomas-zodis] reikia „lines“, „word“, „unknown“ (su „line“, „by“, „done“) ir „aprasas“", config);
      stage.innerHTML = `<p class="error-box">Teksto duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Teksto duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    let sel = 0;
    const solved = new Set();
    let picShown = false;
    let openLine = -1;
    let reported = false;

    stage.innerHTML = `
      <div class="nz-wrap">
        <div class="nz-text" id="nz-text" role="group" aria-label="Tekstas su pilkais žodžiais"></div>
        <p class="nz-q">Kurio žodžio prasmę nori sužinoti?</p>
        <div class="nz-words" id="nz-words" role="group" aria-label="Nežinomi žodžiai"></div>
        <figure class="nz-pic" id="nz-pic" hidden>
          <svg viewBox="0 0 320 190" role="img" aria-label="${esc(alt)}">${nzScene("nz")}</svg>
        </figure>
      </div>`;

    controls.innerHTML = `
      <div class="nz-help">
        ${NZ_HELP.map((h) => `<button type="button" class="btn secondary" data-help="${h.id}">${h.label}</button>`).join("")}
        <button type="button" class="btn ghost" id="nz-reset">Iš naujo</button>
      </div>`;

    const textEl = stage.querySelector("#nz-text");
    const wordsEl = stage.querySelector("#nz-words");
    const picEl = stage.querySelector("#nz-pic");

    /* Tekstas surenkamas kartą: žymos yra `span`, o ne mygtukai, todėl
       sakinio eilutė nelūžta ir nelieka 24 px taikinių (standartas §4.4).
       Tikri taikiniai — didelės žodžių kortelės po tekstu. */
    function buildText() {
      textEl.innerHTML = lines.map((key, li) => {
        const text = lineText(li);
        let out = "";
        let pos = 0;
        words.forEach((w, wi) => {
          if (unknown[wi].line !== li) return;
          const at = text.indexOf(w, pos);
          if (at < 0) return;
          out += esc(text.slice(pos, at));
          out += `<span class="nz-mark" data-w="${wi}">${esc(w)}</span>`;
          pos = at + w.length;
        });
        out += esc(text.slice(pos));
        return `<p class="nz-line" data-line="${li}">${out}</p>`;
      }).join("");
    }

    function buildWords() {
      wordsEl.innerHTML = words.map((w, i) => `
        <button type="button" class="nz-word" data-w="${i}" aria-pressed="false"
          aria-label="${esc(w)}. Nežinomas žodis.">${esc(w)}</button>`).join("");
      wordsEl.querySelectorAll(".nz-word").forEach((b) => {
        b.addEventListener("click", () => choose(Number(b.dataset.w)));
      });
    }

    /* Būsena perpiešiama vietoje, o ne perkuriama: fokusas lieka ant to
       paties mygtuko, kurį vaikas ką tik paspaudė (LL-32). */
    function paint() {
      stage.querySelectorAll(".nz-mark").forEach((el) => {
        el.classList.toggle("is-done", solved.has(Number(el.dataset.w)));
      });
      stage.querySelectorAll(".nz-word").forEach((b) => {
        const i = Number(b.dataset.w);
        const done = solved.has(i);
        b.classList.toggle("is-done", done);
        b.setAttribute("aria-pressed", String(i === sel));
        b.setAttribute("aria-label", `${words[i]}. ${done ? "Jau supratai." : "Nežinomas žodis."}`);
      });
      stage.querySelectorAll(".nz-line").forEach((el) => {
        el.classList.toggle("is-open", Number(el.dataset.line) === openLine);
      });
      picEl.hidden = !picShown;
    }

    function choose(i) {
      sel = i;
      paint();
      api.readout(words[i]);
      api.speak(words[i], { rate: .72 });
      api.note(solved.has(i) ? "Šis žodis jau turi prasmę." : "Dabar pasirink pagalbą.");
    }

    function useCard(id) {
      const u = unknown[sel];
      const before = solved.size;
      if (id === "paveikslas") {
        picShown = true;
        /* Pagalba taikoma visam tekstui: jei paveikslėlis parodo daiktą,
           tas žodis paaiškėja net tada, kai vaikas klausė apie kitą. */
        unknown.forEach((x, i) => { if (x.by === "paveikslas") solved.add(i); });
      } else if (id === "sakinys") {
        const target = u.line + 1;
        if (target < lines.length) {
          openLine = target;
          unknown.forEach((x, i) => { if (x.by === "sakinys" && x.line + 1 === target) solved.add(i); });
        }
      } else {
        api.speak(words[sel], { rate: .58 });
      }

      const ok = solved.has(sel);
      const finishing = ok && solved.size === unknown.length && !reported;
      if (finishing) reported = true;

      const key = ok ? String(u.done) : String((u.miss && u.miss[id]) || "miss-bendra");
      const text = String(S[key] ?? "").trim();
      paint();
      if (text) {
        api.readout(text);
        api.speak(text);
      }
      /* Pastaba sako KĄ DARYTI, o ne kartoja pasakytą sakinį: 6–7 m.
         vaikas jos neperskaito, bet mokytojas mato, ar vaikas žino kitą
         žingsnį. Ketvirta būsena — kai pagalba išsprendė KITĄ žodį:
         kitaip ekrane vienas žodis žalias, o tekstas sako „dar neturi
         prasmės“, ir atrodo, kad modelis klysta (LL-33, LL-17). */
      api.note(finishing
        ? String(S.baigta ?? "")
        : (ok
          ? "Žodis dabar turi prasmę. Kuris žodis dar pilkas?"
          : (solved.size > before
            ? "Kitas žodis jau turi prasmę. Tavo pasirinktasis — dar ne."
            : "Žodis dar neturi prasmės. Rinkis kitą pagalbą.")));
      if (finishing) api.progress({ words: unknown.length });
    }

    function reset() {
      solved.clear();
      sel = 0;
      picShown = false;
      openLine = -1;
      reported = false;
      paint();
      const text = String(S["is-naujo"] ?? "").trim();
      api.readout(text);
      api.speak(text);
      api.note("Bakstelėk pilką žodį ir pasirink pagalbą.");
      const first = wordsEl.querySelector(".nz-word");
      if (first) first.focus({ preventScroll: true });
    }

    controls.querySelectorAll("[data-help]").forEach((b) => {
      b.addEventListener("click", () => useCard(String(b.dataset.help)));
    });
    controls.querySelector("#nz-reset").addEventListener("click", reset);

    buildText();
    buildWords();
    paint();
    const start = String(S.start ?? "").trim();
    api.readout(start);
    api.note("Bakstelėk pilką žodį ir pasirink pagalbą.");
    api.speak(start);

    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 16. Pokalbio eilė: kol vienas nebaigia, kitas nesupranta            */
/* ------------------------------------------------------------------ */
/* Modelis turi DU parametrus, ir abiejų pasekmė matoma tame pačiame
   rate:
     1) `mode`  — „pakaitomis“ (vienas baigia, tada kitas) arba „kartu“
        (abu tuo pačiu metu);
     2) `first` — kuris pradeda: Rūta ar Tomas.
   To paties keturių žodžių pokalbio replikos klojamos į juostą. Kai jos
   eina pakaitomis, kiekviena turi SAVO akimirką ir yra perskaitoma; kai
   abi geros klojamos tame pačiame laike, du žodžiai atsiduria viename
   langelyje ir susilieja — vaikas neatskirs nė vieno. Todėl sakinys
   „pokalbis vyksta pakaitomis“ turi prieš akis įrodymą, o ne paaiškinimą
   (LL-13: piešinys ir užrašas sutaria).

   Klaidinga nuostata: „kad tave suprastų, reikia kalbėti daugiau arba
   kartu su kitu“. Modelis rodo priešingai: suprantamumą lemia EILĖ, o ne
   žodžių kiekis — abiem atvejais žodžių keturi. Antras parametras
   (`first`) parodo, kad pokalbį tvarko ne tai, kas pradeda, o tai, kad
   niekas nekalba du kartu: abi tvarkos pakaitomis lieka skaitomos, o abi
   tvarkos „kartu“ virsta tuo pačiu susiliejusiu ruožu.

   KLausomasis kanalas (LL-225). Būsena „abu kalba kartu“ negroja dviejų
   įrašų, nes `assets/js/speech.js` turi vieną `<audio>` elementą (LL-145).
   Todėl kiekviena pora turi SAVO dvibalsį įrašą, kurį `scripts/generate_audio.py`
   sulieja iš tų pačių replikų (raktas ir dalys — `sim.config.together_audio`,
   vienas šaltinis abiem pusėms). Vaikas, paspaudęs „Paleisk“ režime „Kartu“,
   girdi abi replikas TĄ PAČIĄ akimirką — ir negali atskirti, kas ką sako.

   Ko modelis nedaro: neklausia vaiko apie jo paties elgesį ir neteisia
   „gerai/blogai“ — vaikas pats girdi ir mato, kuris pokalbis
   suprantamas. Jokio laikmačio ir jokios galutinės klaidos: būdą galima
   perjungti be galo.

   Pažanga žymima tik tada, kai vaikas išgirdo VISĄ juostą ABIEM būdais
   (LL-29): vienas būdas be kito neįrodo skirtumo, o modulio branduolys yra
   būtent palyginimas. „Iš naujo“ grąžina būseną pagal DABARTINĮ
   pasirinkimą, o ne praeitą (LL-17). Tekstai imami iš `sim.config` (LL-61),
   nes juos taria ir rodo tas pats šaltinis. */

const PE_STYLE_ID = "cc-pokalbio-eile-style";

/* Tempas, kuriuo grojama juosta. `speech.js` renkasi įrašo variantą pagal
   `rate <= 0.85` (lėtas `s`), o `generate_audio.py` tempo laiko tas pats
   šaltinis. 1 klasėje lėtas tempas yra akivaizdžiai aiškesnis, tad juosta
   grojama `s` variantu — ir pauzė tarp replikų skaičiuojama būtent jam
   (žr. `tick()`), kad niekas nebūtų nukerpama. */
const TAPE_RATE = 0.8;

const PE_CSS = `
.pe-wrap { width: 100%; max-width: 34rem; margin: 0 auto; display: flex; flex-direction: column; gap: .5rem; min-width: 0; }
.pe-scene { margin: 0; border: 3px solid var(--line); border-radius: var(--r-m); overflow: hidden; line-height: 0; }
.pe-scene svg { display: block; width: 100%; height: auto; }
.pe-tape { display: grid; gap: .45rem; min-width: 0; }
.pe-slot {
  display: grid; gap: .05rem; width: 100%; min-width: 0; min-height: 48px;
  padding: .4rem .7rem; border: 3px solid var(--line); border-radius: var(--r-s);
  background: var(--paper-2); color: var(--ink); font: inherit; text-align: left; cursor: pointer;
}
.pe-slot { min-width: 0; }
.pe-slot.is-now { border-color: var(--ink); box-shadow: 0 0 0 2px var(--line); }
.pe-who { font-size: .95rem; line-height: 1.2; font-weight: 800; color: var(--ink-soft); }
.pe-line { font-size: 1.05rem; line-height: 1.35; font-weight: 800; overflow-wrap: anywhere; }
/* Susiliejusi akimirka: dviejų žodžių raidės sumaišytos į vieną ruožą.
   Tai ne puošmena — taip juosta parodo, kad dviejų kalbėtojų žodžių
   nebeatskirsi (LL-13: piešinys ir sakinys sutaria). */
.pe-gib {
  background: repeating-linear-gradient(135deg, var(--line) 0 7px, var(--paper-2) 7px 14px);
  letter-spacing: .04em;
}
.pe-count { margin: 0; text-align: center; font-size: .98rem; line-height: 1.35; font-weight: 800; color: var(--ink-soft); }
.pe-modes { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
.pe-modes .btn { min-height: 48px; }
`;

function ensurePeStyle() {
  if (document.getElementById(PE_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = PE_STYLE_ID;
  style.textContent = PE_CSS;
  document.head.appendChild(style);
}

/* Scena: du vaikai vienas priešais kitą. „Kalbėjimo ženklas“ (trys taškai)
   rodomas TIK tam, kuris dabar kalba, todėl akimirką, kai kalba abu,
   vaikas pamato du ženklus iš karto — tai ta pati būsena, kurią juosta
   rodo susiliejusiais žodžiais. */
function peScene() {
  const dots = (x) => `<g fill="#ffffff" stroke="#8fa3b3" stroke-width="2">
      <circle cx="${x}" cy="96" r="3.4"/><circle cx="${x + 10}" cy="96" r="3.4"/>
      <circle cx="${x + 20}" cy="96" r="3.4"/></g>`;
  return `${art.defs("pe")}
    <rect x="0" y="0" width="320" height="170" rx="14" fill="url(#pe-sky)"/>
    ${art.cloud(56, 26, 0.9)}
    ${art.cloud(244, 34, 0.75)}
    ${art.hills(320, 122)}
    ${art.grass(38, 166, 1)}
    ${art.grass(280, 166, 1)}
    ${art.kid(106, 166, 1.15, "#3f5d8a", "#f2c9a0")}
    ${art.kid(214, 166, 1.15, "#c56a3f", "#e8bb92")}
    <g id="pe-a-mark" style="display:none">${dots(92)}</g>
    <g id="pe-b-mark" style="display:none">${dots(200)}</g>`;
}

const pokalbioEile = {
  mount({ stage, controls, api, config }) {
    ensurePeStyle();
    const esc = (s) => String(s ?? "").replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const say = (k) => String(S[k] ?? "").trim();
    const speakers = config.speakers && typeof config.speakers === "object" ? config.speakers : {};
    const modes = config.modes && typeof config.modes === "object" ? config.modes : {};
    const lines = config.word && typeof config.word === "object" ? config.word : {};
    const IDS = ["a", "b"];
    const nameOf = (w) => String((speakers[w] && speakers[w].name) || "").trim();
    const own = (w) => (Array.isArray(lines[w]) ? lines[w].map((t) => String(t ?? "").trim()).filter(Boolean) : []);

    /* Dvibalsiai įrašai. Poros raktas ir dalys imami TIK iš `sim.config`
       (`together_audio`) — tą patį sąrašą skaito `scripts/generate_audio.py`,
       kuris iš dalių įrašų sulieja dvibalsį failą. Jei pora čia susidėtų pagal
       savo taisyklę, o generatorius pagal kitą, `api.speak` prašytų teksto,
       kurio manifeste nėra, ir vaikas „Kartu“ girdėtų tylą arba naršyklės
       balsą — o vartai liktų žali. Todėl pora be įrašo yra KLAIDA modeliui, ne
       tyli atsarginė išeitis (LL-03, LL-37). */
    const together = (Array.isArray(config.together_audio) ? config.together_audio : [])
      .map((it) => ({
        key: String((it && it.key) || "").trim(),
        parts: (Array.isArray(it && it.parts) ? it.parts : []).map((p) => String(p ?? "").trim()).filter(Boolean),
      }))
      .filter((it) => it.key && it.parts.length >= 2);

    /* Modelis neturi prasmės be dviejų kalbėtojų, po dvi replikas ir be
       tekstų: kitaip juosta būtų tuščia, o mygtukai spaustų nieko (LL-03).
       Dvibalsių porų turi būti lygiai tiek, kiek porų bus juostoje — kitaip
       viena akimirka liktų be garso. */
    const pairCount = Math.min(own("a").length, own("b").length);
    const valid = IDS.every((w) => nameOf(w) && own(w).length >= 2)
      && together.length >= pairCount
      && ["start", "together", "turns", "done", "again", "play", "reset"].every((k) => say(k))
      && Boolean(String(modes.turns ?? "").trim()) && Boolean(String(modes.together ?? "").trim());

    if (!valid) {
      console.error("[pokalbio-eile] reikia dviejų kalbėtojų su dviem replikomis, „together_audio“ porų, „modes“ ir tekstų:", config);
      stage.innerHTML = `<p class="error-box">Pokalbio duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Pokalbio duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    let mode = "pakaitomis";   // 1 parametras: kaip kalba abu
    let first = "a";           // 2 parametras: kas pradeda
    let step = -1;             // kuri akimirka dabar skamba
    let playing = false;
    let reported = false;
    const heard = new Set();   // kuriuos būdus vaikas jau išklausė iki galo
    const timers = [];

    /* Akimirkos — vienintelis modelio išvedimas. Abi tvarkos ima TĄ PATĮ
       keturių replikų pokalbį, todėl žodžių skaičius nepasikeičia: keičiasi
       tik tai, ar dvi replikos turi tą pačią akimirką. `key` yra dvibalsio
       įrašo manifestinis raktas („kartu“ atveju) — vienintelis kelias, kuriuo
       `api.speak` gali groti abu balsus. */
    function moments() {
      const n = pairCount;
      if (mode === "kartu") {
        return Array.from({ length: n }, (_, i) => ({
          both: true, who: ["a", "b"], texts: [own("a")[i], own("b")[i]],
          key: (together[i] && together[i].key) || "",
        }));
      }
      const order = first === "a" ? ["a", "b"] : ["b", "a"];
      const out = [];
      for (let i = 0; i < n; i += 1) {
        order.forEach((w) => out.push({ both: false, who: [w], texts: [own(w)[i]], key: "" }));
      }
      return out;
    }

    stage.innerHTML = `
      <div class="pe-wrap">
        <figure class="pe-scene" role="img" aria-label="${esc(`${nameOf("a")} ir ${nameOf("b")} kalbasi vienas su kitu`)}">
          <svg viewBox="0 0 320 170">${peScene()}</svg>
        </figure>
        <div class="pe-tape" id="pe-tape" role="group" aria-label="Pokalbio juosta"></div>
        <p class="pe-count" id="pe-count"></p>
      </div>`;

    controls.innerHTML = `
      <div class="pe-modes" role="group" aria-label="Kaip kalba abu žmonės">
        <button class="btn secondary" type="button" data-mode="pakaitomis" aria-pressed="true">${esc(modes.turns)}</button>
        <button class="btn secondary" type="button" data-mode="kartu" aria-pressed="false">${esc(modes.together)}</button>
        <button class="btn" type="button" id="pe-play">${esc(say("play"))}</button>
      </div>
      <div class="pe-modes" role="group" aria-label="Kas pradeda pokalbį">
        <button class="btn ghost" type="button" data-first="a" aria-pressed="true">Pradeda ${esc(nameOf("a"))}</button>
        <button class="btn ghost" type="button" data-first="b" aria-pressed="false">Pradeda ${esc(nameOf("b"))}</button>
        <button class="btn ghost" type="button" id="pe-again">${esc(say("reset"))}</button>
      </div>`;

    const tapeEl = stage.querySelector("#pe-tape");
    const countEl = stage.querySelector("#pe-count");
    const playBtn = controls.querySelector("#pe-play");

    function paintMarks() {
      const list = moments();
      const cur = playing && step >= 0 && step < list.length ? list[step] : null;
      /* „Kartu“ būsenoje kalbėjimo ženklai rodomi ABUEMS iš karto — ta pati
         akimirka, kurią juosta rodo susiliejusiais žodžiais. */
      const allSpeak = mode === "kartu";
      IDS.forEach((w) => {
        const g = stage.querySelector(`#pe-${w}-mark`);
        if (!g) return;
        const on = allSpeak || Boolean(cur && cur.who.includes(w));
        g.style.display = on ? "" : "none";
      });
    }

    /* Dviejų žodžių raidės sumaišomos į vieną ruožą: būtent taip atrodo
       juosta, kai abu kalba tuo pačiu metu. Tai ne puošmena — be šito
       „kartu“ atrodytų kaip tvarkinga eilė, o modelis teigtų priešingai,
       negu rodo (LL-13, LL-33). `pe-gib` fonas ir raidžių tankis sako, kad
       čia nėra žodžių, kuriuos galėtum perskaityti. */
    function interleave(a, b) {
      const A = String(a).replace(/\s+/g, "");
      const B = String(b).replace(/\s+/g, "");
      let out = "";
      for (let k = 0; k < Math.max(A.length, B.length); k += 1) {
        out += (A[k] || "") + (B[k] || "");
      }
      return out;
    }

    function slotMarkup(m, i) {
      const now = playing && step === i;
      if (m.both) {
        return `<button class="pe-slot pe-gib${now ? " is-now" : ""}" type="button" data-slot="${i}"
          aria-label="Abu kalba tuo pačiu metu: ${esc(m.texts[0])} ir ${esc(m.texts[1])} — žodžiai susilieja, nė vieno neatskiri">
          <span class="pe-who">${esc(m.who.map(nameOf).join(" ir "))} — kartu</span>
          <span class="pe-line">${esc(interleave(m.texts[0], m.texts[1]))}</span>
        </button>`;
      }
      return `<button class="pe-slot${now ? " is-now" : ""}" type="button" data-slot="${i}"
        aria-label="${esc(`${nameOf(m.who[0])}: ${m.texts[0]}`)}">
        <span class="pe-who">${esc(nameOf(m.who[0]))}</span>
        <span class="pe-line">${esc(m.texts[0])}</span>
      </button>`;
    }

    /* Juostos perpiešimas naikina mygtukus, o naršyklė numeta fokusą į
       dokumento pradžią (LL-32). Todėl būsena keičiama vietoje: kai
       sąrašas tas pats, tik žymimos akimirkos. Juosta perkuriama tik tada,
       kai keičiasi pats modelio išvedimas (būdas ar pradininkas). */
    let paintedKey = "";

    function slotSignature(list) {
      return `${mode}|${first}|${list.map((m) => `${m.both ? "b" : "t"}:${m.texts.join("~")}`).join("|")}`;
    }

    function markNow() {
      tapeEl.querySelectorAll("[data-slot]").forEach((b) => {
        const i = Number(b.dataset.slot);
        b.classList.toggle("is-now", playing && step === i);
      });
      paintMarks();
    }

    function paint() {
      const list = moments();
      const key = slotSignature(list);
      /* Skaičius ekrane skaičiuojamas iš modelio, o ne rašomas ranka
         (LL-21): pasikeitus replikų skaičiui `sim.config` faile, sakinys
         pasikeičia pats. */
      const words = own("a").length + own("b").length;
      countEl.textContent = mode === "kartu"
        ? `Žodžių ${words} · akimirkų ${list.length} · kiekviena akimirka turi du žodžius.`
        : `Žodžių ${words} · akimirkų ${list.length} · kiekvienas žodis turi savo akimirką.`;
      controls.querySelectorAll("[data-mode]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
      });
      controls.querySelectorAll("[data-first]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.first === first));
      });
      playBtn.textContent = say("play");

      if (key === paintedKey) {
        markNow();
        return;
      }
      paintedKey = key;
      tapeEl.innerHTML = list.map((m, i) => slotMarkup(m, i)).join("");
      tapeEl.querySelectorAll("[data-slot]").forEach((b) => {
        b.addEventListener("click", () => {
          const m = moments()[Number(b.dataset.slot)];
          if (!m) return;
          if (m.both) {
            /* Įrodymas, o ne paaiškinimas: grojamas BŪTENT šios akimirkos
               dvibalsis įrašas, kuriame abi replikos prasideda tą pačią
               akimirką. Paaiškinimas lieka readout eilutėje (LL-247: skaitytojas
               ir klausytojas gauna tą patį įvykį, o ne skirtingus tekstus). */
            api.readout(say("together"));
            api.speak(m.key, { rate: TAPE_RATE });
            return;
          }
          api.readout(`${nameOf(m.who[0])}: ${m.texts[0]}`);
          api.speak(m.texts[0], { rate: TAPE_RATE });
        });
      });
      markNow();
    }

    function stop() {
      playing = false;
      step = -1;
      while (timers.length) clearTimeout(timers.pop());
    }

    function tick() {
      if (!playing) return;
      const list = moments();
      const m = list[step];
      if (!m) { finish(); return; }
      /* Kalbantysis įvardijamas TIK ten, kur jis vienas: dvibalsėje
         akimirkoje „Ieva: Labas, Matas!“ būtų netiesa, o vaikas dar ir
         perskaitytų repliką, kurios negirdi atskirai. Todėl „kartu“ eilutė
         pasako, kas kalba, o ne ką kuris sako (LL-247). */
      api.readout(m.both
        ? `${m.who.map(nameOf).join(" ir ")} — ${String(modes.together || "").toLowerCase()}`
        : `${nameOf(m.who[0])}: ${m.texts[0]}`);
      const body = m.both ? m.texts.reduce((a, b) => (String(a).length >= String(b).length ? a : b)) : m.texts[0];
      /* Grojamas BŪTENT tos akimirkos įrašas: „kartu“ — dvibalsis failas
         (abu balsai prasideda tą pačią akimirką), „pakaitomis“ — vienos
         replikos failas. Abu imami iš `sim.config` raktų, todėl kiekvienas
         turi savo garso įrašą. */
      api.speak(m.both ? m.key : body, { rate: TAPE_RATE });
      /* Pauzė tarp akimirkų. `api.speak` negrąžina trukmės, todėl ji
         įvertinama iš ILGIAUSIOS tame įraše esančios replikos ilgio (matuota:
         1 klasės sakinys `n` tempu ≈ 0,19 s raidei). Anksčiau buvo
         `900 + 55·raidžių` — dvigubai TRUMPIAU už patį įrašą, tad kiekviena
         replika buvo nukerpama vidury žodžio, o vaikas girdėdavo tik pradžias
         (dvibalsėje akimirkoje — net pustrečio karto trumpiau). Pauzė niekada
         trumpesnė už įrašą, o ilgesnė — sąmoningai: tyla tarp replikų yra tai,
         kas daro eilę girdimą. */
      const hold = Math.min(7000, 400 + String(body).length * 280);
      timers.push(setTimeout(() => {
        if (!playing) return;
        step += 1;
        if (step >= list.length) { finish(); return; }
        paint();
        tick();
      }, hold));
    }

    /* Tikslas pasiektas TIK DABAR ir TIK tada, kai vaikas išgirdo ABU būdus
       (LL-29, LL-17). Vienas būdas be kito dar neįrodo skirtumo — o skirtumas
       ir yra modulio branduolys. Todėl „done“ sakoma, kai abi žymos juostoje
       jau yra; kol trūksta vieno, sakoma, kurio dar reikia. */
    function finish() {
      playing = false;
      step = -1;
      if (mode === "kartu") heard.add("kartu"); else heard.add("pakaitomis");
      paint();
      const both = heard.has("kartu") && heard.has("pakaitomis");
      const text = both ? say("done") : say(mode === "kartu" ? "afterTogether" : "afterTurns");
      api.readout(text);
      api.note(text);
      api.speak(text);
      if (both && !reported) {
        reported = true;
        api.progress({ heard: [...heard].sort() });
      }
    }

    function play() {
      stop();
      /* Abu būdai grojami taip pat: akimirka po akimirkos. Režime „Kartu“
         kiekviena akimirka yra DVIEJŲ balsų įrašas, režime „Pakaitomis“ —
         vieno. Skirtumas vaikui girdimas, o ne paaiškinamas. */
      playing = true;
      step = 0;
      api.note("");
      paint();
      tick();
    }

    function setMode(next) {
      if (mode === next) return;
      mode = next;
      stop();
      paint();
      const text = say(next === "kartu" ? "together" : "turns");
      api.readout(text);
      api.note(text);
      api.speak(text);
    }

    function setFirst(next) {
      if (first === next) return;
      first = next;
      stop();
      paint();
      api.readout(say("turns"));
      api.speak(say("turns"));
    }

    controls.querySelectorAll("[data-mode]").forEach((b) => {
      b.addEventListener("click", () => setMode(String(b.dataset.mode)));
    });
    controls.querySelectorAll("[data-first]").forEach((b) => {
      b.addEventListener("click", () => setFirst(String(b.dataset.first)));
    });
    playBtn.addEventListener("click", play);
    controls.querySelector("#pe-again").addEventListener("click", () => {
      stop();
      paint();
      api.readout(say("again"));
      api.speak(say("again"));
    });

    paint();
    api.readout(say("start"));
    api.note(say("start"));
    api.speak(say("start"));

    return () => { stop(); };
  },
};

/* ------------------------------------------------------------------ */
/* 15. Kalbos srautas: kur baigiasi žodis                              */
/*                                                                     */
/* Modelis: juosta grojama VIENTISAI (vienas įrašas, be girdimos         */
/* pauzės), o ekrane raidės stovi be tarpų — „įnamus“. Vaikas            */
/* paspaudžia raidę, prieš kurią, jo manymu, prasideda antras žodis.    */
/* Atsakymą sprendžia PRASMĖ, o ne tyla: padalinta vieta teisinga tik    */
/* tada, kai ABI dalys yra žodžiai iš `config.words`. Todėl neteisingas  */
/* padalijimas duoda gabalą be prasmės („įna“), o ne „tylą, kurios       */
/* nepagavai“. Tai būtent ta nuostata, kad srautą galima dalyti iš       */
/* ausies: modelis parodo, kad ausis pauzės neranda, o prasmė — randa.  */
/*                                                                     */
/* Kodėl ne skiemenų įrašai iš eilės: kiekvienas atskiras mp3 turi       */
/* pradžios ir pabaigos tylą (150 ms + 60 ms), tad grojimas po vieną     */
/* PRIDĖTŲ pauzių, kurių kalboje nėra, ir modelis teigtų priešingai,     */
/* negu rodo (LL-33). Todėl grojamas tik visas sakinys, o padalijimas    */
/* rodomas raidėmis — ten, kur vaikas tikrai gali rodyti pirštu.         */
/* ------------------------------------------------------------------ */
const KS_STYLE_ID = "cc-kalbos-srautas-style";

const KS_CSS = `
.ks-wrap { width: 100%; min-width: 0; max-width: min(34rem, 100%); margin: 0 auto; }
.ks-tape {
  display: flex; flex-wrap: nowrap; align-items: center; justify-content: center;
  gap: 0; padding: .55rem .15rem; min-height: 4.4rem;
  border: 2px solid var(--line); border-radius: var(--r-m); background: var(--paper-2);
}
.ks-letter {
  /* Raidės dalijasi eilutės pločiu po lygiai: 6 raidžių juosta 360 px ekrane
     duoda ~50 px taikinį, 4 raidžių — ~75 px. Fiksuotas min-width čia netiko —
     „įmokyklą“ (8 raidės) traukdavo taikinį iki 27 px, o tai mažiau nei
     pusė standarto (§5). Todėl ilgiausia juosta — 6 raidės (žr. modelio
     komentarą), o plotis skaičiuojamas iš turimo. */
  flex: 1 1 0; min-width: 0; min-height: 56px; padding: .2rem 0; margin: 0;
  border: 0; border-radius: 6px; background: transparent;
  font-family: var(--font-head); font-weight: 900;
  font-size: clamp(1.15rem, 5.2vw, 1.6rem); line-height: 1; color: var(--ink);
  cursor: pointer;
}
.ks-letter[disabled] { cursor: default; opacity: 1; }
.ks-letter.ks-cut { box-shadow: inset 3px 0 0 0 var(--accent); }
.ks-letter:focus-visible { outline: 3px solid var(--sky); outline-offset: 1px; }
.ks-head {
  display: block; width: 100%; text-align: center; margin: 0 0 .3rem;
  font-size: clamp(.95rem, 3.4vw, 1.05rem); color: var(--ink-soft); font-weight: 800;
}
.ks-status { margin: .55rem 0 0; text-align: center; min-height: 2.6rem;
  font-size: clamp(.95rem, 3.6vw, 1.1rem); font-weight: 800; }
.ks-pieces { display: flex; flex-wrap: wrap; gap: .35rem; justify-content: center; padding: 0; margin: .15rem 0 0; list-style: none; }
.ks-piece { padding: .2rem .6rem; border: 2px solid var(--line); border-radius: 999px;
  font-family: var(--font-head); font-weight: 900; font-size: clamp(.95rem, 3.6vw, 1.1rem); }
.ks-piece.ok { border-color: var(--ok); }
.ks-dots { display: flex; gap: .35rem; justify-content: center; margin: .5rem 0 0; padding: 0; list-style: none; }
.ks-dot { width: .8rem; height: .8rem; border-radius: 50%; background: var(--line); }
.ks-dot.done { background: var(--ok); }
`;

function ensureKsStyle() {
  if (document.getElementById(KS_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = KS_STYLE_ID;
  style.textContent = KS_CSS;
  document.head.appendChild(style);
}

const kalbosSrautas = {
  mount({ stage, controls, api, config }) {
    ensureKsStyle();
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const say = (k) => String(S[k] ?? "").trim();
    const known = new Set((Array.isArray(config.words) ? config.words : []).map((w) => String(w ?? "").trim()).filter(Boolean));

    /* Juosta: `label` yra tariamas sakinys (su tarpu, kad balsas pasakytų du
       žodžius), o ekrane rodomas tas pats sakinys BE tarpų — būtent taip
       vaikas pamato, kad kalboje tarpų nėra, o rašte jie dedami.
       Ilgis ribojamas iki 6 raidžių NE dėl teksto, o dėl piršto: 360 px ekrane
       juostai lieka ~288 px, tad 6 raidės duoda 48 px taikinį (standarto §5
       riba), o 8 raidės — 36 px. Ilgesnė juosta būtų modelis, kurio vaikas
       negali tiksliai bakstelti (LL-06 šeima). Matuojama zonde T8. */
    const MAX_LETTERS = 6;
    const rawTapes = (Array.isArray(config.tapes) ? config.tapes : [])
      .map((t) => {
        const spoken = String((t && t.label) || "").trim().replace(/\s+/g, " ");
        return { spoken, stream: spoken.replace(/\s+/g, "") };
      });
    const tapes = rawTapes.filter((t) => t.spoken.length >= 4 && /\s/.test(t.spoken) && t.stream.length <= MAX_LETTERS);
    /* Per ilga juosta NĖRA tyliai numetama: kitaip modulyje liktų juosta,
       kurios vaikas niekada nepamatys, o `validate_content` ieškotų tik
       `config.tapes` rakto ir liktų žalias (LL-37, LL-03). */
    const dropped = rawTapes.filter((t) => !tapes.includes(t));
    if (dropped.length) {
      console.error(
        `[kalbos-srautas] juostos atsisakytos: ${dropped.map((t) => `„${t.spoken}“ (${t.stream.length} raidės, riba ${MAX_LETTERS})`).join(", ")} — ` +
        "ilgesnė juosta 360 px ekrane duoda mažesnį nei 48 px taikinį");
    }

    /* Kiekviena juosta turi būti išsprendžiama: bent viena vieta, po kurios
       ABI dalys yra žodžiai. Kitu atveju modelio negalima užbaigti (LL-03). */
    const cutsOf = (tape) => {
      const out = [];
      for (let i = 1; i < tape.stream.length; i += 1) {
        const left = tape.stream.slice(0, i);
        const right = tape.stream.slice(i);
        if (known.has(left) && known.has(right)) out.push(i);
      }
      return out;
    };

    const required = ["start", "play", "next", "again", "listen", "ask", "two", "twoYes",
      "leftNo", "rightNo", "bothNo", "done"];
    const valid = tapes.length >= 2
      && tapes.every((t) => cutsOf(t).length >= 1)
      && required.every((k) => say(k));

    if (!valid) {
      console.error("[kalbos-srautas] reikia bent 2 juostų su tarpu pavadinime, sprendžiamos vietos ir tekstų:", config);
      stage.innerHTML = `<p class="error-box">Juostų duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Juostų duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    let t = 0;              // kuri juosta
    let cut = 0;            // vaiko pasirinkta vieta (0 — dar nepasirinkta)
    const solved = new Set();
    let reported = false;

    const tape = () => tapes[t];

    stage.innerHTML = `
      <div class="ks-wrap">
        <p class="ks-head" id="ks-head"></p>
        <div class="ks-tape" id="ks-tape" role="group" aria-label="Juosta be tarpų"></div>
        <p class="ks-status" id="ks-status" role="status"></p>
        <ul class="ks-pieces" id="ks-pieces" aria-label="Padalintos dalys"></ul>
        <ul class="ks-dots" id="ks-dots" aria-label="Kiek juostų jau padalyta"></ul>
      </div>`;

    controls.innerHTML = `
      <button class="btn" id="ks-play" type="button">${esc(say("play"))}</button>
      <button class="btn secondary" id="ks-next" type="button">${esc(say("next"))}</button>
      <button class="btn ghost" id="ks-again" type="button">${esc(say("again"))}</button>`;

    const tapeEl = stage.querySelector("#ks-tape");
    const headEl = stage.querySelector("#ks-head");
    const statusEl = stage.querySelector("#ks-status");
    const piecesEl = stage.querySelector("#ks-pieces");
    const dotsEl = stage.querySelector("#ks-dots");
    const playBtn = controls.querySelector("#ks-play");
    const nextBtn = controls.querySelector("#ks-next");

    function paintDots() {
      dotsEl.innerHTML = tapes.map((_, i) => `<li class="ks-dot${solved.has(i) ? " done" : ""}"></li>`).join("");
    }

    function paintPieces() {
      const tr = tape();
      if (!cut) { piecesEl.innerHTML = ""; return; }
      const left = tr.stream.slice(0, cut);
      const right = tr.stream.slice(cut);
      const okL = known.has(left);
      const okR = known.has(right);
      piecesEl.innerHTML = [left, right].map((piece, k) => {
        const ok = k === 0 ? okL : okR;
        return `<li class="ks-piece${ok ? " ok" : ""}">${esc(piece)}</li>`;
      }).join("");
    }

    function paint() {
      const tr = tape();
      headEl.textContent = `Juosta ${t + 1} iš ${tapes.length}`;
      /* Tarpas žymimas RAIDĖS kraštu (border-left), o ne atskiru elementu:
         atskiras `<span>` atimdavo 7 px iš eilutės ir taikinys nukrisdavo
         žemiau 48 px (matuota: 48,8 → 46,3 px). Žyma neturi mažinti to, ką
         žymi (LL-24). */
      tapeEl.innerHTML = tr.stream.split("").map((ch, i) => {
        const cutHere = cut === i ? " ks-cut" : "";
        if (i === 0) return `<span class="ks-letter${cutHere}" aria-hidden="true">${esc(ch)}</span>`;
        return `<button class="ks-letter${cutHere}" type="button" data-i="${i}"
          aria-label="Dėk tarpą prieš raidę ${esc(ch)}">${esc(ch)}</button>`;
      }).join("");
      tapeEl.querySelectorAll("[data-i]").forEach((b) => {
        b.addEventListener("click", () => place(Number(b.dataset.i)));
      });
      paintPieces();
      paintDots();
      api.readout(cut ? say("ask") : say("listen"));
      api.note(cut ? "" : say("listen"));
    }

    function place(i) {
      const tr = tape();
      /* Išspręsta juosta nebejuda: kitaip žyma „padalyta“ liktų, o ekranas
         rodytų naują, neteisingą padalijimą — būsena prieštarautų įrašytai
         pažangai (LL-17). Vaikas gali klausyti dar kartą arba eiti toliau. */
      if (solved.has(t)) {
        api.note(say("solved"));
        api.speak(say("solved"));
        api.speak(tr.spoken, { rate: .8 });
        return;
      }
      /* LL-32: juosta perpiešiama, o naršyklė numestų fokusą į dokumento
         pradžią. Todėl įsimenama, kuri raidė buvo aktyvi, ir ji grąžinama. */
      const focused = document.activeElement;
      const focusAt = focused && tapeEl.contains(focused) && focused.dataset ? focused.dataset.i : null;
      cut = i;
      const left = tr.stream.slice(0, i);
      const right = tr.stream.slice(i);
      const okL = known.has(left);
      const okR = known.has(right);
      paint();
      if (focusAt != null) {
        const again = tapeEl.querySelector(`[data-i="${focusAt}"]`);
        if (again) again.focus({ preventScroll: true });
      }

      if (okL && okR) {
        solved.add(t);
        paintDots();
        statusEl.textContent = say("two");
        api.readout(`${say("two")} ${say("twoYes")}`);
        api.note(`${left} · ${right}`);
        /* Tas pats įrašas grojamas DAR KARTĄ: skirtumas tarp „vienas ilgas
           žodis“ ir „du žodžiai“ yra ne garse, o tame, ką vaikas pavadino. */
        api.speak(tr.spoken, { rate: .8 });
        if (solved.size === tapes.length && !reported) {
          reported = true;
          api.progress({ tapes: tapes.length });
          api.readout(say("done"));
          api.speak(say("done"));
        }
        return;
      }

      /* Klaida nėra galutinė: vieta lieka matoma kaip gabalai, o vaikas gali
         spausti kitą raidę. Pasakoma, KURI dalis nėra žodis, o ne kas yra
         teisinga (T3.1). */
      if (!okL && !okR) statusEl.textContent = say("bothNo");
      else if (!okL) statusEl.textContent = say("leftNo");
      else statusEl.textContent = say("rightNo");
      api.readout(statusEl.textContent);
      api.note("");
      api.speak(tr.spoken, { rate: .8 });
    }

    function play() {
      const tr = tape();
      api.readout(say("listen"));
      api.note(say("listen"));
      api.speak(tr.spoken, { rate: .8 });
    }

    function next() {
      const hadFocus = nextBtn === document.activeElement;
      t = (t + 1) % tapes.length;
      cut = 0;
      statusEl.textContent = "";
      paint();
      /* LL-32: mygtukas lieka tame pačiame elemente, todėl fokusas
         neprarandamas; grąžiname jį tik jei jis buvo sąmoningai perkeltas. */
      if (hadFocus) nextBtn.focus({ preventScroll: true });
    }

    function restart() {
      const hadFocus = nextBtn === document.activeElement;
      t = 0;
      cut = 0;
      solved.clear();
      statusEl.textContent = "";
      paint();
      if (hadFocus) nextBtn.focus({ preventScroll: true });
      api.readout(say("start"));
      api.note(say("listen"));
    }

    playBtn.addEventListener("click", play);
    nextBtn.addEventListener("click", next);
    controls.querySelector("#ks-again").addEventListener("click", restart);

    paint();
    api.readout(say("start"));
    api.note(say("start"));
    api.speak(say("start"));

    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* Garsas turi savo vietą: kuri vieta pasikeitė                        */
/*                                                                     */
/* Modelis: vaikas girdi pirmą žodį ir mato jo paveikslėlį bei raides,  */
/* tada išgirsta antrą žodį, kuris skiriasi TIK VIENU garsu. Jis turi    */
/* bakstelti tą vietą. Užduotis neturi prasmės be ausies, todėl:        */
/*  * antras žodis iš pradžių NERAŠOMAS — jo raidės parodomos tik po    */
/*    dviejų nepavykusių bandymų (T3.2 kopėčios), tad modelis veikia ir */
/*    kurčiam vaikui, bet ne iš karto ir ne vietoj klausymo;            */
/*  * pavienis garsas NETARIAMAS (foundations/garsas-ir-laikas:          */
/*    sintezatorius „s“ perskaito kaip „es“) — tariami tik žodžiai;      */
/*  * skirtumo vieta NĖRA įrašyta modulio JSON: ji išvedama iš raidžių,  */
/*    kad du šaltiniai negalėtų išsiskirti (LL-21).                     */
/* ------------------------------------------------------------------ */
const GV_STYLE_ID = "cc-garso-vieta-style";

const GV_CSS = `
.gv-wrap { width: 100%; min-width: 0; max-width: min(34rem, 100%); margin: 0 auto; text-align: center; }
.gv-head { margin: 0 0 .35rem; font-size: clamp(.95rem, 3.4vw, 1.05rem); font-weight: 800; color: var(--ink-soft); }
.gv-cards { display: flex; gap: .5rem; justify-content: center; align-items: stretch; }
.gv-card { flex: 1 1 0; min-width: 0; margin: 0; padding: .35rem .25rem; border: 2px solid var(--line);
  border-radius: var(--r-m); background: var(--paper-2); }
.gv-card figcaption { margin: .1rem 0 0; font-size: clamp(.92rem, 4vw, 1rem); font-weight: 800; color: var(--ink-soft); }
.gv-emoji { display: block; font-size: clamp(2.2rem, 11vw, 3rem); line-height: 1.15; min-height: 1.2em; }
.gv-word { display: flex; flex-wrap: nowrap; gap: 0; justify-content: center; margin: .55rem 0 0;
  padding: .3rem .2rem; border: 2px solid var(--line); border-radius: var(--r-m); background: var(--paper-2); }
.gv-word[hidden] { display: none; }
.gv-word-b { margin-top: .3rem; border-style: dashed; }
.gv-letter { flex: 1 1 0; min-width: 0; min-height: 56px; padding: .15rem 0; margin: 0; border: 0;
  border-radius: 6px; background: transparent; font-family: var(--font-head); font-weight: 900;
  font-size: clamp(1.15rem, 5.2vw, 1.6rem); line-height: 1; color: var(--ink); cursor: pointer; }
span.gv-letter { display: flex; align-items: center; justify-content: center; cursor: default; min-height: 44px; }
.gv-letter[disabled] { opacity: 1; cursor: default; }
.gv-letter.gv-right { box-shadow: inset 0 -4px 0 0 var(--ok); }
.gv-letter:focus-visible { outline: 3px solid var(--sky); outline-offset: 1px; }
.gv-status { margin: .5rem 0 0; min-height: 2.6rem; font-size: clamp(.95rem, 3.6vw, 1.1rem); font-weight: 800; }
.gv-dots { display: flex; gap: .35rem; justify-content: center; margin: .45rem 0 0; padding: 0; list-style: none; }
.gv-dot { width: .8rem; height: .8rem; border-radius: 50%; background: var(--line); }
.gv-dot.done { background: var(--ok); }
`;

function ensureGvStyle() {
  if (document.getElementById(GV_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = GV_STYLE_ID;
  style.textContent = GV_CSS;
  document.head.appendChild(style);
}

const garsoVieta = {
  mount({ stage, controls, api, config }) {
    ensureGvStyle();
    const esc = (s) => String(s ?? "").replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const say = (k) => String(S[k] ?? "").trim();

    /* Piršto riba (kaip `kalbos-srautas`): 360 px ekrane raidžių juostai
       lieka ~288 px, tad 6 raidės duoda 48 px taikinį, 7 — 41 px (LL-06). */
    const MAX_LETTERS = 6;
    const MIN_LETTERS = 3;

    const raw = Array.isArray(config.pairs) ? config.pairs : [];
    const pairs = raw.map((p) => {
      const a = String((p && p.first && p.first.word) || "").trim();
      const b = String((p && p.second && p.second.word) || "").trim();
      const A = Array.from(a);
      const B = Array.from(b);
      const diff = [];
      if (A.length === B.length) A.forEach((ch, k) => { if (ch !== B[k]) diff.push(k); });
      return {
        a, b, A, B, diff,
        emojiA: String((p && p.first && p.first.emoji) || "").trim(),
        emojiB: String((p && p.second && p.second.emoji) || "").trim(),
      };
    });

    const REQUIRED = ["start", "first", "second", "next", "again", "ask", "wait",
      "same", "help", "right", "solved", "done"];
    const missing = REQUIRED.filter((k) => !say(k));
    /* Poros duomenys privalo būti tikri: vienodo ilgio, be tarpų ir lygiai
       VIENU skirtumu. Kitu atveju modelis ieškotų skirtumo, kurio nėra, o
       skyrius liktų neišsprendžiamas (LL-03, LL-28). */
    const bad = pairs.filter((p) => !p.emojiA || !p.emojiB
      || p.A.length < MIN_LETTERS || p.A.length > MAX_LETTERS
      || p.A.length !== p.B.length || p.diff.length !== 1
      || /\s/.test(p.a) || /\s/.test(p.b));
    const dupes = pairs.length !== new Set(pairs.map((p) => `${p.a}|${p.b}`)).size;

    if (bad.length || dupes || pairs.length < 3 || missing.length) {
      console.error(
        "[garso-vieta] reikia bent 3 porų (vienodo ilgio, lygiai vienu skirtumu, 3–6 raidės), "
        + `paveikslėlių ir tekstų: ${REQUIRED.join(", ")}; blogos poros: `
        + `${bad.map((p) => `„${p.a}“/„${p.b}“ (${p.diff.length} skirtumai, ${p.A.length}/${p.B.length} raidės)`).join(", ") || "—"}`
        + `; trūksta tekstų: ${missing.join(", ") || "—"}`, config);
      stage.innerHTML = `<p class="error-box">Porų duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Porų duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    let at = 0;                    // kuri pora
    const solved = new Set();      // išspręstos poros
    const tries = new Map();       // pora → nepavykusių bandymų skaičius
    const heardB = new Set();      // kurių antrų žodžių paveikslėlis jau atskleistas
    let status = "";               // grįžtamasis ryšys — apie veiksmą (T5.1)
    let reported = false;

    stage.innerHTML = `
      <div class="gv-wrap">
        <p class="gv-head" id="gv-head"></p>
        <div class="gv-cards">
          <figure class="gv-card">
            <span class="gv-emoji" id="gv-emoji-a" aria-hidden="true"></span>
            <figcaption id="gv-cap-a">pirmas žodis</figcaption>
          </figure>
          <figure class="gv-card">
            <span class="gv-emoji" id="gv-emoji-b" aria-hidden="true"></span>
            <figcaption id="gv-cap-b"></figcaption>
          </figure>
        </div>
        <div class="gv-word" id="gv-word" role="group" aria-label="Pirmo žodžio raidės"></div>
        <div class="gv-word gv-word-b" id="gv-word-b" role="group" aria-label="Antro žodžio raidės" hidden></div>
        <p class="gv-status" id="gv-status" role="status"></p>
        <ul class="gv-dots" id="gv-dots" aria-label="Kiek porų jau išspręsta"></ul>
      </div>`;

    controls.innerHTML = `
      <button class="btn" id="gv-first" type="button" style="min-height:52px">${esc(say("first"))}</button>
      <button class="btn secondary" id="gv-second" type="button" style="min-height:52px">${esc(say("second"))}</button>
      <button class="btn secondary" id="gv-next" type="button" style="min-height:48px">${esc(say("next"))}</button>
      <button class="btn ghost" id="gv-again" type="button" style="min-height:48px">${esc(say("again"))}</button>`;

    const headEl = stage.querySelector("#gv-head");
    const emojiA = stage.querySelector("#gv-emoji-a");
    const emojiB = stage.querySelector("#gv-emoji-b");
    const capB = stage.querySelector("#gv-cap-b");
    const wordEl = stage.querySelector("#gv-word");
    const wordBEl = stage.querySelector("#gv-word-b");
    const statusEl = stage.querySelector("#gv-status");
    const dotsEl = stage.querySelector("#gv-dots");
    const firstBtn = controls.querySelector("#gv-first");
    const secondBtn = controls.querySelector("#gv-second");
    const nextBtn = controls.querySelector("#gv-next");

    const pair = () => pairs[at];

    function paintDots() {
      dotsEl.innerHTML = pairs.map((_, k) => `<li class="gv-dot${solved.has(k) ? " done" : ""}"></li>`).join("");
    }

    /* Antro žodžio raidės rodomos TIK po dviejų nepavykusių bandymų arba po
       teisingo atsakymo. Iki tol jos būtų atsakymas, perskaitytas akimis —
       modelis mokytų ne klausyti, o lyginti raides (T2.2, LL-22 šeima). */
    function paintB(mark) {
      const p = pair();
      const show = solved.has(at) || (tries.get(at) || 0) >= 2;
      wordBEl.hidden = !show;
      if (!show) { wordBEl.innerHTML = ""; return; }
      wordBEl.innerHTML = p.B.map((ch, k) => {
        const cls = mark && k === p.diff[0] ? " gv-right" : "";
        return `<span class="gv-letter${cls}">${esc(ch)}</span>`;
      }).join("");
    }

    function paint(keepFocus = false) {
      const p = pair();
      const active = keepFocus && document.activeElement && document.activeElement.dataset
        ? document.activeElement.dataset.i : null;
      headEl.textContent = `Pora ${at + 1} iš ${pairs.length}`;
      emojiA.textContent = p.emojiA;
      emojiB.textContent = heardB.has(at) ? p.emojiB : "?";
      capB.textContent = heardB.has(at) ? "antras žodis" : "dar negirdėjai";

      wordEl.innerHTML = p.A.map((ch, k) => {
        const cls = solved.has(at) && k === p.diff[0] ? " gv-right" : "";
        return `<button class="gv-letter${cls}" type="button" data-i="${k}"
          aria-label="${k + 1} raidė: ${esc(ch)}. Bakstelk, jei čia pasikeitė garsas.">${esc(ch)}</button>`;
      }).join("");
      wordEl.querySelectorAll("[data-i]").forEach((b) => {
        b.addEventListener("click", () => place(Number(b.dataset.i)));
      });

      paintB(true);
      paintDots();
      statusEl.textContent = status;

      if (active != null) {
        const again = wordEl.querySelector(`[data-i="${active}"]`);
        if (again) again.focus({ preventScroll: true });
      }
      api.readout(solved.has(at) ? say("solved") : say("ask"));
      api.note(status && !solved.has(at) ? status : "");
    }

    function revealB() {
      heardB.add(at);
      paint();
      api.speak(pair().b, { rate: .8 });
    }

    function place(k) {
      const p = pair();
      if (solved.has(at)) {
        status = say("solved");
        paint();
        api.note(say("solved"));
        api.speak(say("solved"));
        api.speak(p.a, { rate: .8 });
        return;
      }
      /* Pirmas žodis dar negirdėtas arba antras negirdėtas — atsakymas
         neturėtų prasmės. Vietoj tylios užrakto pranešama, ką daryti (LL-04). */
      if (!heardB.has(at)) {
        status = say("wait");
        heardB.add(at);
        paint();
        api.note(say("wait"));
        api.speak(say("wait"));
        api.speak(p.b, { rate: .8 });
        return;
      }

      const right = k === p.diff[0];
      if (right) {
        solved.add(at);
        status = say("right");
        paint();
        api.note(`${p.a} → ${p.b}`);
        api.readout(`${say("right")} ${p.a} → ${p.b}`);
        api.speak(say("right"));
        api.speak(p.b, { rate: .8 });
        if (solved.size === pairs.length && !reported) {
          reported = true;
          api.progress({ pairs: pairs.length });
          api.readout(say("done"));
          api.speak(say("done"));
        }
        return;
      }

      /* Klaida — ne nuosprendis (P3). Pasakoma, kad ŠIOJE vietoje garsai
         sutampa; kas yra teisinga, neįvardijama (T3.1). Po antro bandymo
         parodomos antro žodžio raidės — tai modelio žingsnis, o ne atsakymo
         paryškinimas (T3.2). */
      const n = (tries.get(at) || 0) + 1;
      tries.set(at, n);
      status = n >= 2 ? say("help") : say("same");
      paint(true);
      api.note(status);
      api.speak(status);
      api.speak(p.a, { rate: .8 });
    }

    function next() {
      at = (at + 1) % pairs.length;
      status = "";
      paint();
      if (solved.size === pairs.length) {
        status = say("done");
        paint();
        api.note(say("done"));
        api.speak(say("done"));
        return;
      }
      api.note(solved.has(at) ? say("solved") : "");
    }

    function restart() {
      at = 0;
      solved.clear();
      tries.clear();
      heardB.clear();
      status = say("start");
      paint();
      api.note(say("start"));
      api.readout(say("start"));
      api.speak(say("start"));
    }

    firstBtn.addEventListener("click", () => {
      const had = document.activeElement === firstBtn;
      api.speak(pair().a, { rate: .8 });
      status = `Pirmas žodis: ${pair().a}`;
      paint();
      if (had) firstBtn.focus({ preventScroll: true });
    });
    secondBtn.addEventListener("click", () => {
      const had = document.activeElement === secondBtn;
      revealB();
      if (had) secondBtn.focus({ preventScroll: true });
    });
    nextBtn.addEventListener("click", () => {
      const had = document.activeElement === nextBtn;
      next();
      if (had) nextBtn.focus({ preventScroll: true });
    });
    controls.querySelector("#gv-again").addEventListener("click", restart);

    status = say("start");
    paint();
    api.readout(say("start"));
    api.note(say("start"));
    api.speak(say("start"));

    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 13. Kas parašyta tekste: tekstas atsako ne į visus klausimus        */
/* ------------------------------------------------------------------ */
/* Modelis: TEKSTAS NEKEIČIAMAS klausimams — keičiama tik tai, kuri
   kortelė įdėta į tekstą. Tas pats keturių sakinių tekstas į vieną
   klausimą atsako, į kitą ne, o trečias klausimas atrodo atsakomas,
   nes jame minimas tas pats žmogus — bet atsakymo nėra.

   Kodėl modelis, o ne sakinys: nebuvimo negalima nupiešti. Paveikslėlis
   rodo tai, kas yra; tuštumos jis nerodo. Todėl vienintelis būdas
   įsitikinti, kad „vardo nėra“, yra peržiūrėti visus sakinius — ir tai
   daroma ekrane, ne atmintyje (žr. foundations/nera-ir-neirodyta).

   Būsena išvedama, o ne įrašyta: `answered(q) = q.control || card.answers === q.id`.
   Jei config suderintas kitaip, komponentas nepiešia klaidingos būsenos,
   o pasako žodžiais (LL-25: sąlyga, kurią modelis turi, o užduotis pamiršo).

   Klaidingos nuostatos, kurias modelis laužo:
     1) „jei klausia, vadinasi, tekste atsakymas yra“;
     2) „sakinys, kuriame minimas tas pats daiktas, yra atsakymas“ —
        mėlynos striukės kortelė mini Tomą, bet nė vieno klausimo neatsako;
     3) „kai tekste nėra, reikia spėti“ — trečias lygiavertis variantas
        „Tekstas to nesako“ nėra baudžiamas ir nėra „kita“ parinktis.

   Pažanga žymima VIENĄ kartą, kai peržiūrėti visi klausimai IR įdėtos
   visos kortelės (LL-17, LL-29), o spėjimas įrašomas pirma ir
   palyginamas su tuo, ką vaikas rado (LL-15, T5.1). */

const kptStem = (s) => String(s ?? "").toLowerCase().trim().replace(/^[„"']+|[.,!?;:„"']+$/g, "").slice(0, 6);

const kasParasytaTekste = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    const title = String(config.title ?? "").trim();
    const noLine = String(config.noLine ?? "").trim();
    const lines = (Array.isArray(config.lines) ? config.lines : [])
      .filter((l) => l && String(l.text ?? "").trim())
      .map((l) => ({ id: String(l.id ?? ""), text: String(l.text).trim() }));
    const questions = (Array.isArray(config.questions) ? config.questions : [])
      .filter((q) => q && q.id && String(q.label ?? "").trim() && String(q.quote ?? "").trim());
    const cards = (Array.isArray(config.cards) ? config.cards : [])
      .filter((c) => c && c.id && String(c.text ?? "").trim());
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const say = (k, fallback = "") => String(S[k] ?? fallback).trim();

    /* Kortelė be `answers` ir be `absent` negali įrodyti, kad neatsako —
       todėl tokia konfigūracija atmetama, o ne piešiama (LL-37). */
    const cardsOk = cards.every((c) => (c.answers === null || c.answers === undefined
      ? Array.isArray(c.absent) && c.absent.length > 0
      : questions.some((q) => q.id === c.answers)));
    const valid = lines.length >= 2 && questions.length >= 2 && cards.length >= 1
      && noLine && say("predict") && cardsOk;

    if (!valid) {
      console.error("[kas-parasyta-tekste] reikia „noLine“, bent 2 sakinių, 2 klausimų su „label“ ir „quote“ bei kortelių su „answers“ arba „absent“", config);
      stage.innerHTML = `<p class="error-box">Teksto duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Teksto duomenys nesuderinti.");
      note("");
      return () => {};
    }

    const byCard = new Map(cards.map((c) => [c.id, c]));
    const baseUnanswered = questions.filter((q) => !q.control).length;
    const CARD_AT = Math.min(2, lines.length);   // kortelė įsiterpia po antro sakinio

    let prediction = null;      // "all" | "notAll" | null
    let selected = null;        // klausimo id
    const marks = new Map();    // klausimo id -> "found" | "nothing"
    const checked = new Set();  // `${qid}:${lineIdx}` — sakiniai, kuriuos vaikas jau tikrino
    const usedCards = new Set();
    let placed = null;          // kortelės id, kuri šiuo metu tekste
    let compared = false;
    let reported = false;
    /* Pastabos buferis. Palyginimas su spėjimu ir pabaigos sakinys atsiranda
       tame pačiame žingsnyje, o `note()` perrašo visą eilutę. Be buferio
       antrasis kvietimas nutrintų pirmąjį — taip pranykdavo būtent tas
       Grįžtamasis ryšys, dėl kurio spėjimas ir buvo įrašytas (LL-230). */
    let noteBuf = [];
    function note(text) {
      noteBuf = [String(text ?? "").trim()].filter(Boolean);
      api.note(noteBuf.join(" "));
    }
    function addNote(text) {
      const t = String(text ?? "").trim();
      if (!t || noteBuf.includes(t)) return;
      noteBuf.push(t);
      api.note(noteBuf.join(" "));
    }

    const shownLines = () => {
      const out = lines.map((l) => ({ ...l, kind: "base" }));
      if (placed && byCard.has(placed)) {
        out.splice(CARD_AT, 0, { id: `card:${placed}`, text: byCard.get(placed).text, kind: "card" });
      }
      return out;
    };

    /* Atsakymas išvedamas iš DABARTINĖS būsenos: kontrolinis klausimas
       atsakomas visada, kitas — tik tada, kai tekste yra jį atsakanti kortelė. */
    const answered = (q) => Boolean(q.control) || Boolean(placed && byCard.get(placed) && byCard.get(placed).answers === q.id);

    const contains = (lineText, q) => lineText.toLowerCase().includes(kptStem(q.quote));

    /* Žyma galioja TIK tol, kol ją pagrindžia DABARTINIS tekstas (LL-17).
       „Rasta“ turi išnykti, kai atsakymą davusios kortelės nebeliko, o
       „neatsako“ — kai kortelė klausimą padarė atsakomą. Abi kryptys
       rašomos VIENOJE vietoje: anksčiau perskaičiuota buvo tik neigiama
       pusė, tad išėmus kortelę klausimas liko „atsakyta“ be atsakymo
       tekste, o pabaigos sąlyga skaičiavo žymos buvimą, ne atsakymo
       buvimą (LL-282). Grąžina atšauktų žymų klausimus — kad ekranas
       galėtų pasakyti, kas dingo kartu su kortele. */
    function reconcile() {
      const dropped = [];
      for (const q of questions) {
        const m = marks.get(q.id);
        if (!m) continue;
        const here = answered(q) && shownLines().some((l) => contains(l.text, q));
        if (m === "found" ? here : !here) continue;
        marks.delete(q.id);
        for (const key of [...checked]) if (key.startsWith(`${q.id}:`)) checked.delete(key);
        dropped.push(q);
      }
      /* Atšaukta žyma reiškia, kad pabaigos sąlyga vėl netenkinama: be šio
         nustatymo `announceDone()` liktų „įvykdytas“ ir vaikas antrą kartą
         nebegalėtų teisingai užbaigti (LL-29, LL-282). Tas pats galioja
         palyginimui su spėjimu — jis buvo pasakytas apie tekstą, kurio
         dabar nebėra. */
      if (dropped.length) { reported = false; compared = false; }
      return dropped;
    }

    function paint(focus) {
      const rows = shownLines();
      stage.innerHTML = `
        <div style="width:100%;min-width:0;max-width:min(40rem, 100%);display:grid;gap:.6rem">
          <p id="kpt-predict" style="margin:0;text-align:center;font-family:var(--font-head);font-weight:900;font-size:16px;line-height:1.3;overflow-wrap:anywhere">${esc(say("predict"))}</p>
          <div id="kpt-guess" role="group" aria-label="Tavo spėjimas" style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap"></div>
          <div style="border:3px solid var(--line);border-radius:var(--r-m);background:#fffdf6;padding:.6rem .6rem .5rem">
            ${title ? `<p style="margin:0 0 .4rem;text-align:center;font-family:var(--font-head);font-weight:900;letter-spacing:.04em;font-size:14px;text-transform:uppercase;color:var(--ink-soft);overflow-wrap:anywhere">${esc(title)}</p>` : ""}
            <div id="kpt-lines" role="group" aria-label="Teksto sakiniai" style="display:grid;gap:.4rem"></div>
          </div>
          <div id="kpt-ask" role="group" aria-label="Klausimai" style="display:grid;gap:.4rem"></div>
          <button class="btn secondary" id="kpt-nothing" type="button" style="min-height:52px;font-size:16px;width:100%;overflow-wrap:anywhere">${esc(noLine)}</button>
        </div>`;

      controls.innerHTML = `
        <div style="display:grid;gap:.5rem;width:100%;min-width:0">
          <p style="margin:0;text-align:center;font-size:16px;color:var(--ink-soft)">Kortelės į tekstą</p>
          <div id="kpt-cards" role="group" aria-label="Kortelės" style="display:grid;gap:.5rem"></div>
        </div>
        <button class="btn secondary" id="kpt-again" type="button">Iš naujo</button>`;

      paintGuess();
      paintLines(rows);
      paintQuestions();
      paintCards();
      controls.querySelector("#kpt-again").addEventListener("click", reset);
      stage.querySelector("#kpt-nothing").addEventListener("click", onNothing);
      restoreFocus(focus);
    }

    function paintGuess() {
      const wrap = stage.querySelector("#kpt-guess");
      if (!wrap) return;
      const opts = [["all", say("allYes", "Į visus klausimus")], ["notAll", say("allNo", "Ne į visus")]];
      wrap.innerHTML = opts.map(([key, label]) => `
        <button class="btn ${prediction === key ? "" : "secondary"}" type="button" data-guess="${key}"
          aria-pressed="${prediction === key ? "true" : "false"}"
          style="min-height:52px;font-size:16px;overflow-wrap:anywhere">${esc(label)}</button>`).join("");
      wrap.querySelectorAll("[data-guess]").forEach((b) => {
        b.addEventListener("click", () => {
          prediction = b.dataset.guess;
          paintGuess();
          api.readout(String(prediction === "all" ? say("allYes") : say("allNo")));
          note(String(say("start")));
          const first = stage.querySelector("#kpt-ask [data-q]");
          if (first && typeof first.focus === "function") first.focus({ preventScroll: true });
        });
      });
    }

    function paintLines(rows) {
      const wrap = stage.querySelector("#kpt-lines");
      wrap.innerHTML = rows.map((l, i) => {
        const q = questions.find((x) => x.id === selected);
        const tried = q ? checked.has(`${q.id}:${l.id}`) : false;
        const found = q && marks.get(q.id) === "found" && contains(l.text, q);
        const mark = l.kind === "card" ? "✚ " : "";
        return `
        <button class="btn secondary" type="button" data-line="${esc(l.id)}"
          aria-label="Sakinys ${i + 1}: ${esc(l.text)}${l.kind === "card" ? " (kortelė)" : ""}"
          style="display:block;width:100%;min-height:48px;text-align:left;padding:.5rem .65rem;line-height:1.35;white-space:normal;overflow-wrap:anywhere;font-size:16px;${found ? "box-shadow:inset 0 0 0 4px var(--ok);" : ""}${tried && !found ? "border-style:dashed;" : ""}">
          <span aria-hidden="true" style="display:inline-block;margin-right:.4rem;font-weight:900;color:var(--ink-soft)">${i + 1}</span>${mark}${esc(l.text)}
        </button>`;
      }).join("");
      wrap.querySelectorAll("[data-line]").forEach((b) => {
        b.addEventListener("click", () => onLine(b.dataset.line));
      });
    }

    function paintQuestions() {
      const wrap = stage.querySelector("#kpt-ask");
      wrap.innerHTML = questions.map((q) => {
        const m = marks.get(q.id);
        const tag = m === "found" ? "✓" : (m === "nothing" ? "–" : "");
        return `
        <button class="btn ${selected === q.id ? "" : "secondary"}" type="button" data-q="${esc(q.id)}"
          aria-pressed="${selected === q.id ? "true" : "false"}"
          aria-label="Klausimas: ${esc(q.label)}${m === "found" ? ", atsakyta" : m === "nothing" ? ", tekstas neatsako" : ""}"
          style="display:block;width:100%;min-height:48px;text-align:left;padding:.5rem .65rem;line-height:1.35;white-space:normal;overflow-wrap:anywhere;font-size:16px">
          <span aria-hidden="true" style="font-weight:900;margin-right:.35rem">${tag}</span>${esc(q.label)}
        </button>`;
      }).join("");
      wrap.querySelectorAll("[data-q]").forEach((b) => {
        b.addEventListener("click", () => selectQuestion(b.dataset.q));
      });
    }

    function paintCards() {
      const wrap = controls.querySelector("#kpt-cards");
      wrap.innerHTML = cards.map((c) => `
        <button class="btn ${placed === c.id ? "" : "secondary"}" type="button" data-card="${esc(c.id)}"
          aria-pressed="${placed === c.id ? "true" : "false"}"
          style="min-height:56px;text-align:left;padding:.55rem .65rem;line-height:1.35;white-space:normal;overflow-wrap:anywhere;font-size:16px">${esc(c.text)}</button>`).join("");
      wrap.querySelectorAll("[data-card]").forEach((b) => {
        b.addEventListener("click", () => onCard(b.dataset.card));
      });
    }

    function restoreFocus(sel) {
      if (!sel) return;
      const el = stage.querySelector(sel) || controls.querySelector(sel);
      if (el && typeof el.focus === "function") el.focus({ preventScroll: true });
    }

    /* Fokusas po veiksmo grįžta į TĄ PATĮ klausimą, o ne į pirmą sąraše —
       kitaip vaikas, atsakęs į trečią klausimą, atsiduria prie pirmo ir
       negali suprasti, kur jis yra (LL-32). */
    function focusQ(qid) {
      const el = stage.querySelector(`#kpt-ask [data-q="${CSS.escape(qid)}"]`);
      if (el && typeof el.focus === "function") el.focus({ preventScroll: true });
    }

    function selectQuestion(qid) {
      if (!prediction) {
        note(String(say("start")));
        api.readout(String(say("predict")));
        return;
      }
      selected = qid;
      const q = questions.find((x) => x.id === qid);
      paint();
      focusQ(qid);
      api.readout(q.label);
      api.speak(q.label, { rate: .85 });
      note(marks.has(qid) ? String(say("same")) : "Perskaityk visus sakinius ir spausk tą, kuris atsako.");
    }

    function onLine(lineId) {
      if (!selected) {
        note("Pirma pasirink klausimą.");
        const first = stage.querySelector("#kpt-ask [data-q]");
        if (first && typeof first.focus === "function") first.focus({ preventScroll: true });
        return;
      }
      const q = questions.find((x) => x.id === selected);
      if (!q) return;
      if (marks.has(q.id)) {
        note("Šis klausimas jau peržiūrėtas. Pasirink kitą.");
        return;
      }
      const row = shownLines().find((l) => l.id === lineId);
      if (!row) return;
      checked.add(`${q.id}:${lineId}`);

      if (answered(q) && contains(row.text, q)) {
        marks.set(q.id, "found");
        selected = null;
        paint();
        focusQ(q.id);
        const tail = compareSuffix();
        api.readout(`${say("found")} „${q.quote}“${tail}`);
        if (!tail) note("Atsakymas yra sakinyje, ne galvoje.");
        announceDone();
        return;
      }

      const all = shownLines().every((l) => checked.has(`${q.id}:${l.id}`));
      paint();
      const same = stage.querySelector(`#kpt-lines [data-line="${CSS.escape(lineId)}"]`);
      if (same && typeof same.focus === "function") same.focus({ preventScroll: true });
      if (all) {
        note("Peržiūrėjai visus sakinius. Jei atsakymo nėra, pasakyk: tekstas jo nesako.");
        api.readout(String(say("notHere")));
      } else {
        note(String(say("notHere")));
        api.readout(String(say("notHere")));
      }
    }

    function onNothing() {
      if (!selected) {
        note("Pirma pasirink klausimą.");
        const first = stage.querySelector("#kpt-ask [data-q]");
        if (first && typeof first.focus === "function") first.focus({ preventScroll: true });
        return;
      }
      const q = questions.find((x) => x.id === selected);
      if (!q) return;
      if (marks.has(q.id)) {
        note("Šis klausimas jau peržiūrėtas. Pasirink kitą.");
        return;
      }
      if (answered(q)) {
        /* Ne bauda: tas pats sakinys, kurį vaikas palietė, paaiškinamas dar
           kartą (LL-33). Tekstas lieka ekrane, tad atsakymą galima rasti. */
        api.readout("Vienas sakinys vis dėlto atsako į šį klausimą.");
        note("Perskaityk sakinius dar kartą. Vienas jų atsako.");
        return;
      }
      marks.set(q.id, "nothing");
      selected = null;
      paint();
      focusQ(q.id);
      const tail = compareSuffix();
      api.readout(`${String(say("nothing"))}${tail}`);
      if (!tail) note("Tekstas to nesako. Tai irgi atsakymas.");
      announceDone();
    }

    function onCard(cardId) {
      const card = byCard.get(cardId);
      if (!card) return;
      placed = placed === cardId ? null : cardId;
      if (placed) usedCards.add(cardId);
      /* Žymos perskaičiuojamos pagal DABARTINĮ tekstą ABIEMIS kryptimis:
         „tekstas neatsako“ atšaukiama, kai klausimas tapo atsakomas, o
         „rasta“ — kai atsakymą davusios kortelės nebeliko (LL-17, LL-282).
         Anksčiau perskaičiuota buvo tik neigiama pusė, todėl išėmus kortelę
         klausimas liko „✓ atsakyta“, nors atsakymo tekste nebebuvo. */
      const lost = reconcile();
      const answersTo = placed ? questions.find((q) => q.id === card.answers) : null;
      paint();
      const again = controls.querySelector(`#kpt-cards [data-card="${CSS.escape(cardId)}"]`);
      if (again && typeof again.focus === "function") again.focus({ preventScroll: true });
      api.readout(String(say("inserted")));
      const gone = lost.length
        ? ` Dingo atsakymas: ${lost.map((q) => `„${q.label}“`).join(", ")}.`
        : "";
      note(placed
        ? (answersTo
          ? `${say("inserted")} Tekstas dabar sako: ${card.text}${gone}`
          : `Kortelė tekste yra, bet nė vieno klausimo ji neatsako.${gone}`)
        : `Kortelė išimta. Tekstas liko toks, koks buvo be jos.${gone}`);
      announceDone();
    }

    /* Palyginimas su spėjimu — vieną kartą, kai peržiūrėti VISI ne kontroliniai
       klausimai. Grąžina PRIEDĄ tai pačiai eilutei, o ne atskirą tekstą: jei
       palyginimas rašomas atskiru kvietimu, jis užrašo ką tik rastą atsakymą ir
       vaikas nebesupranta, ką pasiekė (LL-230 — du kanalai, kurių sutapimo
       niekas neligina). Skaičius skaičiuojamas iš config, tad nepersensta
       (LL-21). */
    function compareSuffix() {
      if (compared || !prediction) return "";
      const open = questions.filter((q) => !q.control);
      if (!open.every((q) => marks.has(q.id))) return "";
      compared = true;
      const right = prediction === "notAll";
      /* Skaičius skaičiuojamas iš config, o ne įrašytas sakinyje: jei
         `sim.config` turės tris ne kontrolinius klausimus, sakinys su
         įrašytu „du“ meluotų (LL-21). Todėl `sentences` neturi skaičiaus,
         o jį prideda ši eilutė. */
      const words = ["", "Vienas", "Du", "Trys", "Keturi", "Penki"];
      const count = words[open.length] || String(open.length);
      /* Pastaba PERRAŠOMA, o ne papildoma: prieš tai ten stovėjo nurodymas
         „perskaityk sakinius“, kuris šiuo metu jau atliktas. Palyginimas yra
         vienintelis to žingsnio turinys — kitaip vaikas skaito du skirtingus
         sakinius apie tą patį veiksmą (LL-230). */
      note(`${count} ${open.length === 1 ? "klausimas liko" : "klausimai liko"} be atsakymo.`);
      return ` ${String(right ? say("rightPred") : say("wrongPred"))}`;
    }

    /* Pažanga žymima vieną kartą, kai peržiūrėti VISI klausimai IR įdėtos
       VISOS kortelės (LL-17, LL-29). Didelės eilutės NEperrašo: joje turi likti
       tai, ką vaikas ką tik rado — „baigta“ ten užgožtų atsakymą ir vaikas
       pamatytų rezultatą vietoj įrodymo (LL-230). Todėl baigtis pasakoma
       pastaboje, o pažanga įrašoma tyliai. */
    function announceDone() {
      if (reported) return;
      /* `marks.has()` čia yra TEISINGA tik todėl, kad žyma egzistuoja TIK
         tol, kol ją pagrindžia dabartinis tekstas (`reconcile()`). Jei kada
         nors atsiras kelias, kuris rašo žymą aplenkdamas `reconcile()`, ši
         eilutė vėl pradės skaičiuoti praeitį ir vaikas gaus `simDone: true`
         be atsakymo tekste (LL-17, LL-282). Sąlyga apie tekstą, ne apie
         žemėlapį, neturi atsirasti atskirai. */
      const allSeen = questions.every((q) => marks.has(q.id));
      const allCards = cards.every((c) => usedCards.has(c.id));
      if (!allSeen || !allCards) return;
      reported = true;
      api.progress({ questions: questions.length, cards: cards.length });
      addNote(String(say("done")));
    }

    function reset() {
      prediction = null;
      selected = null;
      marks.clear();
      checked.clear();
      usedCards.clear();
      placed = null;
      compared = false;
      /* `reported` valdo ne tik api.progress, bet ir baigties sakinį
         `announceDone()`. Neišvalius jo, antras pilnas ciklas grįžta
         tyliai ir vaikas nebesulaukia „Peržiūrėjai visus klausimus ir
         visas korteles.“, nors peržiūrėjo viską (LL-17, LL-29). */
      reported = false;
      paint();
      const g = stage.querySelector("#kpt-guess [data-guess]");
      if (g && typeof g.focus === "function") g.focus({ preventScroll: true });
      api.readout(String(say("again")));
      note(String(say("start")));
    }

    paint();
    api.readout(String(say("predict")));
    note(String(say("start")));
    api.speak(String(say("predict")), { rate: .85 });
    return () => {};
  },
};

/* ------------------------------------------------------------------ */
/* 18. Kalbos vartojimo tyrimas: kuris žodis kartojasi dažniausiai    */
/* ------------------------------------------------------------------ */
const kalbosVartojimoTyrimas = {
  mount({ stage, controls, api, config }) {
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    const lines = (Array.isArray(config.lines) ? config.lines : [])
      .filter((l) => l && Array.isArray(l.words) && l.words.length)
      .map((l, li) => ({
        id: String(l.id ?? `s${li + 1}`),
        words: l.words.map((w) => String(w ?? "").trim()).filter(Boolean),
      }));
    const guesses = (Array.isArray(config.guess) ? config.guess : [])
      .filter((g) => g && String(g.id ?? "").trim() && String(g.label ?? "").trim())
      .map((g) => ({ id: String(g.id).trim(), label: String(g.label).trim() }));
    const S = config.sentences && typeof config.sentences === "object" ? config.sentences : {};
    const say = (k, fallback = "") => String(S[k] ?? fallback).trim();
    const truthId = String(config.truth ?? "").trim();

    /* Žodžiai numeruojami VIENĄ kartą, o sakinio ribos lieka atskirai:
       lentelė skaičiuoja iš to paties sąrašo, iš kurio piešiamas tekstas,
       todėl ekrane rodomas žodis ir suskaičiuotas žodis negali išsiskirti. */
    const tokens = [];
    const lineTokens = lines.map((line) => line.words.map((word) => {
      const idx = tokens.length;
      tokens.push({ word, line: line.id });
      return idx;
    }));

    const valid = tokens.length >= 4 && guesses.length >= 2
      && guesses.some((g) => g.id === truthId)
      && say("question") && say("done") && say("chosen") && say("guessLock");

    if (!valid) {
      console.error("[kalbos-vartojimo-tyrimas] reikia bent 4 žodžių, 2 spėjimų, „truth“ ir sentences.*", config);
      stage.innerHTML = `<p class="error-box">Tyrimo duomenys nesuderinti.</p>`;
      controls.innerHTML = "";
      api.readout("Tyrimo duomenys nesuderinti.");
      api.note("");
      return () => {};
    }

    let guessId = null;      // pasirinkto spėjimo id
    const counted = new Set(); // suskaičiuotų žodžių indeksai
    let reported = false;    // api.progress — tik suskaičiavus visus žodžius
    let focusSel = "";       // kurį elementą atkurti po perpiešimo (LL-32)

    const allCounted = () => counted.size === tokens.length;

    function groups() {
      const rows = new Map();
      for (const [idx, t] of tokens.entries()) {
        if (!rows.has(t.word)) rows.set(t.word, { word: t.word, count: 0 });
        if (counted.has(idx)) rows.get(t.word).count += 1;
      }
      return [...rows.values()];
    }

    /* Dažniausias žodis išvedamas iš skaičių, o ne iš konfigūracijos
       `truth`: jei tekstas pasikeistų, ekranas ir toliau sakytų tiesą. */
    function result() {
      const rows = groups().filter((r) => r.count > 0);
      const max = rows.reduce((m, r) => Math.max(m, r.count), 0);
      const top = rows.filter((r) => r.count === max && max > 0);
      return { rows, max, top };
    }

    const guessLabel = (id) => {
      const g = guesses.find((x) => x.id === id);
      return g ? g.label : "";
    };

    function verdictFor(g, res) {
      if (res.top.length > 1) return say("tie");
      const winner = res.top[0].word;
      if (g && g.label === winner) return say("right");
      if (g && say(`why_${g.id}`)) return say(`why_${g.id}`);
      return say("wrong");
    }

    function paint() {
      const rows = result().rows;
      const res = result();
      const all = allCounted();
      const showTable = rows.length > 0;

      const tokensHtml = lineTokens.map((indices) => `<p style="margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:.3rem;line-height:1.4">${
        indices.map((i) => {
          const done = counted.has(i);
          const locked = !guessId;
          return `<button type="button" class="btn secondary" data-token="${i}" aria-pressed="${done}" aria-label="Žodis ${esc(tokens[i].word)}" style="min-height:48px;padding:.35rem .55rem;font-size:clamp(1rem,4vw,1.15rem);${done ? "border-color:var(--ok);opacity:.78" : ""}${locked ? ";opacity:.65" : ""}">${done ? "✓ " : ""}${esc(tokens[i].word)}</button>`;
        }).join("")
      }<span aria-hidden="true">.</span></p>`).join("");

      const tableHtml = showTable
        ? `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:.35rem">${rows.map((r) => {
            const isTop = all && res.top.some((t) => t.word === r.word);
            return `<li style="display:flex;align-items:center;gap:.45rem;flex-wrap:wrap;font-size:clamp(1rem,4vw,1.1rem)"><span style="font-weight:900">${esc(r.word)}</span><span aria-hidden="true" style="letter-spacing:.08em">${"●".repeat(r.count)}</span><span style="font-weight:700">${r.count}</span>${isTop ? `<span style="font-weight:700">${esc(say("most"))}</span>` : ""}</li>`;
          }).join("")}</ul>`
        : `<p style="margin:0;color:var(--ink-soft)">${esc(say("tableEmpty"))}</p>`;

      stage.innerHTML = `
        <div style="width:100%;min-width:0;max-width:min(40rem,100%);display:grid;gap:.55rem">
          <p id="kvt-q" style="margin:0;text-align:center;font-family:var(--font-head);font-weight:900;font-size:clamp(1.05rem,4.4vw,1.25rem);line-height:1.3;overflow-wrap:anywhere">${esc(say("question"))}</p>
          <div id="kvt-guess" role="group" aria-label="${esc(say("guessTitle"))}" style="display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap">
            ${guesses.map((g) => {
              const chosen = guessId === g.id;
              return `<button type="button" class="btn secondary" data-guess="${esc(g.id)}" aria-pressed="${chosen}" aria-label="Spėjimas: ${esc(g.label)}" style="min-height:48px;padding:.4rem .7rem;font-size:clamp(1rem,4vw,1.1rem);${chosen ? "border-color:var(--ok);font-weight:900" : ""}">${chosen ? "✓ " : ""}${esc(g.label)}</button>`;
            }).join("")}
          </div>
          <div id="kvt-text" aria-label="${esc(say("textTitle"))}" style="border:3px solid var(--line);border-radius:var(--r-m);background:#fffdf6;padding:.6rem;display:grid;gap:.4rem">${tokensHtml}</div>
          <div style="display:grid;gap:.3rem">
            <p style="margin:0;font-weight:700;font-size:.95rem;color:var(--ink-soft)">${esc(say("tableTitle"))}</p>
            <div id="kvt-table">${tableHtml}</div>
          </div>
        </div>`;

      controls.innerHTML = `<button type="button" class="btn secondary" data-reset aria-label="${esc(say("reset"))}" style="min-height:48px">${esc(say("reset"))}</button>`;

      stage.querySelectorAll("[data-guess]").forEach((b) => b.addEventListener("click", () => {
        const id = b.dataset.guess;
        if (counted.size > 0 && guessId) {
          /* Spėjimas įrašytas iki skaičiavimo: keisti jo nebeleidžiama,
             o priežastis pasakoma, vietoj tylios užrakto (LL-04). */
          api.note(say("guessLocked"));
          api.speak(say("guessLocked"));
          return;
        }
        guessId = id;
        api.speak(guessLabel(id));
        api.note(say("chosen"));
        api.readout(`${say("chosen")} ${guessLabel(id)}.`);
        focusSel = '[data-token="0"]';
        paint();
      }));

      stage.querySelectorAll("[data-token]").forEach((b) => b.addEventListener("click", () => {
        const i = Number(b.dataset.token);
        if (!guessId) {
          api.note(say("guessLock"));
          api.speak(say("guessLock"));
          return;
        }
        if (counted.has(i)) {
          api.note(say("counted"));
          api.speak(say("counted"));
          return;
        }
        counted.add(i);
        api.speak(tokens[i].word);

        if (!allCounted()) {
          const msg = `${say("progress")} ${counted.size} / ${tokens.length}.`;
          api.note(msg);
          api.readout(msg);
        } else {
          const res = result();
          const g = guesses.find((x) => x.id === guessId);
          const verdict = verdictFor(g, res);
          const conclusion = res.top.length > 1
            ? `${say("done")} ${say("tie")}`
            : `${say("done")} ${say("most")}: ${res.top[0].word} (${res.max}).`;
          api.note(`${verdict} ${conclusion}`);
          api.readout(`${verdict} ${conclusion}`);
          api.speak(verdict);
          /* Pažanga žymima tik suskaičiavus VISUS žodžius (LL-29):
             vieno žodžio paspaudimas dar ne išvada. */
          if (!reported) {
            reported = true;
            api.progress({ words: tokens.length, most: res.top.map((r) => r.word) });
          }
        }
        focusSel = `[data-token="${i}"]`;
        paint();
      }));

      controls.querySelector("[data-reset]").addEventListener("click", () => {
        counted.clear();
        api.note(say("resetNote"));
        api.readout(say("resetNote"));
        api.speak(say("resetNote"));
        focusSel = "[data-reset]";
        paint();
      });

      if (focusSel) {
        const el = stage.querySelector(focusSel) || controls.querySelector(focusSel);
        if (el) el.focus();
        focusSel = "";
      }
    }

    paint();
    api.readout(say("question"));
    api.note(say("start"));
    api.speak(say("start"));
    return () => {};
  },
};

export const SIMS = {
  "kas-parasyta-tekste": kasParasytaTekste,
  "kalbos-vartojimo-tyrimas": kalbosVartojimoTyrimas,
  "garso-vieta": garsoVieta,
  "garso-raides": garsoRaides,
  "skiemenu-jungimas": skiemenuJungimas,
  "sakinio-zodziai": sakinioZodziai,
  "kaip-zmones-sveikinasi": kaipZmonesSveikinasi,
  "plakatas-ir-informacija": plakatasIrInformacija,
  "garso-juosta": garsoJuosta,
  "oro-kelias": oroKelias,
  "dvibalsiu-takas": dvibalsiuTakas,
  "teksto-klausimas": tekstoKlausimas,
  "pasakojimo-vidurys": pasakojimoVidurys,
  "zinute-skaitytojui": zinuteSkaitytojui,
  "veikejas-pagal-teksta": veikejasPagalTeksta,
  "nezinomas-zodis": nezinomasZodis,
  "pokalbio-eile": pokalbioEile,
  "kalbos-srautas": kalbosSrautas,
};
