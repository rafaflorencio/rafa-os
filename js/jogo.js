/* rafa-os: quebra-cabeça de deslizar. Começa montado; o primeiro clique embaralha */
{
  const el = document.querySelector("#jogo"), quadro = el.querySelector(".quadro"), aviso = el.querySelector(".aviso");
  const calmo = matchMedia("(prefers-reduced-motion: reduce)"), N = 4, VAGO = N * N - 1;
  let casa = [...Array(N * N).keys()];      // casa[lugar] = peça que está ali; a última peça é o espaço vazio
  let fase = "inteiro";                     // inteiro, embaralhando, jogando
  quadro.insertAdjacentHTML("beforeend", casa.map((p) => `<i class="peca${p === VAGO ? " vaga" : ""}" style="--c:${p % N};--l:${p / N | 0}"></i>`).join(""));
  const pecas = [...quadro.querySelectorAll(".peca")];

  const por = () => casa.forEach((p, i) => { pecas[p].style.transform = `translate(${i % N * 100}%, ${(i / N | 0) * 100}%)`; });
  const vizinhas = (v) => [v % N ? v - 1 : -1, v % N < N - 1 ? v + 1 : -1, v - N, v + N].filter((i) => i >= 0 && i < N * N);
  // empurra tudo o que está entre o lugar clicado e o espaço vazio, se os dois estiverem na mesma linha ou coluna
  function empurrar(i) {
    const v = casa.indexOf(VAGO); if (i === v) return false;
    const passo = (i / N | 0) === (v / N | 0) ? Math.sign(i - v) : i % N === v % N ? Math.sign(i - v) * N : 0;
    if (!passo) return false;
    for (let k = v; k !== i; k += passo) casa[k] = casa[k + passo];
    casa[i] = VAGO; por(); return true;
  }
  // só com jogadas válidas: sorteando as posições, metade dos embaralhamentos não teria solução
  async function embaralhar() {
    fase = "embaralhando"; el.classList.remove("montado"); el.classList.add("rapido");
    let antes = -1;
    for (let k = 0; k < 70; k++) {
      const v = casa.indexOf(VAGO), l = vizinhas(v).filter((i) => i !== antes);
      antes = v; empurrar(l[Math.random() * l.length | 0]);
      if (!calmo.matches && k % 2) await new Promise((r) => setTimeout(r, 62));
    }
    el.classList.remove("rapido"); fase = "jogando"; aviso.textContent = "embaralhado";
  }
  function jogar(i) {
    if (fase === "embaralhando") return;
    if (fase === "inteiro") { embaralhar(); return; }
    if (!empurrar(i) || casa.some((p, k) => p !== k)) return;
    fase = "inteiro"; el.classList.add("montado"); aviso.textContent = "tigre montado";
  }
  quadro.addEventListener("click", (e) => { const p = pecas.indexOf(e.target.closest(".peca")); if (p >= 0) jogar(casa.indexOf(p)); });
  quadro.addEventListener("keydown", (e) => {
    const v = casa.indexOf(VAGO), i = { ArrowUp: v + N, ArrowDown: v - N, ArrowLeft: v % N < N - 1 ? v + 1 : -1, ArrowRight: v % N ? v - 1 : -1 }[e.key];
    if (e.key === "Enter" || e.key === " ") { if (fase === "inteiro") embaralhar(); } else if (i === undefined) return; else if (fase === "jogando" && i >= 0 && i < N * N) jogar(i);
    e.preventDefault(); e.stopPropagation();
  });
  por();
}
