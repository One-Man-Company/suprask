/**
 * Bendra iliustracijų kalba simuliacijoms.
 *
 * Kodėl atskiras modulis: anksčiau kiekviena scena piešė savo stačiakampius,
 * todėl tos pačios „saulės“ ir „žemės“ atrodė skirtingai, o vaikams jos buvo
 * plokščios ir neaiškios (žr. pamoka LL-13). Dabar forma, spalva ir šešėlis
 * aprašyti vienoje vietoje, o scenos tik surenka jas į kompoziciją.
 *
 * Taisyklės:
 *  - jokių išorinių resursų (jokių nuorodų į paveikslėlius, šriftus, CDN);
 *  - viskas → grynas SVG tekstas, kad veiktų be tinklo ir be build'o;
 *  - spalvos iš kintamųjų ten, kur jos keičiasi pagal būseną.
 */

/**
 * Erdvinių kūnų spalvos. Visi kūnai piešiami ta pačia palete: vaikas kūną
 * atpažįsta iš formos, o ne iš spalvos (LL-13, prieinamumo taisyklė).
 */
const SOLID = {
  front: "#f6c86e",
  side: "#dfa74a",
  top: "#ffe2a8",
  edge: "#6d4a1c",
  under: "#5a3d16",
};

const P = {
  skyTop: "#bfe3f7",
  skyBottom: "#eaf6fd",
  skyWinter: "#cfe4f2",
  skyAutumn: "#f6e0c3",
  sun: "#ffc542",
  sunGlow: "#ffd976",
  cloud: "#ffffff",
  hill: "#a8cf8c",
  hillDark: "#8fbb72",
  soil: "#8b5e3c",
  soilDark: "#6f4630",
  soilLight: "#a3714c",
  pot: "#cd7f4f",
  potDark: "#b0663a",
  potLight: "#e0a077",
  stem: "#3f8f3a",
  leaf: "#59b95a",
  flower: "#f2708a",
  flowerCore: "#ffc94d",
  water: "#7cc6ec",
  waterDark: "#4d9fd1",
  wood: "#b07b4a",
  woodDark: "#8a5c33",
  snow: "#ffffff",
};

/* Svarstyklių geometrija — VIENA vieta, iš kurios skaičiuoja ir rėmas, ir
 * lėkštės padėtis. Jei piešinys ir turinio vieta ėmė atskirus skaičius, dėžutė
 * pakibtų šalia lėkštės, o sakinys teigtų, kad ji ant jos (LL-03, LL-13). */
const BALANCE = { half: 104, column: 118, hang: 46, tilt: 0.17, pan: 28 };

/* `clipPath` id skaitliukas. `squish()` piešiamas kelis kartus tame pačiame
 * puslapyje (trys medžiagos po kelis bandymus), o du vienodi SVG `id` tame
 * pačiame dokumente reiškia, kad `url(#…)` susieja NE tą formą: vidinė
 * tekstūra būtų kerpama pagal pirmo (medžio) luito kontūrą. Todėl id turi
 * skaitliuką, ne tik medžiagos vardą. */
let SQ_SEQ = 0;

/* Bliko gradiento skaitliukas. `surface()` piešiamas kelis kartus tame
 * pačiame puslapyje (trys medžiagos po kelis apšvietimus), o du vienodi
 * `radialGradient` id tame pačiame dokumente reikštų, kad antras blikas
 * gauna pirmo spalvą. Todėl id turi skaitliuką. */
let SH_SEQ = 0;

export const art = {
  /** Gradientai ir šešėliai. `id` turi būti unikalus puslapyje. */
  defs(id) {
    return `<defs>
      <linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${P.skyTop}"/><stop offset="1" stop-color="${P.skyBottom}"/>
      </linearGradient>
      <linearGradient id="${id}-winter" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${P.skyWinter}"/><stop offset="1" stop-color="#eef7fd"/>
      </linearGradient>
      <linearGradient id="${id}-autumn" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${P.skyAutumn}"/><stop offset="1" stop-color="#fdf3e4"/>
      </linearGradient>
      <radialGradient id="${id}-glow">
        <stop offset="0" stop-color="${P.sunGlow}" stop-opacity=".85"/>
        <stop offset="1" stop-color="${P.sunGlow}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${id}-soil" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${P.soilLight}"/><stop offset="1" stop-color="${P.soilDark}"/>
      </linearGradient>
      <linearGradient id="${id}-water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${P.water}"/><stop offset="1" stop-color="${P.waterDark}"/>
      </linearGradient>
      <linearGradient id="${id}-pot" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${P.potLight}"/><stop offset=".55" stop-color="${P.pot}"/>
        <stop offset="1" stop-color="${P.potDark}"/>
      </linearGradient>
      <radialGradient id="${id}-ball" cx="34%" cy="28%" r="78%">
        <stop offset="0" stop-color="${SOLID.top}"/>
        <stop offset=".62" stop-color="${SOLID.front}"/>
        <stop offset="1" stop-color="${SOLID.side}"/>
      </radialGradient>
      <linearGradient id="${id}-smoke" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#98a2ae"/><stop offset="1" stop-color="#c7ced7"/>
      </linearGradient>
    </defs>`;
  },

  /** Saulė su švytėjimu. intensity 0..1 — blankumas ir spindulių ilgis. */
  sun(x, y, r, id, intensity = 1) {
    const k = Math.max(0, Math.min(1, intensity));
    const rays = Array.from({ length: 8 }, (_, i) => {
      const a = (i * 45 * Math.PI) / 180;
      const r1 = r + 6;
      const r2 = r + 8 + 10 * k;
      return `<line x1="${(x + Math.cos(a) * r1).toFixed(1)}" y1="${(y + Math.sin(a) * r1).toFixed(1)}"`
        + ` x2="${(x + Math.cos(a) * r2).toFixed(1)}" y2="${(y + Math.sin(a) * r2).toFixed(1)}"/>`;
    }).join("");
    return `<g opacity="${(0.35 + 0.65 * k).toFixed(2)}">
      <circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#${id}-glow)"/>
      <g stroke="${P.sun}" stroke-width="3.5" stroke-linecap="round">${rays}</g>
      <circle cx="${x}" cy="${y}" r="${r}" fill="${P.sun}"/>
      <circle cx="${x - r * 0.28}" cy="${y - r * 0.28}" r="${r * 0.32}" fill="#fff" opacity=".45"/>
    </g>`;
  },

  cloud(x, y, s = 1, op = 0.92) {
    return `<g transform="translate(${x} ${y}) scale(${s})" fill="${P.cloud}" opacity="${op}">
      <ellipse cx="0" cy="0" rx="26" ry="13"/>
      <ellipse cx="-16" cy="4" rx="16" ry="9"/>
      <ellipse cx="17" cy="5" rx="18" ry="10"/>
      <ellipse cx="3" cy="-9" rx="15" ry="10"/>
    </g>`;
  },

  /** Kalvos horizontas — gilesnis fonas nei plokščia linija. */
  hills(w, y, top = P.hill, bottom = P.hillDark) {
    return `<path d="M0 ${y} Q ${w * 0.18} ${y - 26} ${w * 0.4} ${y - 6}`
      + ` Q ${w * 0.62} ${y + 12} ${w * 0.78} ${y - 10}`
      + ` Q ${w * 0.92} ${y - 24} ${w} ${y - 4} V ${y + 40} H 0 Z"
      fill="${top}"/>
      <path d="M0 ${y + 8} Q ${w * 0.3} ${y - 6} ${w * 0.55} ${y + 6}`
      + ` Q ${w * 0.8} ${y + 16} ${w} ${y + 2} V ${y + 46} H 0 Z"
      fill="${bottom}" opacity=".55"/>`;
  },

  /** Dirvožemis su grūdeliais — ne plokščias stačiakampis. */
  soil(x, y, w, h, id, count = 14) {
    const grains = Array.from({ length: count }, (_, i) => {
      const gx = x + 8 + ((i * 37 + 13) % Math.max(1, w - 16));
      const gy = y + 8 + ((i * 23 + 7) % Math.max(1, h - 12));
      const r = 1.2 + ((i * 7) % 3) * 0.5;
      return `<circle cx="${gx}" cy="${gy}" r="${r}" fill="${P.soilDark}" opacity=".35"/>`;
    }).join("");
    return `<g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="url(#${id}-soil)"/>
      <rect x="${x}" y="${y}" width="${w}" height="6" rx="3" fill="${P.soilDark}" opacity=".45"/>
      ${grains}
    </g>`;
  },

  /** Vazonas su lūpomis ir šešėliu. `id` — gradientas iš `defs(id)`; senieji
   *  kvietimai be jo lieka tokie pat (numatyta `pot`). */
  pot(x, y, w, h, id = "pot") {
    const topW = w;
    const botW = w * 0.74;
    return `<g>
      <ellipse cx="${x + w / 2}" cy="${y + h + 3}" rx="${w * 0.52}" ry="6" fill="${P.soilDark}" opacity=".22"/>
      <path d="M${x} ${y} H ${x + topW} L ${x + topW - (topW - botW) / 2} ${y + h}`
      + ` H ${x + (topW - botW) / 2} Z" fill="url(#${id})"/>
      <rect x="${x - 4}" y="${y - 7}" width="${w + 8}" height="11" rx="4" fill="${P.potDark}"/>
      <rect x="${x + 5}" y="${y + 6}" width="7" height="${h - 14}" rx="3" fill="#fff" opacity=".18"/>
    </g>`;
  },

  /**
   * Gyvūno lėkštė su ėdalu. `x, y` — lėkštės dugno vidurys.
   *
   * Reikia modeliui, kuriame ėdimas parodomas daiktu, o ne žodžiu: tuščia
   * lėkštė ir pilna lėkštė skiriasi iš karto, be paaiškinimo.
   */
  bowl(x, y, s = 1, color = "#c9dbe6") {
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="0" cy="0" rx="14" ry="3.4" fill="#8a8f96" opacity=".25"/>
      <path d="M-14 -8 A14 8 0 0 0 14 -8 Z" fill="${color}"/>
      <ellipse cx="0" cy="-8" rx="14" ry="4" fill="#e6f0f6"/>
      <ellipse cx="0" cy="-7.4" rx="10" ry="2.8" fill="#b8865a"/>
    </g>`;
  },

  /**
   * Stiklinė vandens su vandens paviršiumi. `x, y` — stiklinės dugno vidurys.
   *
   * Reikia bandymui, kuris vyksta ne paveikslėlyje, o stiklinėje: modelyje
   * „gėlė kvėpuoja“ sakinys nurodo į vandenį, todėl scena privalo turėti indą
   * ir vandens liniją. Burbuliukai ore šalia vazoninės gėlės vaikui sako kitą
   * dalyką nei tekstas (LL-13, kritika #52974).
   *
   * Stiklinė brėžiama plonomis sienelėmis, kad viduje liktų matomas lapas;
   * vanduo — dviejų sluoksnių (paviršius + kūnas), kad būtų aišku, kur jis
   * prasideda.
   */
  glass(x, y, w = 56, h = 66) {
    const top = y - h;
    return `<g>
      <ellipse cx="${x}" cy="${y + 2}" rx="${w * 0.52}" ry="4" fill="#5b6673" opacity=".2"/>
      <path d="M${x - w / 2} ${top} L${x - w / 2 + 3} ${y} Q${x} ${y + 6} ${x + w / 2 - 3} ${y} L${x + w / 2} ${top}"
            fill="#eaf6fd" fill-opacity=".55" stroke="#8fa9bb" stroke-width="2.2"/>
      <path d="M${x - w / 2 + 2} ${top + 20} L${x - w / 2 + 2.6} ${y - 1} Q${x} ${y + 4} ${x + w / 2 - 2.6} ${y - 1} L${x + w / 2 - 2} ${top + 20} Z"
            fill="${P.water}" fill-opacity=".55"/>
      <ellipse cx="${x}" cy="${top + 20}" rx="${w / 2 - 2}" ry="4" fill="${P.water}" fill-opacity=".85"/>
      <path d="M${x - w / 2 + 8} ${top + 6} L${x - w / 2 + 9} ${y - 12}"
            stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  },

  /** Sėkla su blizgesiu. */
  seed(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cx="0" cy="0" rx="11" ry="8" fill="#7a4b2a"/>
      <ellipse cx="-3" cy="-2.5" rx="4" ry="2.6" fill="#b98a5e" opacity=".8"/>
      <path d="M-6 1 q6 4 12 0" stroke="#5d3720" stroke-width="1.4" fill="none" opacity=".55"/>
    </g>`;
  },

  /** Lapas — dviguba kreivė, ne elipsė. dir: -1 kairėn, 1 dešinėn. */
  leaf(x, y, s, dir, droop, color) {
    const d = `<path d="M0 0 C ${dir * s * 0.9} ${-s * 0.75} ${dir * s * 1.7} ${-s * 0.35} ${dir * s * 2.05} 0`
      + ` C ${dir * s * 1.6} ${s * 0.55} ${dir * s * 0.75} ${s * 0.5} 0 0 Z"
      fill="${color}"/>
      <path d="M${dir * 2} 0 L ${dir * s * 1.8} 0" stroke="#000" stroke-opacity=".12" stroke-width="1.2"/>`;
    return `<g transform="translate(${x} ${y}) rotate(${droop ? dir * 26 : dir * 8})">${d}</g>`;
  },

  /** Stiebas su švelniu linkiu. */
  stem(x, baseY, h, width, color, droop) {
    const bend = droop ? 10 : 3;
    return `<path d="M${x} ${baseY} C ${x + bend} ${baseY - h * 0.4} ${x + bend * 0.6} ${baseY - h * 0.75} ${x + (droop ? 14 : 0)} ${baseY - h}"`
      + ` stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"/>`;
  },

  /** `petal`/`core` — neprivalomi: be jų žiedas toks pat kaip iki šiol.
   *  Reikia ten, kur augalo žiedas iš tikrųjų kitos spalvos (kiaulpienė
   *  geltona, o ne rožinė) — užrašas ir paveikslas turi sutarti (LL-13). */
  flower(x, y, s = 1, petal = P.flower, core = P.flowerCore) {
    const petals = Array.from({ length: 6 }, (_, i) => {
      const a = (i * 60 * Math.PI) / 180;
      return `<ellipse cx="${(Math.cos(a) * 8 * s).toFixed(1)}" cy="${(Math.sin(a) * 8 * s).toFixed(1)}"`
        + ` rx="${(5.5 * s).toFixed(1)}" ry="${(3.6 * s).toFixed(1)}" transform="rotate(${i * 60})"`
        + ` fill="${petal}"/>`;
    }).join("");
    return `<g transform="translate(${x} ${y})">${petals}
      <circle r="${4.6 * s}" fill="${core}"/>
      <circle r="${2.2 * s}" fill="#f6a623"/></g>`;
  },

  /**
   * Vaisius su taurelės lapeliais. `ripe` 0..1 — nuo žalio iki prinokusio:
   * spalva ir dydis kinta tolygiai, todėl kiekviena diena matoma (LL-20:
   * pasekmė neturi išnykti iki galutinio dydžio). `x, y` — vaisiaus centras.
   */
  fruit(x, y, s = 1, ripe = 0) {
    const t = Math.max(0, Math.min(1, ripe));
    const mix = (a, b, k) => {
      const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
      const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
      return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, "0")).join("");
    };
    /* Branda eina per tris spalvas (žalia → geltona → raudona), o ne tiesiai
       žalia → raudona: tiesi linija RGB erdvėje viduryje duoda purviną rudą,
       kuri 6–7 m. vaikui nesisieja nei su žaliu, nei su prinokusiu vaisiumi. */
    const ramp = (a, b, c) => (t < 0.5 ? mix(a, b, t * 2) : mix(b, c, (t - 0.5) * 2));
    const body = ramp("#9dcf5c", "#e8b23c", "#d9534f");
    const edge = ramp("#6d9340", "#a9762a", "#a53a2c");
    const r = (8 + 4 * t) * s;
    const f = (v) => v.toFixed(1);
    const calyx = `<path d="M0 ${f(-r)} q ${f(-7 * s)} ${f(-1 * s)} ${f(-8 * s)} ${f(-5 * s)} q ${f(5 * s)} ${f(0.5 * s)} ${f(8 * s)} ${f(4 * s)} z"
        fill="${edge}" opacity=".85"/>
      <path d="M0 ${f(-r)} q ${f(7 * s)} ${f(-1 * s)} ${f(8 * s)} ${f(-5 * s)} q ${f(-5 * s)} ${f(0.5 * s)} ${f(-8 * s)} ${f(4 * s)} z"
        fill="${edge}" opacity=".85"/>`;
    return `<g transform="translate(${x} ${y})">
      <circle r="${f(r)}" fill="${body}" stroke="${edge}" stroke-width="${f(2 * s)}"/>
      <ellipse cx="${f(-r * 0.3)}" cy="${f(-r * 0.34)}" rx="${f(r * 0.3)}" ry="${f(r * 0.2)}"
               fill="#ffffff" opacity=".45"
               transform="rotate(-24 ${f(-r * 0.3)} ${f(-r * 0.34)})"/>
      ${calyx}
    </g>`;
  },

  /**
   * Medis. season: ziema | pavasaris | vasara | ruduo | ruduo-krenta
   */
  tree(x, baseY, s, season) {
    const trunk = `<path d="M${x - 8 * s} ${baseY} q ${2 * s} ${-28 * s} ${3.5 * s} ${-48 * s} h ${7 * s}`
      + ` q ${3 * s} ${22 * s} ${4.5 * s} ${48 * s} z" fill="${P.woodDark}"/>
      <path d="M${x - 2 * s} ${baseY} q ${0} ${-26 * s} ${1 * s} ${-44 * s} h ${3 * s} q ${1 * s} ${18 * s} ${1 * s} ${44 * s} z" fill="${P.wood}" opacity=".55"/>`;
    /* Šakos su antrinėmis šakelėmis: be jų žiemą medis atrodė kaip kuolas. */
    const branches = `<g stroke="${P.woodDark}" fill="none" stroke-linecap="round">
        <path d="M${x} ${baseY - 40 * s} L ${x - 18 * s} ${baseY - 58 * s}" stroke-width="${3.6 * s}"/>
        <path d="M${x} ${baseY - 34 * s} L ${x + 17 * s} ${baseY - 55 * s}" stroke-width="${3.6 * s}"/>
        <path d="M${x} ${baseY - 48 * s} L ${x - 2 * s} ${baseY - 68 * s}" stroke-width="${3.2 * s}"/>
        <path d="M${x - 18 * s} ${baseY - 58 * s} l ${-9 * s} ${-4 * s} M${x - 18 * s} ${baseY - 58 * s} l ${-6 * s} ${-11 * s}"
              stroke-width="${2 * s}"/>
        <path d="M${x + 17 * s} ${baseY - 55 * s} l ${9 * s} ${-5 * s} M${x + 17 * s} ${baseY - 55 * s} l ${6 * s} ${-11 * s}"
              stroke-width="${2 * s}"/>
        <path d="M${x - 2 * s} ${baseY - 68 * s} l ${-7 * s} ${-6 * s} M${x - 2 * s} ${baseY - 68 * s} l ${7 * s} ${-6 * s}"
              stroke-width="${1.8 * s}"/>
      </g>`;
    const blob = (cx, cy, r, col, op = 1) => `<circle cx="${x + cx * s}" cy="${baseY + cy * s}" r="${r * s}" fill="${col}" opacity="${op}"/>`;

    if (season === "ziema") {
      return `${trunk}${branches}
        ${blob(-4, -74, 5.5, "#eaf6fd", 0.9)}${blob(6, -78, 4.5, "#eaf6fd", 0.8)}
        ${blob(-12, -62, 4, "#eaf6fd", 0.75)}`;
    }
    if (season === "pavasaris") {
      return `${trunk}${branches}
        ${blob(-14, -60, 6, "#a8dc8b")}${blob(12, -62, 6.5, "#a8dc8b")}${blob(-2, -72, 7, "#bce6a1")}
        ${blob(-20, -50, 4.5, "#8ed081")}${blob(18, -48, 4.5, "#8ed081")}
        <g fill="#f7b6c8">${blob(-8, -66, 2.4, "#f7b6c8")}${blob(8, -70, 2.2, "#f7b6c8")}</g>`;
    }
    if (season === "vasara") {
      return `${trunk}${branches}
        ${blob(-16, -58, 15, "#4f9e4a")}${blob(16, -60, 16, "#5aa954")}
        ${blob(0, -76, 18, "#63b45b")}${blob(-24, -44, 10, "#448a40")}${blob(24, -46, 10, "#448a40")}
        ${blob(-6, -70, 7, "#78c46c", 0.85)}`;
    }
    if (season === "ruduo") {
      return `${trunk}${branches}
        ${blob(-16, -58, 15, "#e08a2e")}${blob(16, -60, 16, "#d9791f")}
        ${blob(0, -76, 18, "#e9a13a")}${blob(-24, -44, 10, "#c96a1c")}${blob(24, -46, 10, "#c96a1c")}
        ${blob(-6, -70, 7, "#f3b552", 0.9)}`;
    }
    /* Du papildomi rudens etapai. Rugsėjį vainikas dar žalias su keliais
       geltonais lapais, lapkritį — beveik plikas. Be jų trys rudens
       mėnesiai rodė tą patį oranžinį medį, todėl „be lapų“ lapkritį
       prieštarautų paveikslui (LL-13). „ziema“ tam netinka: ji piešia
       sniego gniūžtes ant šakų, o lapkritį sniego dar nebūna. */
    if (season === "ruduo-anksti") {
      return `${trunk}${branches}
        ${blob(-16, -58, 15, "#5aa954")}${blob(16, -60, 16, "#63b45b")}
        ${blob(0, -76, 18, "#6fbe63")}${blob(-24, -44, 10, "#e0a52e")}${blob(24, -46, 10, "#d99328")}
        ${blob(-6, -70, 7, "#e9b93a", 0.9)}`;
    }
    if (season === "ruduo-velai") {
      const fallingLeaf = (lx, ly, rot, col) => `<path d="M${lx} ${ly}`
        + ` c 3 -3 6 -1 7 0 c -1 2 -4 4 -7 0 z" fill="${col}"`
        + ` transform="rotate(${rot} ${lx} ${ly})"/>`;
      return `${trunk}${branches}
        ${blob(-18, -58, 6, "#e08a2e", 0.9)}${blob(19, -52, 5, "#d9791f", 0.85)}
        ${blob(2, -70, 4, "#e9a13a", 0.8)}
        ${fallingLeaf(x - 34, baseY - 30, 30, "#d9791f")}
        ${fallingLeaf(x + 38, baseY - 20, -24, "#e08a2e")}
        ${fallingLeaf(x - 20, baseY - 8, 48, "#e9a13a")}
        ${fallingLeaf(x + 24, baseY - 6, -36, "#c96a1c")}`;
    }
    /* Spygliuotis (eglė). Skirtingai nuo lapuočio, jo išvaizda NEpriklauso
       nuo sezono — būtent todėl jis reikalingas metų laikų scenai: lapuotis
       numeta lapus, o eglė lieka žalia (LL-28 — modelis be prieštaraujančio
       pavyzdžio moko apibendrinimo, kurio gamta nepateisina). Trys
       sluoksniai, kurių apatinis kraštas kiek nusviręs, kad siluetas
       nebūtų plokščias trikampis. */
    if (season === "egle") {
      const tier = (half, top, bottom, col) => `<path d="M${x} ${baseY - top * s}`
        + ` L ${x + half * s} ${baseY - bottom * s}`
        + ` Q ${x} ${baseY - (bottom - 7) * s} ${x - half * s} ${baseY - bottom * s} Z"`
        + ` fill="${col}"/>`;
      return `<path d="M${x - 3 * s} ${baseY} h ${6 * s} v ${-24 * s} h ${-6 * s} z" fill="${P.woodDark}"/>
        ${tier(24, 58, 20, "#35723f")}
        ${tier(19, 76, 42, "#3c7d45")}
        ${tier(14, 94, 64, "#35723f")}
        ${tier(8, 110, 84, "#3c7d45")}`;
    }

    // ruduo-krenta: lapai jau krenta
    return `${trunk}${branches}
      ${blob(-16, -58, 12, "#e08a2e")}${blob(16, -60, 13, "#d9791f")}${blob(0, -74, 13, "#e9a13a")}
      <g fill="#d9791f" opacity=".9">
        <ellipse cx="${x - 26}" cy="${baseY - 26}" rx="4" ry="2.6" transform="rotate(24 ${x - 26} ${baseY - 26})"/>
        <ellipse cx="${x + 30}" cy="${baseY - 14}" rx="4" ry="2.6" transform="rotate(-18 ${x + 30} ${baseY - 14})"/>
        <ellipse cx="${x - 12}" cy="${baseY - 4}" rx="4" ry="2.6" transform="rotate(40 ${x - 12} ${baseY - 4})"/>
      </g>`;
  },

  /** Žolės kuokštai. */
  grass(x, y, s = 1, color = "#5aa552") {
    return `<g stroke="${color}" stroke-width="${2 * s}" stroke-linecap="round" fill="none">
      <path d="M${x} ${y} q ${-2 * s} ${-6 * s} ${-4 * s} ${-9 * s}"/>
      <path d="M${x + 3 * s} ${y} q ${0} ${-7 * s} ${1 * s} ${-10 * s}"/>
      <path d="M${x + 6 * s} ${y} q ${2 * s} ${-6 * s} ${4 * s} ${-8 * s}"/>
    </g>`;
  },

  /**
   * Medinė lenta (nuožulnioji plokštuma, atrama, tiltelis).
   * `x, y` — apatinis kairysis kampas; `w` — ilgis; `h` — storis.
   * `angle` — kiek laipsnių pakelta į dešinę (0 — guli). Sukama aplink
   * apatinį kairįjį kampą, todėl taškas (x, y) lieka vietoje.
   */
  plank(x, y, w, h, angle = 0, opts = {}) {
    const n = Math.max(2, Math.round(w / 26));
    const grain = Array.from({ length: n }, (_, i) => {
      const gx = ((i + 0.5) * w) / n;
      return `<line x1="${gx.toFixed(1)}" y1="${(-h + 1.6).toFixed(1)}" x2="${gx.toFixed(1)}" y2="-1.6"`
        + ` stroke="${P.woodDark}" stroke-opacity=".22" stroke-width="1.1"/>`;
    }).join("");
    /* Nudažyta lenta — TA PATI lenta, tik dažyta. Reikia modeliui, kuriame
       paveikslo spalva perduodama meistrui: jei dažytume visą plokštę kitu
       metodu, spalvos keitimas keistų ir formą, ir vaikas lygintų ne spalvą
       (LL-27). Todėl dažai yra sluoksnis ant tos pačios `plank()` formos. */
    const paint = opts.paint
      ? `<rect x="0" y="${-h}" width="${w}" height="${h}" rx="${(h * 0.34).toFixed(1)}"`
        + ` fill="${opts.paint}" opacity="${Number(opts.paintOpacity ?? 0.62).toFixed(2)}"/>`
      : "";
    return `<g transform="translate(${x} ${y}) rotate(${-angle})">
      <rect x="0" y="${-h}" width="${w}" height="${h}" rx="${(h * 0.34).toFixed(1)}"
            fill="${P.wood}" stroke="${P.woodDark}" stroke-width="2.4"/>
      ${grain}${paint}
      <rect x="1.5" y="${(-h + 1.4).toFixed(1)}" width="${(w - 3).toFixed(1)}" height="${(h * 0.3).toFixed(1)}"
            rx="${(h * 0.16).toFixed(1)}" fill="#ffffff" opacity=".26"/>
    </g>`;
  },

  /**
   * Rutulys. Atpažįstamas ne vien iš spalvos: turi šviesos atspindį ir
   * apatinį šešėlį, todėl atrodo apvalus. Spalva nurodoma todėl, kad tame
   * pačiame bandyme reikia dviejų skirtingų rutulių (lengvo ir sunkaus).
   */
  ball(cx, cy, r, color = "#f2cf94", edge = "#a9793f") {
    return `<g>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" stroke="${edge}" stroke-width="2.4"/>
      <path d="M${(cx - r * 0.78).toFixed(1)} ${(cy + r * 0.22).toFixed(1)}
               A ${r} ${r} 0 0 0 ${(cx + r * 0.78).toFixed(1)} ${(cy + r * 0.22).toFixed(1)}"
            fill="none" stroke="${edge}" stroke-opacity=".32" stroke-width="2"/>
      <ellipse cx="${(cx - r * 0.3).toFixed(1)}" cy="${(cy - r * 0.34).toFixed(1)}"
               rx="${(r * 0.3).toFixed(1)}" ry="${(r * 0.2).toFixed(1)}"
               fill="#ffffff" opacity=".62"
               transform="rotate(-24 ${(cx - r * 0.3).toFixed(1)} ${(cy - r * 0.34).toFixed(1)})"/>
    </g>`;
  },

  /** Upė su bangomis ir atspindžiu. */
  river(x, y, w, h, id) {
    const waves = [0, 1, 2].map((i) => {
      const wy = y + 16 + i * (h / 3.2);
      return `<path d="M${x} ${wy} q ${w / 8} -5 ${w / 4} 0 t ${w / 4} 0 t ${w / 4} 0 t ${w / 4} 0"`
        + ` stroke="#ffffff" stroke-opacity=".38" stroke-width="2.4" fill="none"/>`;
    }).join("");
    return `<g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="url(#${id}-water)"/>
      ${waves}
    </g>`;
  },

  /** Medinis tiltas su lentomis ir turėklais. */
  bridge(x, y, w) {
    const planks = Array.from({ length: Math.max(6, Math.round(w / 18)) }, (_, i) => {
      const px = x + (i * w) / Math.max(6, Math.round(w / 18));
      return `<line x1="${px}" y1="${y}" x2="${px}" y2="${y + 9}" stroke="${P.woodDark}" stroke-width="1.2" opacity=".55"/>`;
    }).join("");
    return `<g>
      <rect x="${x}" y="${y - 20}" width="${w}" height="3.5" rx="1.75" fill="${P.woodDark}"/>
      ${[0.06, 0.5, 0.94].map((t) => `<line x1="${x + w * t}" y1="${y - 20}" x2="${x + w * t}" y2="${y + 9}" stroke="${P.woodDark}" stroke-width="3"/>`).join("")}
      <rect x="${x}" y="${y}" width="${w}" height="9" rx="3" fill="${P.wood}"/>
      ${planks}
      <rect x="${x}" y="${y + 9}" width="${w}" height="3" rx="1.5" fill="${P.woodDark}" opacity=".7"/>
    </g>`;
  },

  /** Kvadratinis blokas su apvadu ir etikete. */
  block(x, y, s, color, label, dark) {
    return `<g transform="translate(${x} ${y})">
      <rect x="0" y="0" width="${s}" height="${s}" rx="${s * 0.22}" fill="${color}"/>
      <rect x="2" y="2" width="${s - 4}" height="${s - 4}" rx="${s * 0.2}" fill="none"
            stroke="${dark || "#000"}" stroke-opacity=".18" stroke-width="2"/>
      ${label ? `<text x="${s / 2}" y="${s * 0.62}" text-anchor="middle" font-family="system-ui, sans-serif"`
        + ` font-size="${s * 0.42}" font-weight="800" fill="#3a342b">${label}</text>` : ""}
    </g>`;
  },

  /** Vėliavėlė ant kuolelio — tikslo žymė. `x` — kuolelio apačia. */
  pin(x, baseY, s = 1, color = "#c8503f") {
    return `<g transform="translate(${x} ${baseY}) scale(${s})" stroke-linejoin="round">
      <line x1="0" y1="0" x2="0" y2="-26" stroke="#8a5c33" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M1.4 -25 L16 -21 L1.4 -16.6 Z" fill="${color}" stroke="#8f3530" stroke-width="1.6"/>
      <ellipse cx="0" cy="1.4" rx="6" ry="1.8" fill="#5a3d16" opacity=".3"/>
    </g>`;
  },

  /** Paprastas vaiko figūrėlė — kad būtų aišku, kas kur stovi. */
  kid(x, baseY, s = 1, body = "#ff8a3d", skin = "#f2c9a0") {
    return `<g transform="translate(${x} ${baseY}) scale(${s})">
      <rect x="-7" y="-26" width="14" height="18" rx="6" fill="${body}"/>
      <circle cx="0" cy="-33" r="8" fill="${skin}"/>
      <path d="M-7 -40 a8 8 0 0 1 14 0 z" fill="#5b4636"/>
      <rect x="-6" y="-9" width="5" height="9" rx="2.5" fill="#3f4a52"/>
      <rect x="1" y="-9" width="5" height="9" rx="2.5" fill="#3f4a52"/>
    </g>`;
  },

  /**
   * Du delnai, palmėmis į viršų, ir riebalų plėvelė ant jų.
   *
   * `film` 0..1 — kiek rankos riebios: 0 — plėvelės nėra, 1 — visa. Plėvelė
   * piešiama atskiru sluoksniu, o ne keičiama odos spalva, kad vaikas matytų
   * tą patį, apie ką kalba modelis: švarumas ne iš blizgesio, o iš to, ar
   * sluoksnis liko (1 kl. 26.1.2 „Sveikas gyvenimas“, savirūpa).
   */
  hands(x, y, s = 1, film = 0) {
    const k = Math.max(0, Math.min(1, film));
    const palm = (dx) => `
        <rect x="${dx - 18}" y="-21" width="36" height="27" rx="13" fill="#f2c9a0"/>
        <rect x="${dx - 15}" y="-35" width="7" height="17" rx="3.5" fill="#f2c9a0"/>
        <rect x="${dx - 6}" y="-38" width="7" height="20" rx="3.5" fill="#f2c9a0"/>
        <rect x="${dx + 3}" y="-36" width="7" height="18" rx="3.5" fill="#f2c9a0"/>
        <rect x="${dx + 12}" y="-30" width="6" height="12" rx="3" fill="#f2c9a0"/>`;
    /* Plėvelė — ta pati palmės forma, tik permatoma; taškai yra nešvarumai,
       o jų dydis ir skaičius nesikeičia, kai keičiasi plėvelės stiprumas,
       todėl vaikas lygina sluoksnį, o ne piešinio detales. */
    const filmLayer = (dx) => (k <= 0.02 ? "" : `
        <g opacity="${(0.18 + 0.62 * k).toFixed(2)}">
          <rect x="${dx - 16}" y="-19" width="32" height="23" rx="11" fill="#8a6432"/>
          <circle cx="${dx - 8}" cy="-9" r="1.7" fill="#5f4423"/>
          <circle cx="${dx + 4}" cy="-13" r="2.1" fill="#5f4423"/>
          <circle cx="${dx + 9}" cy="-3" r="1.6" fill="#5f4423"/>
          <circle cx="${dx - 1}" cy="1" r="1.9" fill="#5f4423"/>
        </g>`);
    return `<g transform="translate(${x} ${y}) scale(${s})">
      ${palm(-24)}${palm(24)}${filmLayer(-24)}${filmLayer(24)}
    </g>`;
  },

  snow(x, y, n = 10) {
    const flakes = Array.from({ length: n }, (_, i) => {
      const fx = 20 + ((i * 71) % 320);
      const fy = y + ((i * 53) % 80);
      return `<circle cx="${fx}" cy="${fy}" r="${1.8 + (i % 3) * 0.7}" fill="${P.snow}" opacity=".9"/>`;
    }).join("");
    return `<g>${flakes}</g>`;
  },

  birds(x, y) {
    return `<g stroke="#5c6b73" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7">
      <path d="M${x} ${y} q 6 -6 12 0"/><path d="M${x + 26} ${y - 12} q 5 -5 10 0"/>
      <path d="M${x + 52} ${y + 6} q 4 -4 8 0"/></g>`;
  },

  /**
   * Vienas paukštis — sėdintis (`pose = "sedi"`) arba skrendantis
   * (`pose = "skrenda"`).
   *
   * Skiriasi nuo `birds()` sąmoningai: ten — trys mažyčiai „v“ siluetai
   * tolumoje (puošmena, nesuskaičiuosi), o čia — vienas atpažįstamas paukštis
   * su galva, snapu, akimi, uodega ir sparnu. Modeliui, kuriame vaikas
   * skaičiuoja paukščius, dėmė netinka: iš dėmės paukščio neatpažinsi (LL-13).
   * `x, y` — kojų taškas (sėdi) arba kūno centras (skrenda); `s` — mastelis.
   */
  bird(x, y, s = 1, pose = "sedi", body = "#5f7d8c") {
    const belly = "#e3edf1";
    const dark = "#3f5c6b";
    const beak = "#f0a338";
    if (pose === "skrenda") {
      return `<g transform="translate(${x} ${y}) scale(${s})">
        <path d="M-6 -1 C-8 -17 2 -27 16 -27 C11 -16 7 -7 2 0 Z" fill="${dark}"/>
        <path d="M-4 1 C-9 12 -2 20 8 19 C4 11 1 5 -1 1 Z" fill="${body}"/>
        <path d="M-14 0 L-31 -7 L-29 4 Z" fill="${dark}"/>
        <ellipse cx="-1" cy="0" rx="13" ry="7.5" fill="${body}"/>
        <circle cx="11" cy="-6" r="6.5" fill="${body}"/>
        <path d="M17 -7 L27 -4 L17 -1 Z" fill="${beak}"/>
        <circle cx="13" cy="-8" r="1.6" fill="#22303a"/>
      </g>`;
    }
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <path d="M-10 -12 L-27 -18 L-25 -8 Z" fill="${dark}"/>
      <path d="M-13 -9 C-15 -24 -3 -31 7 -28 C17 -25 16 -9 6 -6 C-2 -3 -11 -4 -13 -9 Z" fill="${body}"/>
      <path d="M-6 -8 C-2 -17 8 -17 12 -10 C9 -5 0 -4 -6 -8 Z" fill="${belly}" opacity=".6"/>
      <path d="M-7 -19 C0 -23 8 -17 6 -12 C2 -8 -6 -12 -7 -19 Z" fill="${dark}" opacity=".45"/>
      <circle cx="11" cy="-26" r="7.5" fill="${body}"/>
      <path d="M18 -27 L28 -24 L18 -21 Z" fill="${beak}"/>
      <circle cx="13" cy="-28" r="1.7" fill="#22303a"/>
      <path d="M-3 -6 L-3 -1 M3 -6 L3 -1" stroke="${beak}" stroke-width="1.8" stroke-linecap="round"/>
    </g>`;
  },

  /**
   * Katė — sėdinti, atsigręžusi į dešinę. `x, y` — letenų taškas.
   *
   * Reikėjo atskiro piešinio, nes šiame modelyje gyvūnas lyginamas su augalu
   * ir su mašina: dėmė ar piktograma čia netiktų, vaikas turi atpažinti, kad
   * tai tas pats katinas, kuris kvėpuoja, ėda ir auga (LL-13). Kūnas — elipsė,
   * nes katė ir yra apvali; draudimas elipsėms taikomas lapams, ne gyvūnams.
   */
  cat(x, baseY, s = 1, color = "#8a6a4f", light = "#a9885f") {
    return `<g transform="translate(${x} ${baseY}) scale(${s})">
      <ellipse cx="0" cy="-20" rx="15" ry="20" fill="${color}"/>
      <ellipse cx="2" cy="-16" rx="9" ry="14" fill="${light}"/>
      <path d="M-13 -6 C-24 -4 -28 -16 -22 -18 C-17 -20 -16 -10 -11 -8 Z" fill="${color}"/>
      <circle cx="4" cy="-42" r="12" fill="${color}"/>
      <path d="M-6 -50 L-8 -61 L2 -54 Z" fill="${color}"/>
      <path d="M14 -50 L16 -61 L6 -54 Z" fill="${color}"/>
      <circle cx="1" cy="-44" r="1.9" fill="#2c2620"/>
      <circle cx="10" cy="-44" r="1.9" fill="#2c2620"/>
      <path d="M5 -39 L8 -39 L6.5 -37 Z" fill="#c9757a"/>
      <g stroke="${light}" stroke-width="1.1" stroke-linecap="round" opacity=".9">
        <line x1="7" y1="-38" x2="17" y2="-40"/><line x1="7" y1="-36" x2="17" y2="-35"/>
      </g>
      <rect x="-9" y="-3" width="7" height="4" rx="2" fill="${light}"/>
      <rect x="4" y="-3" width="7" height="4" rx="2" fill="${light}"/>
    </g>`;
  },

  /**
   * Varlytė — sėdi, plačios užpakalinės kojos, iškilusios akys.
   *
   * Reikėjo atskiro piešinio, nes 1 klasės programos pavyzdys kalba būtent apie
   * varlytę tinklelio langelyje (NŠA 2024, „Transformacijos“). Vaikas turi
   * atpažinti tą patį gyvūną kiekviename langelyje, todėl siluetas turi būti
   * konkretus, o ne dėmė (LL-13). `x` — kūno centras, `baseY` — letenų linija.
   */
  frog(x, baseY, s = 1) {
    return `<g transform="translate(${x} ${baseY}) scale(${s})">
      <ellipse cx="0" cy="-1" rx="25" ry="5" fill="#2f4a28" opacity=".18"/>
      <path d="M-15 -8 Q -31 -10 -31 1 Q -30 6 -21 6" fill="none"
            stroke="#4f7f3c" stroke-width="7" stroke-linecap="round"/>
      <path d="M15 -8 Q 31 -10 31 1 Q 30 6 21 6" fill="none"
            stroke="#4f7f3c" stroke-width="7" stroke-linecap="round"/>
      <path d="M-22 -8 Q -25 -25 -8 -30 Q 10 -33 22 -22 Q 28 -12 20 -8 Q 0 -2 -22 -8 Z"
            fill="#79b556" stroke="#3f6b2e" stroke-width="2.6" stroke-linejoin="round"/>
      <circle cx="-11" cy="-30" r="8" fill="#79b556" stroke="#3f6b2e" stroke-width="2.6"/>
      <circle cx="11" cy="-30" r="8" fill="#79b556" stroke="#3f6b2e" stroke-width="2.6"/>
      <circle cx="-11" cy="-31" r="3.4" fill="#2c2620"/>
      <circle cx="11" cy="-31" r="3.4" fill="#2c2620"/>
      <path d="M-15 -15 Q 0 -9 15 -15" fill="none" stroke="#3f6b2e"
            stroke-width="2.4" stroke-linecap="round"/>
    </g>`;
  },

  /**
   * Drugelis — du dideli viršutiniai ir du mažesni apatiniai sparnai, siūbuojančios
   * antenos. Sparnų poros skiriasi DYDŽIU ir vieta, todėl siluetas atpažįstamas
   * ir be spalvos (LL-13). `cx, cy` — kūno vidurys.
   */
  butterfly(cx, cy, s = 1) {
    const wing = (fill, edge) => `fill="${fill}" stroke="${edge}" stroke-width="2.4" stroke-linejoin="round"`;
    return `<g transform="translate(${cx} ${cy}) scale(${s})">
      <path d="M0 -3 Q -18 -32 -33 -18 Q -40 -6 -22 -2 Q -10 -1 0 -3 Z"
            ${wing("#f2a24e", "#a35f22")}/>
      <path d="M0 -3 Q 18 -32 33 -18 Q 40 -6 22 -2 Q 10 -1 0 -3 Z"
            ${wing("#f2a24e", "#a35f22")}/>
      <path d="M0 1 Q -16 4 -19 17 Q -16 26 -2 12 Z" ${wing("#e97fa6", "#a33f63")}/>
      <path d="M0 1 Q 16 4 19 17 Q 16 26 2 12 Z" ${wing("#e97fa6", "#a33f63")}/>
      <path d="M-3 -16 Q -14 -30 -20 -32" fill="none" stroke="#4a3f33"
            stroke-width="2.2" stroke-linecap="round"/>
      <path d="M3 -16 Q 14 -30 20 -32" fill="none" stroke="#4a3f33"
            stroke-width="2.2" stroke-linecap="round"/>
      <rect x="-3" y="-16" width="6" height="30" rx="3"
            fill="#4a3f33" stroke="#2f2922" stroke-width="1.6"/>
      <circle cx="0" cy="-17" r="4.6" fill="#4a3f33" stroke="#2f2922" stroke-width="1.6"/>
    </g>`;
  },

  /**
   * Robotas dulkių siurblys — žemas diskas su šviesomis. `x, y` — grindų taškas.
   *
   * Brėžiamas kaip mašina, ne kaip būtybė: jokių akių, jokios burnos. Būtent
   * todėl modelis gali rodyti, kad jis juda, bet neauga ir neturi mažų.
   */
  robot(x, baseY, s = 1) {
    return `<g transform="translate(${x} ${baseY}) scale(${s})">
      <ellipse cx="0" cy="-2" rx="24" ry="6" fill="#3d4650" opacity=".35"/>
      <path d="M-24 -8 A24 12 0 0 1 24 -8 L24 -6 A24 6 0 0 1 -24 -6 Z" fill="#5b6673"/>
      <ellipse cx="0" cy="-8" rx="24" ry="11" fill="#6d7885"/>
      <ellipse cx="0" cy="-10" rx="18" ry="8" fill="#7f8b98"/>
      <ellipse cx="0" cy="-11" rx="7" ry="4" fill="#96a2ae"/>
      <circle cx="-13" cy="-13" r="2.6" fill="#8fd3a8"/>
      <circle cx="13" cy="-13" r="2.6" fill="#e0b45e"/>
      <path d="M-6 -18 L6 -18 L4 -22 L-4 -22 Z" fill="#4b555f"/>
      <rect x="-3" y="-24" width="6" height="3" rx="1.5" fill="#b7c1cb"/>
    </g>`;
  },

  /** Vandens lašai — kai laistoma. */
  drops(x, y, n = 4, color = "#5fb3e0") {
    const d = Array.from({ length: n }, (_, i) => {
      const dx = x + i * 9;
      const dy = y + ((i * 13) % 18);
      return `<path d="M${dx} ${dy} q 3 5 0 7 q -3 -2 0 -7 z" fill="${color}" opacity=".8"/>`;
    }).join("");
    return `<g>${d}</g>`;
  },

  /**
   * Dūmų sluoksnis, besileidžiantis nuo lubų (1 klasės saugus elgesys).
   *
   * `h` — sluoksnio storis nuo `yTop` žemyn. Apatinis kraštas banguotas, bet
   * NIEKADA nenusileidžia žemiau `yTop + h`: todėl modelio sakinys „sluoksnis
   * nusileido iki čia“ sutampa su piešiniu, o ne su juo ginčijasi (LL-13).
   * `density` 0..1 — kiek sluoksnis tankus (spalvos ir pūkų sodrumas).
   */
  smoke(x, yTop, w, h, id, density = 0.6) {
    const k = Math.max(0, Math.min(1, density));
    if (!(h > 0) || !(w > 0)) return "";
    const b = yTop + h;
    const amp = Math.min(6, Math.max(2, h * 0.18));
    const segs = 5;
    const step = w / segs;
    let d = `M${x.toFixed(1)} ${yTop.toFixed(1)} H${(x + w).toFixed(1)} V${b.toFixed(1)}`;
    for (let i = segs - 1; i >= 0; i -= 1) {
      const xr = x + step * (i + 1);
      const xl = x + step * i;
      const cy = i % 2 === 0 ? b - 2 * amp : b;
      d += ` Q${((xl + xr) / 2).toFixed(1)} ${cy.toFixed(1)} ${xl.toFixed(1)} ${b.toFixed(1)}`;
    }
    d += " Z";
    /* Pūkai laikomi sluoksnio viduje: viršus ne aukščiau `yTop`, apačia —
       ne žemiau `b`, kad banguotas kraštas liktų vienintelė riba. */
    const n = Math.max(3, Math.round(w / 70));
    const puffs = Array.from({ length: n }, (_, i) => {
      const px = x + (i + 0.5) * (w / n);
      const pr = Math.min(22, h * 0.4);
      const py = yTop + h * 0.55;
      return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pr.toFixed(1)}"`
        + ` fill="#cfd4db" opacity=".45"/>`;
    }).join("");
    return `<g opacity="${(0.55 + 0.4 * k).toFixed(2)}">
      <path d="${d}" fill="url(#${id}-smoke)"/>
      ${puffs}
    </g>`;
  },

  /* ------------------------------------------------------------------ */
  /* Erdviniai kūnai (1 klasės geometrija)                              */
  /*                                                                    */
  /* Visi piešiami tame pačiame 200×200 tinkle, ta pačia palete, su      */
  /* šešėliu ant „stalo“. Todėl kūnas atpažįstamas iš formos, o ne iš    */
  /* spalvos, ir to paties kūno piešinys visose scenose sutampa.         */
  /* ------------------------------------------------------------------ */

  /** Stačiakampis gretasienis; kubas — kai w = h ir gylis toks pat. */
  solidBox(x, y, w, h, depth = 30) {
    const dx = depth * 0.62;
    const dy = depth * 0.8;
    const top = `${x},${y} ${(x + dx).toFixed(1)},${(y - dy).toFixed(1)} `
      + `${(x + w + dx).toFixed(1)},${(y - dy).toFixed(1)} ${x + w},${y}`;
    const side = `${x + w},${y} ${(x + w + dx).toFixed(1)},${(y - dy).toFixed(1)} `
      + `${(x + w + dx).toFixed(1)},${(y + h - dy).toFixed(1)} ${x + w},${y + h}`;
    return `<g>
      <ellipse cx="${(x + (w + dx) / 2).toFixed(1)}" cy="${y + h + 7}" rx="${((w + dx) / 2).toFixed(1)}" ry="8"
               fill="${SOLID.under}" opacity=".16"/>
      <polygon points="${top}" fill="${SOLID.top}" stroke="${SOLID.edge}" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="${side}" fill="${SOLID.side}" stroke="${SOLID.edge}" stroke-width="3" stroke-linejoin="round"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${SOLID.front}"
            stroke="${SOLID.edge}" stroke-width="3" stroke-linejoin="round"/>
      <line x1="${x + 7}" y1="${y + 8}" x2="${x + 7}" y2="${y + h - 8}" stroke="#fff" stroke-opacity=".35"
            stroke-width="5" stroke-linecap="round"/>
    </g>`;
  },

  /** Ritinys, stovintis ant pagrindo. */
  solidCylinder(cx, baseY, r, h) {
    const cy = baseY - h;
    const ry = r * 0.3;
    return `<g>
      <ellipse cx="${cx}" cy="${baseY + 7}" rx="${(r * 1.04).toFixed(1)}" ry="${(ry * 0.9).toFixed(1)}"
               fill="${SOLID.under}" opacity=".16"/>
      <ellipse cx="${cx}" cy="${baseY}" rx="${r}" ry="${ry.toFixed(1)}"
               fill="${SOLID.side}" stroke="${SOLID.edge}" stroke-width="3"/>
      <path d="M${cx - r} ${cy} L${cx - r} ${baseY}
               A ${r} ${ry.toFixed(1)} 0 0 0 ${cx + r} ${baseY}
               L${cx + r} ${cy} Z"
            fill="${SOLID.front}" stroke="${SOLID.edge}" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${ry.toFixed(1)}"
               fill="${SOLID.top}" stroke="${SOLID.edge}" stroke-width="3"/>
      <line x1="${(cx - r * 0.55).toFixed(1)}" y1="${cy + ry + 4}" x2="${(cx - r * 0.55).toFixed(1)}" y2="${baseY - 6}"
            stroke="#fff" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/>
    </g>`;
  },

  /** Kūgis, stovintis ant pagrindo. Viršūnė — smaili, pagrindas — apvalus. */
  solidCone(cx, baseY, r, h) {
    const apex = baseY - h;
    const ry = r * 0.3;
    return `<g>
      <ellipse cx="${cx}" cy="${baseY + 7}" rx="${(r * 1.04).toFixed(1)}" ry="${(ry * 0.9).toFixed(1)}"
               fill="${SOLID.under}" opacity=".16"/>
      <path d="M${cx} ${apex} L${cx - r} ${baseY}
               A ${r} ${ry.toFixed(1)} 0 0 0 ${cx + r} ${baseY} Z"
            fill="${SOLID.front}" stroke="${SOLID.edge}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M${cx} ${apex} L${cx + r * 0.34} ${baseY}
               A ${r} ${ry.toFixed(1)} 0 0 0 ${cx + r} ${baseY} Z"
            fill="${SOLID.side}" opacity=".85"/>
      <line x1="${(cx - r * 0.36).toFixed(1)}" y1="${apex + h * 0.34}" x2="${(cx - r * 0.08).toFixed(1)}" y2="${apex + h * 0.72}"
            stroke="#fff" stroke-opacity=".38" stroke-width="5" stroke-linecap="round"/>
    </g>`;
  },

  /** Rutulys. `id` — tas pats, kuriuo iškviestas `art.defs(id)`; be jo — vientisa spalva. */
  solidSphere(cx, cy, r, id) {
    const fill = id ? `url(#${id}-ball)` : SOLID.front;
    return `<g>
      <ellipse cx="${cx}" cy="${(cy + r + 6).toFixed(1)}" rx="${(r * 0.82).toFixed(1)}" ry="8"
               fill="${SOLID.under}" opacity=".16"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"
              stroke="${SOLID.edge}" stroke-width="3"/>
      <ellipse cx="${(cx - r * 0.3).toFixed(1)}" cy="${(cy - r * 0.36).toFixed(1)}"
               rx="${(r * 0.26).toFixed(1)}" ry="${(r * 0.16).toFixed(1)}"
               fill="#fff" opacity=".6" transform="rotate(-24 ${cx - r * 0.3} ${cy - r * 0.36})"/>
    </g>`;
  },

  /**
   * Plokščias vaizdas — tai, ką matai žiūrėdamas iš vienos pusės.
   * kind: trikampis | apskritimas | kvadratas | staciakampis.
   *
   * `fill` — užpildo spalva. Ji reikalinga ten, kur spalva yra pats tiriamas
   * požymis (grupavimas pagal spalvą, formą ir dydį), o ne puošmena: tada ta
   * pati forma piešiama kelis kartus ir skiriasi būtent užpildu. Numatytasis
   * variantas nekeičiamas, todėl seni kvietimai piešia taip pat kaip iki šiol.
   */
  flatShape(kind, cx, cy, s, strokeWidth = 3, fill = SOLID.top) {
    const a = `fill="${fill}" stroke="${SOLID.edge}" stroke-width="${strokeWidth}" stroke-linejoin="round"`;
    if (kind === "apskritimas") {
      return `<circle cx="${cx}" cy="${cy}" r="${(s * 0.46).toFixed(1)}" ${a}/>`;
    }
    if (kind === "kvadratas") {
      const q = s * 0.82;
      return `<rect x="${(cx - q / 2).toFixed(1)}" y="${(cy - q / 2).toFixed(1)}" width="${q.toFixed(1)}"
              height="${q.toFixed(1)}" rx="4" ${a}/>`;
    }
    if (kind === "staciakampis") {
      const w = s * 0.96;
      const h = s * 0.6;
      return `<rect x="${(cx - w / 2).toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}"
              height="${h.toFixed(1)}" rx="4" ${a}/>`;
    }
    return `<polygon points="${cx},${(cy - s * 0.5).toFixed(1)} ${(cx + s * 0.56).toFixed(1)},${(cy + s * 0.42).toFixed(1)} `
      + `${(cx - s * 0.56).toFixed(1)},${(cy + s * 0.42).toFixed(1)}" ${a}/>`;
  },

  /** Rodyklė „žiūriu iš čia“ — kryptis rodo į kūną. */
  viewArrow(x1, y1, x2, y2) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const len = 14;
    const spread = 0.42;
    const p1 = `${(x2 - len * Math.cos(ang - spread)).toFixed(1)},${(y2 - len * Math.sin(ang - spread)).toFixed(1)}`;
    const p2 = `${(x2 - len * Math.cos(ang + spread)).toFixed(1)},${(y2 - len * Math.sin(ang + spread)).toFixed(1)}`;
    return `<g opacity=".65">
      <line x1="${x1}" y1="${y1}" x2="${(x2 - len * 0.6 * Math.cos(ang)).toFixed(1)}"
            y2="${(y2 - len * 0.6 * Math.sin(ang)).toFixed(1)}"
            stroke="${SOLID.edge}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="8 7"/>
      <polygon points="${x2},${y2} ${p1} ${p2}" fill="${SOLID.edge}"/>
    </g>`;
  },

  /* ------------------------------------------------------------------ */
  /* Danga (1 klasės gyvūnų grupės)                                      */
  /*                                                                    */
  /* Kodėl atskira piktograma: grupės pavadinimas „Žinduoliai“ yra šešių */
  /* skiemenų žodis, kurio nesklandžiai skaitantis 6–7 m. vaikas per      */
  /* kelias sekundes neperskaito. Danga (plaukai / plunksnos / žvynai)   */
  /* matoma iš karto ir tuo pačiu yra tas požymis, pagal kurį grupė       */
  /* nustatoma — ženklas ir sąvoka sutampa, o ne dubliuoja tekstą.        */
  /* Visos trys piktogramos pieštos tame pačiame 40×40 lauke, todėl      */
  /* jų svoris ir vieta dėžėje vienodi.                                  */
  /* ------------------------------------------------------------------ */

  /**
   * Dangos piktograma. kind: plaukai | plunksnos | zvynai.
   * Grąžina dekoratyvų fragmentą — prasmę neša greta esantis užrašas.
   */
  cover(kind, x, y, s = 1) {
    const g = (inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;

    if (kind === "plaukai") {
      /* Plaukų kuokštas: keturios bangos, skirtingo ilgio. Bandyta piešti
         kupolą su spinduliais — 38 px dydyje jis atrodė kaip saulė, o ne
         kaip danga (tą pačią klaidą žymėjo LL-13). Bangos skiriasi ilgiu ir
         pradžia, kad nepanašėtų į šukas. */
      const waves = [
        [-10.5, -6, 3], [-5.25, -10, 3.2], [0, -9, 3.4], [5.25, -10, 3.2], [10.5, -6, 3],
      ].map(([x, top, w]) =>
        `<path d="M${x} ${top} q 4 5 0 10 q -4 5 0 9"
               stroke="#8a6242" stroke-width="${w}" fill="none" stroke-linecap="round"/>`).join("");
      // Kuokštas 32×19 px buvo per smulkus 38 px dėžėje — padidinamas 1,15×.
      return g(`<g transform="scale(1.15)">${waves}</g>`);
    }

    if (kind === "plunksnos") {
      /* Plunksna: smailus viršus, kotas ir šoninės šakelės, nukreiptos į
         viršūnę. Be šakelių siluetas atrodytų kaip lapas (LL-13). */
      const barbs = [-8, -5, -2, 1, 4, 7].map((sy) => {
        const len = 4 + (8 - Math.abs(sy - 1)) * 0.55;
        return `<path d="M0 ${sy} l ${(-len).toFixed(1)} ${(-len * 0.5).toFixed(1)}"
                    stroke="#7c8894" stroke-width="1.4" stroke-linecap="round"/>
                <path d="M0 ${sy} l ${len.toFixed(1)} ${(-len * 0.5).toFixed(1)}"
                    stroke="#7c8894" stroke-width="1.4" stroke-linecap="round"/>`;
      }).join("");
      return g(`
        <path d="M0 -15 C 7 -10 9 -2 6 6 C 4 11 1 14 0 14 C -1 14 -4 11 -6 6
                 C -9 -2 -7 -10 0 -15 Z"
              fill="#eef2f5" stroke="#6f7b86" stroke-width="2.2" stroke-linejoin="round"/>
        ${barbs}
        <path d="M0 -13 C 1.6 -5 1.6 4 0 13" stroke="#6f7b86" stroke-width="2.2"
              fill="none" stroke-linecap="round"/>`);
    }

    /* Žvynai: trys eilės persidengiančių lusnelių. */
    const scale = (cx, cy, w, h) =>
      `<path d="M${cx - w} ${cy} q ${w} ${h} ${2 * w} 0" fill="#dbe9f2"
             stroke="#5b7f96" stroke-width="2" stroke-linejoin="round"/>`;
    return g(`
      ${scale(0, -8, 11, 12)}
      ${scale(-6, 0, 10, 12)}${scale(6, 0, 10, 12)}
      ${scale(0, 8, 11, 12)}`);
  },

  /* ------------------------------------------------------------------ */
  /* Medžiagų kubai (1 klasės technologijos)                             */
  /*                                                                    */
  /* Kodėl atskiras metodas: bandyme „kuri kaladėlė plauks?“ vaikas turi  */
  /* atskirti medžiagą be užrašo skaitymo. Visi trys kubai piešti toje    */
  /* pačioje geometrijoje — skiriasi tik tekstūra ir spalva, todėl dydis  */
  /* neneša informacijos, o medžiaga matoma iš karto.                    */
  /* ------------------------------------------------------------------ */

  /**
   * Medžiagos kubas. kind: medis | akmuo | metalas.
   * `x, y` — priekinio šono viršutinis kairysis kampas, `s` — šono kraštinė.
   */
  materialCube(kind, x, y, s) {
    const dx = s * 0.3;
    const dy = s * 0.26;
    const M = {
      medis: { front: "#c99b64", top: "#e3bd8a", side: "#a97c48", edge: "#7c5327" },
      akmuo: { front: "#a6a29a", top: "#c5c1b7", side: "#85817a", edge: "#68645c" },
      metalas: { front: "#b7c4d0", top: "#e0e8ef", side: "#8fa0af", edge: "#64737f" },
    }[kind] || { front: "#c99b64", top: "#e3bd8a", side: "#a97c48", edge: "#7c5327" };
    const f = (v) => v.toFixed(1);

    const topFace = `M${f(x)} ${f(y)} L${f(x + dx)} ${f(y - dy)} L${f(x + s + dx)} ${f(y - dy)} L${f(x + s)} ${f(y)} Z`;
    const sideFace = `M${f(x + s)} ${f(y)} L${f(x + s + dx)} ${f(y - dy)}`
      + ` L${f(x + s + dx)} ${f(y + s - dy)} L${f(x + s)} ${f(y + s)} Z`;

    let texture = "";
    if (kind === "medis") {
      /* Rievės: trys banguotos linijos, skirtos nuo krašto, ir šakelės žymė. */
      texture = [0.3, 0.52, 0.74].map((t) => {
        const gy = y + s * t;
        return `<path d="M${f(x + s * 0.08)} ${f(gy)} q ${f(s * 0.22)} ${f(-s * 0.06)} ${f(s * 0.42)} 0`
          + ` t ${f(s * 0.42)} 0" stroke="${M.side}" stroke-opacity=".55"`
          + ` stroke-width="${f(s * 0.045)}" fill="none"/>`;
      }).join("")
        + `<circle cx="${f(x + s * 0.66)}" cy="${f(y + s * 0.62)}" r="${f(s * 0.07)}"`
        + ` fill="${M.side}" fill-opacity=".5"/>`;
    } else if (kind === "akmuo") {
      /* Akmuo nelygus: keli tamsūs grūdeliai, išsidėstę nevienodai. */
      texture = [[0.24, 0.28, 0.05], [0.62, 0.22, 0.04], [0.42, 0.5, 0.06],
        [0.8, 0.56, 0.045], [0.3, 0.76, 0.05], [0.6, 0.84, 0.035]].map(([fx, fy, r]) =>
        `<circle cx="${f(x + s * fx)}" cy="${f(y + s * fy)}" r="${f(s * r)}"`
        + ` fill="${M.side}" fill-opacity=".55"/>`).join("");
    } else {
      /* Metalas blizgus: šlifavimo brūkšniai ir šviesi juosta kairėje. */
      texture = [0.2, 0.42, 0.64, 0.86].map((t) =>
        `<line x1="${f(x + s * (0.12 + t * 0.1))}" y1="${f(y + s * 0.92)}"`
        + ` x2="${f(x + s * (0.5 + t * 0.1))}" y2="${f(y + s * 0.08)}"`
        + ` stroke="#ffffff" stroke-opacity=".5" stroke-width="${f(s * 0.035)}"/>`).join("")
        + `<rect x="${f(x + s * 0.16)}" y="${f(y + s * 0.1)}" width="${f(s * 0.1)}"`
        + ` height="${f(s * 0.8)}" rx="${f(s * 0.05)}" fill="#ffffff" opacity=".38"/>`;
    }

    return `<g stroke-linejoin="round">
      <path d="${topFace}" fill="${M.top}" stroke="${M.edge}" stroke-width="2.4"/>
      <path d="${sideFace}" fill="${M.side}" stroke="${M.edge}" stroke-width="2.4"/>
      <rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s)}" rx="${f(s * 0.07)}"
            fill="${M.front}" stroke="${M.edge}" stroke-width="2.4"/>
      ${texture}
    </g>`;
  },

  /* ------------------------------------------------------------------ */
  /* Dailė (1 klasės dailė)                                             */
  /*                                                                    */
  /* Dėmė yra PLOKŠČIAS netaisyklingas plotas, o ne kamuolys: kraštas    */
  /* banguotas, kontūras be apvado. Lygus ovalas 6–7 m. vaikui atrodo   */
  /* kaip kamuolys ar veidas, o ne kaip dažų dėmė (LL-13).               */
  /* `kind`: apvali | kampuota | juosta (potėpis).                       */
  /*                                                                    */
  /* Svarbu modeliui: dėmė piešiama VIENĄ kartą, o spalva keičiama per   */
  /* `fill` atributą. Todėl `getBBox()` prieš ir po sutampa, ir teiginys */
  /* „formos nepajudėjo“ yra patikrinamas, o ne pažadėtas.               */
  /* ------------------------------------------------------------------ */

  /**
   * Netaisyklinga dėmė. `kind`: apvali | kampuota | juosta.
   * `strokeWidth > 0` — kontūras be užpildo (simboliui „FORMA“ rodyti).
   */
  spot(x, y, w, h, color, kind = "apvali", strokeWidth = 0) {
    const f = (v) => v.toFixed(1);
    const fill = strokeWidth ? "none" : color;
    const edge = strokeWidth
      ? ` stroke="${color}" stroke-width="${strokeWidth}" stroke-linejoin="round"`
      : "";

    if (kind === "juosta") {
      /* Potėpis: viena banguota linija, kurios storis yra visas `h`. */
      const cy = y + h / 2;
      return `<path d="M${f(x + h)} ${f(cy)} Q ${f(x + w * 0.32)} ${f(y)} ${f(x + w * 0.55)} ${f(cy)}`
        + ` T ${f(x + w - h)} ${f(cy)}" fill="none" stroke="${color}"`
        + ` stroke-width="${f(h)}" stroke-linecap="round"/>`;
    }

    /* Taškai kvadrato dalimis — todėl ta pati funkcija tinka bet kokiam
       dydžiui, o forma nesislenka keičiant mastelį. */
    const ring = kind === "kampuota"
      ? [[0.06, 0.34], [0.18, 0.10], [0.46, 0.04], [0.74, 0.12], [0.96, 0.32],
        [0.92, 0.64], [0.78, 0.90], [0.48, 0.96], [0.20, 0.86], [0.04, 0.62]]
      : [[0.50, 0.02], [0.74, 0.08], [0.94, 0.24], [0.97, 0.50], [0.88, 0.74],
        [0.68, 0.92], [0.42, 0.97], [0.20, 0.88], [0.05, 0.66], [0.03, 0.38],
        [0.14, 0.12]];

    const pt = ([px, py]) => [x + px * w, y + py * h];

    if (kind === "kampuota") {
      const d = ring.map((p, i) => `${i ? "L" : "M"}${f(pt(p)[0])} ${f(pt(p)[1])}`).join(" ");
      return `<path d="${d} Z" fill="${fill}"${edge}/>`;
    }

    /* Apvali dėmė: kiekvienas taškas yra kreivės atramos taškas, o lankstai
       sujungiami per tarpinius taškus — todėl kraštas banguotas, ne lygus. */
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const first = mid(pt(ring[ring.length - 1]), pt(ring[0]));
    let d = `M${f(first[0])} ${f(first[1])}`;
    for (let i = 0; i < ring.length; i += 1) {
      const c = pt(ring[i]);
      const e = mid(pt(ring[i]), pt(ring[(i + 1) % ring.length]));
      d += ` Q ${f(c[0])} ${f(c[1])} ${f(e[0])} ${f(e[1])}`;
    }
    return `<path d="${d} Z" fill="${fill}"${edge}/>`;
  },

  /**
   * Lapas su langelių tinkleliu (1 klasės dailė: „dėmė ir fonas“).
   *
   * Kodėl atskira dalis: modelio prasmė yra TA, kad tos pačios spalvos langeliai
   * neturi matomos ribos. Todėl langeliai brėžiami be apvalinimo ir be tarpų —
   * su `rx` ar su tarpu „susiliejusi“ riba liktų matoma, ir piešinys teigtų
   * priešingai, negu sako sakinys (LL-13, LL-33). Tinklelio linijos piešiamos
   * PO popieriumi, o tos pačios spalvos langeliai ir dėmė jas uždengia, tad
   * viduje siūlės nedingsta, o krašto struktūra lieka matoma.
   *
   * `sameCells` — [[col, row], ...] sąrašas langelių, nudažytų dėmės spalva.
   * `spotCells` — {col, row, cols, rows} dėmė. Ji piešiama tame pačiame
   * tinklelyje, todėl „dėmė“ ir „fonas“ yra vienas dažų sluoksnis, o ne dvi
   * figūros viena ant kitos (LL-27).
   */
  sheetGrid({ x, y, cell, cols, rows, paper, ink, spot, spotCells, sameCells = [], dashed = false }) {
    const f = (v) => v.toFixed(1);
    const W = cols * cell;
    const H = rows * cell;
    const px = (c) => x + c * cell;
    const py = (r) => y + r * cell;

    const grid = [];
    for (let c = 1; c < cols; c += 1) {
      grid.push(`<line x1="${f(px(c))}" y1="${f(y)}" x2="${f(px(c))}" y2="${f(y + H)}"`);
      grid.push(`stroke="${ink}" stroke-opacity=".12" stroke-width="1"/>`);
    }
    for (let r = 1; r < rows; r += 1) {
      grid.push(`<line x1="${f(x)}" y1="${f(py(r))}" x2="${f(x + W)}" y2="${f(py(r))}"`);
      grid.push(`stroke="${ink}" stroke-opacity=".12" stroke-width="1"/>`);
    }

    const same = sameCells
      .map(([c, r]) => `<rect x="${f(px(c))}" y="${f(py(r))}" width="${f(cell)}" height="${f(cell)}"`
        + ` fill="${spot}" shape-rendering="crispEdges"/>`)
      .join("");

    const sc = spotCells || { col: 0, row: 0, cols: 1, rows: 1 };
    const sx = px(sc.col);
    const sy = py(sc.row);
    const sw = sc.cols * cell;
    const sh = sc.rows * cell;
    const spotRect = `<rect x="${f(sx)}" y="${f(sy)}" width="${f(sw)}" height="${f(sh)}"`
      + ` fill="${spot}" shape-rendering="crispEdges"/>`;

    /* Potėpio žymės dėmės VIDUJE: be jų taisyklingas stačiakampis atrodytų
       kaip sąsajos dėžutė, o ne kaip dažų dėmė (LL-13). Jos sąmoningai
       nepasiekia krašto (≥ 6 px atstumas), todėl pusių skaičius nesikeičia —
       žymė yra puošmena, o kraštą piešia tik tinklelis. */
    const paint = [];
    if (sw > 24 && sh > 24) {
      const inset = 6;
      [0.3, 0.55, 0.78].forEach((t, i) => {
        const yy = sy + sh * t;
        paint.push(`<path d="M${f(sx + inset)} ${f(yy)} Q ${f(sx + sw * 0.45)} ${f(yy - 5 + i * 3)}`
          + ` ${f(sx + sw - inset)} ${f(yy + 2 - i)}"`
          + ` fill="none" stroke="${paper}" stroke-opacity=".16" stroke-width="${2.6 - i * 0.5}"`
          + ` stroke-linecap="round"/>`);
      });
    }

    /* Kraštas rodomas brūkšninis ir ATSKIRAI nuo užpildo, todėl jis nieko
       neuždengia: vaikas mato tą pačią dėmę, o ne „pažymėtą“ figūrą (LL-24). */
    const edge = dashed
      ? `<rect x="${f(px(sc.col))}" y="${f(py(sc.row))}"`
        + ` width="${f(sc.cols * cell)}" height="${f(sc.rows * cell)}"`
        + ` fill="none" stroke="${ink}" stroke-width="2.4" stroke-dasharray="7 6"/>`
      : "";

    return `<g>
      <rect x="${f(x)}" y="${f(y)}" width="${f(W)}" height="${f(H)}"
            fill="${paper}" stroke="${ink}" stroke-opacity=".3" stroke-width="1.5"/>
      ${grid.join(" ")}
      ${same}
      ${spotRect}
      ${edge}
    </g>`;
  },

  /**
   * Brėžiama linija — kelias be užpildo, apvaliais galais.
   *
   * Kodėl atskira dalis: `spot()` kraštas sąmoningai banguotas (jis imituoja
   * dažų dėmę), todėl iš jo sudėta raidė neatrodytų kaip raidė. Modeliui,
   * kuriame forma yra PATI linija (raidės lazdelė, kilpa, kojelė), reikia
   * tikslaus kelio, kurio storis yra visas `w`.
   *
   * `d` — SVG kelias, `w` — storis, `color` — spalva, `opts.dash` — brūkšniai.
   */
  stroke(d, w, color = "#3a342b", opts = {}) {
    const dash = opts.dash ? ` stroke-dasharray="${opts.dash}"` : "";
    const op = opts.opacity !== undefined ? ` stroke-opacity="${opts.opacity}"` : "";
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"`
      + ` stroke-linecap="round" stroke-linejoin="round"${dash}${op}/>`;
  },

  /* ------------------------------------------------------------------ */
  /* Piktogramos (1 klasės daikto kilmės grandinė)                       */
  /*                                                                    */
  /* Kodėl atskiras metodas: grandinės kortelėse vaikas turi atpažinti   */
  /* DEVYNIAS skirtingas medžiagas be užrašo skaitymo. Kiekviena rūšis   */
  /* skiriasi FORMA, o ne vien spalva (LL-13): popierius — lapas su       */
  /* užlenktu kampu, mediena — lentos su rievėmis, smėlis — kauburys iš  */
  /* grūdelių, ąžuolas — medis, pieštukas — smailėjantis korpusas,        */
  /* stiklinė — taurelė atviru viršumi, stiklas — plokštė su įstrižu      */
  /* blizgesiu, nafta — tamsus lašas. Visos pieštos tame pačiame          */
  /* 40 × 40 lauke, todėl kortelėse jų svoris ir vieta vienodi.           */
  /* ------------------------------------------------------------------ */

  /**
   * Medžiagos ar daikto piktograma 40 × 40 lauke.
   * kind: popierius | mediena | lapai | smelis | azuolas | piestukas |
   *       stikline | stiklas | nafta
   */
  pictogram(kind, x = 0, y = 0, s = 1) {
    const inner = (() => {
      if (kind === "popierius") {
        return `
          <path d="M11 5 H26 L31 10 V35 H11 Z" fill="#fdfbf3" stroke="#8a8578" stroke-width="2" stroke-linejoin="round"/>
          <path d="M26 5 L31 10 H26 Z" fill="#e3ded0" stroke="#8a8578" stroke-width="1.6" stroke-linejoin="round"/>
          <g stroke="#b9b2a1" stroke-width="1.6" stroke-linecap="round">
            <line x1="15" y1="17" x2="27" y2="17"/><line x1="15" y1="22" x2="27" y2="22"/>
            <line x1="15" y1="27" x2="23" y2="27"/>
          </g>`;
      }
      if (kind === "mediena") {
        return `${art.plank(5, 30, 30, 8)}${art.plank(7, 21, 26, 7)}`;
      }
      if (kind === "lapai") {
        return `<g>
          ${art.leaf(20, 22, 7.5, -1, false, "#59b95a")}
          ${art.leaf(20, 30, 7, 1, false, "#4c9a45")}
          <path d="M20 32 L20 15" stroke="#3f8f3a" stroke-width="2" stroke-linecap="round" fill="none"/>
        </g>`;
      }
      if (kind === "smelis") {
        /* Kauburys iš grūdelių: forma plati ir žema, o grūdeliai —
           skirtingo dydžio, todėl smėlis neatrodys kaip lygus akmuo. */
        const grains = Array.from({ length: 18 }, (_, i) => {
          const gx = 10 + ((i * 11) % 21);
          const gy = 33 - ((i * 5) % 9) - (gx > 16 && gx < 25 ? 4 : 0);
          return `<circle cx="${gx}" cy="${gy}" r="${1.1 + (i % 3) * 0.5}"`
            + ` fill="${i % 2 ? "#c9a45f" : "#b08d4c"}" opacity=".85"/>`;
        }).join("");
        return `<g>
          <path d="M6 34 Q12 18 20 18 Q28 18 34 34 Z" fill="#e6c684" stroke="#b28b48" stroke-width="2" stroke-linejoin="round"/>
          ${grains}
        </g>`;
      }
      if (kind === "azuolas") {
        return `${art.grass(11, 37, 0.9)}${art.grass(28, 37, 0.9)}${art.tree(20, 37, 0.36, "vasara")}`;
      }
      if (kind === "piestukas") {
        return `<g transform="rotate(-38 20 20)">
          <rect x="14" y="6" width="12" height="22" rx="2" fill="#f2b13c" stroke="#8a6a25" stroke-width="2"/>
          <polygon points="14,28 26,28 20,37" fill="#f0d9b5" stroke="#8a6a25" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="17.4,32.6 22.6,32.6 20,37" fill="#3a342b"/>
          <rect x="14" y="3" width="12" height="4.5" rx="2" fill="#e88b8b" stroke="#8a6a25" stroke-width="1.6"/>
        </g>`;
      }
      if (kind === "stikline") {
        return `<g>
          <path d="M12 9 L14.6 32 Q20 35.4 25.4 32 L28 9" fill="#dff0f8" fill-opacity=".55"
                stroke="#5b7f96" stroke-width="2.2" stroke-linejoin="round"/>
          <ellipse cx="20" cy="9" rx="8" ry="2.6" fill="#eef8fd" stroke="#5b7f96" stroke-width="2.2"/>
          <line x1="15.4" y1="14" x2="16.8" y2="28" stroke="#ffffff" stroke-width="2.4"
                stroke-linecap="round" opacity=".85"/>
        </g>`;
      }
      if (kind === "stiklas") {
        return `<g transform="rotate(-10 20 20)">
          <rect x="9" y="9" width="22" height="22" rx="2" fill="#d9edf7" fill-opacity=".8"
                stroke="#5b7f96" stroke-width="2"/>
          <line x1="13" y1="28" x2="23" y2="12" stroke="#ffffff" stroke-width="3"
                stroke-linecap="round" opacity=".9"/>
          <line x1="18" y1="29" x2="26" y2="17" stroke="#ffffff" stroke-width="2"
                stroke-linecap="round" opacity=".6"/>
        </g>`;
      }
      if (kind === "deze") {
        /* Kartoninė dėžutė atviru viršumi: matosi trys plokštumos ir tuščia
           vidus, todėl ji neatrodys kaip pilnas kubas (LL-13). */
        return `<g stroke-linejoin="round">
          <path d="M10 20 L15 15 H35 L30 20 Z" fill="#e6c79b" stroke="#8a6239" stroke-width="2"/>
          <path d="M30 20 L35 15 V27 L30 32 Z" fill="#c79e6e" stroke="#8a6239" stroke-width="2"/>
          <rect x="10" y="20" width="20" height="12" rx="1.4" fill="#d9b483" stroke="#8a6239" stroke-width="2"/>
          <path d="M13.5 24 H26.5" stroke="#a67c4e" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
          <path d="M10 20 L15 15" stroke="#8a6239" stroke-width="2"/>
        </g>`;
      }
      if (kind === "butelis") {
        /* Plastikinis butelis: snapelis, kaklelis ir liemuo su etikete.
           Butelis yra sąsmauka, ne statinė — todėl kaklelis siauresnis. */
        return `<g stroke-linejoin="round">
          <rect x="17" y="4" width="6" height="3.6" rx="1.2" fill="#3f7fa8" stroke="#2f5f7f" stroke-width="1.2"/>
          <path d="M17.6 7.6 h4.8 v3.6 h-4.8 z" fill="#cfe6f2" stroke="#5b7f96" stroke-width="1.4"/>
          <path d="M14 16 q0 -5 6 -5 q6 0 6 5 v14 q0 5 -6 5 q-6 0 -6 -5 z"
                fill="#dff0f8" fill-opacity=".85" stroke="#5b7f96" stroke-width="2"/>
          <rect x="14" y="18.5" width="12" height="5.6" fill="#f2b13c" opacity=".9"/>
          <path d="M16.8 15 v16" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".85"/>
        </g>`;
      }
      if (kind === "liniuote") {
        /* Medinė liniuotė: ilga lenta, bet skiriasi nuo `mediena` tuo, kad
           turi brūkšnelius. Be jų abi piktogramos būtų ta pati forma. */
        const ticks = [10.5, 14, 17.5, 21, 24.5, 28].map((tx, i) =>
          `<line x1="${tx}" y1="16.8" x2="${tx}" y2="${i % 2 ? 19 : 20.8}"/>`).join("");
        return `<g transform="rotate(-28 20 20)">
          <rect x="6" y="16" width="28" height="8" rx="1.6" fill="#e8c48d" stroke="#8a6239" stroke-width="2"/>
          <g stroke="#8a6239" stroke-width="1.3" stroke-linecap="round">${ticks}</g>
        </g>`;
      }
      if (kind === "lapas") {
        /* Vienas nukritęs lapas, o ne du (tie yra `lapai`). Skiriasi ir
           spalva, ir kryptis: rudens lapas guli, o ne styro — todėl
           korta „lapas“ neatrodys kaip augalo lapų pora. */
        return `<g>
          ${art.leaf(20, 20, 8.5, -1, true, "#d9a13c")}
          <path d="M20 20 L20 30" stroke="#8a6a2e" stroke-width="2" stroke-linecap="round"/>
          <path d="M20 30 q4 1.5 6 0" stroke="#8a6a2e" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        </g>`;
      }
      if (kind === "grauzas") {
        /* Obuolio graužas: siaurėjantis vidurys su sėklomis ir dviem
           žievelės lopinėliais viršuje. Be jų tai būtų tiesiog šviesi
           dėmė, kurią vaikas palaikytų akmeniu. */
        return `<g stroke-linejoin="round">
          <path d="M14 10 Q19 14 19 19 Q19 14 26 10 Q28 21 22 34 Q20 37.5 18 34 Q12 21 14 10 Z"
                fill="#f6e7c6" stroke="#a98a52" stroke-width="1.8"/>
          <path d="M14 10 Q12.4 6.6 15.6 5.4" fill="none" stroke="#7d5a2e" stroke-width="1.8"
                stroke-linecap="round"/>
          <path d="M14 10 Q16.4 7.6 17.8 10.2" fill="#c0564a" opacity=".9"/>
          <path d="M26 10 Q23.6 7.6 22.2 10.2" fill="#c0564a" opacity=".9"/>
          <ellipse cx="18.1" cy="18.4" rx="1.15" ry="1.7" fill="#5a4326" transform="rotate(-14 18.1 18.4)"/>
          <ellipse cx="21.6" cy="25.2" rx="1.05" ry="1.6" fill="#5a4326" transform="rotate(12 21.6 25.2)"/>
        </g>`;
      }
      if (kind === "namas") {
        /* Namas su dvišlaičiu stogu, durelėmis ir dviem langais. Stogas
           trikampis, o ne stačiakampis — todėl namas neatrodo kaip dėžė
           (LL-13), o vaikas jį atpažįsta be užrašo. */
        return `<g stroke-linejoin="round">
          <path d="M6.5 17 L20 6.5 L33.5 17 Z" fill="#c8503f" stroke="#8f3530" stroke-width="2"/>
          <rect x="9.5" y="17" width="21" height="18" rx="1.2" fill="#f4e7cf" stroke="#8a6239" stroke-width="2"/>
          <rect x="17.4" y="24.4" width="5.2" height="10.6" rx="1" fill="#8a6239"/>
          <rect x="11.6" y="19.8" width="4.4" height="4.4" rx=".8" fill="#9fd0ea" stroke="#5b7f96" stroke-width="1.2"/>
          <rect x="24" y="19.8" width="4.4" height="4.4" rx=".8" fill="#9fd0ea" stroke="#5b7f96" stroke-width="1.2"/>
        </g>`;
      }
      if (kind === "miestas") {
        /* Dvi skirtingo aukščio namų pora: miestas skiriasi nuo vieno namo
           tuo, kad namų daugiau, o ne tuo, kad didesnis. */ 
        return `<g stroke-linejoin="round">
          <path d="M4 20 L12 13 L20 20 Z" fill="#c8503f" stroke="#8f3530" stroke-width="1.6"/>
          <rect x="6.5" y="20" width="11" height="14" rx="1" fill="#f4e7cf" stroke="#8a6239" stroke-width="1.8"/>
          <rect x="10.4" y="25" width="3.2" height="9" rx=".8" fill="#8a6239"/>
          <path d="M20.5 25 L28.5 17.5 L36.5 25 Z" fill="#d98e3c" stroke="#8f5f24" stroke-width="1.6"/>
          <rect x="23" y="25" width="11" height="9" rx="1" fill="#f4e7cf" stroke="#8a6239" stroke-width="1.8"/>
          <rect x="26.8" y="28" width="3.2" height="6" rx=".8" fill="#8a6239"/>
        </g>`;
      }
      if (kind === "dviratis") {
        /* Du ratai, rėmas, sėdynė ir vairas. Ratai yra tai, kas skiria
           dviratį nuo bet kurio kito daikto, todėl jie piešiami pirmi ir
           lieka matomi (LL-13). */
        return `<g stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="10.5" cy="28" r="6.6" stroke="#3a4450" stroke-width="2.2"/>
          <circle cx="29.5" cy="28" r="6.6" stroke="#3a4450" stroke-width="2.2"/>
          <g stroke="#2f5d8a" stroke-width="2.1">
            <path d="M10.5 28 L18.4 16.6 L26.6 17.8 L29.5 28"/>
            <path d="M18.4 16.6 L16.2 26.4"/>
          </g>
          <g stroke="#2f5d8a" stroke-width="2.4">
            <path d="M18.4 16.6 L15.6 13.6 H20.4"/>
            <path d="M26.6 17.8 L28.2 13.4 L32.4 12.6"/>
          </g>
          <circle cx="10.5" cy="28" r="1.5" fill="#e8eef3" stroke="#3a4450" stroke-width="1"/>
        </g>`;
      }
      if (kind === "valtis") {
        /* Valtis su korpusu, stiebu ir buriaplokšte. Vandens linijos čia
           NĖRA sąmoningai: scena pati piešia upę, o valtis, padėta ant
           kiemo žolės, su vandens linija teigtų, kad kieme yra vandens
           (LL-13 — piešinys ir užrašas turi sutarti). */
        return `<g stroke-linejoin="round">
          <path d="M5.6 24.5 Q20 35 34.4 24.5 L30.4 21.2 H9.6 Z" fill="#b07b4a" stroke="#8a5c33" stroke-width="2"/>
          <path d="M20 21.2 V8" stroke="#8a5c33" stroke-width="2"/>
          <path d="M21.6 8.6 L29.4 18.2 H21.6 Z" fill="#f6f8f9" stroke="#8a5c33" stroke-width="1.6"/>
          <path d="M8.6 25.4 Q20 29.4 31.4 25.4" stroke="#8a5c33" stroke-opacity=".45"
                stroke-width="1.4" fill="none" stroke-linecap="round"/>
        </g>`;
      }
      if (kind === "autobusas") {
        /* Autobusas: ilgas stačiakampis su eile langų ir dviem ratais.
           Nuo mašinėlės skiriasi ilgiu ir langu eile, o ne spalva (LL-13). */
        return `<g stroke-linejoin="round">
          <rect x="3.5" y="9" width="33" height="19" rx="3" fill="#f2b13c" stroke="#8a6a25" stroke-width="2"/>
          <g fill="#dceef7" stroke="#8a6a25" stroke-width="1.2">
            <rect x="6.5" y="12.6" width="6" height="5.4" rx="1"/>
            <rect x="14.5" y="12.6" width="6" height="5.4" rx="1"/>
            <rect x="22.5" y="12.6" width="6" height="5.4" rx="1"/>
            <rect x="30" y="12.6" width="4" height="5.4" rx="1"/>
          </g>
          <path d="M3.5 22.4 H36.5" stroke="#8a6a25" stroke-width="1.6"/>
          <circle cx="10.5" cy="29.4" r="3.2" fill="#3f4a52" stroke="#2a3238" stroke-width="1.3"/>
          <circle cx="29.5" cy="29.4" r="3.2" fill="#3f4a52" stroke="#2a3238" stroke-width="1.3"/>
        </g>`;
      }
      if (kind === "baterija") {
        /* Baterija: korpusas su gnybtu ir žaibo ženklu viduje. Žaibas, o ne
           raidė: 6–7 m. vaikas bateriją atpažįsta iš formos ir ženklo, o ne
           iš užrašo (LL-06). */
        return `<g stroke-linejoin="round">
          <rect x="7" y="12" width="24" height="16" rx="3" fill="#eef1f2" stroke="#4a5a63" stroke-width="2"/>
          <rect x="31" y="17" width="4" height="6" rx="1.4" fill="#4a5a63"/>
          <path d="M21.6 13.4 L16.4 21.4 H20.2 L18.2 26.6 L24 18.4 H20.2 Z"
                fill="#f2b13c" stroke="#8a6a25" stroke-width="1.3"/>
          <line x1="11" y1="15.5" x2="11" y2="24.5" stroke="#c9d2d6" stroke-width="2" stroke-linecap="round"/>
        </g>`;
      }
      if (kind === "masinele") {
        /* Žaislinė mašinėlė iš šono: kebulas, langas ir du ratai. Be lango
           ir ratų siluetas atrodytų kaip plyta, o vaikas neturėtų už ko
           užkabinti „tai mašinėlė“ (LL-13). */
        return `<g stroke-linejoin="round">
          <path d="M5 27 L7 20 Q8 17 12 17 H18 L21.5 12.5 H27 Q30.5 12.5 31.5 16
                   L33 20 Q35.5 21 35.5 24 V27 Z"
                fill="#e2574c" stroke="#8f3530" stroke-width="2"/>
          <path d="M19 16.6 L21.8 13.4 H26.4 L27.8 16.6 Z" fill="#dceef7" stroke="#8f3530" stroke-width="1.4"/>
          <circle cx="12.6" cy="28" r="4.4" fill="#3f4a52" stroke="#2a3238" stroke-width="1.6"/>
          <circle cx="12.6" cy="28" r="1.7" fill="#cfd8dd"/>
          <circle cx="28.4" cy="28" r="4.4" fill="#3f4a52" stroke="#2a3238" stroke-width="1.6"/>
          <circle cx="28.4" cy="28" r="1.7" fill="#cfd8dd"/>
        </g>`;
      }
      /* nafta */
      return `<g>
        <path d="M20 5 C24 12 29 17 29 23 A 9 9 0 0 1 11 23 C 11 17 16 12 20 5 Z"
              fill="#3f3a34" stroke="#2b2723" stroke-width="2" stroke-linejoin="round"/>
        <path d="M16.6 19.5 A 3.4 4.4 0 0 0 17.4 26" stroke="#6f6559" stroke-width="2"
              fill="none" stroke-linecap="round" opacity=".9"/>
        <path d="M9 32 Q20 37 31 32" stroke="#3f3a34" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      </g>`;
    })();
    return `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  },

  /* ------------------------------------------------------------------ */
  /* Masė (1 klasės matematika): dėžutė ir svarstyklės                   */
  /*                                                                    */
  /* Kodėl atskiri metodai: pamokoje dvi dėžutės privalo būti VIENODO     */
  /* dydžio ir skirtis tik turiniu — kitaip pats paveikslas pasako        */
  /* atsakymą, o vaikas nebegali atrasti, kad dydis masės nepasako        */
  /* (LL-13, LL-28). Todėl abi dėžutės piešiamos ta pačia geometrija, o    */
  /* skiriasi tik turinio tekstūra: putos — balti rutuliukai, smėlis —     */
  /* smulkūs grūdeliai.                                                   */
  /* ------------------------------------------------------------------ */

  /**
   * Atvira dėžutė su matomu turiniu. `kind`: putos | smelis.
   * `x` — kairysis kraštas, `baseY` — apačia (dėžutė stovi ant `baseY`),
   * `s` — kraštinė. Dėžutė atvira iš viršaus, todėl turinys matomas, o ne
   * parašytas žodžiu: 6–7 m. vaikas smulkių užrašų scenoje neskaito (LL-06).
   */
  boxWithContent(kind, x, baseY, s) {
    const f = (v) => v.toFixed(1);
    const top = baseY - s;
    const rim = s * 0.2;
    const inset = s * 0.08;
    const span = Math.max(1, s - 2 * inset);
    const grains = kind === "putos"
      ? Array.from({ length: 7 }, (_, i) => {
        const cx = x + inset + ((i * 13) % span);
        const cy = top + rim * 0.55 + ((i % 3) - 1) * rim * 0.2;
        return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * (0.055 + (i % 3) * 0.012))}"`
          + ` fill="#fbfdff" stroke="#c3d2dd" stroke-width="1.1"/>`;
      }).join("")
      : Array.from({ length: 24 }, (_, i) => {
        const cx = x + inset + ((i * 7) % span);
        const cy = top + rim * 0.5 + (((i * 5) % 9) / 9 - 0.5) * rim * 0.66;
        return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(s * 0.017 + (i % 2) * 0.35)}"`
          + ` fill="${i % 2 ? "#c9a45f" : "#a9863f"}" opacity=".92"/>`;
      }).join("");

    return `<g>
      <rect x="${f(x)}" y="${f(top + rim)}" width="${f(s)}" height="${f(s - rim)}" rx="${f(s * 0.06)}"
            fill="#dcb98d" stroke="#8a6239" stroke-width="2.4"/>
      <rect x="${f(x)}" y="${f(top + rim)}" width="${f(s)}" height="${f(s * 0.09)}" rx="${f(s * 0.04)}"
            fill="#c79e6e" opacity=".7"/>
      <rect x="${f(x + inset)}" y="${f(top)}" width="${f(span)}" height="${f(rim)}" rx="${f(rim * 0.28)}"
            fill="${kind === "putos" ? "#eef4f8" : "#e2c68a"}" stroke="#8a6239" stroke-width="2"/>
      ${grains}
      <line x1="${f(x + span * 0.18 + inset)}" y1="${f(top + rim + s * 0.13)}"
            x2="${f(x + span * 0.82 + inset)}" y2="${f(top + rim + s * 0.13)}"
            stroke="#a67c4e" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
    </g>`;
  },

  /**
   * Svarstis su užrašu. `label` ateina iš turinio („1 kg“), o ne įrašytas
   * kode: pamokoje svarsčio užrašas YRA matavimo vienetas, todėl jis turi
   * keistis kartu su modulio JSON (LL-34).
   * `x` — kairysis kraštas, `baseY` — apačia, `s` — plotis.
   */
  weight(x, baseY, s, label = "1 kg") {
    const f = (v) => v.toFixed(1);
    const h = s * 0.86;
    const top = baseY - h;
    return `<g stroke-linejoin="round">
      <path d="M${f(x + s * 0.34)} ${f(top)} q 0 ${f(-s * 0.18)} ${f(s * 0.16)} ${f(-s * 0.18)}
               q ${f(s * 0.16)} 0 ${f(s * 0.16)} ${f(s * 0.18)}"
            fill="none" stroke="#4f5c68" stroke-width="${f(s * 0.07)}" stroke-linecap="round"/>
      <path d="M${f(x + s * 0.13)} ${f(top)} H${f(x + s * 0.87)} L${f(x + s)} ${f(baseY)}
               H${f(x)} Z" fill="#9aa6b2" stroke="#4f5c68" stroke-width="2.4"/>
      <path d="M${f(x + s * 0.22)} ${f(top + h * 0.16)} H${f(x + s * 0.78)}"
            stroke="#ffffff" stroke-opacity=".45" stroke-width="${f(s * 0.05)}" stroke-linecap="round"/>
      <text x="${f(x + s / 2)}" y="${f(baseY - h * 0.3)}" text-anchor="middle"
            style="font-family:var(--font-head);font-size:${f(s * 0.32)}px;font-weight:800;fill:#16212b">${label}</text>
    </g>`;
  },

  /** Svirties galo padėtis. `side`: -1 — kairė, 1 — dešinė.
   *  `tilt = 1` nuleidžia KAIRĘ: kairio galo `y` didesnis, dešinio — mažesnis. */
  balanceEnd(cx, baseY, tilt, side) {
    const a = Math.max(-1, Math.min(1, Number(tilt) || 0)) * BALANCE.tilt;
    const dir = side < 0 ? -1 : 1;
    return {
      x: cx + dir * BALANCE.half * Math.cos(a),
      y: baseY - BALANCE.column - dir * BALANCE.half * Math.sin(a),
    };
  },

  /** Lėkštės viršutinio krašto vidurys — ten, kur statomas turinys.
   *  Skaičiuojama iš to paties `balanceEnd`, todėl dėžutė stovi ant lėkštės. */
  balancePan(cx, baseY, tilt, side) {
    const end = art.balanceEnd(cx, baseY, tilt, side);
    return { x: end.x, y: end.y + BALANCE.hang };
  },

  /**
   * Svarstyklės su dviem lėkštėmis. `tilt` ∈ [-1, 1]: 1 — kairė lėkštė
   * nusileidusi, -1 — pakilusi, 0 — lygi. Turinys dedamas pagal
   * `balancePan()` toje pačioje `tilt` reikšmėje, todėl dėžutė tikrai stovi
   * ant lėkštės, o ne šalia jos.
   */
  balance(cx, baseY, tilt) {
    const f = (v) => v.toFixed(1);
    const { column, pan } = BALANCE;
    const left = art.balancePan(cx, baseY, tilt, -1);
    const right = art.balancePan(cx, baseY, tilt, 1);
    const leftEnd = art.balanceEnd(cx, baseY, tilt, -1);
    const rightEnd = art.balanceEnd(cx, baseY, tilt, 1);
    const pivotY = baseY - column;
    const bowl = (p, end) => `<g>
      <path d="M${f(p.x - pan)} ${f(p.y)} Q ${f(p.x)} ${f(p.y + pan * 0.62)} ${f(p.x + pan)} ${f(p.y)}"
            fill="#c8d2dc" stroke="#5d6b78" stroke-width="2.2" stroke-linejoin="round"/>
      <line x1="${f(p.x - pan)}" y1="${f(p.y)}" x2="${f(p.x + pan)}" y2="${f(p.y)}"
            stroke="#5d6b78" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="${f(p.x - pan * 0.86)}" y1="${f(p.y)}" x2="${f(end.x)}" y2="${f(end.y)}"
            stroke="#5d6b78" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
      <line x1="${f(p.x + pan * 0.86)}" y1="${f(p.y)}" x2="${f(end.x)}" y2="${f(end.y)}"
            stroke="#5d6b78" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
    </g>`;
    return `<g>
      ${bowl(left, leftEnd)}
      ${bowl(right, rightEnd)}
      <line x1="${f(leftEnd.x)}" y1="${f(leftEnd.y)}" x2="${f(rightEnd.x)}" y2="${f(rightEnd.y)}"
            stroke="#5d6b78" stroke-width="5" stroke-linecap="round"/>
      <rect x="${f(cx - 6)}" y="${f(pivotY)}" width="12" height="${f(baseY - pivotY)}" rx="4"
            fill="#9aa6b2" stroke="#4f5c68" stroke-width="2"/>
      <rect x="${f(cx - 2.5)}" y="${f(pivotY + 6)}" width="5" height="${f(baseY - pivotY - 12)}" rx="2.5"
            fill="#ffffff" opacity=".38"/>
      <path d="M${f(cx - 46)} ${f(baseY)} H${f(cx + 46)} L${f(cx + 38)} ${f(baseY - 12)} H${f(cx - 38)} Z"
            fill="#b07b4a" stroke="#8a5c33" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="${f(cx)}" cy="${f(pivotY)}" r="6" fill="#4f5c68"/>
    </g>`;
  },

  /* ------------------------------------------------------------------ */
  /* Tekstilė (1 klasės technologijos)                                  */
  /*                                                                    */
  /* Kodėl atskiri metodai: skalbimo pamokoje vaikas turi atpažinti      */
  /* KETURIAS skirtingas drabužių rūšis ir jų spalvą be smulkių užrašų   */
  /* (LL-06). Todėl marškiniai, kojinė, suknelė ir kelnės skiriasi       */
  /* FORMA, o ne vien spalva: balti marškiniai ir baltos kojinės tame     */
  /* pačiame paveiksle turi būti atskiriami iš karto (LL-13). Spalva      */
  /* ateina iš parametro, nes po skalbimo ji kinta — būtent tai ir yra    */
  /* pamokos įrodymas.                                                   */
  /* ------------------------------------------------------------------ */

  /**
   * Drabužio siluetas 64 × 64 lauke.
   * `kind`: marskiniai | kojine | suknele | kelnes.
   * `x, y` — kairys viršutinis lauko kampas, `s` — mastelis, `color` — audinio spalva.
   */
  garment(kind, x, y, s = 1, color = "#eef2f5") {
    const toRgb = (c) => {
      const t = String(c).replace("#", "");
      const v = t.length === 3 ? t.split("").map((ch) => ch + ch).join("") : t;
      return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
    };
    const toward = (target, k) => "#" + toRgb(color)
      .map((v, i) => Math.round(v + (target[i] - v) * k).toString(16).padStart(2, "0")).join("");
    const dark = toward([26, 34, 42], 0.36);
    const light = toward([255, 255, 255], 0.5);
    const stroke = `stroke="${dark}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
    const shine = `<path d="M21 30 V50" stroke="${light}" stroke-width="3.2" opacity=".55" stroke-linecap="round"/>`;

    let body = "";
    if (kind === "kojine") {
      body = `<path d="M22 8 H42 V33 C42 39 46 42 51 45 C57 48 57 55 49 56 H39 C31 56 26 50 23 43 Z"
                 fill="${color}" ${stroke}/>
        <rect x="22" y="8" width="20" height="8" fill="${dark}" opacity=".28"/>
        <g stroke="${dark}" stroke-opacity=".4" stroke-width="1.2">
          <line x1="26" y1="10" x2="26" y2="14"/><line x1="31" y1="10" x2="31" y2="14"/>
          <line x1="36" y1="10" x2="36" y2="14"/><line x1="41" y1="10" x2="41" y2="14"/>
        </g>
        <path d="M23 43 C26 50 31 56 39 56" stroke="${light}" stroke-width="2.2" fill="none" opacity=".5"/>`;
    } else if (kind === "suknele") {
      body = `<path d="M27 8 L19 12 L11 22 L18 30 L23 25 V30 L11 55 Q32 61 53 55 L41 30 V25 L46 30 L53 22 L45 12 L37 8 Q32 14 27 8 Z"
                 fill="${color}" ${stroke}/>
        <path d="M24 30 Q32 33 40 30" stroke="${dark}" stroke-width="2" fill="none" opacity=".5"/>
        <path d="M25 10 Q32 16 39 10" stroke="${dark}" stroke-width="2" fill="none"/>
        ${shine}`;
    } else if (kind === "kelnes") {
      body = `<path d="M18 8 H46 L49 56 H37 L32 34 L27 56 H15 Z" fill="${color}" ${stroke}/>
        <path d="M18 15 H46" stroke="${dark}" stroke-width="2.2" opacity=".55"/>
        <path d="M32 15 V30" stroke="${dark}" stroke-width="1.6" opacity=".35"/>
        ${shine}`;
    } else {
      /* marškiniai: trumpomis rankovėmis, tiesiu apačios kraštu */
      body = `<path d="M25 9 L17 13 L7 24 L15 32 L21 27 V54 Q32 58 43 54 V27 L49 32 L57 24 L47 13 L39 9 Q32 16 25 9 Z"
                 fill="${color}" ${stroke}/>
        <path d="M25 9 Q32 17 39 9" stroke="${dark}" stroke-width="2.2" fill="none"/>
        ${shine}`;
    }
    return `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
  },

  /**
   * Odinis batas iš šono, nosimi į dešinę.
   *
   * `x` — kairys kraštas, `baseY` — padas (grindų linija), `s` — mastelis.
   * `sag` (0–1) — kiek nosis įlinkusi: 0 — apvali, 1 — susmukusi ant pado.
   * `content` — kas kyšo iš bato angos: `nieko`, `laikrastis`, `idedas`.
   *
   * Kodėl būtent taip: vienintelis skirtumas tarp trijų modelio batų yra
   * vidus, todėl forma turi būti ta pati iki paskutinio taško, o nosies
   * linija — vienas kelias, kurio kreivę lemia `sag`. Raukšlė atsiranda tik
   * tada, kai nosis tikrai įlinkusi: kitaip „susilinko“ būtų žodis be
   * įrodymo paveiksle (LL-13).
   */
  boot(x, baseY, s = 1, sag = 0, content = "nieko", color = "#8a5a3b") {
    const k = Math.max(0, Math.min(1, Number(sag) || 0));
    const f = (v) => v.toFixed(1);
    const H = 82;                      // bato aukštis iki pado apačios
    const dark = "#53341d";
    const light = "#b07d52";

    // Nosis turi būti NEABEJOTINA, o ne „šiek tiek žemesnė“: kai bato viduje
    // nieko, priekis nusileidžia prie pat pado ir sutrumpėja. Tik todėl
    // vaikas, palyginęs du batus tame pačiame kadre, pamato formos skirtumą
    // (LL-13: užrašas ir paveikslas turi sutarti).
    const dip = 50 + 22 * k;           // įlinkio vieta (pėdos viršus)
    const toeTop = 54 + 16 * k;        // nosies viršus
    const toeX = 96 - 2 * k;           // nosis trumpėja
    const toeFront = 68 + 6 * k;       // priekinis nosies taškas

    const body = `<path d="M24 8 C30 3 54 3 58 8 L58 38
        C62 ${f(44 + 18 * k)} 66 ${f(dip)} 72 ${f(dip)}
        C80 ${f(dip - 4 * k)} 86 ${f(toeTop)} 90 ${f(toeTop)}
        C94 ${f(toeTop + 3)} ${f(toeX)} ${f(toeFront - 4)} ${f(toeX)} ${f(toeFront)}
        C${f(toeX - 1)} ${f(toeFront + 5)} ${f(toeX - 4)} 76 84 76
        L22 76 C18 76 16 72 17 64 Z"
      fill="${color}" stroke="${dark}" stroke-width="2.6" stroke-linejoin="round"/>`;

    // Padas: atskira juosta, kad batas stovėtų ant grindų, o ne skęstų jose.
    const sole = `<path d="M17 74 C14 74 13 78 16 80 C19 82 24 82 30 82
        L84 82 C91 82 ${f(toeX)} 80 ${f(toeX - 1)} 76"
      fill="#4a3527" stroke="${dark}" stroke-width="2.2" stroke-linejoin="round"/>`;

    // Siūlė per nosį ir kulno šlaitą — bato, o ne klumpės požymis.
    const seam = `<path d="M40 9 C41 22 42 32 44 42" fill="none"
      stroke="${dark}" stroke-opacity=".45" stroke-width="1.8"/>`;

    /* Raukšlė — ne puošmena, o įrodymas: ji atsiranda tik ten, kur oda
       tikrai perlūžo, ir VISADA bato viduje (linija ant fono atrodytų kaip
       purvas, ne kaip raukšlė). Todėl ji rišama prie `dip`, o ne prie
       fiksuotų taškų, kurie ties `k = 1` išeitų už silueto. */
    const crease = k > 0.05
      ? `<path d="M60 ${f(45 + 20 * k)} Q66 ${f(50 + 18 * k)} 70 ${f(dip + 2)}"
           fill="none" stroke="${dark}" stroke-opacity=".6" stroke-width="${f(1.6 + 1.4 * k)}"
           stroke-linecap="round"/>
         <path d="M64 ${f(47 + 20 * k)} Q68 ${f(52 + 18 * k)} 72 ${f(dip + 3)}"
           fill="none" stroke="${dark}" stroke-opacity=".3" stroke-width="1.4"
           stroke-linecap="round"/>`
      : "";

    const sheen = `<path d="M26 12 C30 10 38 10 42 12" fill="none"
      stroke="${light}" stroke-width="2.4" stroke-opacity=".55" stroke-linecap="round"/>`;

    // Anga: visada tamsi, o turinys — ant jos. Skiriasi FORMA, ne vien spalva:
    // laikraštis — kampuotas ir baltas, įdėklas — apvalus ir rusvas.
    let fill = `<ellipse cx="41" cy="9" rx="15" ry="4.6" fill="#241a12"/>`;
    if (content === "laikrastis") {
      fill += `<path d="M26 11 L30 -3 L38 3 L45 -5 L52 2 L54 11 Z"
          fill="#f7f4e9" stroke="#b0a894" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M33 1 H40 M35 4 H44" stroke="#948b78" stroke-width="1.2" stroke-linecap="round"/>`;
    } else if (content === "idedas") {
      fill += `<path d="M28 11 Q28 -2 40 -2 Q52 -2 52 11 Z"
          fill="#d9c4a2" stroke="#9a835e" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M40 0 V8" stroke="#9a835e" stroke-width="1.2" stroke-opacity=".7"/>`;
    }

    return `<g transform="translate(${f(x)} ${f(baseY)}) scale(${s})">
      <g transform="translate(0 ${-H})">
        <ellipse cx="56" cy="82" rx="42" ry="4" fill="#5a4632" opacity=".18"/>
        ${body}${sole}${sheen}${seam}${crease}${fill}
      </g>
    </g>`;
  },

  /**
   * Pinta pintinė su lūpomis ir vytelių raštu. `x` — kairys kraštas,
   * `baseY` — dugnas, `w` — plotis (viršuje), `h` — aukštis.
   * Vytelės yra įstrižos ir horizontalios, todėl pintinė neatrodys kaip
   * plokščias dubuo (LL-13), o atviras viršus leidžia matyti, kas viduje.
   */
  basket(x, baseY, w, h, color = "#d9b787") {
    const f = (v) => v.toFixed(1);
    const dark = "#8a6239";
    const top = baseY - h;
    const inset = w * 0.06;
    const step = (w - 2 * inset) / 8;
    const slants = Array.from({ length: 9 }, (_, i) => {
      const sx = x + inset + i * step;
      return `<line x1="${f(sx)}" y1="${f(top + 8)}" x2="${f(sx - 7)}" y2="${f(baseY - 8)}"
                    stroke="${dark}" stroke-opacity=".3" stroke-width="1.6"/>`;
    }).join("");
    const bands = [0.3, 0.55, 0.8].map((t) => {
      const by = top + h * t;
      return `<path d="M${f(x + inset + 1)} ${f(by)} Q ${f(x + w / 2)} ${f(by + h * 0.09)} ${f(x + w - inset - 1)} ${f(by)}"
                    stroke="${dark}" stroke-opacity=".34" stroke-width="1.8" fill="none"/>`;
    }).join("");
    return `<g>
      <ellipse cx="${f(x + w / 2)}" cy="${f(baseY + 4)}" rx="${f(w * 0.46)}" ry="6"
               fill="${dark}" opacity=".18"/>
      <path d="M${f(x + inset)} ${f(top)} H${f(x + w - inset)} L${f(x + w - inset - 6)} ${f(baseY)}
               H${f(x + inset + 6)} Z" fill="${color}" stroke="${dark}" stroke-width="2.4"
            stroke-linejoin="round"/>
      ${slants}${bands}
      <rect x="${f(x - 2)}" y="${f(top - 8)}" width="${f(w + 4)}" height="14" rx="7"
            fill="${color}" stroke="${dark}" stroke-width="2.6"/>
      <rect x="${f(x + 6)}" y="${f(top - 5.5)}" width="${f(w - 12)}" height="4" rx="2"
            fill="#ffffff" opacity=".35"/>
    </g>`;
  },

  /* ------------------------------------------------------------------ */
  /* Maisto laikymas: keturios vietos ir sūrio gabalėlis su juosta       */
  /*                                                                    */
  /* Kodėl atskiri metodai: tas pats sūris turi būti VIENODAS visose      */
  /* keturiose vietose, o skirtis tik juostos ilgiu — kitaip paveikslas    */
  /* pats pasako atsakymą (LL-13, LL-28). Geometrija rašoma vienoje       */
  /* vietoje, o simuliacija paduoda tik `aged` reikšmę (LL-03).           */
  /* ------------------------------------------------------------------ */

  /**
   * Laikymo vieta. `kind`: saldiklis | saldytuvas | stalas | palange.
   * Visos piktogramos telpa į 40×40 langelį (kaip `pictogram`), todėl jas
   * galima dėti vienodo dydžio kortelėse, o vaikas vietą atpažins iš formos,
   * ne iš užrašo (LL-06, LL-13).
   */
  place(kind, x = 0, y = 0, s = 1) {
    const inner = (() => {
      if (kind === "saldiklis") {
        /* Skrynia su dangčiu ir snaigė: šaldiklis atpažįstamas iš snaigės,
           o ne iš užrašo. Snaigė telpa į priekinę plokštę. */
        const flake = [0, 60, 120].map((a) =>
          `<line x1="26" y1="23.5" x2="26" y2="33.5" transform="rotate(${a} 26 28.5)"/>`).join("");
        return `<g stroke-linejoin="round">
          <rect x="5" y="16" width="30" height="19" rx="3" fill="#e9eff3" stroke="#4a5a63" stroke-width="2"/>
          <path d="M5 22.5 H35" stroke="#4a5a63" stroke-width="2"/>
          <rect x="9" y="24.4" width="7.4" height="2.4" rx="1.2" fill="#4a5a63"/>
          <g stroke="#2f7fa8" stroke-width="1.7" stroke-linecap="round">${flake}</g>
        </g>`;
      }
      if (kind === "saldytuvas") {
        /* Aukšta spinta su dvejomis durelėmis ir lentynų brūkšniais:
           forma skiriasi nuo šaldiklio skrynios, tad abi vietos nesumaišomos. */
        return `<g stroke-linejoin="round">
          <rect x="9" y="5" width="22" height="31" rx="3" fill="#eef3f6" stroke="#4a5a63" stroke-width="2"/>
          <path d="M9 17 H31" stroke="#4a5a63" stroke-width="2"/>
          <rect x="25.4" y="9" width="3" height="5.6" rx="1.5" fill="#4a5a63"/>
          <rect x="25.4" y="20.4" width="3" height="6.4" rx="1.5" fill="#4a5a63"/>
          <path d="M13 21.8 H21.5 M13 25.6 H21.5" stroke="#b9c6cd" stroke-width="1.6" stroke-linecap="round"/>
        </g>`;
      }
      if (kind === "stalas") {
        /* Stalas su lėkšte: lėkštė skiria jį nuo paprastos lentos, o kojos
           parodo, kad tai baldas, o ne lentyna (LL-13). */
        return `<g stroke-linejoin="round" stroke-linecap="round">
          <rect x="5" y="18" width="30" height="4.4" rx="1.6" fill="#c98f56" stroke="#8a5c33" stroke-width="1.8"/>
          <path d="M9.5 22.4 V35 M30.5 22.4 V35" stroke="#8a5c33" stroke-width="2.6"/>
          <ellipse cx="20" cy="15.4" rx="7.4" ry="2.6" fill="#f6f8f9" stroke="#9aa7ae" stroke-width="1.6"/>
          <ellipse cx="20" cy="15" rx="4.6" ry="1.5" fill="#e4ecef"/>
        </g>`;
      }
      /* palange — langas su saule ir palangė po juo */
      const rays = Array.from({ length: 8 }, (_, i) => {
        const a = (i * 45 * Math.PI) / 180;
        return `<line x1="${(26 + Math.cos(a) * 4.9).toFixed(1)}" y1="${(11 + Math.sin(a) * 4.9).toFixed(1)}"`
          + ` x2="${(26 + Math.cos(a) * 6.4).toFixed(1)}" y2="${(11 + Math.sin(a) * 6.4).toFixed(1)}"/>`;
      }).join("");
      return `<g stroke-linejoin="round">
        <rect x="6" y="4" width="28" height="24" rx="2.4" fill="#dff0f8" stroke="#5b7f96" stroke-width="2"/>
        <circle cx="26" cy="11" r="3.2" fill="#ffc542" stroke="#d59a1c" stroke-width="1.2"/>
        <g stroke="#e0a51c" stroke-width="1.7" stroke-linecap="round">${rays}</g>
        <path d="M20 4 V28 M6 16 H34" stroke="#5b7f96" stroke-width="1.7"/>
        <rect x="3" y="28" width="34" height="4.4" rx="1.6" fill="#cbb07c" stroke="#8a6239" stroke-width="1.6"/>
      </g>`;
    })();
    return `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  },

  /**
   * Sūrio gabalėlis su pasenimo juosta.
   *
   * `id` — unikalus clipPath vardas (kiekviena kortelė turi savo).
   * `aged` 0..1 — kiek gabalėlio jau uždengta. Juostos plotis yra tas pats
   * dydis, kurį modelis rodo kaip pasikeitimą, todėl jis skaičiuojamas čia,
   * o ne scenoje (LL-03). Dangtelis turi ir tamsą, ir taškelius, ir
   * brūkšniuotą priekinį kraštą — spalva nėra vienintelis informacijos
   * nešėjas (standartas §4.4).
   */
  cheese(id, x, y, w, aged = 0) {
    const f = (v) => v.toFixed(1);
    const h = w * 0.66;
    const k = Math.max(0, Math.min(1, aged));
    const tri = `M${f(x)} ${f(y + h)} L${f(x)} ${f(y + h * 0.1)} L${f(x + w)} ${f(y + h)} Z`;
    const holes = [[0.3, 0.74, 0.075], [0.47, 0.55, 0.06], [0.63, 0.82, 0.048]]
      .map(([cx, cy, r]) => `<circle cx="${f(x + w * cx)}" cy="${f(y + h * cy)}" r="${f(w * r)}"`
        + ` fill="#e0bb4d" stroke="#c39a35" stroke-width="1.1"/>`).join("");
    const dots = Array.from({ length: 16 }, (_, i) => {
      const cx = x + w * (0.07 + ((i * 13) % 86) / 100);
      const cy = y + h * (0.18 + ((i * 7) % 74) / 100);
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(w * 0.016)}" fill="#4a3620" opacity=".78"/>`;
    }).join("");
    const band = k > 0.005
      ? `<g clip-path="url(#${id}-c)">
           <g clip-path="url(#${id}-b)">
             <rect x="${f(x)}" y="${f(y)}" width="${f(w * k)}" height="${f(h + 2)}" fill="#7a5a2e" opacity=".3"/>
             ${dots}
           </g>
           <line x1="${f(x + w * k)}" y1="${f(y)}" x2="${f(x + w * k)}" y2="${f(y + h)}"
                 stroke="#5d4526" stroke-width="2.2" stroke-dasharray="3 3"/>
         </g>`
      : "";

    return `<g>
      <defs>
        <clipPath id="${id}-c"><path d="${tri}"/></clipPath>
        <clipPath id="${id}-b"><rect x="${f(x)}" y="${f(y)}" width="${f(w * k)}" height="${f(h + 2)}"/></clipPath>
      </defs>
      <ellipse cx="${f(x + w * 0.45)}" cy="${f(y + h + 1)}" rx="${f(w * 0.42)}" ry="2.6"
               fill="#8a6239" opacity=".18"/>
      <path d="${tri}" fill="#f8db6e" stroke="#c39a35" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M${f(x + 4)} ${f(y + h - 3)} L${f(x + 4)} ${f(y + h * 0.26)}"
            stroke="#e7c14f" stroke-width="4" stroke-linecap="round" fill="none"/>
      ${holes}
      ${band}
    </g>`;
  },

  /**
   * Atidarytas skėtis. `x, y` — skėtio krašto (skliauto apačios) vidurys,
   * `s` — mastelis. Skėtis atpažįstamas iš skliauto, šonkaulių ir vingiuoto
   * koto, o ne iš spalvos (LL-13). Kotas brėžiamas pirmas, todėl skliautas
   * jį uždengia ir skėtis atrodo vientisas.
   */
  umbrella(x, y, s = 1, color = "#c8503f") {
    const r = 26 * s;
    const top = y - r * 0.95;
    const dark = "#8f3a2c";
    const wood = "#7a5a3a";
    const canopy = `M${x - r} ${y}`
      + ` Q${x - r * 0.66} ${top} ${x} ${top}`
      + ` Q${x + r * 0.66} ${top} ${x + r} ${y}`
      + ` Q${x + r * 0.62} ${(y + r * 0.2).toFixed(1)} ${x + r * 0.34} ${y}`
      + ` Q${x + r * 0.17} ${(y + r * 0.22).toFixed(1)} ${x} ${y}`
      + ` Q${x - r * 0.17} ${(y + r * 0.22).toFixed(1)} ${x - r * 0.34} ${y}`
      + ` Q${x - r * 0.62} ${(y + r * 0.2).toFixed(1)} ${x - r} ${y} Z`;
    const ribs = [-0.68, 0.68].map((k) =>
      `<line x1="${x}" y1="${top.toFixed(1)}" x2="${(x + r * k).toFixed(1)}" y2="${y}"`
      + ` stroke="${dark}" stroke-width="${(1.6 * s).toFixed(1)}" opacity=".8"/>`).join("");
    return `<g>
      <line x1="${x}" y1="${top.toFixed(1)}" x2="${x}" y2="${(y + r * 1.7).toFixed(1)}"
            stroke="${wood}" stroke-width="${(2.6 * s).toFixed(1)}" stroke-linecap="round"/>
      <path d="M${x} ${(y + r * 1.7).toFixed(1)} q0 ${(9 * s).toFixed(1)} ${(-10 * s).toFixed(1)} ${(7 * s).toFixed(1)}"
            fill="none" stroke="${wood}" stroke-width="${(2.6 * s).toFixed(1)}" stroke-linecap="round"/>
      <line x1="${x}" y1="${top.toFixed(1)}" x2="${x}" y2="${(top - 6 * s).toFixed(1)}"
            stroke="${wood}" stroke-width="${(2.2 * s).toFixed(1)}" stroke-linecap="round"/>
      <path d="${canopy}" fill="${color}" stroke="${dark}" stroke-width="${(2 * s).toFixed(1)}" stroke-linejoin="round"/>
      ${ribs}
    </g>`;
  },

  /* ------------------------------------------------------------------ */
  /* Medžiagų juostelė ir puodelis (1 klasės technologijos)              */
  /*                                                                    */
  /* Kodėl atskiri metodai: modelyje „kieta dar nereiškia tvirta“ tas     */
  /* pats tiltelis daromas iš KETURIŲ medžiagų, o skirtis turi būti       */
  /* matoma iš tekstūros, ne iš plokščios spalvos (LL-13). Juostelės      */
  /* geometrija (ilgis, storis, atramos) yra VIENAME metode, todėl         */
  /* modelis negali netyčia padaryti vienos storesnės — o būtent storis    */
  /* būtų tas dėmuo, kuris išgaruoja perkeliant dėmes (LL-27).            */
  /*                                                                    */
  /* `sag` yra ta pati reikšmė, kurią matuoja ir zondas: juostelės vidurys */
  /* nusileidžia lygiai tiek, kiek pasakyta, todėl „įlinko“ yra brėžinio    */
  /* savybė, o ne teksto teiginys (LL-03).                                */
  /* ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------ */
  /* Medžiagų luitas ir pirštas (1 klasės technologijos)                  */
  /*                                                                    */
  /* Kodėl atskiri metodai: modelyje „minkšta dar nereiškia plastiška“    */
  /* vaikas spaudžia TĄ PATĮ luitą ir mato, kas nutinka paviršiui. Jei     */
  /* kempinė ir molis būtų piešiami dviem skirtingomis formomis, skirtumas */
  /* tarp „atšoko“ ir „liko“ galėtų atsirasti iš geometrijos, o ne iš      */
  /* medžiagos (LL-27). Todėl abu brėžiami TA PAČIA `squish()` funkcija,   */
  /* skiriasi tik tekstūra, o įdubimą nusako vienas skaičius `dent`.        */
  /* ------------------------------------------------------------------ */

  /**
   * Medžiagos luitas su viršutine briauna, kuri įdumba centre.
   * `kind`: medis | kempine | molis. `x, y` — viršutinis kairys kampas,
   * `w, h` — dydis, `dent` — kiek paviršiaus vidurys nusileidžia žemyn.
   *
   * `dent = 0` yra vientisas, lygus paviršius; didesnė reikšmė — įdubimas.
   * Abiejų minkštų medžiagų įdubimas piešiamas vienodai giliai, todėl
   * vaikas lygina NE gylį, o tai, ar paviršius po piršto grįžta atgal.
   */
  squish(kind, x, y, w, h, dent = 0) {
    const f = (v) => v.toFixed(1);
    const C = {
      medis: { fill: "#c99b64", top: "#e3bd8a", edge: "#7c5327", tex: "#8a5c33" },
      kempine: { fill: "#f3d98a", top: "#fbe9b4", edge: "#a8862a", tex: "#d9b957" },
      molis: { fill: "#b9a08a", top: "#d3bda8", edge: "#7d6650", tex: "#9b8570" },
    }[kind] || { fill: "#b9a08a", top: "#d3bda8", edge: "#7d6650", tex: "#9b8570" };

    const cx = x + w * 0.6;
    const uid = `sq-${kind}-${(SQ_SEQ += 1)}`;
    const top = `M${f(x)} ${f(y)} Q${f(cx)} ${f(y + dent * 2)} ${f(x + w)} ${f(y)}`;
    const body = `${top} L${f(x + w)} ${f(y + h)} L${f(x)} ${f(y + h)} Z`;

    let tex = "";
    if (kind === "medis") {
      /* Rievės: trys banguotos linijos ir šakelės žymė — mediena atpažįstama
         iš piešinio, ne iš plokščios spalvos (LL-13). */
      tex = [0.3, 0.52, 0.74].map((t) => {
        const gy = y + h * t;
        return `<path d="M${f(x + 6)} ${f(gy)} q ${f(w * 0.16)} ${f(-h * 0.05)} ${f(w * 0.3)} 0`
          + ` t ${f(w * 0.3)} 0" stroke="${C.tex}" stroke-opacity=".6"`
          + ` stroke-width="2" fill="none"/>`;
      }).join("")
        + `<circle cx="${f(x + w * 0.7)}" cy="${f(y + h * 0.62)}" r="3.2"`
        + ` fill="${C.tex}" fill-opacity=".65"/>`;
    } else if (kind === "kempine") {
      /* Akutės: skylutės skirtingo dydžio, išsidėsčiusios nevienodai. Būtent
         jos skiria kempinę nuo lygaus molio paviršiaus 6–7 m. vaikui. */
      tex = [[0.14, 0.3, 3.4], [0.33, 0.22, 2.4], [0.5, 0.34, 3], [0.68, 0.26, 2.6],
        [0.84, 0.36, 2.2], [0.22, 0.62, 3.2], [0.42, 0.72, 2.6], [0.6, 0.6, 3.4],
        [0.78, 0.74, 2.4], [0.3, 0.88, 2.2], [0.55, 0.9, 2.8]].map(([fx, fy, r]) =>
        `<circle cx="${f(x + w * fx)}" cy="${f(y + h * fy)}" r="${f(r)}"`
        + ` fill="${C.edge}" fill-opacity=".18"/>`).join("");
    } else {
      /* Molis: nykščio lankai ir šešėlis, nes molis lygus, bet ne blizgus. */
      tex = [0.26, 0.56, 0.82].map((t, i) =>
        `<path d="M${f(x + w * (t - 0.07))} ${f(y + h * (0.42 + i * 0.16))}`
        + ` q ${f(w * 0.06)} ${f(-h * 0.07)} ${f(w * 0.13)} 0"`
        + ` stroke="${C.tex}" stroke-opacity=".55" stroke-width="2.2" fill="none"`
        + ` stroke-linecap="round"/>`).join("");
    }

    /* Įdubimo šešėlis. Jis piešiamas TIK kai dent > 0, todėl zondas gali
       atskirti „paviršius grįžo“ nuo „paviršius liko“ pagal elementą, o ne
       pagal spalvą (LL-40, prieinamumas be spalvos). */
    const dip = dent > 0
      ? `<ellipse class="sv-dip" cx="${f(cx)}" cy="${f(y + dent)}" rx="${f(w * 0.2)}"`
        + ` ry="${f(Math.max(1.5, dent * 0.5))}" fill="${C.edge}" opacity=".16"/>`
      : "";

    return `<g class="sv-block">
      <clipPath id="${uid}"><path d="${body}"/></clipPath>
      <path d="${body}" fill="${C.fill}" stroke="${C.edge}" stroke-width="2.6"
            stroke-linejoin="round"/>
      <g clip-path="url(#${uid})">${tex}${dip}</g>
      <path d="${top}" fill="none" stroke="${C.top}" stroke-width="3"
            stroke-linecap="round"/>
    </g>`;
  },

  /**
   * Pirštas, spaudžiantis iš viršaus. `x, y` — piršto galas (liestis taškas).
   * Piešiamas tik spaudimo metu: kitaip scena nepasako, kas palietė medžiagą.
   */
  finger(x, y, s = 1) {
    const f = (v) => v.toFixed(1);
    return `<g class="sv-finger" transform="translate(${f(x)} ${f(y)}) scale(${s})"
               stroke-linejoin="round">
      <path d="M-8 -6 q0 6 8 6 q8 0 8 -6 v-44 q0 -9 -8 -9 q-8 0 -8 9 Z"
            fill="#f2c9a0" stroke="#bd8a5e" stroke-width="2"/>
      <path d="M-3.6 -48 q3.6 -3 7.2 0" fill="none" stroke="#e0a986"
            stroke-width="2.4" stroke-linecap="round"/>
      <rect x="-19" y="-74" width="38" height="26" rx="10"
            fill="#f2c9a0" stroke="#bd8a5e" stroke-width="2"/>
    </g>`;
  },

  /**
   * Medžiagos plokštė su apšvietimu ir bliku. `kind`: metalas | popierius | mediena.
   * `x, y, w, h` — plokštės rėmas. `opts.lit` (0…1) — kiek plokštė apšviesta
   * tolygiai (matinis šviesėjimas), `opts.hot` — {fx, fy, r, op} bliko vieta
   * plokštės dalimis ir stiprumas.
   *
   * Kodėl abu kanalai atskirai: modelio prasmė yra TA, kad apšviesta
   * matinė plokštė PAGAIŠVĖJA, bet bliko neturi, o blizgi — turi mažą
   * ryškų tašką. Jei abu reiškiniai būtų piešiami viena reikšme, vaikas
   * negalėtų atskirti „šviesu“ nuo „blizgu“ ir modelis mokytų būtent tos
   * nuostatos, kurią turi griauti (LL-28, LL-27).
   */
  surface(kind, x, y, w, h, opts = {}) {
    const f = (v) => v.toFixed(1);
    const C = {
      metalas: { fill: "#8c9aa6", edge: "#4f5f6b", tex: "#c9d6e0", gloss: true },
      popierius: { fill: "#fbf8ee", edge: "#a9a294", tex: "#d8d2c0", gloss: false },
      mediena: { fill: "#b98a55", edge: "#7c5327", tex: "#8a5c33", gloss: false },
    }[kind] || { fill: "#c9c3b4", edge: "#8a8578", tex: "#d8d2c0", gloss: false };
    const lit = Math.max(0, Math.min(1, Number(opts.lit) || 0));

    let tex = "";
    if (kind === "metalas") {
      /* Šlifavimo brūkšniai — metalas lygus, bet ne baltas. Būtent todėl
         jis gali blizgėti, nors pats tamsus. */
      tex = [0.16, 0.34, 0.52, 0.7, 0.88].map((t) =>
        `<line x1="${f(x + w * t)}" y1="${f(y + 4)}" x2="${f(x + w * (t - 0.06))}" y2="${f(y + h - 4)}"`
        + ` stroke="${C.tex}" stroke-opacity=".45" stroke-width="1.6"/>`).join("");
    } else if (kind === "popierius") {
      tex = [0.2, 0.42, 0.64, 0.86].map((t) =>
        `<line x1="${f(x + 4)}" y1="${f(y + h * t)}" x2="${f(x + w - 4)}" y2="${f(y + h * t)}"`
        + ` stroke="${C.tex}" stroke-opacity=".8" stroke-width="1.2"/>`).join("");
    } else {
      tex = [0.24, 0.48, 0.72].map((t) =>
        `<path d="M${f(x + 5)} ${f(y + h * t)} q ${f(w * 0.2)} ${f(-h * 0.05)} ${f(w * 0.42)} 0"`
        + ` t ${f(w * 0.42)} 0" stroke="${C.tex}" stroke-opacity=".6" stroke-width="1.8" fill="none"/>`).join("");
    }

    /* Tolygus apšvietimas: balta plokštė ant viršaus, ne spalvos keitimas —
       taip ta pati medžiaga lieka ta pati, tik šviesesnė. */
    const litFill = lit > 0
      ? `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"`
        + ` fill="#ffffff" opacity="${f(lit * 0.42)}"/>`
      : "";

    /* Blikas: mažas ryškus taškas su šviesesniu žiedu. Piešiamas TIK kai
       perduotas `hot` — matinė plokštė jo niekada negauna, nes taip sako
       medžiaga (gloss), o ne tai, kiek ji apšviesta. */
    let hot = "";
    if (opts.hot) {
      const hid = `sh-${(SH_SEQ += 1)}`;
      const cx = x + w * Number(opts.hot.fx ?? 0.5);
      const cy = y + h * Number(opts.hot.fy ?? 0.3);
      const r = Math.max(3, Number(opts.hot.r ?? 0.22) * w);
      const op = Math.max(0, Math.min(1, Number(opts.hot.op ?? 1)));
      hot = `<defs><radialGradient id="${hid}">
          <stop offset="0" stop-color="#ffffff" stop-opacity="${f(0.98 * op)}"/>
          <stop offset="0.55" stop-color="#fff4d0" stop-opacity="${f(0.6 * op)}"/>
          <stop offset="1" stop-color="#fff4d0" stop-opacity="0"/>
        </radialGradient></defs>
        <ellipse class="bs-hot" cx="${f(cx)}" cy="${f(cy)}" rx="${f(r)}" ry="${f(r * 0.7)}"`
        + ` fill="url(#${hid})"/>`;
    }

    return `<g class="bs-plate">
      <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="4"
            fill="${C.fill}" stroke="${C.edge}" stroke-width="2.6"/>
      ${tex}${litFill}${hot}
    </g>`;
  },

  /**
   * Medžiagos juostelė. `kind`: popierius | kartonas | medis | kreidele.
   * `x, y` — kairys viršutinis kampas, `w` — ilgis, `h` — storis (visoms
   * medžiagoms tas pats). `opts.sag` — kiek vidurys įlinksta žemyn,
   * `opts.broken` — juostelė perlūžusi į dvi dalis.
   */
  strip(kind, x, y, w, h, opts = {}) {
    const f = (v) => v.toFixed(1);
    const C = {
      popierius: { fill: "#fdfbf3", edge: "#a9a294", tex: "#cdc6b4" },
      kartonas: { fill: "#dcb887", edge: "#8a6239", tex: "#a8814f" },
      medis: { fill: "#b07b4a", edge: "#7c5327", tex: "#8a5c33" },
      kreidele: { fill: "#c8506e", edge: "#8a2f47", tex: "#f6ecd2" },
    }[kind] || { fill: "#dcb887", edge: "#8a6239", tex: "#a8814f" };

    /* Viena dalis: viršutinė ir apatinė briauna braižomos ta pačia
       parabole, todėl storis visame ilgyje lieka `h`. */
    const piece = (px, pw, sag, jag) => {
      const cx = px + pw / 2;
      const pt = (t, yy) => {
        const u = 1 - t;
        return [
          u * u * px + 2 * u * t * cx + t * t * (px + pw),
          u * u * (y + yy) + 2 * u * t * (y + yy + sag * 2) + t * t * (y + yy),
        ];
      };
      const body = `M${f(px)} ${f(y)} Q${f(cx)} ${f(y + sag * 2)} ${f(px + pw)} ${f(y)}`
        + ` L${f(px + pw)} ${f(y + h)} Q${f(cx)} ${f(y + h + sag * 2)} ${f(px)} ${f(y + h)} Z`;
      const curve = (t0, t1, yy, stroke, sw, op) => {
        const a = pt(t0, yy);
        const b = pt(t1, yy);
        return `<path d="M${f(a[0])} ${f(a[1])} Q${f(cx)} ${f(y + yy + sag * 2)} ${f(b[0])} ${f(b[1])}"`
          + ` stroke="${stroke}" stroke-opacity="${op}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      };

      let tex = "";
      if (kind === "popierius") {
        /* Pluoštas: trys plonos linijos, ne užpildas — popierius turi likti
           šviesiausias, bet ne tuščias stačiakampis. */
        tex = [0.32, 0.52, 0.72]
          .map((t) => curve(0.05, 0.95, h * t, C.tex, 1.2, ".95")).join("");
      } else if (kind === "kartonas") {
        /* Gofravimas: statmenos juostelės per visą storį. Būtent jos skiria
           kartoną nuo popieriaus plokščiame 10 px brėžinyje. */
        tex = Array.from({ length: 11 }, (_, i) => {
          const t = 0.08 + i * 0.084;
          const a = pt(t, 2.2);
          const b = pt(t, h - 2.2);
          return `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"`
            + ` stroke="${C.tex}" stroke-opacity=".55" stroke-width="1.5"/>`;
        }).join("");
      } else if (kind === "medis") {
        const knot = pt(0.64, h * 0.52);
        tex = [0.36, 0.66].map((t) => curve(0.04, 0.96, h * t, C.tex, 1.5, ".8")).join("")
          + `<circle cx="${f(knot[0])}" cy="${f(knot[1])}" r="1.7" fill="${C.tex}" fill-opacity=".65"/>`;
      } else {
        /* Vaško kreidelė: popierinė etiketė su dryželiais per vidurį, o galuose
           atviras vaškas. Etiketė yra tai, ką vaikas atpažįsta iš piešimo
           pamokos, todėl juostelė neatrodo kaip raudona liniuotė. */
        tex = [0.34, 0.66].map((t) => {
          const a = pt(t, 0.4);
          const b = pt(t, h - 0.4);
          return `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"`
            + ` stroke="${C.tex}" stroke-opacity=".95" stroke-width="${f(h * 0.5)}"/>`;
        }).join("")
          + [0.5].map((t) => {
            const a = pt(t, 1.5);
            const b = pt(t, h - 1.5);
            return `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"`
              + ` stroke="${C.edge}" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="2 2"/>`;
          }).join("");
      }

      /* Nelygus lūžio kraštas: zigzagas toje pusėje, kuri perlūžo. Be jo dvi
         dalys atrodytų tik perpjautos žirklėmis. */
      let jagged = "";
      if (jag) {
        const ex = jag > 0 ? px + pw : px;
        const zig = [0, 0.34, 0.68, 1].map((t, i) =>
          `${f(ex + (i % 2 ? jag * 2.6 : 0) - (i % 2 ? 0 : 0))},${f(y + h * t)}`).join(" ");
        jagged = `<polyline points="${zig}" fill="none" stroke="${C.edge}" stroke-width="1.6" stroke-linejoin="round"/>`;
      }

      return `<path class="mt-strip" d="${body}" fill="${C.fill}" stroke="${C.edge}" stroke-width="2.2" stroke-linejoin="round"/>`
        + tex + jagged;
    };

    if (opts.broken) {
      const half = w * 0.47;
      /* Dvi dalys krenta į vidurį: kairioji sukama pagal laikrodžio rodyklę
         apie savo kairį galą, dešinioji — prieš laikrodį apie dešinį. */
      return `<g transform="rotate(7 ${f(x)} ${f(y + h)})">${piece(x, half, 0, 1)}</g>`
        + `<g transform="rotate(-7 ${f(x + w)} ${f(y + h)})">${piece(x + w - half, half, 0, -1)}</g>`;
    }
    return piece(x, w, Math.max(0, Number(opts.sag) || 0), 0);
  },

  /**
   * Puodelis su ąsele. `x, y` — dugno vidurys, `w` — plotis, `h` — aukštis.
   * `tilt` — laipsniai (nukritęs puodelis guli pakrypęs).
   *
   * Kodėl ne `pictogram("stikline")`: modelio tekstas sako „puodelis“, o
   * stiklinė be ąselės vaikui yra kitas daiktas (LL-13 — piešinys ir užrašas
   * privalo sutarti).
   */
  cup(x, baseY, w = 34, h = 30, tilt = 0) {
    const f = (v) => v.toFixed(1);
    const top = baseY - h;
    const body = `M${f(x - w / 2)} ${f(top)} L${f(x - w * 0.4)} ${f(baseY - 5)}`
      + ` Q${f(x)} ${f(baseY + 2)} ${f(x + w * 0.4)} ${f(baseY - 5)} L${f(x + w / 2)} ${f(top)} Z`;
    const handle = `M${f(x + w / 2 - 1)} ${f(top + 6)}`
      + ` C ${f(x + w / 2 + 12)} ${f(top + 3)} ${f(x + w / 2 + 12)} ${f(baseY - 9)}`
      + ` ${f(x + w * 0.4)} ${f(baseY - 8)}`;
    return `<g class="mt-cup" transform="rotate(${tilt} ${f(x)} ${f(baseY)})">
      <ellipse cx="${f(x)}" cy="${f(baseY + 3)}" rx="${f(w * 0.46)}" ry="3"
               fill="#5a3d16" opacity=".18"/>
      <path d="${handle}" fill="none" stroke="#c9dbe6" stroke-width="4.6" stroke-linecap="round"/>
      <path d="${body}" fill="#f2f7fa" stroke="#5b7f96" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="${f(x)}" cy="${f(top)}" rx="${f(w / 2)}" ry="3.4"
               fill="#eef7fc" stroke="#5b7f96" stroke-width="2.2"/>
      <path d="M${f(x - w * 0.34)} ${f(top + 5)} L${f(x - w * 0.26)} ${f(baseY - 9)}"
            stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
    </g>`;
  },

  /**
   * Moneta, gulinti plokščiai ant paviršiaus. `baseY` — apačia (tai ta linija,
   * ant kurios moneta remiasi), `r` — spindulys. Moneta atpažįstama iš formos:
   * šonas + apvalus viršus su žiedu, ne iš spalvos (prieinamumo taisyklė).
   *
   * Kodėl ne `ball()`: rutulys turi šviesos atspindį ir atrodo kaip kamuoliukas,
   * o svorio bandyme monetos turi būti būtent monetos — kitaip vaikas skaičiuoja
   * ne tai, ką mato (LL-13).
   */
  coin(cx, baseY, r = 11) {
    const f = (v) => v.toFixed(1);
    const ry = r * 0.34;
    const top = baseY - r * 0.52;
    return `<g class="mt-coin">
      <path d="M${f(cx - r)} ${f(top)} A ${f(r)} ${f(ry)} 0 0 0 ${f(cx + r)} ${f(top)}
               L${f(cx + r)} ${f(baseY - ry)} A ${f(r)} ${f(ry)} 0 0 1 ${f(cx - r)} ${f(baseY - ry)} Z"
            fill="#e0b04e" stroke="#8d6a1f" stroke-width="1.7" stroke-linejoin="round"/>
      <ellipse cx="${f(cx)}" cy="${f(top)}" rx="${f(r)}" ry="${f(ry)}"
               fill="#f6d988" stroke="#8d6a1f" stroke-width="1.7"/>
      <ellipse cx="${f(cx)}" cy="${f(top)}" rx="${f(r * 0.58)}" ry="${f(ry * 0.58)}"
               fill="none" stroke="#bb9130" stroke-width="1.2"/>
    </g>`;
  },

  /**
   * Knygų krūvelė — atrama bandymui. `x` — kairys kraštas, `baseY` — apačia,
   * `w` — plotis, `h` — visas aukštis, `n` — kiek knygų.
   *
   * Kodėl ne `solidBox()`: dėžė neturi nei nugarėlės, nei popieriaus bloko
   * linijos, todėl vaikas matytų „dėžę“, o tekstas sakytų „knygos“ (LL-13).
   * Knygos storis apskaičiuojamas iš `h / n`, todėl krūvelės viršus VISADA
   * yra `baseY - h` — ant jo remiasi juostelė, o ne pakimba ore (LL-03).
   */
  bookStack(x, baseY, w, h, n = 3) {
    const f = (v) => v.toFixed(1);
    const t = h / n;
    const covers = ["#7f9bb5", "#c08b6a", "#8fa87f", "#b08aa8"];
    let out = "";
    for (let i = 0; i < n; i += 1) {
      const y = baseY - t * (i + 1);
      const dx = i % 2 ? 2.5 : -2;   // krūvelė nelygi, bet viršus lieka tiesus
      out += `<g class="mt-book">
        <rect x="${f(x + dx)}" y="${f(y)}" width="${f(w)}" height="${f(t - 1.6)}" rx="2.2"
              fill="${covers[i % covers.length]}" stroke="#4a5560" stroke-width="1.6"/>
        <rect x="${f(x + dx + 3)}" y="${f(y + t - 5.2)}" width="${f(w - 6)}" height="3.2"
              fill="#fbf7ec" stroke="#c9c1ad" stroke-width="0.9"/>
      </g>`;
    }
    return out;
  },

  /**
   * Popieriaus juostelės klostės. Piešiamos pagal TĄ PAČIĄ parabolę, kuria
   * `strip()` lenkia juostelę (`4·sag·t·(1−t)`), todėl jos niekada „neplaukia“
   * virš popieriaus ar po juo (LL-40: žymė matuojama tame pačiame ruože).
   *
   * `along = true` — viena klostė išilgai (juosta perlenkta pusiau).
   * `along = false` — `n` skersinių klosčių (harmonika).
   */
  creases(x, y, w, h, sag = 0, n = 0, along = false) {
    const f = (v) => v.toFixed(1);
    const drop = (t) => 4 * Math.max(0, Number(sag) || 0) * t * (1 - t);
    if (along) {
      const pts = [];
      for (let i = 0; i <= 12; i += 1) {
        const t = i / 12;
        pts.push(`${f(x + w * t)} ${f(y + h / 2 + drop(t))}`);
      }
      return `<polyline class="mt-crease" points="${pts.join(" ")}" fill="none"
        stroke="#b0a894" stroke-width="1.4" stroke-dasharray="6 5"/>`;
    }
    let out = "";
    for (let i = 1; i <= n; i += 1) {
      const t = i / (n + 1);
      const cx = x + w * t;
      const cy = y + drop(t);
      out += `<line class="mt-crease" x1="${f(cx)}" y1="${f(cy)}" x2="${f(cx)}" y2="${f(cy + h)}"
        stroke="#a89f8a" stroke-width="1.5" stroke-opacity=".85"/>`;
    }
    return out;
  },
};
