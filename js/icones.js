/* desenhos próprios: logo de uva e ícones no estilo "gel" */
// três uvas encaixadas com um respiro igual entre elas, a da direita mordida, e a folha solta em cima
const UVA = (cor, id) => {
  const R = 13.600, vao = 1.700, e = [21.500, 32.500], d = [42.500, 32.500], b = [32, 49];
  const furo = (c) => `<circle cx="${c[0]}" cy="${c[1]}" r="${R + vao}"/>`;
  const mascara = (n, dentro) => `<mask id="${id}-${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="66"><path fill="#fff" d="M0 0h64v66H0z"/>${dentro}</mask>`;
  const folha = '<path d="M31.500 20.500C30 11.500 36 4.500 45.500 3.500 46.500 12.500 41 20 31.500 20.500Z"/>';
  const gel = cor === "gel";
  const uva = (c, m) => `<g${m ? ` mask="url(#${id}-${m})"` : ""}><circle cx="${c[0]}" cy="${c[1]}" r="${R}"${gel ? ` fill="url(#${id}-g)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R}" fill="url(#${id}-b)"/><ellipse cx="${c[0]}" cy="${c[1] - R * .48}" rx="${R * .66}" ry="${R * .4}" fill="url(#${id}-s)"` : ""}/></g>`;
  const cores = `<radialGradient id="${id}-g" cx=".5" cy=".35" r=".68"><stop offset="0" stop-color="#8a45c4"/><stop offset=".62" stop-color="#5a1f94"/><stop offset="1" stop-color="#34095f"/></radialGradient>
    <radialGradient id="${id}-b" cx=".5" cy="1.02" r=".62"><stop offset="0" stop-color="#eeb6ff" stop-opacity=".95"/><stop offset="1" stop-color="#c77bf0" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".92"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>
    <linearGradient id="${id}-f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b6e86a"/><stop offset="1" stop-color="#3f8a1c"/></linearGradient>`;
  return `<svg viewBox="5 1 54 64" aria-hidden="true"><defs>${mascara("t", furo(b))}${mascara("r", furo(b) + furo(e) + '<circle cx="58" cy="29.500" r="7.200"/>')}${gel ? cores : ""}</defs>
    <g fill="${gel ? `url(#${id}-f)` : cor}">${folha}</g><g fill="${gel ? "#5a1f94" : cor}">${uva(e, "t")}${uva(d, "r")}${uva(b)}</g></svg>`;
};

const svg = (dentro) => `<svg viewBox="0 0 64 64" aria-hidden="true">${dentro}</svg>`;
const grad = (id, a, b, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/>${c ? `<stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>` : `<stop offset="1" stop-color="${b}"/>`}</linearGradient>`;

const ICONES = {
  projetos: svg(`<defs>${grad("i-pa", "#8fbbe6", "#4f86c4")}${grad("i-pb", "#d6eafc", "#8dbdec", "#6aa3dc")}</defs>
    <path d="M6 16q0-4 4-4h14l5 6h25q4 0 4 4v28H6z" fill="url(#i-pa)" stroke="#34669f"/>
    <path d="M17 9h24l7 7v26H17z" fill="#fff" stroke="#8b98a6"/><path d="M41 9v7h7z" fill="#d5dde6" stroke="#8b98a6"/>
    <g fill="#7ea6d2"><path d="M22 30h4v-7h-4zM29 30h4V18h-4zM36 30h4v-9h-4z"/></g>
    <path d="M3 29q0-3 3-3h52q3 0 3 3l-3 23q-.5 4-4 4H10q-3.500 0-4-4z" fill="url(#i-pb)" stroke="#34669f"/>
    <path d="M5 30q0-2 2-2h50q2 0 2 2l-.6 7Q32 33 5.600 38z" fill="#fff" opacity=".5"/>`),
  penso: svg(`<defs>${grad("i-ca", "#5f6670", "#2b2f36", "#15181c")}${grad("i-cv", "#e3f0c8", "#b9cf90")}${grad("i-ct", "#ffffff", "#c6ccd4")}${grad("i-cl", "#ffc98a", "#ee7f1d")}</defs>
    <rect x="11" y="4" width="42" height="56" rx="7" fill="url(#i-ca)" stroke="#0c0e11"/><rect x="16" y="9" width="32" height="13" rx="2.500" fill="url(#i-cv)" stroke="#5d6b45"/>
    <text x="45.500" y="19.500" text-anchor="end" font-family="monospace" font-weight="700" font-size="10" fill="#26321a">2+2</text>
    ${[0, 1, 2].map((l) => [0, 1, 2].map((c) => `<rect x="${16 + c * 11.500}" y="${26 + l * 10.500}" width="9" height="8" rx="2.500" fill="url(#${c === 2 ? "i-cl" : "i-ct"})"/>`).join("")).join("")}
    <path d="M12 11q0-6 6-6h28q6 0 6 6v3Q32 10 12 18z" fill="#fff" opacity=".2"/>`),
  trajetoria: svg(`<defs>${grad("i-ta", "#eaf4ff", "#6fb0ee", "#1f62b4")}${grad("i-tb", "#fafbfc", "#b4bdc8", "#7c8794")}</defs>
    <circle cx="32" cy="32" r="28" fill="url(#i-tb)" stroke="#59636f"/><circle cx="32" cy="32" r="22" fill="url(#i-ta)" stroke="#184c8c"/>
    <path d="M26 21.500v21L44 32z" fill="#fff" stroke="#184c8c" stroke-linejoin="round"/><path d="M12.500 28a20 20 0 0 1 39 0Q32 35 12.500 28z" fill="#fff" opacity=".42"/>`),
  contato: svg(`<defs>${grad("i-ea", "#ffffff", "#d3dde8")}${grad("i-eb", "#ff8f7f", "#c2261a")}</defs>
    <g transform="rotate(-7 32 32)"><rect x="5" y="15" width="54" height="36" rx="3" fill="url(#i-ea)" stroke="#7c8b9c"/><path d="M6 17l26 20 26-20" fill="#f7fafd" stroke="#7c8b9c" stroke-linejoin="round"/><path d="M6 50l19-18M58 50L39 32" stroke="#aab7c5" fill="none"/>
    <circle cx="32" cy="36" r="8" fill="url(#i-eb)" stroke="#8d1a11"/><text x="32" y="39.600" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="11" fill="#fff">r</text></g>`),
  ajustes: svg(`<defs>${grad("i-aa", "#fdfdfe", "#c3cad3", "#929ca8")}${grad("i-ab", "#9fd0ff", "#2f7fd6")}</defs>
    <rect x="6" y="6" width="52" height="52" rx="7" fill="url(#i-aa)" stroke="#66717e"/>
    ${[[18, 36], [32, 20], [46, 30]].map(([x, y]) => `<rect x="${x - 2.500}" y="13" width="5" height="38" rx="2.500" fill="#4b545f"/><rect x="${x - 6.500}" y="${y}" width="13" height="9" rx="3" fill="url(#i-ab)" stroke="#184c8c"/><path d="M${x - 4.500} ${y + 2.500}h9" stroke="#fff" stroke-opacity=".8" stroke-width="1.600" stroke-linecap="round"/>`).join("")}`),
  lixeira: svg(`<defs>${grad("i-la", "#f4f7fa", "#9aa6b3")}</defs>
    <path d="M20 15l5-10 8 5 7-6 6 11z" fill="#fff" stroke="#9aa4af" stroke-linejoin="round"/><path d="M27 9l4 6M40 7l-3 8" stroke="#b9c2cc"/>
    <path d="M11 16h42l-5 40q-.5 4-4 4H20q-3.500 0-4-4z" fill="#dfe7ef" fill-opacity=".55"/>
    <g stroke="#6d7986" stroke-width="1.200" fill="none">${[17, 23, 29, 35, 41, 47].map((x) => `<path d="M${x} 17L${32 + (x - 32) * .78} 59"/>`).join("")}${[25, 33, 41, 49].map((y) => `<path d="M${11 + (y - 16) * .125} ${y}h${42 - (y - 16) * .25}"/>`).join("")}</g>
    <ellipse cx="32" cy="16" rx="22" ry="4.500" fill="none" stroke="url(#i-la)" stroke-width="3.500"/><ellipse cx="32" cy="16" rx="23.500" ry="5.800" fill="none" stroke="#5d6874" stroke-width=".8"/>`),
  // polaroid com o próprio boneco (preenchida pelo os.js)
  sobre: `<span class="polaroid"></span>`
};
// cada uso ganha ids próprios: com ids repetidos, o navegador busca o degradê na primeira cópia,
// e se ela estiver escondida o ícone fica transparente
let usoIcone = 0;
const icone = (id) => { usoIcone++; return ICONES[id].replace(/(id="|url\(#)(i-\w+)/g, `$1$2-${usoIcone}`); };
const SINAIS = {
  fecha: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.300 3.300l5.400 5.400M8.700 3.300L3.300 8.700"/></svg>`,
  guarda: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.700 6h6.600"/></svg>`,
  cresce: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.700 6h6.600M6 2.700v6.600"/></svg>`
};
const MINI = {
  carta: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="3" width="14" height="10.500" rx="1.500" fill="#fbf6ea" stroke="#8a7a55"/><path d="M1.500 4l6.500 5 6.500-5" fill="none" stroke="#8a7a55"/><circle cx="8" cy="9" r="2.200" fill="#c2261a"/></svg>`,
  planta: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.500 1.500h13v13h-13z" fill="#dcebfb" stroke="#2f6db3"/><path d="M8 1.500v5M8 9.500v5M1.500 9.500H5M10.500 7h4" stroke="#2f6db3" stroke-width="1.300"/></svg>`,
  tempo: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.500 1h3v2h-3z" fill="#6f49c9"/><circle cx="8" cy="9" r="6" fill="#f3eefc" stroke="#6f49c9" stroke-width="1.400"/><path d="M8 5.500V9l2.300 1.500" fill="none" stroke="#3d2380" stroke-width="1.300" stroke-linecap="round"/></svg>`,
  grafico: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="2" fill="#fff" stroke="#8b98a6"/><path d="M4 12.500V8M8 12.500V4M12 12.500V6.500" stroke="#e0a80d" stroke-width="2.400"/></svg>`,
  casa: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.500L1.500 8H3v6h10V8h1.500z" fill="#e9d3a8" stroke="#7b5a2c" stroke-linejoin="round"/><path d="M1 8.200L8 1.300l7 6.900" fill="none" stroke="#b23a2a" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/><path d="M6.500 14V9.500h3V14" fill="#8a5a2a"/></svg>`,
  chave: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.500 1.200a4 4 0 0 0-3.900 5.300L1.300 11.800a1.900 1.900 0 0 0 2.800 2.800l5.300-5.300a4 4 0 0 0 5.200-4.800L12.200 6.800 9.600 6.300 9.200 3.700l2.300-2.400z" fill="#c8d0d9" stroke="#56616d"/></svg>`
};
// bola colorida de espera: as pás giram, o brilho fica parado
const BOLA = (() => {
  const cores = ["#b46be0", "#5a34e0", "#2a55ea", "#1f9bf2", "#17cfe0", "#0d9c78", "#22d42c", "#74d81c", "#dccb1b", "#f08c1c", "#d62a1c", "#ee4aa0"];
  const ponto = (g) => `${(16 + 15 * Math.cos(g)).toFixed(2)} ${(16 + 15 * Math.sin(g)).toFixed(2)}`;
  const pas = cores.map((c, i) => { const a = i * Math.PI / 6 - Math.PI / 2, b = a + Math.PI / 6 + .02; return `<path fill="${c}" d="M16 16A11 11 0 0 1 ${ponto(a)}A15 15 0 0 1 ${ponto(b)}A11 11 0 0 0 16 16Z"/>`; }).join("");
  return `<svg viewBox="0 0 32 32"><defs><radialGradient id="bola-s" cx=".5" cy=".42" r=".58"><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient><linearGradient id="bola-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient></defs>
    <g class="pas">${pas}</g><circle cx="16" cy="16" r="15" fill="url(#bola-s)"/><path d="M2.800 14.500a13.200 13.200 0 0 1 26.400 0Q16 20 2.800 14.500z" fill="url(#bola-b)"/></svg>`;
})();
