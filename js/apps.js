/* o que acontece dentro das janelas: projetos, como eu penso, trajetória e lixeira */
const Apps = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // grupo de abas: clique ou setas do teclado
  function abas(botoes, aoTrocar) {
    const marca = (b) => { botoes.forEach((o) => { o.setAttribute("aria-selected", o === b); o.tabIndex = o === b ? 0 : -1; }); aoTrocar(b); };
    botoes.forEach((b, i) => {
      b.onclick = () => marca(b);
      b.onkeydown = (e) => {
        const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!passo) return;
        const o = botoes[(i + passo + botoes.length) % botoes.length]; e.preventDefault(); marca(o); o.focus();
      };
    });
    return marca;
  }
  const surge = (el, sis) => { if (!sis.calmo.matches) el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], sis.mola); };

  // cada estudo de caso é um arquivo em projetos/, baixado só quando alguém abre
  function projetos(sis) {
    const j = $("#j-projetos"), folha = $("#projeto"), botoes = $$("[role=tab]", j), prontos = new Map(); let atual = "";
    const marca = abas(botoes, async (b) => {
      const id = atual = b.dataset.projeto; folha.setAttribute("aria-labelledby", b.id);
      if (!prontos.has(id)) {
        try {
          await sis.carregando(fetch(`projetos/${id}.html`, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).then((t) => prontos.set(id, t)));
        } catch { if (atual === id) folha.innerHTML = "<p>Não consegui abrir este projeto. Confira a internet e clique nele de novo.</p>"; return; }
      }
      if (atual !== id) return;            // já clicaram em outro enquanto este baixava
      folha.innerHTML = prontos.get(id); folha.parentElement.scrollTop = 0; surge(folha, sis);
    });
    j.addEventListener("abriu", () => { if (!atual) marca(botoes[0]); });
    j.addEventListener("parou", () => $$("video", j).forEach((v) => v.pause()));
  }

  // calculadora de verdade, que faz as perguntas do lado de fora da conta
  function penso(sis) {
    const j = $("#j-penso"), conta = $("#calc-conta"), nota = $("#calc-nota"); let t = ["2", "+", "2"], fechada = false;
    const num = (s) => parseFloat(s.replace(",", ".")), txt = (n) => (Number.isFinite(n) ? String(+n.toPrecision(10)).replace(".", ",") : "erro");
    const mostra = (n) => { conta.textContent = t.join(" ") || "0"; nota.textContent = n; };
    function resolve() {
      const p = [...t]; if (p.length % 2 === 0) p.pop();
      for (const ops of ["×÷", "+−"]) for (let i = 1; i < p.length;) {
        if (!ops.includes(p[i])) { i += 2; continue; }
        const a = num(p[i - 1]), b = num(p[i + 1]);
        p.splice(i - 1, 3, txt(p[i] === "×" ? a * b : p[i] === "÷" ? a / b : p[i] === "+" ? a + b : a - b));
      }
      return p[0];
    }
    function tecla(k) {
      const fim = t.at(-1), emNumero = fim !== undefined && !/^[+−×÷]$/.test(fim);
      if (k === "C") { t = []; fechada = false; return mostra("qual é o problema?"); }
      if (k === "=") {
        if (!t.length || fechada) return;
        const r = resolve(); conta.textContent = `${t.join(" ")} = ${r}`; t = [r]; fechada = true;
        nota.textContent = r === "erro" ? "essa conta fazia sentido?" : `e depois do ${r}?`; return;
      }
      if (/[+−×÷]/.test(k)) {
        if (fim === undefined || fim === "erro") return;
        if (emNumero) t.push(k); else t[t.length - 1] = k;
        fechada = false; return mostra("por que essa conta?");
      }
      if (fechada) { t = []; fechada = false; return tecla(k); }
      if (!emNumero) t.push(k === "," ? "0," : k);
      else if (fim.length < 9 && !(k === "," && fim.includes(","))) t[t.length - 1] = fim === "0" && k !== "," ? k : fim + k;
      mostra(`de onde vem o ${t.at(-1)}?`);
    }
    $$(".calc button", j).forEach((b) => { b.onclick = () => tecla(b.textContent); });
    j.addEventListener("keydown", (e) => {
      const k = { "*": "×", x: "×", "/": "÷", "-": "−", ".": ",", Backspace: "C", Delete: "C" }[e.key] || e.key;
      if (e.ctrlKey || e.metaKey || e.altKey || !/^[\d+−×÷,=C]$/.test(k)) return;
      e.preventDefault(); tecla(k);
    });
    mostra("de onde vem o 2?");
    const paineis = $$("[role=tabpanel]", j);
    abas($$("[role=tab]", j), (b) => paineis.forEach((p) => { p.hidden = p.id !== b.getAttribute("aria-controls"); if (!p.hidden) surge(p, sis); }))($("[role=tab]", j));
  }

  // tocador: cada fase é uma faixa e ele passa sozinho para a próxima
  function trajetoria(sis) {
    const j = $("#j-trajetoria"), telas = $$(".faixa-tela", j), lista = $$(".faixas button", j), tocar = $("#t-tocar"), fio = $("#t-fio"), TEMPO = 9000;
    let n = 0, anda = null;
    const rotulo = () => { const on = anda?.playState === "running"; tocar.classList.toggle("tocando", on); tocar.setAttribute("aria-label", on ? "Pausar" : "Tocar a trajetória"); };
    function faixa(i, toca) {
      n = (i + telas.length) % telas.length; anda?.cancel(); anda = null;
      telas.forEach((t, k) => { t.hidden = k !== n; }); lista.forEach((b, k) => { if (k === n) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
      surge(telas[n], sis); if (toca) corre(); rotulo();
    }
    function corre() {
      anda = fio.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: TEMPO });
      anda.onfinish = () => { anda = null; if (n < telas.length - 1) faixa(n + 1, true); else rotulo(); };
    }
    tocar.onclick = () => { if (!anda) { if (n === telas.length - 1) return faixa(0, true); corre(); } else if (anda.playState === "running") anda.pause(); else anda.play(); rotulo(); };
    const tocando = () => anda?.playState === "running";
    $("#t-volta").onclick = () => faixa(n - 1, tocando()); $("#t-vai").onclick = () => faixa(n + 1, tocando());
    lista.forEach((b, i) => { b.onclick = () => faixa(i, tocando()); });
    j.addEventListener("parou", () => { if (tocando()) { anda.pause(); rotulo(); } });
    faixa(0, false);
  }

  // esvaziar de verdade: os arquivos somem, o cesto do Dock fica vazio, e dá para desfazer
  function lixeira(sis) {
    const j = $("#j-lixeira"), arquivos = $$(".arquivo", j), porque = $("#porque"), botao = $("#esvaziar"), dica = porque.textContent; let ocupada = false;
    const solta = () => arquivos.forEach((o) => o.setAttribute("aria-pressed", "false"));
    arquivos.forEach((b) => { b.onclick = () => { solta(); b.setAttribute("aria-pressed", "true"); porque.textContent = b.dataset.porque; }; });
    function estado(vazia) {
      arquivos.forEach((b) => { b.hidden = vazia; }); solta();
      porque.textContent = vazia ? "Lixeira vazia." : dica; botao.textContent = vazia ? "desfazer" : "esvaziar";
      $$("[data-app=lixeira] .ico img").forEach((i) => { i.src = `img/icones/lixeira${vazia ? "-vazia" : ""}${i.matches(".espelho") ? "-r" : ""}.webp`; });
    }
    botao.onclick = async () => {
      if (ocupada) return; const vazia = arquivos[0].hidden; ocupada = true;
      if (!vazia && !sis.calmo.matches) await Promise.all(arquivos.map((b, i) => b.animate([{ opacity: 1, transform: "none" }, { opacity: 1, transform: "scale(1.08)", offset: .25 }, { opacity: 0, transform: "translateY(26px) scale(.2) rotate(14deg)" }], { duration: 340, delay: i * 70, easing: "ease-in", fill: "both" }).finished.then((x) => () => x.cancel()))).then((l) => { estado(true); l.forEach((f) => f()); });
      else { estado(!vazia); if (vazia) arquivos.forEach((b) => surge(b, sis)); }
      ocupada = false;
    };
    new Image().src = "img/icones/lixeira-vazia.webp";
  }
  return { montar(sis) { projetos(sis); penso(sis); trajetoria(sis); lixeira(sis); } };
})();
