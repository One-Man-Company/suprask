/**
 * Turinio ir simuliacijų registras.
 * Visas turinys — grynas JSON, kad jį galėtų kurti, tikrinti ir papildyti agentai
 * nekeisdami platformos kodo. Nauja simuliacija registruojama vienoje vietoje.
 */

export const BASE = "./content/lt/";

const cache = new Map();

/* Tie patys failai, bet jau išspręsti. `cache` laiko pažadus (tinka `await`),
 * o `loaded` — JSON objektus, kurių reikia sinchroniniam skaitymui: pažangos
 * modulis internete negali laukti (`progress.js` → `renameMap`).
 */
const loaded = new Map();

async function getJSON(path) {
  if (cache.has(path)) return cache.get(path);
  const p = fetch(BASE + path, { cache: "no-cache" }).then(async (r) => {
    if (!r.ok) throw new Error(`Nepavyko įkelti ${path} (${r.status})`);
    const data = await r.json();
    loaded.set(path, data);
    return data;
  });
  cache.set(path, p);
  return p;
}

export const loadGrades = () => getJSON("grades.json");
export const loadGradeIndex = (grade) => getJSON(`grade-${String(grade).padStart(2, "0")}/index.json`);
export const loadModule = (file) => getJSON(file);

/** Rekomenduojamas mokymosi kelias; jei failo nėra — null (ne klaida). */
export async function loadPath(grade) {
  try {
    return await getJSON(`grade-${String(grade).padStart(2, "0")}/path.json`);
  } catch {
    return null;
  }
}

/**
 * Senas modulio ID → dabartinis, iš visų jau įkeltų `index.json` įrašų, kurie
 * turi `renamed_from` (KURINIO-STANDARTAS §7).
 *
 * Sinchroninis, nes `progress.js` skaito pažangą sinchroniškai. Indeksą
 * puslapis įsikelia prieš bet kurį pažangos skaitymą (`app.js` laukia
 * `loadGradeIndex`), todėl žemėlapis tuo metu jau pilnas. Kol indeksas
 * neįkeltas, grąžinamas tuščias žemėlapis — tada nieko nekeičiama ir
 * neprarandama.
 */
export function renameMap() {
  const map = new Map();
  for (const doc of loaded.values()) {
    if (!doc || !Array.isArray(doc.strands)) continue;
    for (const strand of doc.strands) {
      const modules = strand && Array.isArray(strand.modules) ? strand.modules : [];
      for (const m of modules) {
        if (!m || !m.id || !Array.isArray(m.renamed_from)) continue;
        for (const old of m.renamed_from) {
          if (typeof old === "string" && old && old !== m.id) map.set(old, m.id);
        }
      }
    }
  }
  return map;
}

/* ---------- simuliacijų registras ---------- */
import * as calba from "./sims/calba.js";
import * as matematika from "./sims/matematika.js";
import * as geometrija from "./sims/geometrija.js";
import * as pasaulis from "./sims/pasaulis.js";
import * as technologijos from "./sims/technologijos.js";
import * as zaidimai from "./sims/zaidimai.js";
import * as muzika from "./sims/muzika.js";
import * as gyvenimas from "./sims/gyvenimas.js";
import * as daile from "./sims/daile.js";
import * as dorinis from "./sims/dorinis.js";
import * as uzdavinys from "./sims/uzdavinys.js";

const SIMS = Object.assign({}, calba.SIMS, matematika.SIMS, geometrija.SIMS, pasaulis.SIMS, technologijos.SIMS, zaidimai.SIMS, muzika.SIMS, gyvenimas.SIMS, daile.SIMS, dorinis.SIMS, uzdavinys.SIMS);

export function getSim(id) {
  return SIMS[id] || null;
}

export function simIds() {
  return Object.keys(SIMS).sort();
}

/**
 * Simuliacijos API, kurį gauna kiekviena simuliacija.
 * Palengvina vienodą garsą, pranešimus ir būsenos išsaugojimą.
 */
export function makeSimApi({ speak, readout, note, moduleId, onProgress, controls }) {
  return {
    speak,
    readout: (t) => { if (readout) readout.textContent = t; },
    note: (t) => { if (note) note.textContent = t; },
    progress: (payload) => { if (onProgress) onProgress(moduleId, payload); },

    /**
     * Tekstinis atsakymo laukas. Kiekviena užduotis, kuri prašo „pasakyk“,
     * privalo turėti ir įrašymo galimybę: tylioje klasėje, be mikrofono ar
     * nedrįstant garsiai kalbėti vaikas turi galėti atsakyti raštu.
     * Grąžina { input, remove }.
     *
     * Tuščia įvestis NĖRA reikšmė (LL-252, pasiūlymas #60243). Anksčiau
     * `onValue` gaudavo `""`, o `Number("")` yra `0` — todėl simuliacija,
     * kuri ima skaičių, negalėjo atskirti „vaikas neatsakė“ nuo „vaikas
     * atsakė 0“. Kiekviena tokia simuliacija turėjo saugotis pati, o
     * nepasaugojusi (16-lygybe-svarstykles, 14-pinigai) tyliai registruodavo
     * sąmoningą spėjimą, kurio vaikas nepadarė. Taisyklė gyvena vienoje
     * vietoje: helperis `onValue` tuščiai įvesčiai NEKVIEČIA, o paaiškina
     * lauke ir grąžina į jį fokusą — užraktas niekada nėra tylus (LL-04,
     * LL-32).
     */
    ask({ label = "Atsakymas", type = "number", submitLabel = "Gerai", emptyNote, onValue } = {}) {
      if (!controls) return { input: null, remove() {} };
      const wrap = document.createElement("div");
      wrap.className = "sim-ask";
      wrap.innerHTML =
        `<label class="sr-only" for="sim-ask-${moduleId}">${label}</label>` +
        `<input id="sim-ask-${moduleId}" type="${type}" inputmode="${type === "number" ? "numeric" : "text"}" ` +
        `placeholder="${label}" autocomplete="off">` +
        `<button class="btn secondary" type="button">${submitLabel}</button>`;
      controls.appendChild(wrap);
      const input = wrap.querySelector("input");
      const button = wrap.querySelector("button");

      /* Paaiškinimas (`api.note`) yra paprastas `<p>` be `aria-live`, tad
         ekrano skaitytuvas jo nepaskelbtų pats. Todėl jis pririšamas prie
         lauko kaip `aria-describedby`: kai fokusas grįžta į lauką, skaitytuvas
         perskaito ir tai, ko trūksta, o ne tik etiketę. */
      if (note && note.id) input.setAttribute("aria-describedby", note.id);

      /* Paaiškinimas — `api.note` kanalas, ne `readout`: readout yra
         simuliacijos išvada, o čia dar nieko neįvyko. Sakinys trumpas, nes
         jį skaito 6–7 m. vaikas, ir jis sako, KĄ daryti, o ne ką vaikas
         padarė blogai (T5.1). */
      const emptyMessage = () => {
        if (typeof emptyNote === "string" && emptyNote.trim()) return emptyNote;
        return type === "number"
          ? "Įrašyk skaičių, pavyzdžiui 3."
          : "Laukas tuščias. Įrašyk atsakymą.";
      };

      /* Skaičiaus laukas be nė vieno skaitmens (`""`, `"-"`, `" "`, `"abc"`)
         yra ta pati būsena kaip tuščias laukas: `Number("")` ir
         `Number("-".replace(/[^0-9]/g,""))` abu duoda `0`, tad be šios
         patikros „neatsakiau“ virsta sąmoningu atsakymu `0` (LL-252). */
      const answered = (value) => (type === "number" ? /[0-9]/.test(value) : value.length > 0);

      const send = () => {
        const value = input.value.trim();
        if (!answered(value)) {
          if (note) note.textContent = emptyMessage();
          input.focus({ preventScroll: true });
          return;
        }
        if (typeof onValue === "function") onValue(value);
      };
      button.addEventListener("click", send);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); send(); } });
      return { input, remove: () => wrap.remove() };
    },
  };
}
