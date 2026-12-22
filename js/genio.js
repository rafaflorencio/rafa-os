/* efeito gênio: a janela vira fatias, e cada fatia é um trapézio que escorre pelo funil até o Dock */
const Genio = (() => {
  const suave = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const mistura = (a, b, k) => a + (b - a) * k;

  function fatiar(janela, caixa, camada) {
    const qtd = Math.min(innerWidth < 640 ? 26 : 34, Math.ceil(caixa.height / 9));
    const alt = caixa.height / qtd, fatias = [];
    const modelo = janela.cloneNode(true);
    modelo.removeAttribute("id"); modelo.classList.add("copia");
    modelo.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    modelo.querySelectorAll("input").forEach((e) => e.removeAttribute("name"));
    // cada fatia leva uma cópia da janela: os desenhos viram imagem para a cópia ficar leve
    const originais = janela.querySelectorAll("svg");
    modelo.querySelectorAll("svg").forEach((s, i) => {
      const r = originais[i].getBoundingClientRect(), img = new Image(), solto = s.cloneNode(true);
      solto.setAttribute("xmlns", "http://www.w3.org/2000/svg"); solto.setAttribute("width", r.width || 1); solto.setAttribute("height", r.height || 1);
      img.src = "data:image/svg+xml," + encodeURIComponent(solto.outerHTML); img.alt = "";
      img.style.cssText = `display:block;width:${originais[i].clientWidth}px;height:${originais[i].clientHeight}px`;
      s.replaceWith(img);
    });
    const rolagem = [...janela.querySelectorAll(".folha, .corpo")].map((e, i) => [i, e.scrollTop]).filter((r) => r[1]);
    for (let i = 0; i < qtd; i++) {
      const f = document.createElement("div"), c = modelo.cloneNode(true);
      f.className = "fatia";
      f.style.cssText = `width:${caixa.width}px;height:${alt + 1}px`;
      c.style.cssText = `left:0;top:${-i * alt}px;width:${caixa.width}px;height:${caixa.height}px`;
      f.append(c); camada.append(f); fatias.push(f);
      if (rolagem.length) { const todos = c.querySelectorAll(".folha, .corpo"); rolagem.forEach(([k, y]) => { todos[k].scrollTop = y; }); }
    }
    return { fatias, alt };
  }

  // p: 0 = janela aberta, 1 = guardada no Dock
  function quadro({ fatias, alt }, cx, alvo, p) {
    const curva = suave(p / .45), desce = Math.pow(Math.max(0, (p - .22) / .78), 1.7);
    const fundo = alvo.top + alvo.height * .5, vao = fundo - cx.top;
    const borda = (y, de, para) => mistura(de, para, curva * suave((y - cx.top) / vao));
    fatias.forEach((f, i) => {
      const y1 = cx.top + i * alt + desce * vao;
      if (y1 >= fundo) { f.style.visibility = "hidden"; return; }
      const y2 = Math.min(y1 + alt, fundo);
      const e1 = borda(y1, cx.left, alvo.left), d1 = borda(y1, cx.left + cx.width, alvo.left + alvo.width);
      const e2 = borda(y2, cx.left, alvo.left), d2 = borda(y2, cx.left + cx.width, alvo.left + alvo.width);
      // perspectiva que leva o retângulo da fatia exatamente ao trapézio
      const q = (d1 - e1) / (d2 - e2), g = (q - 1) / alt;
      const a = (d1 - e1) / cx.width, c = (e2 * q - e1) / alt, d = (y2 * q - y1) / alt;
      f.style.visibility = "visible";
      f.style.transform = `matrix3d(${a},0,0,0,${c},${d},0,${g},0,0,1,0,${e1},${y1},0,1)`;
    });
  }

  function correr(janela, caixa, alvo, volta, ms) {
    const camada = document.getElementById("genio");
    const base = document.getElementById("mesa").getBoundingClientRect();
    const rel = (r) => ({ left: r.left - base.left, top: r.top - base.top, width: r.width, height: r.height });
    const cx = rel(caixa), al = rel(alvo), grupo = document.createElement("div");
    camada.append(grupo);
    document.body.classList.add("mexendo");
    const corte = fatiar(janela, cx, grupo);
    quadro(corte, cx, al, volta ? 1 : 0);
    janela.style.visibility = "hidden";
    return new Promise((fim) => {
      let ini;
      requestAnimationFrame(function passo(agora) {
        ini = ini ?? agora;
        const t = Math.min(1, (agora - ini) / ms);
        const k = mistura(t, t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t), .6);   // sai e chega macio
        quadro(corte, cx, al, volta ? 1 - k : k);
        if (t < 1) return requestAnimationFrame(passo);
        janela.style.visibility = ""; grupo.remove(); document.body.classList.remove("mexendo");
        fim();
      });
    });
  }
  return { correr };
})();
