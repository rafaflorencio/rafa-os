/* fundos que se mexem, feitos de fotos em alta definição (3840 x 2400; em tela pequena, 2240 x 1400).
   A galáxia vem em duas camadas, o gás e as estrelas: o gás gira muito devagar e só as estrelas piscam, então a foto nunca borra.
   No mar, um mapa diz para onde a água corre em cada ponto. Duas cópias da foto se revezam nesse rumo: enquanto uma volta
   ao começo a outra está visível, e o movimento parece não ter emenda. */
const Fundo = (() => {
  const CENAS = { galaxia: ["galaxia*", "estrelas*"], mar: ["mar*", "mar-fluxo", "mar-mini"] };   // com * existe a versão 4k
  const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  const COMUM = `precision highp float;varying vec2 v;uniform sampler2D a,b,c;uniform vec2 tam,mira;uniform float t;
    vec2 cobre(){vec2 q=vec2(v.x,1.-v.y)-.5;float r=tam.x/tam.y/1.6;q*=r>1.?vec2(1.,1./r):vec2(r,1.);return q*.96+.5+mira;}`;
  const FRAG = {
    galaxia: `${COMUM}
      float acaso(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec2 gira(vec2 u,float w){vec2 q=(u-vec2(.498,.506))*vec2(1.,.625);float s=sin(w),k=cos(w);return vec2(k*q.x-s*q.y,s*q.x+k*q.y)*vec2(1.,1.6)+vec2(.498,.506);}
      void main(){vec2 u=cobre();
        vec3 gas=texture2D(a,gira(u,.011*sin(t*.07))).rgb,e=texture2D(b,u+mira*.35).rgb;
        vec2 cel=floor((u+mira*.35)*vec2(150.,94.));float n=acaso(cel),k=.5+.5*sin(t*(.6+2.4*acaso(cel+3.))+n*6.28);
        gl_FragColor=vec4(gas+e*mix(1.,.45+.8*k,step(.45,n)),1.);}`,
    mar: `${COMUM}
      void main(){vec2 u=cobre();vec3 m=texture2D(b,u).rgb;vec2 d=(m.rg*255.-128.)/127.;float forca=min(1.,length(d)*2.);
        u.y+=.0022*sin(t*.6+u.x*5.)*forca;d*=vec2(1.,1.6)*.024;
        float f=fract(t/7.+m.b*1.6),h=fract(f+.5),p=abs(f*2.-1.);
        vec3 base=texture2D(c,u).rgb,cor=mix(texture2D(a,u-d*(f-.5)).rgb,texture2D(a,u-d*(h-.5)).rgb,p);
        // a mistura de duas cópias perde contraste; isto devolve o que se perdeu e mantém a nitidez igual o ciclo todo
        cor=base+(cor-base)*mix(1.,1./sqrt(p*p+(1.-p)*(1.-p)),.75*forca);
        gl_FragColor=vec4(cor,1.);}`
  };
  let tela, gl, cena = null, atual = "", intervalo = 33, junto = null, quadro = -1, parado = false, ultimo = 0, tempo = 8, rodando = false, falhou = false;
  const prontas = {}, mira = [0, 0];

  // a foto grande só é baixada quando a tela tem pontos para mostrá-la
  const largura = () => Math.max(tela.clientWidth || innerWidth, (tela.clientHeight || innerHeight) * 1.6) * (devicePixelRatio || 1);
  const grande = () => largura() > 1500 && Math.min(innerWidth, innerHeight) > 640 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096;
  const baixar = async (n) => { const i = new Image(); i.src = `img/fundos/${n.replace("*", grande() ? "-4k" : "")}.webp`; await i.decode(); return i; };
  const semGL = (nome) => { tela.style.background = nome === "mar" ? "url(img/fundos/mar.webp) center / cover" : "url(img/fundos/estrelas.webp) center / cover, url(img/fundos/galaxia.webp) center / cover"; tela.style.backgroundBlendMode = "screen"; };
  function programa(nome) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG[nome]]].forEach(([tipo, fonte]) => { const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("fundo: " + gl.getProgramInfoLog(p));
    return p;
  }
  async function preparar(nome) {
    if (prontas[nome]) return prontas[nome];
    const imagens = await Promise.all(CENAS[nome].map(baixar)), p = programa(nome);
    const texturas = imagens.map((img) => {
      const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      const mip = window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext && img.width > 1000; if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return x;
    });
    return (prontas[nome] = { p, texturas, u: Object.fromEntries(["t", "tam", "mira", "a", "b", "c"].map((k) => [k, gl.getUniformLocation(p, k)])) });
  }
  function ligarGL() {
    const op = { alpha: false, antialias: false, depth: false }; gl = tela.getContext("webgl2", op) || tela.getContext("webgl", op); if (!gl) { falhou = true; return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  function medir() {
    const w = tela.clientWidth, h = tela.clientHeight; if (!w) return;
    const k = Math.min(devicePixelRatio || 1, 3840 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k);
    if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
  }
  function pintar(t) {
    if (!cena || gl.isContextLost()) return;
    gl.viewport(0, 0, tela.width, tela.height); gl.useProgram(cena.p);
    cena.texturas.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(cena.u["abc"[i]], i); });
    gl.uniform1f(cena.u.t, t); gl.uniform2f(cena.u.tam, tela.width, tela.height); gl.uniform2f(cena.u.mira, mira[0], mira[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function passo(agora) {
    if (!rodando) return;
    requestAnimationFrame(passo);
    if (parado || document.hidden) return;
    if (junto) { const q = junto(); if (q === quadro) return; quadro = q; } else if (agora - ultimo < intervalo - 4) return;
    tempo += Math.min(.1, (agora - ultimo) / 1000); ultimo = agora; pintar(tempo);
  }
  return {
    // devolve uma promessa que termina quando o fundo já está na tela. "aurora" é o fundo desenhado na página
    async por(nome, el, calmo) {
      atual = nome; tela = el; rodando = false;
      if (!CENAS[nome]) { cena = null; return; }
      if (!gl && !falhou) {
        ligarGL();
        tela.addEventListener("webglcontextlost", () => { falhou = true; rodando = false; semGL(atual); });
      }
      if (falhou) { semGL(nome); return; }
      const c = await preparar(nome); if (atual !== nome) return;      // já escolheram outro
      Object.keys(prontas).forEach((o) => { if (o !== nome) { prontas[o].texturas.forEach((x) => gl.deleteTexture(x)); gl.deleteProgram(prontas[o].p); delete prontas[o]; } });   // só uma foto grande na memória
      cena = c; medir(); pintar(tempo);
      if (!calmo) { rodando = true; requestAnimationFrame(passo); }
    },
    // com o chiado ligado, "com" diz em que quadro do ruído a TV está: o fundo troca junto e a tela é refeita uma vez só
    ritmo(fps, com) { intervalo = 1000 / fps; junto = com || null; },
    parar(sim) { parado = sim; },
    mirar(x, y) { mira[0] = x * .008; mira[1] = y * .008; },
    medir() { if (cena) { medir(); pintar(tempo); } }
  };
})();
