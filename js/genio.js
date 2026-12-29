/* efeito gênio: a janela escorre por um funil até o Dock. Toma um impulso ao sair e assenta com um quique leve ao voltar */
const Genio = (() => {
  const suave = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const mistura = (a, b, k) => a + (b - a) * k;

  // onde fica cada ponto. p: 0 = janela aberta, 1 = guardada no Dock, um pouco abaixo de 0 = esticada para trás
  function funil(cx, alvo, p, colunas, linhas) {
    const curva = p < 0 ? p * .9 : suave(p / .5), desce = p < 0 ? p * .22 : Math.pow(Math.max(0, (p - .16) / .84), 1.9);
    const fundo = alvo.top + alvo.height * .5, vao = fundo - cx.top;
    return (c, l) => {
      const y = Math.min(fundo, cx.top + l / linhas * cx.height + desce * vao);   // o que já entrou no Dock fica com altura zero
      const k = curva * suave((y - cx.top) / vao), u = c / colunas;
      return [mistura(cx.left, alvo.left, k) + u * mistura(cx.width, alvo.width, k), y];
    };
  }
  // ida: recua um pouco, pega embalo e entra no Dock freando
  const ida = (t) => { const e = t * t * t * (t * (6 * t - 15) + 10); return e * .8 + t * t * (3 - 2 * t) * .2 - (t < .34 ? .045 * Math.sin(Math.PI * t / .34) ** 2 : 0); };
  // volta: mola que passa só 2,5% do ponto e assenta, a mesma medida de quando uma janela abre
  const volta = (t) => { const z = .76, w = 10.8, d = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * t); return t >= 1 ? 0 : e * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };

  function correr(janela, caixa, alvo, voltando, ms) {
    const base = document.getElementById("mesa").getBoundingClientRect();
    const rel = (r) => ({ left: r.left - base.left, top: r.top - base.top, width: r.width, height: r.height });
    const cx = rel(caixa), al = rel(alvo);
    const malha = Malha.criar(janela, cx.width, cx.height, 1, Math.min(24, Math.ceil(cx.height / 9)), document.getElementById("genio"));
    const quadro = (p) => malha.pintar(funil(cx, al, p, malha.colunas, malha.linhas));
    quadro(voltando ? 1 : 0);
    janela.style.visibility = "hidden";
    return new Promise((fim) => {
      let ini;
      requestAnimationFrame(function passo(agora) {
        ini = ini ?? agora;
        const t = Math.min(1, (agora - ini) / ms);
        quadro(voltando ? volta(t) : ida(t));
        if (t < 1) return requestAnimationFrame(passo);
        janela.style.visibility = ""; malha.tirar(); fim();
      });
    });
  }
  return { correr };
})();
