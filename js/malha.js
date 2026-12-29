/* malha: corta uma janela em pedaços e leva cada pedaço para um quadrilátero qualquer.
   O gênio e a janela gelatina usam a mesma malha; só muda a conta de onde fica cada ponto. */
const Malha = (() => {
  // cópia leve da janela: sem ids e com os desenhos trocados por imagem
  function copiar(janela) {
    const modelo = janela.cloneNode(true), originais = janela.querySelectorAll("svg");
    modelo.removeAttribute("id"); modelo.classList.remove("esticando"); modelo.classList.add("copia");
    modelo.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    // o vídeo vira uma foto do quadro atual
    const videos = janela.querySelectorAll("video");
    modelo.querySelectorAll("video").forEach((v, i) => {
      const o = videos[i], img = new Image(), w = o.clientWidth, h = o.clientHeight; img.alt = ""; img.src = o.poster;
      if (o.currentTime && w) { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(o, 0, 0, w, h); img.src = c.toDataURL("image/jpeg", .8); }
      img.style.cssText = `display:block;width:${w}px;height:${h}px;margin:0 auto;border-radius:8px`; v.replaceWith(img);
    });
    modelo.querySelectorAll("input").forEach((e) => e.removeAttribute("name"));
    modelo.querySelectorAll("svg").forEach((s, i) => {
      const w = originais[i].clientWidth, h = originais[i].clientHeight, img = new Image(), solto = s.cloneNode(true);
      solto.setAttribute("xmlns", "http://www.w3.org/2000/svg"); solto.setAttribute("width", w || 1); solto.setAttribute("height", h || 1);
      const cor = getComputedStyle(originais[i]); solto.setAttribute("style", `fill:${cor.fill};stroke:${cor.stroke};stroke-width:${cor.strokeWidth};stroke-linecap:${cor.strokeLinecap}`);
      img.src = "data:image/svg+xml," + encodeURIComponent(solto.outerHTML); img.alt = "";
      img.style.cssText = `display:${cor.display === "none" ? "none" : "block"};width:${w}px;height:${h}px;opacity:${cor.opacity};margin:${cor.margin};flex:none;filter:${cor.filter};position:${cor.position};inset:${cor.position === "absolute" ? cor.inset : "auto"}`;
      s.replaceWith(img);
    });
    return modelo;
  }
  // leva o retângulo w x h aos cantos a (alto esquerdo), b (alto direito), c (baixo direito), d (baixo esquerdo)
  function perspectiva(w, h, a, b, c, d) {
    const x1 = b[0] - c[0], x2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], y1 = b[1] - c[1], y2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1];
    const det = x1 * y2 - x2 * y1; if (Math.abs(det) < 1e-6) return "scale(0)";
    const g = (sx * y2 - x2 * sy) / det, k = (x1 * sy - sx * y1) / det, n = (v) => +v.toFixed(7);
    return `matrix3d(${n((b[0] - a[0] + g * b[0]) / w)},${n((b[1] - a[1] + g * b[1]) / w)},0,${n(g / w)},${n((d[0] - a[0] + k * d[0]) / h)},${n((d[1] - a[1] + k * d[1]) / h)},0,${n(k / h)},0,0,1,0,${a[0].toFixed(2)},${a[1].toFixed(2)},0,1)`;
  }
  function criar(janela, larg, alt, colunas, linhas, camada) {
    const grupo = document.createElement("div"), modelo = copiar(janela), w = larg / colunas, h = alt / linhas, pedacos = [];
    const rolagem = [...janela.querySelectorAll(".folha, .corpo")].map((e, i) => [i, e.scrollTop]).filter((r) => r[1]);
    grupo.className = "malha"; grupo.setAttribute("aria-hidden", "true");
    // a sombra é pintada com o contorno da malha, então acompanha qualquer curva. É um borrão: num quarto do tamanho não se nota
    const S = 4, mesa = document.getElementById("mesa"), sombra = document.createElement("canvas"), tinta = sombra.getContext("2d");
    sombra.className = "sombra"; sombra.width = Math.ceil(mesa.clientWidth / S); sombra.height = Math.ceil(mesa.clientHeight / S);
    sombra.style.cssText = `width:${sombra.width * S}px;height:${sombra.height * S}px`; grupo.append(sombra);
    const contorno = [];                   // índices dos pontos da borda, em volta
    for (let c = 0; c <= colunas; c++) contorno.push(c);
    for (let l = 1; l <= linhas; l++) contorno.push(l * (colunas + 1) + colunas);
    for (let c = colunas - 1; c >= 0; c--) contorno.push(linhas * (colunas + 1) + c);
    for (let l = linhas - 1; l > 0; l--) contorno.push(l * (colunas + 1));
    function sombrear(p) {
      const longe = sombra.width * 2;      // a forma fica fora da tela: só a sombra dela aparece
      tinta.clearRect(0, 0, sombra.width, sombra.height); tinta.beginPath();
      contorno.forEach((i) => tinta.lineTo(p[i][0] / S - longe, p[i][1] / S)); tinta.closePath();
      [[18, 44, ".5"], [4, 12, ".33"]].forEach(([y, borrao, forca]) => { tinta.shadowOffsetX = longe; tinta.shadowOffsetY = y / S; tinta.shadowBlur = borrao / S; tinta.shadowColor = `rgba(0,0,0,${forca})`; tinta.fill(); });
    }
    for (let l = 0; l < linhas; l++) for (let c = 0; c < colunas; c++) {
      const f = document.createElement("div"), copia = modelo.cloneNode(true), dir = c < colunas - 1 ? 1 : 0, bai = l < linhas - 1 ? 1 : 0;   // 1 px por cima do vizinho, para não abrir fresta
      f.className = "fatia"; f.style.cssText = `width:${w + dir}px;height:${h + bai}px`;
      copia.style.cssText = `left:${-c * w}px;top:${-l * h}px;width:${larg}px;height:${alt}px`;
      f.append(copia); grupo.append(f); pedacos.push([f, c, l]);
    }
    camada.append(grupo);
    if (rolagem.length) pedacos.forEach(([f]) => { const t = f.querySelectorAll(".folha, .corpo"); rolagem.forEach(([k, y]) => { t[k].scrollTop = y; }); });
    return {
      grupo, colunas, linhas,
      // ponto(coluna, linha) devolve [x, y] na mesa
      pintar(ponto) {
        const p = []; for (let l = 0; l <= linhas; l++) for (let c = 0; c <= colunas; c++) p.push(ponto(c, l));
        const em = (c, l) => p[l * (colunas + 1) + c];
        pedacos.forEach(([f, c, l]) => {
          f.style.transform = perspectiva(w, h, em(c, l), em(c + 1, l), em(c + 1, l + 1), em(c, l + 1));
        });
        sombrear(p);
      },
      tirar() { grupo.remove(); }
    };
  }
  return { criar };
})();
