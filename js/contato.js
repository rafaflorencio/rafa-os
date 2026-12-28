/* rafa-os: formulário de contato. Manda para um Apps Script, que grava numa planilha do Google */
{
  const ENDERECO = "https://script.google.com/macros/s/AKfycbwswtFgIu0xgsyI6u_qEkkNhv4Bg-3NwgU3PfRnblKVhhT3sOyjsO9uxMmmgGwgid5p/exec";                   // implantação do Apps Script; vazio, o formulário não aparece
  const f = document.querySelector("#recado"), aviso = f.querySelector(".resposta"), botao = f.querySelector("button"), rotulo = botao.textContent, nota = aviso.textContent;
  const campos = [...f.querySelectorAll("input, textarea")];
  let abertoEm = 0, enviando = false;
  const diz = (t = nota, tom = "") => { if (aviso.textContent === t) return; aviso.textContent = t; aviso.className = `resposta ${tom}`; aviso.animate([{ opacity: 0 }, { opacity: 1 }], 220); };
  f.hidden = !ENDERECO;

  // as animações da janela usam cópias dela, e uma cópia só leva o texto que está escrito no HTML
  f.addEventListener("input", (e) => { e.target.defaultValue = e.target.value; e.target.removeAttribute("aria-invalid"); if (!enviando) diz(); });
  f.addEventListener("focusin", () => { abertoEm ||= performance.now(); });

  const falta = () => {
    const [nome, email] = campos;
    if (nome.value.trim().length < 2) return [nome, "faltou o seu nome."];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) return [email, "confere o e-mail? é por ele que eu te respondo."];
  };
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); if (enviando) return;
    const erro = falta(); if (erro) { erro[0].setAttribute("aria-invalid", "true"); erro[0].focus(); diz(erro[1], "erro"); return; }
    enviando = true; botao.disabled = true; botao.textContent = "enviando…"; diz();
    const dados = Object.fromEntries(campos.map((c) => [c.name, c.value.trim()])); dados.tempo = Math.round(performance.now() - abertoEm);
    const corta = new AbortController(), t = setTimeout(() => corta.abort(), 20000);
    try {
      // sem cabeçalho de JSON de propósito: com ele o navegador faria uma consulta antes, que o Apps Script não responde
      const r = await (await fetch(ENDERECO, { method: "POST", body: JSON.stringify(dados), signal: corta.signal })).json();
      if (!r.ok) throw new Error(r.erro);
      campos.forEach((c) => { c.value = c.defaultValue = ""; }); diz("recebido! eu te respondo por e-mail.", "foi");
    } catch { diz("não consegui enviar. tenta de novo ou usa o botão de e-mail ali em cima.", "erro"); }
    clearTimeout(t); enviando = false; botao.disabled = false; botao.textContent = rotulo;
  });
}
