/* desenhos próprios: logo de uva e ícones no estilo "gel" */
const UVA = (cor, id) => {
  // três uvas, a da direita mordida, e a folha solta em cima
  const forma = `<path d="M33 3c-7 1-11.500 6-11 13 7-.5 11.500-6 11-13z"/>
    <circle cx="19" cy="29" r="11.300"/><circle cx="31" cy="48" r="11.300"/><circle cx="43" cy="29" r="11.300" mask="url(#m-${id})"/>`;
  return `<svg viewBox="4 1 54 60" aria-hidden="true"><defs><mask id="m-${id}"><path fill="#fff" d="M0 0h64v64H0z"/><circle cx="57" cy="26" r="7.500"/></mask>
    ${cor === "gel" ? `<linearGradient id="g-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b88be0"/><stop offset=".45" stop-color="#7a3fb0"/><stop offset="1" stop-color="#4d1f80"/></linearGradient>` : ""}
    </defs><g fill="${cor === "gel" ? "#6b2fa3" : cor}" ${cor === "gel" ? "" : ""}>${cor === "gel" ? forma.replace(/<circle/g, `<circle fill="url(#g-${id})"`).replace("<path", '<path fill="#5c9a2e"') : forma}</g>
    ${cor === "gel" ? '<g fill="#fff" opacity=".55"><ellipse cx="18" cy="23" rx="6" ry="3.200"/><ellipse cx="41" cy="23" rx="6" ry="3.200"/><ellipse cx="30" cy="42" rx="6" ry="3.200"/></g>' : ""}</svg>`;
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
const MINI = {
  casa: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.500L1.500 8H3v6h10V8h1.500z" fill="#e9d3a8" stroke="#7b5a2c" stroke-linejoin="round"/><path d="M1 8.200L8 1.300l7 6.900" fill="none" stroke="#b23a2a" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/><path d="M6.500 14V9.500h3V14" fill="#8a5a2a"/></svg>`,
  chave: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.500 1.200a4 4 0 0 0-3.900 5.300L1.300 11.800a1.900 1.900 0 0 0 2.800 2.800l5.300-5.300a4 4 0 0 0 5.200-4.800L12.200 6.800 9.600 6.300 9.200 3.700l2.300-2.400z" fill="#c8d0d9" stroke="#56616d"/></svg>`
};
