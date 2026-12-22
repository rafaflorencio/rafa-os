/* rafa-os: ligar, área de trabalho, janelas, menus e Dock */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const corpo = document.body, mesa = $("#mesa"), dock = $("#dock");
  const calmo = matchMedia("(prefers-reduced-motion: reduce)"), pequeno = matchMedia("(max-width: 640px)");
  const guarda = {
    ler(k, padrao) { try { return localStorage.getItem("rafa-os-" + k) ?? padrao; } catch { return padrao; } },
    por(k, v) { try { localStorage.setItem("rafa-os-" + k, v); } catch { /* sem armazenamento */ } }
  };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- apps ---------- */
  const APPS = {
    projetos: { nome: "projetos" }, sobre: { nome: "sobre mim", janela: "j-sobre" },
    penso: { nome: "como eu penso" }, trajetoria: { nome: "trajetória" }, contato: { nome: "contato" },
    ajustes: { nome: "ajustes", janela: "j-ajustes" }, lixeira: { nome: "lixeira" }
  };
  const botaoApp = (id) => `<button type="button" class="app" data-app="${id}" aria-label="${APPS[id].nome}"><span class="ico">${ICONES[id]}</span><span class="rot">${APPS[id].nome}</span></button>`;
  $("#atalhos").innerHTML = ["projetos", "sobre"].map(botaoApp).join("");
  dock.innerHTML = ["penso", "trajetoria", "contato", "ajustes"].map(botaoApp).join("") + `<span class="risco"></span>` + botaoApp("lixeira");
  const polaroid = () => { const p = $(".polaroid"); if (p) p.innerHTML = $("#boneco svg").outerHTML; };
  polaroid();
  $$("[data-mini]").forEach((e) => { e.innerHTML = MINI[e.dataset.mini]; });
  $(".partida .uva").innerHTML = UVA("#6f747a", "partida");

  const FERRAMENTAS = [["PBI", "Power BI", "#e0a80d"], ["fx", "DAX", "#3f7d5a"], ["M", "Power Query", "#2f7d4f"], ["XL", "Excel", "#1b7a45"], ["SAP", "SAP", "#1b78c2"], ["DB", "Databricks", "#e2442f"], ["Py", "Python", "#3873a8"], ["PA", "Power Automate", "#2667d6"], ["VS", "VS Code", "#2180c4"], ["GH", "GitHub", "#3a3f46"], ["Cl", "Claude", "#c96a48"], ["Ob", "Obsidian", "#6f49c9"]];
  $("#ferramentas").innerHTML = FERRAMENTAS.map(([s, n, c]) => `<li><span class="selo" style="--c:${c}">${s}</span>${n}</li>`).join("");

  /* ---------- janelas ---------- */
  let topo = 10, ativa = null;
  const guardadas = new Map();             // janela -> miniatura no Dock
  const ocupadas = new Set();
  const JANELAS = $$(".janela");           // só as originais: as miniaturas no Dock são cópias
  JANELAS.forEach((j) => {
    const nome = j.dataset.nome;
    j.insertAdjacentHTML("afterbegin", `<header class="titulo"><span class="luzes"><button type="button" class="fecha" aria-label="Fechar ${nome}"></button><button type="button" class="guarda" aria-label="Minimizar ${nome}"></button><button type="button" class="cresce" aria-label="Aumentar ${nome}"></button></span><b>${nome}</b></header>`);
    $(".fecha", j).onclick = () => fechar(j);
    $(".guarda", j).onclick = (e) => minimizar(j, e.shiftKey);
    $(".cresce", j).onclick = () => { j.classList.toggle("grande"); };
    j.addEventListener("pointerdown", () => focar(j));
    arrastar(j, $(".titulo", j));
  });
  function focar(j) {
    if (ativa !== j) {
      ativa?.classList.remove("ativa");
      ativa = j; j?.classList.add("ativa");
      $("#nome-app").textContent = j ? j.dataset.nome : "mesa";
    }
    if (j) j.style.zIndex = ++topo;
  }
  function proxima() {
    const abertas = JANELAS.filter((j) => !j.hidden && !guardadas.has(j)).sort((a, b) => b.style.zIndex - a.style.zIndex);
    focar(abertas[0] || null);
  }
  function abrir(j, origem) {
    if (ocupadas.has(j)) return;
    if (guardadas.has(j)) return restaurar(j);
    if (j.hidden) {
      j.hidden = false;
      const m = mesa.getBoundingClientRect(), w = Math.min(+j.dataset.w, m.width - 24), h = Math.min(+j.dataset.h, m.height - 130);
      const desvio = JANELAS.filter((o) => o !== j && !o.hidden).length * 26;
      j.style.width = w + "px"; j.style.height = h + "px";
      j.style.left = Math.max(12, (m.width - w) * .42 + desvio) + "px";
      j.style.top = Math.max(34, (m.height - h) * .36 + desvio) + "px";
      if (origem && !calmo.matches) {
        const a = origem.getBoundingClientRect(), b = j.getBoundingClientRect();
        j.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(.06)`, opacity: .2 }, { transform: "none", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.2,.8,.3,1)" });
      }
    }
    focar(j);
    if (origem) $(".fecha", j).focus({ preventScroll: true });
  }
  async function fechar(j) {
    if (ocupadas.has(j)) return;
    if (!calmo.matches) { ocupadas.add(j); await j.animate([{ opacity: 1 }, { opacity: 0 }], 130).finished; ocupadas.delete(j); }
    j.hidden = true; j.classList.remove("grande"); proxima();
  }
  async function minimizar(j, devagar) {
    if (ocupadas.has(j) || guardadas.has(j)) return;
    ocupadas.add(j);
    const caixa = j.getBoundingClientRect(), mini = document.createElement("button");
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
      await Genio.correr(j, caixa, $(".ico", mini).getBoundingClientRect(), false, devagar ? 4000 : 620);
      mini.classList.remove("chegando");
    }
    j.hidden = true; ocupadas.delete(j); proxima(); mini.focus({ preventScroll: true });
  }
  async function restaurar(j) {
    if (ocupadas.has(j)) return;
    ocupadas.add(j);
    const mini = guardadas.get(j), alvo = $(".ico", mini).getBoundingClientRect();
    j.hidden = false; focar(j);
    if (!calmo.matches) { mini.classList.add("chegando"); await Genio.correr(j, j.getBoundingClientRect(), alvo, true, 560); }
    mini.remove(); guardadas.delete(j); ocupadas.delete(j); solta();
    $(".guarda", j).focus({ preventScroll: true });
  }
  function arrastar(j, alca) {
    alca.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button") || pequeno.matches || j.classList.contains("grande")) return;
      const x0 = e.clientX - j.offsetLeft, y0 = e.clientY - j.offsetTop;
      // durante o arraste só o transform muda: o navegador move a imagem pronta em vez de redesenhar a janela
      const x1 = j.offsetLeft, y1 = j.offsetTop, minX = 80 - j.offsetWidth, maxX = mesa.clientWidth - 80, maxY = mesa.clientHeight - 110;
      let x = x1, y = y1;
      alca.setPointerCapture(e.pointerId);
      const move = (ev) => {
        x = Math.min(maxX, Math.max(minX, ev.clientX - x0)); y = Math.min(maxY, Math.max(26, ev.clientY - y0));
        j.style.transform = `translate3d(${x - x1}px,${y - y1}px,0)`;
      };
      const fim = () => {
        alca.removeEventListener("pointermove", move);
        j.classList.remove("movendo"); corpo.classList.remove("mexendo"); j.style.transform = ""; j.style.left = x + "px"; j.style.top = y + "px";
      };
      j.classList.add("movendo"); corpo.classList.add("mexendo");
      alca.addEventListener("pointermove", move);
      alca.addEventListener("pointerup", fim, { once: true }); alca.addEventListener("pointercancel", fim, { once: true });
    });
    alca.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) minimizar(j, e.shiftKey); });
  }

  /* ---------- abrir apps ---------- */
  corpo.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-app]"); if (!b) return;
    const id = b.dataset.app, app = APPS[id];
    if (b.closest(".dock") && !calmo.matches) $(".ico", b).animate([{ translate: "0 0" }, { translate: "0 -22px", easing: "ease-in" }, { translate: "0 0" }], { duration: 420, easing: "ease-out" });
    if (app.janela) return abrir($("#" + app.janela), $(".ico", b));
    $("#aviso-titulo").textContent = app.nome;
    $("#aviso-icone").innerHTML = ICONES[id];
    abrir($("#j-aviso"), $(".ico", b));
  });
  $("#aviso-ok").onclick = () => fechar($("#j-aviso"));

  const abas = $$('#j-sobre [role="tab"]');
  const aba = (t) => {
    abas.forEach((o) => { const s = o === t; o.setAttribute("aria-selected", s); o.tabIndex = s ? 0 : -1; $("#" + o.getAttribute("aria-controls")).hidden = !s; });
    $("#rodape-sobre").textContent = t.id === "t-historia" ? "1 boneco, clicável" : `${FERRAMENTAS.length} itens, espaço para mais`;
    $(".folha", $("#j-sobre")).scrollTop = 0;
  };
  abas.forEach((t, i) => { t.onclick = () => aba(t); t.onkeydown = (e) => { if (/Arrow/.test(e.key)) { const o = abas[(i + 1) % abas.length]; aba(o); o.focus(); e.preventDefault(); } }; });
  aba(abas[0]);

  /* ---------- lupa do Dock ---------- */
  function solta() { $$(".app", dock).forEach((a) => a.style.removeProperty("--z")); }
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    dock.addEventListener("pointermove", (e) => {
      if (calmo.matches || ocupadas.size) return;
      $$(".app", dock).forEach((a) => {
        const r = a.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2);
        a.style.setProperty("--z", d < 130 ? (1 + .55 * (Math.cos(Math.PI * d / 130) + 1) / 2).toFixed(3) : 1);
      });
    });
    dock.addEventListener("pointerleave", solta);
  }

  /* ---------- barra de menu ---------- */
  const MENUS = [
    { rot: UVA("gel", "menu"), aria: "Menu da uva", itens: [["Sobre mim", () => abrir($("#j-sobre"))], ["Ajustes…", () => abrir($("#j-ajustes"))], null, ["Reiniciar…", () => reiniciar()], ["Desligar…", () => desligar()]] },
    { rot: `<b id="nome-app">mesa</b>`, itens: [["Minimizar", () => ativa && minimizar(ativa), () => ativa], ["Fechar janela", () => ativa && fechar(ativa), () => ativa]] },
    { rot: "Visualizar", itens: [["TV forte", () => tv("forte"), 0, () => corpo.dataset.tv === "forte"], ["TV leve", () => tv("leve"), 0, () => corpo.dataset.tv === "leve"], ["TV desligada", () => tv("nada"), 0, () => corpo.dataset.tv === "nada"]] }
  ];
  const barra = $("#barra");
  barra.innerHTML = MENUS.map((m, i) => `<div class="menu"><button type="button" aria-haspopup="menu" aria-expanded="false" data-m="${i}" ${m.aria ? `aria-label="${m.aria}"` : ""}>${m.rot}</button><div class="lista" role="menu" hidden></div></div>`).join("") +
    `<span class="vao"></span><button type="button" id="som" class="som"></button><time id="hora"></time>`;
  let menuAberto = null;
  function fecharMenu() { if (!menuAberto) return; menuAberto.setAttribute("aria-expanded", "false"); menuAberto.nextElementSibling.hidden = true; menuAberto = null; }
  function abrirMenu(b) {
    fecharMenu(); menuAberto = b; b.setAttribute("aria-expanded", "true");
    const l = b.nextElementSibling; l.hidden = false; l.replaceChildren();
    MENUS[b.dataset.m].itens.forEach((it) => {
      if (!it) return l.append(document.createElement("hr"));
      const o = document.createElement("button"); o.type = "button"; o.setAttribute("role", "menuitem");
      o.textContent = (it[3]?.() ? "✓ " : "") + it[0]; o.disabled = it[2] ? !it[2]() : false;
      o.onclick = () => { fecharMenu(); it[1](); }; l.append(o);
    });
  }
  $$("[data-m]", barra).forEach((b) => {
    b.addEventListener("click", () => (menuAberto === b ? fecharMenu() : abrirMenu(b)));
    b.addEventListener("pointerenter", (e) => { if (menuAberto && menuAberto !== b && e.pointerType === "mouse") abrirMenu(b); });
  });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".menu")) fecharMenu(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuAberto) { const b = menuAberto; fecharMenu(); b.focus(); }
    if (menuAberto && /^Arrow(Up|Down)$/.test(e.key)) {
      e.preventDefault(); const o = $$("[role=menuitem]:not(:disabled)", menuAberto.nextElementSibling), k = o.indexOf(document.activeElement);
      o[(k + (e.key === "ArrowDown" ? 1 : -1) + o.length) % o.length]?.focus();
    }
  });
  const hora = () => { $("#hora").textContent = new Date().toLocaleString("pt-BR", { weekday: "short", hour: "2-digit", minute: "2-digit" }).replace(".", "").replace(",", ""); };
  hora(); setInterval(hora, 10000);

  /* ---------- som ---------- */
  let comSom = guarda.ler("som", "1") === "1";
  function som(v) {
    comSom = v; guarda.por("som", v ? "1" : "0");
    $("#som").innerHTML = `<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 5.500h3.500L9 1.500v13L4.500 10.500H1z" fill="currentColor"/>${v ? '<path d="M12 5q2 3 0 6M14.500 3q3.500 5 0 10" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round"/>' : '<path d="M12.500 5.500l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/>'}</svg>`;
    $("#som").setAttribute("aria-label", v ? "Som ligado. Desligar" : "Som desligado. Ligar");
    $("#mudo").textContent = v ? "com som" : "sem som"; $("#mudo").setAttribute("aria-label", v ? "Vai ligar com som. Trocar para mudo" : "Vai ligar sem som. Trocar para com som");
    $("#c-som").checked = v;
  }
  $("#som").onclick = $("#mudo").onclick = () => som(!comSom);
  $("#c-som").onchange = (e) => som(e.target.checked);
  $("#b-ouvir").onclick = () => Som.tocar();
  som(comSom);

  /* ---------- TV de tubo ---------- */
  // o filtro que entorta e separa as cores só funciona nos navegadores baseados no Chromium
  const temLente = ("chrome" in window || !!navigator.userAgentData) && !/iPhone|iPad|iPod/.test(navigator.userAgent);
  corpo.classList.toggle("tem-lente", temLente);
  // o filtro é pesado, então cobre só uma faixa em cada lateral, onde a separação aparece
  const canal = (n, matriz) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${n}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix values="${matriz}" result="c${n}"/>`;
  function mapaDaLente() {
    if (!temLente) return;
    const r = $("#tubo").getBoundingClientRect(), larg = Math.round(r.width * .13), alt = Math.round(r.height);
    const w = Math.ceil(larg / 2), h = Math.ceil(alt / 4), forca = Math.min(1, Math.max(.4, r.width / 1100));
    const n = [6, 14, 22].map((x) => +(x * forca).toFixed(1));
    $("#lente").innerHTML = ["e", "d"].map((lado) => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"), img = x.createImageData(w, h);
      for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
        const u = (lado === "d" ? i + .5 : w - i - .5) / w, ny = (j + .5) / h * 2 - 1, f = u * u * (.5 + .5 * ny * ny);
        img.data[k] = 127.5 + (lado === "d" ? -1 : 1) * f * 127; img.data[k + 1] = 127.5 - ny * f * 90; img.data[k + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      const area = `x="0" y="0" width="${larg}" height="${alt}"`;
      return `<svg width="0" height="0"><filter id="lente-${lado}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB" ${area}>
        <feImage ${area} preserveAspectRatio="none" result="m" href="${c.toDataURL()}"/>
        ${canal(n[0], "1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0")}${canal(n[1], "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0")}${canal(n[2], "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0")}
        <feBlend in="c${n[0]}" in2="c${n[1]}" mode="screen" result="rg"/><feBlend in="rg" in2="c${n[2]}" mode="screen"/></filter></svg><i class="lado-${lado}" style="width:${larg}px"></i>`;
    }).join("");
  }
  // risco de luz que desce de vez em quando (parado, não custa nada)
  setInterval(() => {
    if (corpo.dataset.estado === "pronto" && corpo.dataset.tv === "forte" && !document.hidden && !calmo.matches && !ocupadas.size)
      $(".faixa").animate([{ transform: "none", opacity: 1 }, { transform: "translateY(520%)", opacity: 1 }], 1700);
  }, 15000);
  function tv(v) { corpo.dataset.tv = v; guarda.por("tv", v); $$("[name=tv]").forEach((i) => { i.checked = i.value === v; }); }
  $$("[name=tv]").forEach((i) => { i.onchange = () => tv(i.value); });
  tv(guarda.ler("tv", "forte")); mapaDaLente();
  let tMapa; addEventListener("resize", () => { clearTimeout(tMapa); tMapa = setTimeout(mapaDaLente, 150); });

  /* ---------- ligar e desligar ---------- */
  const lembra = (v) => { try { v ? sessionStorage.setItem("rafa-os-ligado", "1") : sessionStorage.removeItem("rafa-os-ligado"); } catch { /* segue */ } };
  const jaLigado = () => { try { return sessionStorage.getItem("rafa-os-ligado"); } catch { return null; } };
  const estado = (e) => { corpo.dataset.estado = e; mesa.inert = e !== "pronto"; };
  async function ligar() {
    if (comSom) Som.tocar();
    estado("partindo"); await espera(calmo.matches ? 700 : 3300);
    estado("pronto"); lembra(true); await espera(calmo.matches ? 0 : 650);
    if (!JANELAS.some((j) => !j.hidden)) abrir($("#j-sobre"), $('[data-app="sobre"] .ico'));
  }
  function limpar() { guardadas.forEach((m) => m.remove()); guardadas.clear(); JANELAS.forEach((j) => { j.hidden = true; j.classList.remove("grande"); }); focar(null); lembra(false); }
  async function desligar() { estado("apagando"); await espera(calmo.matches ? 0 : 520); limpar(); estado("desligado"); $("#ligar").focus(); }
  async function reiniciar() { estado("apagando"); await espera(calmo.matches ? 0 : 700); limpar(); ligar(); }
  $("#ligar").onclick = ligar;
  if (jaLigado()) { estado("pronto"); abrir($("#j-sobre")); } else estado("desligado");
}
