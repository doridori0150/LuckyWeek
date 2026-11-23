// 럭키 위크 — 효과음(WebAudio로 그 자리에서 만든다, 파일 없음)
'use strict';
const SFX = (() => {
  let ctx = null, master = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination); setVol(); return true; } catch (e) { return false; }
  }
  function setVol() { if (master) master.gain.value = META.opt.vol * 0.5; }
  function tone(freq, dur, type, vol, when, slide) {
    if (!ensure() || META.opt.vol <= 0) return;
    const t = ctx.currentTime + (when || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, when, hp) {
    if (!ensure() || META.opt.vol <= 0) return;
    const t = ctx.currentTime + (when || 0), n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp || 1800; g.gain.value = vol || 0.15;
    s.buffer = buf; s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const seq = (notes, step, type, vol) => notes.forEach((f, i) => f && tone(f, step * 1.6, type, vol, i * step));
  let lastScratch = 0;
  return {
    setVol, unlock: ensure,
    click() { tone(660, 0.05, 'square', 0.12); },
    back() { tone(330, 0.06, 'square', 0.1); },
    deny() { tone(160, 0.12, 'sawtooth', 0.12); },
    buy() { tone(520, 0.05, 'square', 0.14); tone(780, 0.08, 'square', 0.14, 0.05); },
    coin() { tone(988, 0.06, 'square', 0.14); tone(1319, 0.18, 'square', 0.14, 0.06); },
    scratch() { const n = performance.now(); if (n - lastScratch < 55) return; lastScratch = n; noise(0.06, 0.1, 0, 2600); },
    reveal() { tone(880, 0.05, 'triangle', 0.16); },
    tick() { tone(1200, 0.025, 'square', 0.08); },
    ball() { tone(520, 0.07, 'triangle', 0.2, 0, 760); },
    win() { seq([523, 659, 784, 1047], 0.08, 'square', 0.16); },
    bigwin() { seq([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.09, 'square', 0.18); seq([262, 0, 392, 0, 523, 0, 784, 0], 0.09, 'triangle', 0.16); },
    lose() { tone(220, 0.18, 'sawtooth', 0.12, 0, 110); },
    night() { seq([392, 330, 262], 0.16, 'triangle', 0.16); },
    morning() { seq([523, 659, 784], 0.1, 'triangle', 0.16); },
    stamp() { noise(0.12, 0.3, 0, 300); tone(90, 0.2, 'square', 0.25); },
    gallop() { noise(0.03, 0.08, 0, 900); noise(0.03, 0.06, 0.07, 900); },
    horn() { tone(392, 0.18, 'sawtooth', 0.14); tone(523, 0.3, 'sawtooth', 0.14, 0.18); },
  };
})();
