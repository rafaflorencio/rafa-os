/* som de ligar: paródia original, tudo sintetizado na hora (nenhum arquivo de áudio) */
const Som = (() => {
  let ctx;
  // três notas soltas (uma por uva) e então dois acordes: lá maior com sétima e mi maior
  const NOTAS = [
    { t: 0.00, d: 1.6, v: .5, f: [329.63] },
    { t: 0.13, d: 1.6, v: .5, f: [415.30] },
    { t: 0.26, d: 1.7, v: .5, f: [493.88] },
    { t: 0.42, d: 1.5, v: .8, f: [110.00, 220.00, 277.18, 329.63, 415.30] },
    { t: 1.15, d: 3.4, v: 1.0, f: [82.41, 164.81, 246.94, 329.63, 415.30, 493.88, 739.99] }
  ];
  // volume sentido pelo ouvido, não em linha reta
  const nivel = (c, v) => { const g = c.createGain(); g.gain.value = Math.pow(v, 1.6) * 1.75; g.connect(c.destination); return g; };
  const abre = () => { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); return ctx; };
  function montar(c, destino) {
    const t0 = c.currentTime + .05;
    const sai = c.createGain(); sai.gain.value = .5;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
    // sala: ruído que some aos poucos, usado como eco
    const n = Math.floor(c.sampleRate * 2.4), sala = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = sala.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const eco = c.createConvolver(); eco.buffer = sala;
    const ecoG = c.createGain(); ecoG.gain.value = .32;
    sai.connect(comp); sai.connect(eco); eco.connect(ecoG); ecoG.connect(comp); comp.connect(destino);
    NOTAS.forEach(({ t, d, v, f }) => f.forEach((hz) => {
      const ini = t0 + t, filtro = c.createBiquadFilter(), g = c.createGain();
      filtro.type = "lowpass"; filtro.Q.value = .6;
      filtro.frequency.setValueAtTime(Math.min(5200, hz * 9), ini);
      filtro.frequency.exponentialRampToValueAtTime(Math.max(260, hz * 1.4), ini + d);
      const pico = v * .3 / Math.sqrt(f.length);
      g.gain.setValueAtTime(.0001, ini);
      g.gain.exponentialRampToValueAtTime(pico, ini + .018);
      g.gain.exponentialRampToValueAtTime(.0001, ini + d);
      [["sawtooth", -5, .5], ["sawtooth", 5, .5], ["sine", 0, .9]].forEach(([tipo, det, vol]) => {
        const o = c.createOscillator(), og = c.createGain();
        o.type = tipo; o.frequency.value = hz; o.detune.value = det; og.gain.value = vol;
        o.connect(og); og.connect(filtro); o.start(ini); o.stop(ini + d + .05);
      });
      filtro.connect(g); g.connect(sai);
    }));
  }
  return {
    montar,
    tocar(v = .7) {
      try { const c = abre(); montar(c, nivel(c, v)); } catch (e) { /* sem áudio, o site segue mudo */ }
    },
    // estalo curto ao soltar o volume, para ouvir quanto ficou
    toque(v) {
      try {
        const c = abre(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + .01;
        o.type = "triangle"; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(300, t + .07);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .13);
        o.connect(g); g.connect(nivel(c, v)); o.start(t); o.stop(t + .15);
      } catch (e) { /* idem */ }
    }
  };
})();
