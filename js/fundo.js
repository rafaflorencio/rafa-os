/* fundos que se mexem: a galáxia gira devagar e pisca, a onda corre.
   São imagens prontas que a placa de vídeo empurra aos poucos, sempre no mesmo rumo. Duas cópias se revezam:
   enquanto uma volta ao começo a outra está visível, e o movimento parece não ter emenda. */
const Fundo = (() => {
  const CENAS = { galaxia: ["galaxia"], mar: ["mar", "mar-fluxo"] };
  const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  const COMUM = `precision highp float;varying vec2 v;uniform sampler2D a,b;uniform vec2 tam,mira;uniform float t;
    vec2 cobre(){vec2 q=vec2(v.x,1.-v.y)-.5;float r=tam.x/tam.y/1.6;q*=r>1.?vec2(1.,1./r):vec2(r,1.);return q*.95+.5+mira;}`;
  const FRAG = {
    galaxia: `${COMUM}
      float acaso(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 estrelas(vec2 q,float cel,float chance,float raio){
        vec2 g=q*cel,i=floor(g),f=fract(g);float n=acaso(i);if(n>chance)return vec3(0.);
        vec2 c=.2+.6*vec2(acaso(i+7.),acaso(i+13.));float d=length(f-c)*tam.x/cel,k=acaso(i+29.),r=raio*(.6+.7*k*k);
        float luz=exp(-d*d/(r*r))+.1*exp(-d/(r*2.2));
        return luz*(.45+.55*k)*(.72+.28*sin(t*(.5+2.2*acaso(i+3.))+k*6.28))*mix(vec3(.8,.9,1.),vec3(1.,.84,.7),step(.8,acaso(i+17.)));}
      vec2 gira(vec2 u,float f){
        vec2 q=(u-vec2(.52,.49))*vec2(1.,.625);float c=.9563,s=-.2924;
        vec2 d=vec2(c*q.x+s*q.y,(-s*q.x+c*q.y)/.29);float w=f*.13/(1.+length(d)*7.),cw=cos(w),sw=sin(w);
        d=vec2(cw*d.x-sw*d.y,sw*d.x+cw*d.y);d.y*=.29;return vec2(c*d.x-s*d.y,s*d.x+c*d.y)*vec2(1.,1.6)+vec2(.52,.49);}
      void main(){vec2 u=cobre();float f=fract(t/26.),h=fract(f+.5);
        vec3 c=mix(texture2D(a,gira(u,f-.5)).rgb,texture2D(a,gira(u,h-.5)).rgb,abs(f*2.-1.));
        vec2 e=(u+mira*.8)*vec2(1.,.625);
        c+=estrelas(e,70.,.32,.62)+estrelas(e+3.7,34.,.3,.85)+estrelas(e+9.1,11.,.2,1.35);
        gl_FragColor=vec4(c,1.);}`,
    mar: `${COMUM}
      void main(){vec2 u=cobre();vec3 m=texture2D(b,u).rgb;vec2 d=(m.rg*2.-1.)*vec2(1.,1.6);float face=m.b;
        u.y+=.0035*sin(t*.55+u.x*5.)*(1.-face*.5);
        float z=.5*sin(u.x*7.+u.y*3.)+.5*sin(u.y*9.-u.x*4.),f=fract(t/9.+z*.35),h=fract(f+.5);vec2 rumo=d*mix(-.022,.040,face);
        vec3 c=mix(texture2D(a,u+rumo*(f-.5)).rgb,texture2D(a,u+rumo*(h-.5)).rgb,abs(f*2.-1.));
        c*=1.+.045*sin(t*.7+u.x*4.-u.y*6.);gl_FragColor=vec4(c,1.);}`
  };
  let tela, gl, cena = null, atual = "", intervalo = 33, junto = null, quadro = -1, parado = false, ultimo = 0, tempo = 8, rodando = false, falhou = false;
  const prontas = {}, mira = [0, 0];

  const baixar = (n) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = `img/fundos/${n}.webp`; });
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
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return x;
    });
    return (prontas[nome] = { p, texturas, u: Object.fromEntries(["t", "tam", "mira", "a", "b"].map((k) => [k, gl.getUniformLocation(p, k)])) });
  }
  function ligarGL() {
    gl = tela.getContext("webgl", { alpha: false, antialias: false, depth: false }); if (!gl) { falhou = true; return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  function medir() {
    const w = tela.clientWidth, h = tela.clientHeight; if (!w) return;
    const k = Math.min(devicePixelRatio || 1, 1600 / Math.max(w, h), 1.25), W = Math.round(w * k), H = Math.round(h * k);
    if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
  }
  function pintar(t) {
    if (!cena || gl.isContextLost()) return;
    gl.viewport(0, 0, tela.width, tela.height); gl.useProgram(cena.p);
    cena.texturas.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(cena.u["ab"[i]], i); });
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
        tela.addEventListener("webglcontextlost", () => { falhou = true; rodando = false; tela.style.background = `url(img/fundos/${atual}.webp) center / cover`; });
      }
      if (falhou) { tela.style.background = `url(img/fundos/${nome}.webp) center / cover`; return; }
      const c = await preparar(nome); if (atual !== nome) return;      // já escolheram outro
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
