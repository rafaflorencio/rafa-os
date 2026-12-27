/* rafa-os: ligar, área de trabalho, janelas, menus e Dock */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const corpo = document.body, mesa = $("#mesa"), dock = $("#dock");
  const calmo = matchMedia("(prefers-reduced-motion: reduce)"), pequeno = matchMedia("(max-width: 640px)");
  const guarda = {
    ler(k, padrao) { try { return localStorage.getItem("rafa-os-" + k) ?? padrao; } catch { return padrao; } },
    por(k, v) { try { localStorage.setItem("rafa-os-" + k, v); } catch { /* sem armazenamento */ } }
  };
  // mola: o mesmo modelo das animações da Apple (duração percebida + quanto quica), convertido em curva de CSS
  const curvas = CSS.supports("transition-timing-function", "linear(0, 1)");
  function mola(seg, quica = 0) {
    const z = 1 - quica, w = 2 * Math.PI / seg, wd = w * Math.sqrt(Math.max(0, 1 - z * z)), total = seg * (quica ? 1.9 : 1.6), p = [];
    for (let i = 0; i <= 40; i++) {
      const t = total * i / 40, e = Math.exp(-z * w * t);
      p.push(i === 40 ? 1 : +(1 - e * (wd ? Math.cos(wd * t) + z * w / wd * Math.sin(wd * t) : 1 + w * t)).toFixed(4));
    }
    return { duration: total * 1000, easing: curvas ? `linear(${p.join()})` : "cubic-bezier(.2,.9,.25,1)" };
  }
  const M = { abre: mola(.46, .24), firme: mola(.36), pula: mola(.5, .3) };
  document.documentElement.style.setProperty("--mola", `${M.firme.duration}ms ${M.firme.easing}`);
  document.documentElement.style.setProperty("--mola-pula", `${M.pula.duration}ms ${M.pula.easing}`);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- apps ---------- */
  const APPS = {
    projetos: { nome: "projetos", janela: "j-projetos" }, sobre: { nome: "sobre mim", janela: "j-sobre" },
    penso: { nome: "como eu penso", janela: "j-penso" }, trajetoria: { nome: "trajetória", janela: "j-trajetoria" }, contato: { nome: "contato", janela: "j-contato" },
    ajustes: { nome: "ajustes", janela: "j-ajustes" }, lixeira: { nome: "lixeira", janela: "j-lixeira" }
  };
  const botaoApp = (id) => `<button type="button" class="app" data-app="${id}" aria-label="${APPS[id].nome}"><span class="ico">${icone(id)}</span><span class="rot">${APPS[id].nome}</span></button>`;
  $("#atalhos").innerHTML = ["projetos", "sobre"].map(botaoApp).join("");
  dock.innerHTML = ["projetos", "sobre", "penso", "trajetoria", "contato", "ajustes"].map(botaoApp).join("") + `<span class="risco"></span>` + botaoApp("lixeira");
  $("#j-contato .foto").innerHTML = $("#boneco svg").outerHTML;
  $$("[data-mini]").forEach((e) => { e.innerHTML = MINI[e.dataset.mini]; });
  $(".partida .uva").innerHTML = UVA("#6f747a", "partida");

  const FERRAMENTAS = [["PBI", "Power BI", "#e0a80d"], ["fx", "DAX", "#3f7d5a"], ["M", "Power Query", "#2f7d4f"], ["XL", "Excel", "#1b7a45"], ["SAP", "SAP", "#1b78c2"], ["DB", "Databricks", "#e2442f"], ["Py", "Python", "#3873a8"], ["PA", "Power Automate", "#2667d6"], ["VS", "VS Code", "#2180c4"], ["GH", "GitHub", "#3a3f46"], ["Cl", "Claude", "#c96a48"], ["Ob", "Obsidian", "#6f49c9"]];
  $("#ferramentas").innerHTML = FERRAMENTAS.map(([s, n, c]) => `<li><span class="selo" style="--c:${c}">${s}</span>${n}</li>`).join("");

  /* ---------- janelas ---------- */
  let topo = 10, ativa = null;
  const curva = { forca: 0, kx: 0, ky: 0, ex: 0, ey: 0 };   // preenchida pela TV de tubo
  const guardadas = new Map();             // janela -> miniatura no Dock
  const ocupadas = new Set();
  // enquanto algo se mexe, o vidro da TV usa o filtro leve e o fundo espera a vez
  const mexe = new Set();
  function mexendo(quem, sim) {
    if (sim) mexe.add(quem); else mexe.delete(quem);
    corpo.classList.toggle("mexendo", mexe.size > 0); Fundo.parar(mexe.size > 0 && corpo.classList.contains("com-lente"));
  }
  const JANELAS = $$(".janela");           // só as originais: as miniaturas no Dock são cópias
  JANELAS.forEach((j) => {
    const nome = j.dataset.nome;
    j.insertAdjacentHTML("afterbegin", `<header class="titulo"><span class="luzes"><button type="button" class="fecha" aria-label="Fechar ${nome}">${SINAIS.fecha}</button><button type="button" class="guarda" aria-label="Minimizar ${nome}">${SINAIS.guarda}</button><button type="button" class="cresce" aria-label="Aumentar ${nome}">${SINAIS.cresce}</button></span><b>${nome}</b></header>`);
    $(".fecha", j).onclick = () => fechar(j);
    $(".guarda", j).onclick = (e) => minimizar(j, e.shiftKey);
    if (j.dataset.h === "0") $(".cresce", j).disabled = true;
    $(".cresce", j).onclick = () => {
      soltarGelatina(j); j.classList.add("esticando"); j.classList.toggle("grande"); inclinar(j);
      setTimeout(() => j.classList.remove("esticando"), M.firme.duration);
    };
    j.addEventListener("pointerdown", () => focar(j));
    arrastar(j, $(".titulo", j));
  });
  function focar(j, subir = true) {
    if (ativa !== j) {
      ativa?.classList.remove("ativa");
      ativa = j; j?.classList.add("ativa");
      $("#nome-app").textContent = j ? j.dataset.nome : "mesa";
    }
    if (j && subir) j.style.zIndex = ++topo;
  }
  // quem está saindo entrega o foco já no começo: a sombra forte passa para a de trás enquanto a da frente some
  function proxima(saindo) {
    const abertas = JANELAS.filter((j) => j !== saindo && !j.hidden && !guardadas.has(j)).sort((a, b) => b.style.zIndex - a.style.zIndex);
    focar(abertas[0] || null, false);
  }
  // no vidro curvo da TV, o que está perto da borda vira um pouco para trás
  function inclinar(j) {
    const forca = curva.forca;
    if (!forca || pequeno.matches || j.classList.contains("grande")) { j.style.transform = ""; return; }
    const n = (v) => Math.sign(v) * Math.max(0, Math.min(1, Math.abs(v)) - .22) / .78;
    const x = n((j.offsetLeft + j.offsetWidth / 2) / mesa.clientWidth * 2 - 1), y = n((j.offsetTop + j.offsetHeight / 2) / mesa.clientHeight * 2 - 1);
    j.style.transform = x || y ? `perspective(1300px) rotateX(${(-y * 7 * forca).toFixed(2)}deg) rotateY(${(x * 8 * forca).toFixed(2)}deg)` : "";
  }
  const retoDe = (j) => { const m = mesa.getBoundingClientRect(); return new DOMRect(m.left + j.offsetLeft, m.top + j.offsetTop, j.offsetWidth, j.offsetHeight); };
  function abrir(j, origem) {
    if (ocupadas.has(j)) return;
    if (guardadas.has(j)) return restaurar(j);
    if (j.hidden) {
      j.hidden = false;
      const m = { width: mesa.clientWidth, height: mesa.clientHeight }, w = Math.min(+j.dataset.w, m.width - 40);
      j.style.width = w + "px"; j.style.height = +j.dataset.h ? Math.min(+j.dataset.h, m.height - 140) + "px" : "auto";
      const h = j.offsetHeight, desvio = JANELAS.filter((o) => o !== j && !o.hidden && !guardadas.has(o)).length * 28;
      j.style.left = Math.max(12, (m.width - w) * .5 + desvio) + "px";
      j.style.top = Math.max(44, (m.height - h) * .4 + desvio) + "px";
      inclinar(j);
      if (!calmo.matches) {
        const b = j.getBoundingClientRect(), a = origem?.getBoundingClientRect(), fim = j.style.transform || "none";
        const de = a ? `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${Math.max(.08, a.width / b.width).toFixed(3)})` : "scale(.9)";
        mexendo("abrir", true); j.animate([{ transform: de }, { transform: fim }], M.abre).finished.finally(() => mexendo("abrir", false));
        j.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
      }
    }
    focar(j); marcar(); j.dispatchEvent(new Event("abriu"));
    if (origem) $(".fecha", j).focus({ preventScroll: true });
  }
  async function fechar(j) {
    if (ocupadas.has(j)) return;
    soltarGelatina(j); j.dispatchEvent(new Event("parou"));
    if (!calmo.matches) {
      ocupadas.add(j); const t = j.style.transform;
      proxima(j); j.classList.add("ativa");  // até sumir, ela continua com cara de janela da frente
      await j.animate([{ opacity: 1, transform: t || "none", easing: "ease-out" }, { opacity: 1, transform: `${t} scale(1.018)`, offset: .3, easing: "ease-in" }, { opacity: 0, transform: `${t} scale(.9)` }], 230).finished;
      ocupadas.delete(j); if (ativa !== j) j.classList.remove("ativa");
    }
    j.hidden = true; j.classList.remove("grande"); if (ativa === j || !ativa) proxima(); marcar();
  }
  // triângulo embaixo do ícone de quem está aberto
  function marcar() { $$(".dock [data-app]").forEach((b) => { const a = APPS[b.dataset.app].janela; b.classList.toggle("rodando", !!a && !$("#" + a).hidden); }); }
  async function minimizar(j, devagar) {
    if (ocupadas.has(j) || guardadas.has(j)) return;
    soltarGelatina(j); ocupadas.add(j); j.dispatchEvent(new Event("parou"));
    const caixa = retoDe(j), mini = document.createElement("button");
    mini.type = "button"; mini.className = "app mini"; mini.setAttribute("aria-label", "Abrir de novo " + j.dataset.nome);
    const copia = j.cloneNode(true); copia.removeAttribute("id"); copia.classList.add("copia");
    copia.inert = true; copia.setAttribute("aria-hidden", "true"); copia.removeAttribute("role");
    $$("[id]", copia).forEach((e) => e.removeAttribute("id")); $$("input", copia).forEach((e) => e.removeAttribute("name"));
    const escala = 46 / Math.max(caixa.width, caixa.height);
    copia.style.cssText = `width:${caixa.width}px;height:${caixa.height}px;left:50%;top:50%;transform:translate(-50%,-50%) scale(${escala})`;
    mini.innerHTML = `<span class="ico"></span><span class="rot">${j.dataset.nome}</span>`; $(".ico", mini).append(copia);
    dock.insertBefore(mini, $('[data-app="lixeira"]', dock));
    mini.onclick = () => restaurar(j);
    guardadas.set(j, mini);
    solta();                               // zera a lupa para medir o lugar certo
    if (!calmo.matches) {
      mini.classList.add("chegando");
      const alvo = $(".ico", mini).getBoundingClientRect();
      const l = getComputedStyle(mini).width, v = getComputedStyle(dock).columnGap;
      mini.animate([{ width: 0, flexBasis: 0, marginLeft: "-" + v }, { width: l, flexBasis: l, marginLeft: 0 }], M.firme);
      mexendo(j, true); const indo = Genio.correr(j, caixa, alvo, false, devagar ? 4400 : 760); proxima(); await indo; mexendo(j, false);
      mini.classList.remove("chegando");
      $(".ico", mini).animate([{ transform: "scale(.7)" }, { transform: "none" }], M.pula);
    }
    j.hidden = true; ocupadas.delete(j); if (ativa === j || !ativa) proxima(); mini.focus({ preventScroll: true });
  }
  async function restaurar(j) {
    if (ocupadas.has(j)) return;
    ocupadas.add(j);
    const mini = guardadas.get(j), alvo = $(".ico", mini).getBoundingClientRect();
    j.hidden = false; focar(j);
    if (calmo.matches) mini.remove();
    else { fecharVaga(mini); mexendo(j, true); await Genio.correr(j, retoDe(j), alvo, true, 900); mexendo(j, false); }
    guardadas.delete(j); ocupadas.delete(j); inclinar(j);
    $(".guarda", j).focus({ preventScroll: true });
  }
  // a miniatura se desfaz enquanto a janela sai de dentro dela, e o lugar fecha devagar; a lupa acompanha pela medida "cabe"
  const cabe = new WeakMap();
  function fecharVaga(mini) {
    mini.style.setProperty("--larg", mini.offsetWidth + "px"); mini.classList.add("saindo"); mini.tabIndex = -1;
    $(".ico", mini).animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.7)" }], { duration: 200, easing: "ease-out", fill: "forwards" });
    let ini;
    requestAnimationFrame(function passo(agora) {
      ini ??= agora;
      const t = Math.min(1, Math.max(0, (agora - ini - 130) / 560)), f = 1 - (t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
      cabe.set(mini, f); mini.style.setProperty("--cabe", f.toFixed(4));
      if (t < 1) requestAnimationFrame(passo); else mini.remove();
    });
  }
  /* janela gelatina: cada ponto da malha é preso por uma mola ao lugar onde deveria estar.
     Perto da mão a mola é dura; longe, é mole, atrasa e balança. */
  const gelatinas = new Map();
  function gelatina(j, px, py) {
    if (calmo.matches || pequeno.matches) return null;
    const w = j.offsetWidth, h = j.offsetHeight, colunas = 4, linhas = Math.max(2, Math.round(h / 125));
    let g = gelatinas.get(j);
    if (!g) {
      const malha = Malha.criar(j, w, h, colunas, linhas, $("main"));
      const pts = []; for (let l = 0; l <= linhas; l++) for (let c = 0; c <= colunas; c++) pts.push({ x: 0, y: 0, vx: 0, vy: 0 });
      g = { malha, pts, colunas, linhas, preso: true, x: j.offsetLeft, y: j.offsetTop, antes: 0, tempos: [] };
      gelatinas.set(j, g); j.style.opacity = 0; mexendo(g, true);
      requestAnimationFrame(function passo(t) {
        if (gelatinas.get(j) !== g) return;
        const dt = Math.min(.1, g.antes ? (t - g.antes) / 1000 : .016); if (g.antes) g.tempos.push(t - g.antes); g.antes = t;
        const x = j.offsetLeft, y = j.offsetTop, dx = x - g.x, dy = y - g.y; g.x = x; g.y = y;
        let energia = 0;
        const passos = Math.ceil(dt / .006), d = dt / passos;
        g.pts.forEach((p) => {
          // a janela andou: o ponto fica para trás, na medida em que a mola dele é mole
          p.x -= dx * p.solto; p.y -= dy * p.solto;
          for (let i = 0; i < passos; i++) { p.vx += (-p.k * p.x - p.a * p.vx) * d; p.vy += (-p.k * p.y - p.a * p.vy) * d; p.x += p.vx * d; p.y += p.vy * d; }
          const n = Math.hypot(p.x, p.y), lim = n > 1 ? 34 * Math.tanh(n / 34) / n : 1; p.mx = p.x * lim; p.my = p.y * lim;
          energia = Math.max(energia, n, Math.hypot(p.vx, p.vy) / 20);
        });
        if (!g.preso && energia < .35) return soltarGelatina(j);
        g.malha.grupo.style.zIndex = j.style.zIndex;
        g.malha.pintar((c, l) => { const p = g.pts[l * (colunas + 1) + c]; return [x + c / colunas * w + p.mx, y + l / linhas * h + p.my]; });
        requestAnimationFrame(passo);
      });
    }
    g.preso = true;
    g.pts.forEach((p, i) => {
      const c = i % (colunas + 1) / colunas, l = Math.floor(i / (colunas + 1)) / linhas, longe = Math.min(1, Math.hypot((c - px) * w, (l - py) * h) / 480);
      p.k = 620 - 330 * longe; p.a = 2 * .42 * Math.sqrt(p.k); p.solto = .06 + .6 * longe;
    });
    return g;
  }
  function soltarGelatina(j) { const g = gelatinas.get(j); if (!g) return; gelatinas.delete(j); g.malha.tirar(); j.style.opacity = ""; mexendo(g, false); pesou(g.tempos); }

  function arrastar(j, alca) {
    alca.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button") || pequeno.matches || j.classList.contains("grande") || ocupadas.has(j)) return;
      const [ex, ey] = pos(e), x0 = ex - j.offsetLeft, y0 = ey - j.offsetTop, minX = 80 - j.offsetWidth, maxX = mesa.clientWidth - 80, maxY = mesa.clientHeight - 110;
      let g = null;
      alca.setPointerCapture(e.pointerId);
      const move = (ev) => {
        const [mx, my] = pos(ev);
        if (!g && Math.hypot(mx - ex, my - ey) < 3) return;
        if (!g) { j.style.transform = ""; g = gelatina(j, x0 / j.offsetWidth, y0 / j.offsetHeight) || {}; }
        j.style.left = Math.min(maxX, Math.max(minX, mx - x0)) + "px"; j.style.top = Math.min(maxY, Math.max(26, my - y0)) + "px";
      };
      const fim = () => {
        alca.removeEventListener("pointermove", move); alca.removeEventListener("pointerup", fim); alca.removeEventListener("pointercancel", fim);
        if (g) { g.preso = false; inclinar(j); }
      };
      alca.addEventListener("pointermove", move); alca.addEventListener("pointerup", fim); alca.addEventListener("pointercancel", fim);
    });
    alca.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) minimizar(j, e.shiftKey); });
  }

  /* ---------- abrir apps ---------- */
  corpo.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-app]"); if (!b) return;
    const id = b.dataset.app, app = APPS[id];
    // pulo do Dock: sobe freando, cai acelerando, e o segundo pulo é menor
    if (b.closest(".dock") && !calmo.matches) {
      const pulo = (el, alt) => el.animate([[0, 0, "ease-out"], [alt, .3, "ease-in"], [0, .6, "ease-out"], [alt * .3, .8, "ease-in"], [0, 1, "linear"]].map(([y, offset, easing]) => ({ translate: `0 ${y}px`, offset, easing })), 720);
      pulo($(".ico", b), -30); pulo($(".espelho", b), 60);
    }
    abrir($("#" + app.janela), $(".ico", b));
  });
  Apps.montar({ calmo, mola: M.firme, carregando: (p) => carregando(p) });

  const abas = $$('#j-sobre [role="tab"]');
  const aba = (t) => {
    abas.forEach((o) => { const s = o === t; o.setAttribute("aria-selected", s); o.tabIndex = s ? 0 : -1; $("#" + o.getAttribute("aria-controls")).hidden = !s; });
    $(".folha", $("#j-sobre")).scrollTop = 0;
    if (!calmo.matches) $("#" + t.getAttribute("aria-controls")).animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], M.firme);
  };
  abas.forEach((t, i) => { t.onclick = () => aba(t); t.onkeydown = (e) => { if (/Arrow/.test(e.key)) { const o = abas[(i + 1) % abas.length]; aba(o); o.focus(); e.preventDefault(); } }; });
  aba(abas[0]);

  /* ---------- lupa do Dock ---------- */
  // o tamanho sai da posição de repouso de cada ícone (não da atual), senão a lupa treme; e chega macio, quadro a quadro
  let mouseDock = null, girandoLupa = false, base = 52, vao = 9;
  const zoom = new WeakMap();
  function solta() { mouseDock = null; $$(".app", dock).forEach((a) => { zoom.delete(a); a.style.removeProperty("--z"); }); }
  function lupa() {
    const itens = [...dock.children], larg = itens.map((a) => (a.classList.contains("app") ? (base + vao) * (cabe.get(a) ?? 1) - vao : 7)), total = larg.reduce((a, b) => a + b + vao, -vao);
    let x = -total / 2, mexeu = false;
    itens.forEach((a, i) => {
      const centro = x + larg[i] / 2; x += larg[i] + vao;
      if (!a.classList.contains("app") || a.matches(".chegando, .saindo")) return;
      const d = mouseDock === null ? 1e4 : Math.abs(mouseDock - centro), alvo = d < 150 ? 1 + .5 * (Math.cos(Math.PI * d / 150) + 1) / 2 : 1;
      const z = zoom.get(a) || 1, novo = Math.abs(alvo - z) < .003 ? alvo : z + (alvo - z) * .28;
      if (novo !== z) mexeu = true;
      if (novo !== zoom.get(a)) { zoom.set(a, novo); a.style.setProperty("--z", novo.toFixed(3)); }
    });
    if (mexeu || mouseDock !== null) requestAnimationFrame(lupa); else { girandoLupa = false; mexendo("lupa", false); }
  }
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    dock.addEventListener("pointermove", (e) => {
      if (calmo.matches || ocupadas.size) return;
      const m = mesa.getBoundingClientRect(); mouseDock = pos(e)[0] - m.left - m.width / 2;
      if (!girandoLupa) { const d = getComputedStyle(dock); base = parseFloat(d.getPropertyValue("--dock")); vao = parseFloat(d.columnGap); girandoLupa = true; mexendo("lupa", true); requestAnimationFrame(lupa); }
    });
    dock.addEventListener("pointerleave", () => { mouseDock = null; });
  }

  /* ---------- barra de menu ---------- */
  const MENUS = [
    { rot: UVA("currentColor", "menu"), aria: "Menu da uva", itens: [["Sobre mim", () => abrir($("#j-sobre"))], ["Ajustes…", () => abrir($("#j-ajustes"))], null, ["Reiniciar…", () => reiniciar()], ["Desligar…", () => desligar()]] },
    { rot: `<b id="nome-app">mesa</b>`, itens: [["Minimizar", () => ativa && minimizar(ativa), () => ativa], ["Fechar janela", () => ativa && fechar(ativa), () => ativa]] },
    { rot: "Visualizar", itens: [["TV forte", () => tv("forte"), 0, () => corpo.dataset.tv === "forte"], ["TV leve", () => tv("leve"), 0, () => corpo.dataset.tv === "leve"], ["TV desligada", () => tv("nada"), 0, () => corpo.dataset.tv === "nada"], null, ...[["aurora", "aurora"], ["galaxia", "galáxia"], ["mar", "mar"]].map(([id, nome]) => [`Fundo: ${nome}`, () => fundo(id), 0, () => corpo.dataset.fundo === id])] },
    { rot: "Ir", cls: "largo", itens: Object.entries(APPS).map(([id, a]) => [a.nome, () => abrir($("#" + a.janela), $(`[data-app="${id}"] .ico`, dock))]) },
    { rot: "Janela", cls: "largo", itens: () => { const l = JANELAS.filter((j) => !j.hidden || guardadas.has(j)); return l.length ? l.map((j) => [j.dataset.nome, () => { if (guardadas.has(j)) restaurar(j); else focar(j); }, 0, () => j === ativa]) : [["nenhuma aberta", null, () => false]]; } },
    { lado: 1, id: "rede", cls: "largo", rot: "", itens: () => [[navigator.onLine ? "Internet: conectada" : "Internet: sem conexão", null, () => false]] },
    { lado: 1, id: "som", rot: "", painel: painelSom },
    { lado: 1, id: "bateria", rot: "", escondido: 1, itens: () => textoBateria().map((t) => [t, null, () => false]) },
    { lado: 1, id: "hora", rot: "", painel: painelMes }
  ];
  const barra = $("#barra");
  barra.innerHTML = `<span class="fundo"></span>` + MENUS.map((m, i) => `${m.lado && !MENUS[i - 1].lado ? '<span class="vao"></span>' : ""}<div class="menu ${m.cls || ""} ${m.lado ? "estado" : ""}" ${m.escondido ? "hidden" : ""}><button type="button" ${m.id ? `id="${m.id}"` : ""} aria-haspopup="${m.painel ? "dialog" : "menu"}" aria-expanded="false" data-m="${i}" ${m.aria ? `aria-label="${m.aria}"` : ""}>${m.rot}</button><div class="lista" role="${m.painel ? "group" : "menu"}" hidden></div></div>`).join("");
  let menuAberto = null;
  function fecharMenu() { if (!menuAberto) return; menuAberto.setAttribute("aria-expanded", "false"); const l = menuAberto.nextElementSibling; menuAberto = null;
    if (calmo.matches) l.hidden = true; else l.animate([{ opacity: 1 }, { opacity: 0 }], 160).finished.then(() => { if (menuAberto?.nextElementSibling !== l) l.hidden = true; }); }
  function abrirMenu(b) {
    fecharMenu(); menuAberto = b; b.setAttribute("aria-expanded", "true");
    const l = b.nextElementSibling; l.hidden = false; l.replaceChildren();
    const m = MENUS[b.dataset.m];
    if (m.painel) return m.painel(l);
    (typeof m.itens === "function" ? m.itens() : m.itens).forEach((it) => {
      if (!it) return l.append(document.createElement("hr"));
      const o = document.createElement("button"); o.type = "button"; o.setAttribute("role", "menuitem");
      o.textContent = (it[3]?.() ? "✓ " : "") + it[0]; o.disabled = it[2] ? !it[2]() : false;
      // o item escolhido pisca antes de fechar, como no Mac
      o.onclick = async () => {
        if (!calmo.matches) for (const v of [0, 1]) { o.classList.toggle("pisca", !v); await espera(55); }
        fecharMenu(); it[1]();
      };
      l.append(o);
    });
  }
  $$("[data-m]", barra).forEach((b) => {
    let abriu = 0;                         // já abriu só de passar o mouse: o clique que vem logo depois não pode fechar
    b.addEventListener("click", () => { if (menuAberto !== b) abrirMenu(b); else if (performance.now() - abriu > 450) fecharMenu(); });
    b.addEventListener("pointerenter", (e) => { if (menuAberto && menuAberto !== b && e.pointerType === "mouse") { abrirMenu(b); abriu = performance.now(); } });
  });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".menu")) fecharMenu(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuAberto) { const b = menuAberto; fecharMenu(); b.focus(); }
    if (menuAberto && /^Arrow(Up|Down)$/.test(e.key)) {
      e.preventDefault(); const o = $$("[role=menuitem]:not(:disabled)", menuAberto.nextElementSibling), k = o.indexOf(document.activeElement);
      o[(k + (e.key === "ArrowDown" ? 1 : -1) + o.length) % o.length]?.focus();
    }
  });
  // dia e hora: por extenso quando cabe
  const curto = matchMedia("(max-width: 900px)"), data = (d, o) => d.toLocaleDateString("pt-BR", o);
  function hora() {
    const d = new Date(), h = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), dia = data(d, { weekday: "short" }).replace(".", "");
    const t = pequeno.matches ? `${dia} ${h}` : curto.matches ? `${dia} ${d.getDate()} ${data(d, { month: "short" }).replace(".", "")} ${h}` : `${data(d, { weekday: "long", day: "numeric", month: "long" })} \u00a0${h}`;
    if ($("#hora").textContent !== t) $("#hora").textContent = t;
  }
  hora(); setInterval(hora, 5000); curto.addEventListener("change", hora); pequeno.addEventListener("change", hora);
  function painelMes(l) {
    const hoje = new Date(), v = new Date(hoje.getFullYear(), hoje.getMonth(), 1), caixa = document.createElement("div"); caixa.className = "mes"; l.append(caixa);
    const mostrar = () => {
      const n = new Date(v.getFullYear(), v.getMonth() + 1, 0).getDate(), este = v.getFullYear() === hoje.getFullYear() && v.getMonth() === hoje.getMonth();
      $("b", caixa).textContent = data(v, { month: "long", year: "numeric" });
      $(".dias", caixa).innerHTML = "DSTQQSS".split("").map((x) => `<i>${x}</i>`).join("") + "<span></span>".repeat(v.getDay()) + Array.from({ length: n }, (_, i) => `<span${este && i + 1 === hoje.getDate() ? ' class="hoje" aria-current="date"' : ""}>${i + 1}</span>`).join("");
    };
    caixa.innerHTML = `<header><button type="button" aria-label="Mês anterior">‹</button><b aria-live="polite"></b><button type="button" aria-label="Próximo mês">›</button></header><div class="dias"></div>`;
    $$("button", caixa).forEach((b, i) => { b.onclick = () => { v.setMonth(v.getMonth() + (i ? 1 : -1)); mostrar(); }; }); mostrar();
  }
  // internet: o navegador só diz se há conexão, não o sinal
  function rede() {
    const on = navigator.onLine;
    $("#rede").innerHTML = `<svg viewBox="0 0 20 16" aria-hidden="true" ${on ? "" : 'opacity=".35"'}><g fill="none" stroke="currentColor" stroke-width="1.900"><path d="M1.800 6.200a11.600 11.600 0 0 1 16.400 0M4.700 9.100a7.500 7.500 0 0 1 10.600 0M7.500 11.900a3.500 3.500 0 0 1 5 0"/></g><circle cx="10" cy="14" r="1.500" fill="currentColor"/></svg>`;
    $("#rede").setAttribute("aria-label", on ? "Internet conectada" : "Sem internet");
  }
  rede(); ["online", "offline"].forEach((t) => addEventListener(t, rede));
  // bateria: só o Chrome, o Edge e parentes contam; nos outros o ícone não aparece
  let pilha = null;
  const tempo = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; };
  function textoBateria() {
    const p = Math.round(pilha.level * 100), cheia = p === 100 && pilha.charging, falta = pilha.charging ? pilha.chargingTime : pilha.dischargingTime;
    return [`Bateria: ${p}%`, cheia ? "Na tomada, carga completa" : pilha.charging ? "Carregando" : "Usando a bateria", ...(!cheia && Number.isFinite(falta) && falta > 0 ? [pilha.charging ? `Completa em ${tempo(falta)}` : `Restam ${tempo(falta)}`] : [])];
  }
  function bateria() {
    const n = pilha.level, b = $("#bateria"), raio = "M12.600 2.600L7.800 8.700h3l-1 4.700 5-6.300h-3.100z";
    b.innerHTML = `<span class="carga">${Math.round(n * 100)}%</span><svg class="pilha" viewBox="0 0 25 16" aria-hidden="true"><rect x="1" y="3" width="20" height="10" rx="1.800" fill="none" stroke="currentColor" stroke-width="1.400"/><path d="M22.600 6v4q1.700-.5 1.700-2t-1.700-2z" fill="currentColor"/><rect x="2.900" y="4.900" width="${(16.200 * n).toFixed(1)}" height="6.200" fill="${n <= .2 && !pilha.charging ? "#d8281c" : "currentColor"}"/>${pilha.charging ? `<path d="${raio}" fill="currentColor" stroke="var(--barra)" stroke-width="2.400" paint-order="stroke" stroke-linejoin="round"/>` : ""}</svg>`;
    b.setAttribute("aria-label", textoBateria().join(". "));
  }
  navigator.getBattery?.().then((p) => {
    pilha = p; bateria(); $("#bateria").parentNode.hidden = false; curvarTudo();
    ["levelchange", "chargingchange"].forEach((t) => p.addEventListener(t, bateria));
  }).catch(() => { /* sem permissão: segue sem bateria */ });

  /* ---------- som ---------- */
  // a página não enxerga o volume do computador: este é o volume dos sons do próprio site
  let comSom = guarda.ler("som", "1") === "1", volume = Math.min(1, Math.max(.05, +guarda.ler("volume", "0.7") || .7));
  function som(v) {
    comSom = v; guarda.por("som", v ? "1" : "0"); guarda.por("volume", volume.toFixed(2));
    const ondas = ["M12 5.600q1.700 2.400 0 4.800", "M14.300 3.800q3.100 4.200 0 8.400", "M16.600 2q4.500 6 0 12"].filter((_, i) => volume > i / 3).join("");
    $("#som").innerHTML = `<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 5.500h3.500L9 1.500v13L4.500 10.500H1z" fill="currentColor"/>${v ? `<path d="${ondas}" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round"/>` : '<path d="M12.500 5.500l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/>'}</svg>`;
    $("#som").setAttribute("aria-label", v ? `Volume do site: ${Math.round(volume * 100)}%` : "Site sem som");
    $("#mudo").textContent = v ? "com som" : "sem som"; $("#mudo").setAttribute("aria-label", v ? "Vai ligar com som. Trocar para mudo" : "Vai ligar sem som. Trocar para com som");
    $("#c-som").checked = v;
  }
  function painelSom(l) {
    const c = document.createElement("div"); c.className = "volume"; c.tabIndex = 0; c.innerHTML = "<span></span><i></i>";
    [["role", "slider"], ["aria-orientation", "vertical"], ["aria-label", "Volume dos sons do site"], ["aria-valuemin", 0], ["aria-valuemax", 100]].forEach(([a, v]) => c.setAttribute(a, v)); l.append(c);
    const ir = (v) => { v = Math.min(1, Math.max(0, v)); if (v > .04) volume = v; som(v > .04); c.style.setProperty("--v", comSom ? volume : 0); c.setAttribute("aria-valuenow", comSom ? Math.round(volume * 100) : 0); };
    ir(comSom ? volume : 0);
    c.onpointerdown = (e) => {
      if (e.button) return; e.preventDefault(); c.focus({ preventScroll: true });
      const r = $("span", c).getBoundingClientRect(), leva = (m) => ir((r.bottom - pos(m)[1]) / r.height), solta = () => { removeEventListener("pointermove", leva); removeEventListener("pointerup", solta); removeEventListener("pointercancel", solta); if (comSom) Som.toque(volume); };
      leva(e); addEventListener("pointermove", leva); addEventListener("pointerup", solta); addEventListener("pointercancel", solta);
    };
    c.onkeydown = (e) => { const d = { ArrowUp: .1, ArrowRight: .1, ArrowDown: -.1, ArrowLeft: -.1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); ir((comSom ? volume : 0) + d); if (comSom) Som.toque(volume); };
  }
  $("#mudo").onclick = () => som(!comSom);
  $("#c-som").onchange = (e) => som(e.target.checked);
  $("#b-ouvir").onclick = () => Som.tocar(volume);
  som(comSom);

  /* ---------- mesa viva ---------- */
  $("#relogio").innerHTML = `<svg viewBox="0 0 100 100"><defs><radialGradient id="r-f" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#4a525b"/><stop offset="1" stop-color="#0c0f12"/></radialGradient><linearGradient id="r-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset="1" stop-color="#8d959e"/></linearGradient><linearGradient id="r-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity=".03"/></linearGradient></defs>
    <circle cx="50" cy="50" r="48" fill="url(#r-a)"/><circle cx="50" cy="50" r="43.500" fill="url(#r-f)"/>
    ${[...Array(60)].map((_, i) => `<path d="M50 ${i % 5 ? 10.500 : 10}v${i % 5 ? 2.500 : 6}" stroke="#fff" stroke-opacity="${i % 5 ? .4 : .95}" stroke-width="${i % 5 ? .8 : 1.800}" stroke-linecap="round" transform="rotate(${i * 6} 50 50)"/>`).join("")}
    <g stroke-linecap="round" stroke="#fff"><path id="r-h" d="M50 54V29" stroke-width="4"/><path id="r-m" d="M50 55V17" stroke-width="2.800"/><path id="r-s" d="M50 60V14" stroke="#ff8a3d" stroke-width="1.200"/></g><circle cx="50" cy="50" r="2.600" fill="#ff8a3d"/>
    <path d="M9 42a42 42 0 0 1 82 0Q50 58 9 42z" fill="url(#r-v)"/></svg>`;
  let volta = 0;
  function ponteiros() {
    const a = new Date(), s = a.getSeconds(), m = a.getMinutes() + s / 60, h = a.getHours() % 12 + m / 60;
    volta = volta ? Math.max(volta + 6, 0) : s * 6; if (Math.round(volta / 6) % 60 !== s) volta = s * 6;
    $("#r-h").style.transform = `rotate(${h * 30}deg)`; $("#r-m").style.transform = `rotate(${m * 6}deg)`; $("#r-s").style.transform = `rotate(${volta}deg)`;
  }
  ponteiros(); setInterval(() => { if (!document.hidden) ponteiros(); }, 1000);

  // ícones, relógio e lembrete dá para arrastar com o mouse
  const soltos = [...$$(".atalhos .app"), ...$$(".solto")];
  soltos.forEach((el) => el.addEventListener("pointerdown", (e) => {
    if (e.button || e.pointerType !== "mouse") return;
    e.preventDefault(); selecionar(el.matches(".app") ? [el] : []);
    const [ex, ey] = pos(e), x0 = ex - (el.dx || 0), y0 = ey - (el.dy || 0); let foi = false;
    const move = (ev) => {
      const [mx, my] = pos(ev);
      if (!foi && Math.hypot(mx - ex, my - ey) < 5) return;
      if (!foi) { foi = true; el.setPointerCapture(e.pointerId); el.classList.add("levado"); }
      el.dx = mx - x0; el.dy = my - y0; curvar(el);
    };
    const fim = () => {
      removeEventListener("pointermove", move); el.classList.remove("levado");
      if (foi) el.addEventListener("click", (ev) => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true });
    };
    addEventListener("pointermove", move); addEventListener("pointerup", fim, { once: true });
  }));
  function selecionar(l) { $$(".atalhos .app").forEach((a) => a.classList.toggle("sel", l.includes(a))); }

  // laço de seleção no fundo da mesa
  mesa.addEventListener("pointerdown", (e) => {
    if (e.button || !e.target.closest(".chao, main") || e.target.closest(".janela, .app, .solto")) return;
    selecionar([]); focar(null);
    if (e.pointerType !== "mouse") return;
    const m = mesa.getBoundingClientRect(), l = $("#laco"), [ex, ey] = pos(e);
    const move = (ev) => {
      const [mx, my] = pos(ev), x = Math.min(ex, mx), y = Math.min(ey, my), w = Math.abs(mx - ex), h = Math.abs(my - ey);
      l.hidden = false; l.style.cssText = `left:${x - m.left}px;top:${y - m.top}px;width:${w}px;height:${h}px`;
      selecionar($$(".atalhos .app").filter((a) => { const r = a.getBoundingClientRect(); return r.left < x + w && r.right > x && r.top < y + h && r.bottom > y; }));
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", () => { removeEventListener("pointermove", move); l.hidden = true; }, { once: true });
  });

  // o fundo e o reflexo do vidro andam um pouco com o mouse; o laço para sozinho quando chega
  const par = { x: 0, y: 0, ax: 0, ay: 0, vivo: false };
  const luz = $(".luz"), reflexo = $("#reflexo"); let quadro = 0;
  function paralaxe() {
    par.x += (par.ax - par.x) * .08; par.y += (par.ay - par.y) * .08;
    if (corpo.dataset.fundo !== "aurora") Fundo.mirar(par.x, par.y);
    else if (!(quadro++ % (corpo.classList.contains("com-lente") ? 3 : 1))) luz.style.transform = `translate3d(${(-par.x * 14).toFixed(2)}px,${(-par.y * 9).toFixed(2)}px,0)`;
    reflexo.style.transform = `translate3d(${(par.x * 18).toFixed(2)}px,${(par.y * 12).toFixed(2)}px,0)`;
    par.vivo = Math.abs(par.ax - par.x) + Math.abs(par.ay - par.y) > .004;
    if (par.vivo) requestAnimationFrame(paralaxe);
  }
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || calmo.matches || e.buttons || ocupadas.size) return;
    par.ax = e.clientX / innerWidth * 2 - 1; par.ay = e.clientY / innerHeight * 2 - 1;
    if (!par.vivo) { par.vivo = true; requestAnimationFrame(paralaxe); }
  }, { passive: true });

  /* ---------- TV de tubo ---------- */
  // A curva do vidro é desenhada, não filtrada: moldura, linhas, barra e ícones seguem a mesma conta.
  // Assim o texto continua nítido, funciona em qualquer navegador e não pesa.
  // kx e ky = quantos pixels o canto da tela entra, na horizontal e na vertical
  const FORCA = { forte: 1, leve: .5, nada: 0 };
  // Com a lente ligada (navegadores Chromium), um filtro entorta a tela inteira de uma vez, janelas e Dock inclusive.
  // Sem ela (Safari, Firefox ou computador lento), cada elemento é curvado por conta própria: ex e ey dizem quanto.
  const temLente = ("chrome" in window || !!navigator.userAgentData) && !/iPhone|iPad|iPod/.test(navigator.userAgent);
  // vidro: 2 = filtro completo, 1 = filtro simples, 0 = sem filtro
  let vidro = temLente ? 2 : 0, medido = false;
  try { const v = sessionStorage.getItem("rafa-os-vidro"); if (temLente && v !== null) { vidro = +v; medido = true; } } catch { /* mede de novo */ }
  function mudarVidro(v) {
    vidro = v; curvarTudo();
    $("#vidro-nivel").textContent = ["por partes", "simples", "completo"][vidro];
  }
  const ritmo = () => new Promise((r) => {     // tempo típico entre dois quadros, em ms
    const l = []; let antes;
    requestAnimationFrame(function passo(t) {
      if (antes) l.push(t - antes); antes = t;
      if (l.length < 45) requestAnimationFrame(passo); else r(l.sort((a, b) => a - b)[22]);
    });
  });
  // o filtro pesa e cada placa de vídeo aguenta um tanto: mede uma vez por visita e só simplifica se isso ajudar
  async function medirVidro() {
    if (medido || !vidro || document.hidden || corpo.dataset.tv === "nada") return;
    medido = true;
    let t = await ritmo();
    while (vidro && t > 20) {
      mudarVidro(vidro - 1); await espera(250);
      const novo = await ritmo();
      if (document.hidden || novo > t * .85) { mudarVidro(vidro + 1); break; }
      t = novo;
    }
    try { sessionStorage.setItem("rafa-os-vidro", vidro); } catch { /* segue */ }
  }
  // arrastar é o teste de verdade: se duas vezes seguidas ficou abaixo de 30 quadros por segundo, desliga o filtro nesta visita
  let pesadas = 0;
  function pesou(l) {
    if (l.length < 20 || !vidro || !corpo.classList.contains("com-lente")) return;
    pesadas = l.sort((a, b) => a - b)[l.length >> 1] > 33 ? pesadas + 1 : 0;
    if (pesadas < 2) return;
    mudarVidro(0); try { sessionStorage.setItem("rafa-os-vidro", 0); } catch { /* segue */ }
  }
  function curvar(el) {
    const m = mesa.getBoundingClientRect(), W = m.width / 2, H = m.height / 2;
    let x = el.offsetWidth / 2, y = el.offsetHeight / 2, p = el;
    while (p && p !== mesa) { x += p.offsetLeft; y += p.offsetTop; p = p.offsetParent; }
    const nx = (x + (el.dx || 0)) / W - 1, ny = (y + (el.dy || 0)) / H - 1;
    const tx = (el.dx || 0) - nx * ny * ny * curva.ex, ty = (el.dy || 0) - ny * nx * nx * curva.ey;
    const giro = Math.atan(-2 * curva.ey * nx * ny / W) * 180 / Math.PI;
    el.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) rotate(${giro.toFixed(2)}deg)`;
  }
  const feito = { linhas: "", lente: "" }; let borda = "";
  let ruido = null;                        // em que quadro do chiado a TV está (um a cada 60 ms)
  const chuvisco = () => { ruido ??= $(".grao").getAnimations()[0] || null; return ruido?.currentTime == null ? performance.now() / 66 | 0 : ruido.currentTime / 60 | 0; };
  function curvarTudo() {
    const r = $("#tubo").getBoundingClientRect(), W = r.width, H = r.height, f = FORCA[corpo.dataset.tv], cheia = vidro > 0 && f > 0;
    const m = f ? (W < 641 ? 3 : 7) : 0;
    const celular = W < 641;
    curva.kx = (cheia ? Math.min(44, W * (celular ? .018 : .023)) : Math.min(20, W * .0115)) * f;
    curva.ky = (cheia ? Math.min(30, H * (celular ? .012 : .029)) : Math.min(18, H * (celular ? .009 : .02))) * f;
    curva.ex = cheia ? 0 : curva.kx; curva.ey = cheia ? 0 : curva.ky; curva.forca = cheia ? 0 : f;
    corpo.classList.toggle("com-lente", cheia); ruido = null; Fundo.ritmo(f ? 15 : 30, f === 1 && chuvisco); Fundo.medir();
    corpo.style.setProperty("--m", m + "px"); corpo.style.setProperty("--kx", curva.ex + "px"); corpo.style.setProperty("--ky", curva.ey + "px");
    // Moldura: um retângulo de cantos redondos visto pela mesma lente. Cada ponto sai da conta da curva,
    // então a borda é uma linha contínua, sem emenda entre lado e canto.
    const { kx, ky, ey } = curva, R = W < 641 ? 26 : 38, pts = [];
    const passar = (x, y) => {               // procura o ponto da tela que a lente manda ler em (x, y)
      const nx = x / W * 2 - 1, ny = y / H * 2 - 1; let u = nx, v = ny;
      for (let i = 0; i < 8; i++) { u = nx / (1 + 2 * kx / W * v * v); v = ny / (1 + 2 * ky / H * u * u); }
      pts.push(`${((u + 1) * W / 2).toFixed(2)} ${((v + 1) * H / 2).toFixed(2)}`);
    };
    [[W - m - R, m + R, -90], [W - m - R, H - m - R, 0], [m + R, H - m - R, 90], [m + R, m + R, 180]].forEach(([cx, cy, g], q, l) => {
      for (let i = 0; i <= 18; i++) { const a = (g + i * 5) * Math.PI / 180; passar(cx + R * Math.cos(a), cy + R * Math.sin(a)); }
      const [px, py] = l[(q + 1) % 4], g2 = (g + 90) * Math.PI / 180, dx = R * Math.cos(g2), dy = R * Math.sin(g2);
      for (let i = 1; i < 30; i++) passar(cx + dx + (px - cx) * i / 30, cy + dy + (py - cy) * i / 30);
    });
    borda = "M" + pts.join("L") + "Z";
    // barra de menu com o mesmo arco (o fundo é recortado, os botões descem junto)
    const barra = $("#barra"), L = mesa.clientWidth, alt = barra.offsetHeight;
    $(".fundo", barra).style.clipPath = ey ? `path("M0 0H${L}V${alt + ey}Q${L / 2} ${alt - ey} 0 ${alt + ey}Z")` : "none";
    [...barra.querySelectorAll(".menu > button")].forEach((e) => {
      e.style.transform = ""; const q = e.getBoundingClientRect(), nx = (q.left + q.width / 2 - r.left) / W * 2 - 1;
      e.style.transform = `translateY(${(ey * nx * nx).toFixed(1)}px) rotate(${(Math.atan(4 * ey * nx / W) * 180 / Math.PI).toFixed(2)}deg)`;
      if (e.nextElementSibling?.matches(".lista")) e.nextElementSibling.style.marginTop = (ey * nx * nx).toFixed(1) + "px";
    });
    soltos.forEach(curvar); JANELAS.forEach((j) => { if (!j.hidden) inclinar(j); });
    // linhas e lente custam caro para montar: só refaz quando alguma medida muda
    const l = [W, H, f, curva.ky, devicePixelRatio].join(), v = [W, H, f, vidro].join();
    if (l !== feito.linhas) { feito.linhas = l; linhasDaTV(W, H, f); }
    if (v !== feito.lente) { feito.lente = v; lente(W, H, f, cheia); }
  }
  // linhas de varredura curvas e a grade de fósforo (vermelho, verde, azul), pintadas uma vez só
  function linhasDaTV(W, H, f) {
    const c = $("#linhas"); if (!f) { c.width = c.height = 1; return; }
    const d = Math.min(2, devicePixelRatio || 1), w = c.width = Math.round(W * d), h = c.height = Math.round(H * d);
    const x = c.getContext("2d"), img = x.createImageData(w, h), px = new Uint32Array(img.data.buffer), k = curva.ky / (H / 2), passo = 3 * d, onda = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) onda[i] = Math.pow(.5 + .5 * Math.cos(i / 1024 * 2 * Math.PI), 1.4) * (f === 1 ? 36 : 25);
    const cor = [0x000028, 0x002200, 0x300000], dobra = new Float32Array(w);
    for (let i = 0; i < w; i++) { const n = i / w * 2 - 1; dobra[i] = 1 + k * n * n; }
    for (let j = 0, p = 0; j < h; j++) {
      const y = j - h / 2;
      for (let i = 0; i < w; i++, p++) {
        const v = (y * dobra[i] + h) / passo;
        px[p] = ((onda[(v - Math.floor(v)) * 1024 | 0] + 4) << 24) | cor[(i / d | 0) % 3];
      }
    }
    x.putImageData(img, 0, 0);
    // por cima, no mesmo desenho: o escurecido do vidro e a moldura (uma camada só para o navegador juntar)
    x.scale(d, d);
    const elipse = (cy, rx, ry, cores) => {
      x.save(); x.translate(W / 2, H * cy); x.scale(W * rx, H * ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); cores.forEach(([p, c]) => g.addColorStop(p, c));
      x.fillStyle = g; x.fillRect(-2, -2, 4, 4); x.restore();
    };
    elipse(.45, .6, .55, [[0, "#ffffff1f"], [1, "#ffffff00"]]);
    elipse(.48, .78, .8, [[0, "#00000000"], [.55, "#00000000"], [.82, "#00000026"], [1, "#00000054"]]);
    const b = new Path2D(borda), fora = new Path2D(`M-2-2H${W + 2}V${H + 2}H-2z${borda}`), g = x.createLinearGradient(0, 0, 0, H);
    x.save(); x.clip(b); x.strokeStyle = "#0000000f"; for (let l = 4; l <= 34; l += 3) { x.lineWidth = l; x.stroke(b); } x.restore();
    x.fillStyle = "#08090b"; x.fill(fora, "evenodd");
    [[0, "#3a4048"], [.5, "#14171a"], [1, "#4b535c"]].forEach(([p, c]) => g.addColorStop(p, c)); x.strokeStyle = g; x.lineWidth = 1.6; x.stroke(b);
  }
  // A lente: cada ponto da tela lê a imagem um pouco mais para fora, na mesma conta da moldura.
  // No modo forte o vermelho entorta menos que o verde e o azul, e é daí que saem as franjas perto das bordas.
  function lente(W, H, f, cheia) {
    const l = $("#lente"); if (!cheia) { l.replaceChildren(); return; }
    const w = Math.ceil(W / 3), h = Math.ceil(H / 3), c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = w; c.height = h;
    const img = x.createImageData(w, h), { kx, ky } = curva, escala = 2 * Math.max(kx, ky) + 4;
    // o filtro não suaviza sozinho (o texto fica com degraus de 1 px); a segunda leitura, meio pixel ao lado, resolve
    const mapa = (desvio) => { const b = 127.5 + 255 * desvio / escala;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
      const nx = (i + .5) / w * 2 - 1, ny = (j + .5) / h * 2 - 1;
      img.data[k] = b + 255 * kx * nx * ny * ny / escala; img.data[k + 1] = b + 255 * ky * ny * nx * nx / escala; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0); return c.toDataURL(); };
    const area = `x="0" y="0" width="${Math.ceil(W)}" height="${Math.ceil(H)}"`;
    const passe = (s, m, nome) => `<feDisplacementMap in="SourceGraphic" in2="${m}" scale="${s.toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="${nome}"/>`;
    l.innerHTML = `<svg width="0" height="0"><filter id="vidro-curvo" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB" ${area}>
      <feImage ${area} preserveAspectRatio="none" result="m" href="${mapa(-.25)}"/><feImage ${area} preserveAspectRatio="none" result="n" href="${mapa(.25)}"/>
      ${passe(escala, "m", "a")}${vidro === 2 ? `${passe(escala, "n", "b")}<feComposite in="a" in2="b" operator="arithmetic" k2=".5" k3=".5" result="ab"/>` : ""}${f === 1 && vidro === 2
        ? `${passe(escala * .91, "m", "v")}<feColorMatrix in="v" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/><feColorMatrix in="ab" values="0 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0" result="gb"/><feBlend in="r" in2="gb" mode="screen"/>`
        : ""}</filter>
      <filter id="vidro-leve" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB" ${area}><feImage ${area} preserveAspectRatio="none" result="m" href="${mapa(0)}"/>${passe(escala, "m", "a")}</filter></svg>`;
  }

  /* ---------- mouse ---------- */
  // O cursor é o do sistema, com outra imagem: nunca atrasa. Em troca, com a lente ligada o que se vê num ponto
  // está, na página, alguns pixels para o lado (mais perto dos cantos). Aqui o clique é levado para o que se vê.
  const INTERATIVO = "button, a, label, input, .solto, .titulo, .app, .volume";
  function pos(e) {
    const x = e.clientX, y = e.clientY;
    if (!e.isTrusted || !corpo.classList.contains("com-lente")) return [x, y];
    const nx = x / innerWidth * 2 - 1, ny = y / innerHeight * 2 - 1;
    return [x + curva.kx * nx * ny * ny, y + curva.ky * ny * nx * nx];
  }
  const visto = (e) => { const [x, y] = pos(e); return document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, x)), Math.min(innerHeight - 1, Math.max(0, y))) || corpo; };
  const dono = (el) => el?.closest?.(INTERATIVO) || null;
  let levado = null;
  addEventListener("pointerdown", (e) => {
    if (!e.isTrusted) return;
    levado = null; if (!corpo.classList.contains("com-lente")) return;
    const v = visto(e); if (dono(v) === dono(e.target)) return;
    levado = v; e.stopImmediatePropagation(); e.preventDefault();
    const [x, y] = pos(e);
    v.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: x, clientY: y, button: e.button, buttons: e.buttons, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, shiftKey: e.shiftKey }));
  }, true);
  addEventListener("mousedown", (e) => { if (levado) { e.preventDefault(); e.stopImmediatePropagation(); dono(levado)?.focus?.({ preventScroll: true }); } }, true);
  ["click", "dblclick"].forEach((tipo) => addEventListener(tipo, (e) => {
    if (!e.isTrusted || !levado) return;
    const v = levado; e.stopImmediatePropagation(); e.preventDefault();
    if (dono(visto(e)) === dono(v)) v.dispatchEvent(new MouseEvent(tipo, { bubbles: true, cancelable: true, shiftKey: e.shiftKey, detail: e.detail }));
  }, true));

  let esperando = 0, tBola = null, quadros = [], bola = 0, debaixo = null, marcado = null, rato = null;
  function tipoCursor(alvo) {
    if (alvo?.closest?.("button:not(:disabled), a, label, input, .solto, .volume")) return "mao";
    return alvo?.closest?.(".folha :is(p, h2, h3, li, dt, dd, td, th)") ? "texto" : "seta";
  }
  // quem dá o cursor é o CSS. Aqui só entra a bola de espera e a correção da lente, perto dos cantos,
  // onde o que se vê num ponto não é o que o navegador acha que está ali
  function trocarCursor(alvo = marcado) {
    const girar = esperando > 0 || corpo.dataset.estado === "partindo", tipo = tipoCursor(debaixo) === tipoCursor(alvo) ? "" : tipoCursor(debaixo);
    if (marcado && marcado !== alvo) { marcado.removeAttribute("data-cur"); marcado.style.removeProperty("cursor"); }
    marcado = alvo; if (!alvo) return;
    if (!tipo) alvo.removeAttribute("data-cur"); else if (alvo.dataset.cur !== tipo) alvo.dataset.cur = tipo;
    if (girar && quadros.length) {
      alvo.style.setProperty("cursor", quadros[bola], "important");
      tBola ??= setInterval(() => { bola = (bola + 1) % quadros.length; procurar(); }, 70);
    } else if (tBola) { clearInterval(tBola); tBola = null; alvo.style.removeProperty("cursor"); }
  }
  // com o mouse parado, a página pode mudar embaixo dele: olha de novo o que está ali
  function procurar() {
    if (!rato) return;
    debaixo = visto(rato); trocarCursor(document.elementFromPoint(rato.clientX, rato.clientY));
  }
  const SOBRE = [".app", ".luzes", ".lado button", ".lista button"]; let sobre = [];
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    rato = { clientX: e.clientX, clientY: e.clientY, isTrusted: true }; if (e.buttons) return;
    const v = visto(e); if (v === debaixo && e.target === marcado) return;
    const mudou = v !== debaixo; debaixo = v; trocarCursor(e.target.style ? e.target : null);
    if (!mudou) return;
    const novos = SOBRE.map((q) => v.closest(q)).filter(Boolean);
    sobre.forEach((x) => { if (!novos.includes(x)) x.classList.remove("sobre"); });
    novos.forEach((x) => { if (!sobre.includes(x)) x.classList.add("sobre"); }); sobre = novos;
  }, { capture: true, passive: true });
  { // a bola vira 12 imagens, porque o cursor do sistema não aceita animação
    const img = new Image();
    img.onload = () => {
      const pinta = (lado, g) => { const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = lado; x.drawImage(img, 0, g * 64, 64, 64, 0, 0, lado, lado); return c.toDataURL(); };
      quadros = [...Array(12)].map((_, i) => `image-set(url(${pinta(22, i)}) 1x, url(${pinta(44, i)}) 2x) 11 11, wait`); trocarCursor();
    };
    const dentro = BOLA.replace(/^<svg[^>]*>|<\/svg>$/g, "");
    img.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="768" viewBox="0 0 32 384">${[...Array(12)].map((_, i) => `<g transform="translate(0 ${i * 32})">${dentro.replace('class="pas"', `transform="rotate(${i * 30} 16 16)"`)}</g>`).join("")}</svg>`);
  }
  // bola girando enquanto alguma coisa carrega; aceita um tempo ou uma promessa
  async function carregando(oque) {
    esperando++; procurar();
    try { await (typeof oque === "number" ? espera(calmo.matches ? 0 : oque) : oque); }
    finally { esperando--; procurar(); }
  }

  // de vez em quando o sinal falha: um risco de luz desce e a imagem treme por um instante
  function falha() {
    if (corpo.dataset.estado === "pronto" && corpo.dataset.tv === "forte" && !document.hidden && !calmo.matches) {
      $(".faixa").animate([{ transform: "none", opacity: 1 }, { transform: "translateY(520%)", opacity: 1 }], 1500);
      if (Math.random() < .6 && !ocupadas.size) mesa.animate([{ transform: "none" }, { transform: "translateX(5px) skewX(.35deg)" }, { transform: "translateX(-4px)" }, { transform: "translateX(2px)" }, { transform: "none" }], { duration: 190, delay: 500, easing: "steps(1)" });
    }
    setTimeout(falha, 9000 + Math.random() * 9000);
  }
  setTimeout(falha, 8000); mudarVidro(vidro);
  { // chiado: o grão e os riscos são duas imagens prontas, e o CSS só troca a posição delas (não para nem quando a página está ocupada)
    const pintar = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d")); return `url(${c.toDataURL()})`; };
    $(".grao").style.backgroundImage = pintar(256, 256, (x) => {
      const img = x.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random(); img.data[i] = img.data[i + 1] = img.data[i + 2] = v > .5 ? 255 : 0; img.data[i + 3] = Math.abs(v - .5) * 42; }
      x.putImageData(img, 0, 0);
    });
    $(".chiado").style.backgroundImage = pintar(700, 420, (x) => {
      for (let i = 0; i < 46; i++) {
        const w = 6 + Math.random() ** 3 * 120, l = Math.random() * 700, t = Math.floor(Math.random() * 420), g = x.createLinearGradient(l, 0, l + w, 0), a = .08 + Math.random() * .3;
        g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(l, t, w, Math.random() < .2 ? 2 : 1);
      }
    });
  }
  function tv(v) { corpo.dataset.tv = v; guarda.por("tv", v); $$("[name=tv]").forEach((i) => { i.checked = i.value === v; }); curvarTudo(); }
  $$("[name=tv]").forEach((i) => { i.onchange = () => tv(i.value); });
  tv(guarda.ler("tv", "forte")); document.fonts?.ready.then(curvarTudo);
  let tMapa; addEventListener("resize", () => { clearTimeout(tMapa); tMapa = setTimeout(curvarTudo, 120); });

  /* ---------- fundo da mesa ---------- */
  function fundo(v) {
    if (!["aurora", "galaxia", "mar"].includes(v)) v = "aurora";
    guarda.por("fundo", v); $$("[name=fundo]").forEach((i) => { i.checked = i.value === v; });
    return carregando(Fundo.por(v, $("#fundo"), calmo.matches).then(() => { corpo.dataset.fundo = v; Fundo.medir(); }, () => { corpo.dataset.fundo = "aurora"; }));
  }
  $$("[name=fundo]").forEach((i) => { i.onchange = () => fundo(i.value); });
  corpo.dataset.fundo = "aurora"; fundo(guarda.ler("fundo", "aurora"));

  /* ---------- ligar e desligar ---------- */
  const lembra = (v) => { try { v ? sessionStorage.setItem("rafa-os-ligado", "1") : sessionStorage.removeItem("rafa-os-ligado"); } catch { /* segue */ } };
  const jaLigado = () => { try { return sessionStorage.getItem("rafa-os-ligado"); } catch { return null; } };
  const estado = (e) => { corpo.dataset.estado = e; mesa.inert = e !== "pronto"; procurar(); };
  async function ligar() {
    if (comSom) Som.tocar(volume);
    estado("partindo"); await espera(calmo.matches ? 700 : 3300);
    estado("pronto"); curvarTudo(); lembra(true); await espera(calmo.matches ? 0 : 650);
    if (!JANELAS.some((j) => !j.hidden)) abrir($("#j-sobre"), $('[data-app="sobre"] .ico'));
  }
  function limpar() { guardadas.forEach((m) => m.remove()); guardadas.clear(); JANELAS.forEach((j) => { j.dispatchEvent(new Event("parou")); j.hidden = true; j.classList.remove("grande"); }); focar(null); marcar(); lembra(false); }
  async function desligar() { estado("apagando"); await espera(calmo.matches ? 0 : 520); limpar(); estado("desligado"); $("#ligar").focus(); }
  async function reiniciar() { estado("apagando"); await espera(calmo.matches ? 0 : 700); limpar(); ligar(); }
  $("#ligar").onclick = async () => { await ligar(); await espera(900); medirVidro(); };
  if (jaLigado()) { estado("pronto"); abrir($("#j-sobre")); espera(1500).then(medirVidro); } else estado("desligado");
}
