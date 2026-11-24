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
  const synth = {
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
    // 초대박 팡파르(합성)
    jackpot() {
      seq([523, 523, 523, 659, 784, 0, 659, 784, 1047, 0, 1047, 1319, 1568, 1568, 2093], 0.11, 'square', 0.18);
      seq([262, 0, 330, 0, 392, 0, 523, 0, 659, 0, 784, 0, 1047, 0, 1047], 0.11, 'triangle', 0.18);
      [0.3, 0.75, 1.2].forEach((t) => noise(0.25, 0.12, t, 5000));
    },
    reach() { tone(988, 0.08, 'square', 0.16); tone(1319, 0.14, 'square', 0.16, 0.09); },
    horn() { tone(392, 0.18, 'sawtooth', 0.14); tone(523, 0.3, 'sawtooth', 0.14, 0.18); },
  };
  // 받은 효과음 파일(assets/sfx, data.js SFX_FILES)이 있으면 그 소리를, 없거나 설정에서 껐으면 합성 소리를 낸다
  const samples = {}, lastAt = {};
  for (const k in SFX_FILES) samples[k] = SFX_FILES[k].files.map((f) => { const a = new Audio('assets/sfx/' + f); a.preload = 'auto'; a._ok = false; a.addEventListener('canplaythrough', () => { a._ok = true; }, { once: true }); a.addEventListener('error', () => { a._ok = false; }); return a; });
  function sample(k) {
    if (META.opt.sfxFiles === false || META.opt.vol <= 0) return META.opt.vol <= 0;
    const list = (samples[k] || []).filter((a) => a._ok); if (!list.length) return false;
    const a = list[Math.floor(Math.random() * list.length)].cloneNode();
    a.volume = Math.max(0, Math.min(1, META.opt.vol * (SFX_FILES[k].gain || 0.8))); a.play().catch(() => {});
    return true;
  }
  const out = { setVol, unlock: ensure, usingFiles: () => META.opt.sfxFiles !== false && Object.values(samples).some((l) => l.some((a) => a._ok)), loaded: () => Object.keys(samples).filter((k) => samples[k].some((a) => a._ok)) };
  for (const k in synth) out[k] = () => {
    const gap = (SFX_FILES[k] && SFX_FILES[k].gap) || 0, now = performance.now();
    if (gap && now - (lastAt[k] || 0) < gap) return; lastAt[k] = now;
    if (!sample(k)) synth[k]();
  };
  return out;
})();

// 배경음 — assets/bgm/ 파일(data.js BGM_TRACKS). 파일이 없으면 조용히 넘어간다
const BGM = (() => {
  let el = null, cur = null, want = null, unlocked = false, idx = 0;
  const vol = () => Math.max(0, Math.min(1, META.opt.music * 0.7));
  function fade(a, to, ms, done) { const from = a.volume, t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) requestAnimationFrame(step); else if (done) done(); }; requestAnimationFrame(step); }
  function start(key) {
    const pickd = META.bgm && META.bgm[key];      // 설정에서 고른 곡이 있으면 그 곡만
    const list = pickd ? [pickd] : (BGM_TRACKS[key] || []);
    if (el) { const old = el; el = null; fade(old, 0, 300, () => old.pause()); }
    cur = key;
    if (!list.length || vol() <= 0) return;
    const a = new Audio('assets/bgm/' + list[idx % list.length]);
    a.loop = true; a.volume = 0; a.onerror = () => { if (el === a) el = null; };
    el = a; a.play().then(() => fade(a, vol(), 500)).catch(() => {});
  }
  return {
    // key: title · day · night · won · over. n = 여러 곡일 때 고를 번호(요일 등)
    play(key, n) { const i = n || 0; if (key === want && i === idx && el) return; want = key; idx = i; if (unlocked) start(key); },
    unlock() { if (unlocked) return; unlocked = true; if (want) start(want); },
    setVol() { if (el) el.volume = vol(); else if (want && unlocked && vol() > 0) start(want); },
    // 설정에서 곡을 바꿨을 때: 그 자리 곡을 바로 들려준다
    audition(key) { unlocked = true; want = key; start(key); },
    restore() { if (want) start(want); },
    state() { return { key: cur, file: el ? decodeURIComponent(el.src.split('/').pop()) : null, playing: !!el && !el.paused, time: el ? Math.round(el.currentTime * 10) / 10 : 0, volume: el ? Math.round(el.volume * 100) / 100 : 0 }; },
  };
})();
