/* boneco 16 bit do rafa: pisca, olha pro mouse e reage ao clique */
(function () {
  const raiz = document.getElementById("boneco");
  if (!raiz) return;
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COR = {"K": "#10231b", "G": "#1f7a4d", "g": "#155c39", "h": "#3a9d68", "B": "#141816", "b": "#6a776f", "H": "#3b2a20", "S": "#f2c9a9", "s": "#dba585", "r": "#e3ad8e", "E": "#4a3426", "W": "#ffffff", "P": "#2a1a10", "M": "#86603c", "m": "#654629", "L": "#c27b6c", "C": "#1c201e", "N": "#e0ae8e"};
  const BASE = ["....................", ".......KKKKKK.......", ".....KKhhGGGGKK.....", "....KhhGGGGGGGgK....", "...KhhGGKKKKGGggK...", "...KGGGKHHHHKGGgK...", "...KGGKHHHHHHKGgK...", "...KGGBBBBBBbbGGK...", "...KggSSSSSSSSggK...", "...KSSSSSSSSSSSsK...", "..KrSSSSSSSSSSSssK..", "..KrSSSSSSSSSSsssK..", "..KrSSSSSSSSSSsssK..", "...KSSSSSSNSSSssK...", "...KSSSSSNsSSSssK...", "...KSSSMMmmMMSssK...", "....KSMmSSSSmMsK....", ".....KSSSSSSSsK.....", "......KSSSSSsK......", ".......KKKKKK......."];
  const NS = "http://www.w3.org/2000/svg";

  // desenha uma lista de pixels [x, y, cor] juntando vizinhos da mesma cor na linha
  function rects(px) {
    const linhas = {};
    px.forEach(([x, y, c]) => { (linhas[y] = linhas[y] || []).push([x, c]); });
    let out = "";
    Object.keys(linhas).forEach((y) => {
      const l = linhas[y].sort((a, b) => a[0] - b[0]);
      let i = 0;
      while (i < l.length) {
        let j = i; while (j + 1 < l.length && l[j + 1][0] === l[j][0] + 1 && l[j + 1][1] === l[i][1]) j++;
        out += `<rect x="${l[i][0]}" y="${y}" width="${j - i + 1}" height="1" fill="${COR[l[i][1]] || l[i][1]}"/>`;
        i = j + 1;
      }
    });
    return out;
  }
  const basePx = [];
  BASE.forEach((linha, y) => [...linha].forEach((c, x) => { if (c !== ".") basePx.push([x, y, c]); }));

  raiz.innerHTML = `
    <button type="button" class="boneco-btn" aria-label="${rot("Boneco do Rafa em pixel art. Clique para ele reagir.", "Rafa as a pixel-art character. Click to make him react.")}">
      <svg viewBox="0 -1 20 21" shape-rendering="crispEdges" aria-hidden="true">
        <g class="bn-corpo"><g class="bn-base">${rects(basePx)}</g><g class="bn-rosto"></g><g class="bn-extra"></g></g>
      </svg>
    </button>
    <div class="boneco-fala" aria-live="polite"></div>`;
  const btn = raiz.querySelector(".boneco-btn"), corpo = raiz.querySelector(".bn-corpo");
  const rosto = raiz.querySelector(".bn-rosto"), extra = raiz.querySelector(".bn-extra"), fala = raiz.querySelector(".boneco-fala");
  function rot(pt, en) { return document.documentElement.lang === "en" ? en : pt; }

  // ---------- estado do rosto ----------
  const st = { dx: 0, dy: 0, olhoE: "aberto", olhoD: "aberto", boca: "neutra", sobr: 0, bochecha: false, oculos: -99 };
  const OLHO = { E: [5, 11], D: [12, 11] };   // canto superior esquerdo do olho (3x2)
  function olho(lado, tipo) {
    const [ox, oy] = OLHO[lado], p = [];
    const pele = (x, y) => p.push([ox + x, oy + y, "S"]);
    const px = ox + 1 + st.dx;
    if (tipo === "aberto") {
      for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) p.push([ox + x, oy + y, "W"]);
      p.push([px, oy, "P"], [px, oy + 1, "P"]);
    } else if (tipo === "meio") {
      for (let x = 0; x < 3; x++) { pele(x, 0); p.push([ox + x, oy + 1, "W"]); }
      p.push([px, oy + 1, "P"]);
    } else if (tipo === "fechado") {
      for (let x = 0; x < 3; x++) { pele(x, 0); p.push([ox + x, oy + 1, "E"]); }
    } else if (tipo === "feliz") {          // ^
      for (let x = 0; x < 3; x++) { pele(x, 0); pele(x, 1); }
      p.push([ox + 1, oy, "E"], [ox, oy + 1, "E"], [ox + 2, oy + 1, "E"]);
    } else if (tipo === "tonto") {          // x
      for (let x = 0; x < 3; x++) { pele(x, 0); pele(x, 1); }
      p.push([ox, oy - 0, "E"], [ox + 2, oy, "E"], [ox + 1, oy + 1, "E"], [ox, oy + 2, "E"], [ox + 2, oy + 2, "E"]);
    }
    return p;
  }
  function sobrancelhas() {
    const y = 10 + st.sobr, p = [];
    [5, 6, 7, 12, 13, 14].forEach((x) => p.push([x, y, "E"]));
    return p;
  }
  function boca() {
    const b = st.boca, p = [];
    if (b === "neutra") p.push([9, 16, "L"], [10, 16, "L"]);
    if (b === "sorriso") p.push([8, 16, "K"], [11, 16, "K"], [9, 17, "K"], [10, 17, "K"]);
    if (b === "risada") p.push([8, 16, "K"], [9, 16, "K"], [10, 16, "K"], [11, 16, "K"], [9, 17, "L"], [10, 17, "L"]);
    if (b === "o") p.push([9, 16, "K"], [10, 16, "K"], [9, 17, "K"], [10, 17, "K"]);
    if (b === "torta") p.push([8, 16, "L"], [9, 16, "L"], [10, 17, "L"], [11, 17, "L"]);
    return p;
  }
  function desenha() {
    let p = [...sobrancelhas(), ...olho("E", st.olhoE), ...olho("D", st.olhoD), ...boca()];
    if (st.bochecha) p.push([4, 13, "#f2a296"], [5, 13, "#f2a296"], [14, 13, "#f2a296"], [15, 13, "#f2a296"]);
    rosto.innerHTML = rects(p);
    // óculos escuros que descem do céu
    if (st.oculos > -99) {
      const y0 = 10 + st.oculos, o = [];
      for (let x = 4; x <= 15; x++) o.push([x, y0, "#0b0d0c"]);
      for (let y = 1; y <= 2; y++) { for (let x = 4; x <= 8; x++) o.push([x, y0 + y, "#0b0d0c"]); for (let x = 11; x <= 15; x++) o.push([x, y0 + y, "#0b0d0c"]); }
      o.push([5, y0 + 1, "#c8f04a"], [12, y0 + 1, "#c8f04a"]);
      extra.innerHTML = rects(o.filter(([x, y]) => y >= -1));
    } else extra.innerHTML = "";
  }
  desenha();

  // ---------- olhos seguem o mouse (ou o dedo) ----------
  let ultimoMov = Date.now();
  function olhaPara(cx, cy) {
    const r = btn.getBoundingClientRect();
    const hx = r.left + r.width / 2, hy = r.top + r.height * .55;
    const vx = cx - hx, vy = cy - hy, lim = r.width * .18;
    const ndx = vx < -lim ? -1 : vx > lim ? 1 : 0, ndy = 0;
    if (ndx !== st.dx || ndy !== st.dy) { st.dx = ndx; st.dy = ndy; desenha(); }
  }
  addEventListener("pointermove", (e) => { ultimoMov = Date.now(); olhaPara(e.clientX, e.clientY); }, { passive: true });
  addEventListener("pointerdown", (e) => { ultimoMov = Date.now(); olhaPara(e.clientX, e.clientY); }, { passive: true });
  // sem mouse por um tempo: olha em volta sozinho
  setInterval(() => {
    if (Date.now() - ultimoMov < 4000 || ocupado) return;
    const op = [[0, 0], [-1, 0], [1, 0], [0, 0]][Math.floor(Math.random() * 4)];
    st.dx = op[0]; st.dy = op[1]; desenha();
  }, 1800);

  // ---------- piscar ----------
  // uma piscada só (fecha e abre)
  function umaPiscada() {
    if (ocupado || st.olhoE !== "aberto" || st.olhoD !== "aberto") return;
    st.olhoE = st.olhoD = "meio"; desenha();
    setTimeout(() => { if (st.olhoE === "meio") { st.olhoE = st.olhoD = "fechado"; desenha(); } }, 50);
    setTimeout(() => { if (st.olhoE === "fechado") { st.olhoE = st.olhoD = "meio"; desenha(); } }, 140);
    setTimeout(() => { if (st.olhoE === "meio") { st.olhoE = st.olhoD = "aberto"; desenha(); } }, 190);
  }
  // um único relógio de piscar: a cada 3 a 7 s, às vezes uma piscada dupla
  function piscar() {
    umaPiscada();
    if (Math.random() < .15) setTimeout(umaPiscada, 320);
    setTimeout(piscar, 3000 + Math.random() * 4000);
  }
  setTimeout(piscar, 1500);

  // ---------- reações ao clique ----------
  let ocupado = false, vez = 0, cliques = [];
  const FALAS = {
    pisca: [["bora automatizar?", "shall we automate it?"], ["isso dá pra automatizar.", "we can automate that."], ["Ctrl+C, Ctrl+V nunca mais.", "no more Ctrl+C, Ctrl+V."]],
    oculos: [["painel atualizado às 06:00.", "dashboard refreshed at 6:00."], ["rodou sozinho.", "it ran by itself."]],
    surpresa: [["opa!", "whoa!"], ["de onde vem esse 2?", "where does that 2 come from?"]],
    risada: [["hahaha", "hahaha"], ["kkkkkk", "lol"]],
    tonto: [["ei, calma!", "hey, easy!"]]
  };
  const escolhe = (k) => { const l = FALAS[k][Math.floor(Math.random() * FALAS[k].length)]; return rot(l[0], l[1]); };
  let tFala;
  function diz(txt, ms = 2200) {
    fala.textContent = txt; fala.classList.add("on");
    clearTimeout(tFala); tFala = setTimeout(() => fala.classList.remove("on"), ms);
  }
  function anima(classe, ms) {
    if (reduzir) return;
    btn.classList.remove(classe); void btn.offsetWidth; btn.classList.add(classe);
    setTimeout(() => btn.classList.remove(classe), ms);
  }
  let tVolta, tOculos;
  function volta(ms) {
    clearTimeout(tVolta);
    tVolta = setTimeout(() => {
      Object.assign(st, { olhoE: "aberto", olhoD: "aberto", boca: "neutra", sobr: 0, bochecha: false, oculos: -99 });
      desenha(); ocupado = false;
    }, ms);
  }
  const REACOES = [
    function surpresa() {
      Object.assign(st, { sobr: -1, boca: "o", dx: 0, dy: 0 }); desenha();
      anima("pula", 500); diz(escolhe("surpresa")); volta(1100);
    },
    function piscadinha() {
      Object.assign(st, { olhoD: "fechado", boca: "sorriso", bochecha: true }); desenha();
      anima("inclina", 700); diz(escolhe("pisca")); volta(1400);
    },
    function oculos() {
      st.boca = "sorriso"; st.oculos = -12; desenha();
      let y = -12;
      clearInterval(tOculos);
      tOculos = setInterval(() => { y += 2; if (y >= 0) { y = 0; clearInterval(tOculos); } if (st.oculos > -99) { st.oculos = y; desenha(); } }, reduzir ? 0 : 60);
      diz(escolhe("oculos"), 2600); volta(2700);
    },
    function risada() {
      Object.assign(st, { olhoE: "feliz", olhoD: "feliz", boca: "risada", bochecha: true, sobr: -1 }); desenha();
      anima("treme", 900); diz(escolhe("risada")); volta(1300);
    }
  ];
  btn.addEventListener("click", () => {
    const agora = Date.now();
    cliques = cliques.filter((t) => agora - t < 2000); cliques.push(agora);
    if (cliques.length >= 6) {                 // clicou demais: fica tonto
      cliques = []; ocupado = true; clearInterval(tOculos);
      Object.assign(st, { olhoE: "tonto", olhoD: "tonto", boca: "torta", sobr: 0, oculos: -99, bochecha: false }); desenha();
      anima("gira", 1200); diz(escolhe("tonto")); volta(1800); return;
    }
    if (ocupado) return;
    ocupado = true;
    REACOES[vez++ % REACOES.length]();
  });
})();
