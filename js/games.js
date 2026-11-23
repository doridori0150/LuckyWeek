// 럭키 위크 — 복권 화면 다섯(긁는 복권 · 파워볼 · 경마 · 로또 · 연금복권)
'use strict';

// 화면을 다시 그려도 남는 고른 값
const ST = { week: 0, scratch: { tier: 0, res: null }, pb: { bet: 'odd', amount: null, last: null }, race: { pick: 0, amount: null, res: null }, lotto: { nums: [], amount: null }, pension: { d: [7, 7, 7, 7], amount: null }, market: { pick: 'a_index', dir: 1, amount: null } };
function syncST() { if (ST.week !== G.week) { ST.week = G.week; ST.pb.amount = ST.race.amount = ST.lotto.amount = ST.pension.amount = ST.market.amount = null; ST.scratch.tier = scratchTiers().length - 1; ST.scratch.res = null; ST.pb.last = null; ST.race.res = null; ST.lotto.nums = []; } }

function venueHead(title, sub) {
  return h('div', { class: 'vhead' }, btn('← 거리로', '', () => { SFX.back(); go('hub'); }), h('div', { class: 'vtitle' }, title), h('div', { class: 'vsub', html: sub || '' }));
}
function resultBox(res, lines) {
  // lines: [[글, 클래스]] — 결과 요약 상자
  return h('div', { class: 'result ' + (res.win ? 'win' : 'lose') }, lines.map(([t, c]) => h('div', { class: c || '' }, t)), res.notes && res.notes.length ? h('div', { class: 'notes' }, res.notes.map((n) => h('span', { class: 'note' }, n))) : null);
}
function celebrate(payout, stake, notes) {
  const big = payout >= stake * 10, combo = (notes || []).filter((n) => /[×+]\d/.test(n)).length;
  if (big) { SFX.bigwin(); confetti(60); } else SFX.win();
  floatText('+' + won(payout), 'plus');
  if (combo >= 2) { const f = h('div', { class: 'combo' }, `콤보 ${combo}단!`); $('#fx').append(f); setTimeout(() => f.remove(), 1400); }
}
function settleHold() { HOLD = 0; tweenMoney(); }

// ───────── 긁는 복권 ─────────
SCREENS.scratch = (root) => {
  syncST();
  const st = ST.scratch, tiers = scratchTiers();
  if (st.tier >= tiers.length) st.tier = tiers.length - 1;
  const t = tiers[st.tier], odds = scratchOdds(t.price);
  const left = h('div', { class: 'col s-left' }, h('div', { class: 'lbl' }, '복권 고르기'),
    tiers.map((x, i) => { const b = h('button', { class: 'tier hue-' + x.hue + (i === st.tier ? ' on' : '') }, ico('play', x.id), h('div', null, h('div', { class: 'tier-name' }, x.name), h('div', { class: 'tier-price' }, won(x.price), x.price < x.base ? h('s', null, wonS(x.base)) : null))); b.onclick = () => { if (BUSY) return; SFX.click(); st.tier = i; st.res = null; rerender(); }; return b; }),
    G.week < 5 ? h('div', { class: 'hint' }, `다음 주에 새 복권이 열린다`) : null);
  const right = h('div', { class: 'col s-right' }, h('div', { class: 'lbl' }, '당첨금과 지금 확률'),
    h('div', { class: 'ptable' }, SCRATCH_TABLE.map(([m], i) => h('div', { class: 'prow' }, h('span', null, won(m * t.base * (has('scratcher') ? 2 : 1))), h('span', { class: 'dim-t' }, pct(odds.each[i])))).reverse()),
    h('div', { class: 'pfoot' }, '당첨 확률 ', h('b', null, pct(odds.win))),
    G.buffs.scanner ? h('div', { class: 'hint hot' }, '스캐너 대기: 꽝이면 사지 않는다') : null);
  const mid = h('div', { class: 'col s-mid' });
  root.append(venueHead('긁는 복권', '같은 금액 <b>3개</b>가 나오면 그 금액을 받는다'), h('div', { class: 'vbody' }, left, mid, right));

  const buyBtn = (label) => btn(`${label} · ${won(t.price)}`, 'main', buy, G.stamina < 1 ? '체력 없음' : G.money < t.price ? '돈 부족' : '');
  function idle() {
    mid.innerHTML = '';
    mid.append(h('div', { class: 'ticket back hue-' + t.hue }, h('div', { class: 'tk-head' }, t.name), ico('play', t.id, 2), h('div', { class: 'tk-sub' }, '최고 ' + won(1000 * t.base * (has('scratcher') ? 2 : 1)))), h('div', { class: 'row center' }, buyBtn('한 장 산다')));
  }
  function buy() {
    const res = scratchBuy(st.tier); if (!res) return;
    SFX.buy();
    if (res.scanned) { st.res = null; toast('스캐너: 꽝이라 사지 않았다'); rerender(); return; }
    HOLD = res.payout + res.back; hud(); play(res);
  }
  function play(res) {
    BUSY = true; mid.innerHTML = '';
    const W = 216, H = 132, CW = 72, CH = 44;
    const cells = res.cells.map((a) => h('div', { class: 'cell' }, wonS(a)));
    const cv = h('canvas', { width: W, height: H, class: 'foil' });
    const banner = h('div', { class: 'tk-banner' });
    const tk = h('div', { class: 'ticket hue-' + t.hue }, h('div', { class: 'tk-head' }, t.name), h('div', { class: 'grid', style: { width: W + 'px', height: H + 'px' } }, cells, cv), banner);
    const foot = h('div', { class: 'row center' }, (() => { const b = btn('한 번에 긁기', '', () => revealAll()); b.classList.add('always'); return b; })());
    mid.append(tk, foot);
    // 은박
    const c = cv.getContext('2d');
    c.fillStyle = '#8b9bb4'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 4) for (let x = (y / 4 % 2) * 4; x < W; x += 8) { c.fillStyle = '#c0cbdc'; c.fillRect(x, y, 4, 4); }
    c.fillStyle = '#5a6988'; for (let i = 1; i < 3; i++) { c.fillRect(i * CW - 1, 0, 2, H); c.fillRect(0, i * CH - 1, W, 2); }
    c.globalCompositeOperation = 'destination-out';
    const BS = 4, cols = W / BS, rows = H / BS, done = new Uint8Array(cols * rows), open = Array(9).fill(false);
    let finished = false, down = false;
    function openCell(k, quiet) {
      if (open[k]) return; open[k] = true;
      c.fillRect((k % 3) * CW, Math.floor(k / 3) * CH, CW, CH); cells[k].classList.add('open');
      if (!quiet) SFX.reveal();
      if (open.every(Boolean)) finish();
    }
    function scratchAt(x, y) {
      const R = 11; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); SFX.scratch();
      for (let by = Math.max(0, Math.floor((y - R) / BS)); by <= Math.min(rows - 1, Math.floor((y + R) / BS)); by++)
        for (let bx = Math.max(0, Math.floor((x - R) / BS)); bx <= Math.min(cols - 1, Math.floor((x + R) / BS)); bx++) {
          const dx = bx * BS + 2 - x, dy = by * BS + 2 - y; if (dx * dx + dy * dy <= R * R) done[by * cols + bx] = 1;
        }
      for (let k = 0; k < 9; k++) {
        if (open[k]) continue;
        const x0 = (k % 3) * CW / BS, y0 = Math.floor(k / 3) * CH / BS; let n = 0;
        for (let yy = 0; yy < CH / BS; yy++) for (let xx = 0; xx < CW / BS; xx++) n += done[(y0 + yy) * cols + x0 + xx];
        if (n >= (CW / BS) * (CH / BS) * 0.35) openCell(k);
      }
    }
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / SCALE, (e.clientY - r.top) / SCALE]; };
    let lx = 0, ly = 0;
    cv.addEventListener('pointerdown', (e) => { if (finished) return; down = true; cv.setPointerCapture(e.pointerId); [lx, ly] = pos(e); scratchAt(lx, ly); });
    cv.addEventListener('pointermove', (e) => { if (!down || finished) return; const [x, y] = pos(e), d = Math.hypot(x - lx, y - ly), n = Math.max(1, Math.ceil(d / 4)); for (let i = 1; i <= n; i++) scratchAt(lx + (x - lx) * i / n, ly + (y - ly) * i / n); lx = x; ly = y; });
    const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    async function revealAll() { if (finished) return; for (let k = 0; k < 9; k++) { if (!open[k]) { openCell(k); await wait(70); } } }
    function finish() {
      if (finished) return; finished = true; BUSY = false; cv.remove();
      if (res.win) { cells.forEach((el, k) => { if (res.cells[k] === res.prize) el.classList.add('hit'); }); banner.textContent = '당첨! +' + won(res.payout); banner.className = 'tk-banner win'; celebrate(res.payout, res.price, res.notes); }
      else { banner.textContent = '꽝' + (res.back ? ` · ${won(res.back)} 환불` : ''); banner.className = 'tk-banner lose'; SFX.lose(); if (res.back) floatText('+' + won(res.back), 'plus'); }
      settleHold(); hud();
      foot.innerHTML = '';
      if (res.notes.length) foot.append(h('div', { class: 'notes' }, res.notes.map((n) => h('span', { class: 'note' }, n))));
      foot.append(buyBtn('한 장 더'));
      st.res = null;
    }
  }
  idle();
};

// ───────── 파워볼 ─────────
const PB_SIDE = [['odd', '홀'], ['even', '짝'], ['under', '언더 0~4'], ['over', '오버 5~9']];
const pbBetName = (b) => (PB_SIDE.find((x) => x[0] === b) || [0, '숫자 ' + b])[1];
SCREENS.pb = (root) => {
  syncST();
  const st = ST.pb;
  const info = () => pbInfo(st.bet, st.amount);
  const slots = Array.from({ length: 5 }, () => h('div', { class: 'ball white' }, '?'));
  const pslot = h('div', { class: 'ball power' }, '?');
  const out = h('div', { class: 'pb-out' });
  const sideBtns = h('div', { class: 'pb-side' }), numBtns = h('div', { class: 'pb-nums' });
  const exp = h('div', { class: 'expect' });
  const picker = amountPicker(st, () => { drawBets(); drawExp(); });
  const goBtn = h('div', { class: 'row end' });
  function drawBets() {
    sideBtns.innerHTML = ''; numBtns.innerHTML = '';
    for (const [id, name] of PB_SIDE) { const i = pbInfo(id, st.amount); const b = h('button', { class: 'bet' + (st.bet === id ? ' on' : '') }, h('b', null, name), h('span', null, '×' + i.mult), h('span', { class: 'p' }, pct(i.p))); b.onclick = () => { if (BUSY) return; SFX.click(); st.bet = id; drawBets(); drawExp(); }; sideBtns.append(b); }
    for (let n = 0; n < 10; n++) { const i = pbInfo(String(n), st.amount); const b = h('button', { class: 'bet num' + (st.bet === String(n) ? ' on' : ''), tip: `<div class="tt-name">숫자 ${n}</div><div class="tt-desc">배당 ×${i.mult}<br>지금 확률 ${pct(i.p)}</div>` }, h('b', null, n), h('span', { class: 'p' }, pct(i.p))); b.onclick = () => { if (BUSY) return; SFX.click(); st.bet = String(n); drawBets(); drawExp(); }; numBtns.append(b); }
  }
  function drawExp() {
    const i = info();
    exp.innerHTML = `<b>${pbBetName(st.bet)}</b>에 건다 · 맞히면 <b class="plus">+${won(Math.floor(st.amount * i.mult))}</b> · 지금 확률 <b>${pct(i.p)}</b>`;
    goBtn.innerHTML = ''; goBtn.append(btn('추첨한다', 'main', play, G.stamina < 1 ? '체력 없음' : st.amount < 100 ? '돈 부족' : ''));
  }
  async function play() {
    const res = pbPlay(st.bet, st.amount); if (!res) return;
    BUSY = true; HOLD = res.payout + res.back; hud(); SFX.buy(); out.innerHTML = '';
    slots.forEach((s) => { s.textContent = '?'; s.classList.remove('set'); }); pslot.textContent = '?'; pslot.className = 'ball power';
    for (let k = 0; k < 5; k++) { await wait(160); slots[k].textContent = res.whites[k]; slots[k].classList.add('set'); SFX.ball(); }
    const spin = async (final, ms) => { const t0 = performance.now(), dur = META.opt.fast ? ms * 0.4 : ms; pslot.classList.add('spin'); while (performance.now() - t0 < dur) { pslot.textContent = ri(10); SFX.tick(); await new Promise((r) => setTimeout(r, 60)); } pslot.textContent = final; pslot.classList.remove('spin'); };
    if (res.redraw) { const miss = []; for (let n = 0; n < 10; n++) if (!pbMatch(st.bet, n)) miss.push(n); await spin(pick(miss), 800); pslot.classList.add('miss'); SFX.lose(); out.append(h('div', { class: 'note' }, '추첨기 리모컨: 다시 추첨')); await wait(600); pslot.classList.remove('miss'); }
    await spin(res.pb, 900);
    pslot.classList.add(res.win ? 'hit' : 'miss');
    out.innerHTML = '';
    if (res.win) { out.append(resultBox(res, [[`파워볼 ${res.pb} · 적중!`, 'big'], ['+' + won(res.payout), 'plus']])); celebrate(res.payout, res.amount, res.notes); }
    else { out.append(resultBox(res, [[`파워볼 ${res.pb} · 빗나감`, 'big'], ['−' + won(res.amount) + (res.back ? ` (환불 ${won(res.back)})` : ''), 'minus']])); SFX.lose(); }
    settleHold(); BUSY = false; hud(); drawBets(); picker.refresh();
  }
  drawBets(); drawExp();
  root.append(venueHead('파워볼', '파워볼(빨간 공) 숫자 <b>0~9</b>를 맞힌다 · 확률은 조작이 반영된 지금 값'),
    h('div', { class: 'vbody' },
      h('div', { class: 'col pb-left' }, h('div', { class: 'lbl' }, '어디에 걸까'), sideBtns, h('div', { class: 'lbl' }, '숫자 하나 (×' + pbInfo('0').mult + ')'), numBtns, has('streak') ? h('div', { class: 'hint hot' }, `연승 팔찌: ${G.pbStreak}연승 · 배당 +${Math.min(1.5, 0.3 * G.pbStreak).toFixed(1)}`) : null, G.buffs.remote ? h('div', { class: 'hint hot' }, '리모컨 대기: 빗나가면 다시 추첨') : null),
      h('div', { class: 'col pb-right' }, h('div', { class: 'machine' }, h('div', { class: 'balls' }, slots, h('span', { class: 'plus-sign' }, '+'), pslot)), out, exp, picker, goBtn)));
};

// ───────── 경마 ─────────
// 달리기 칸(assets/run/horses-a|b/horseN_1..4.png)이 다 있으면 주소 넷, 없으면 null(정지 그림을 까딱인다)
function loadRunFrames(i) {
  const b = i < 3 ? 'horses-a' : 'horses-b', urls = [1, 2, 3, 4].map((k) => `assets/run/${b}/horse${i + 1}_${k}.png`);
  return Promise.all(urls.map((u) => new Promise((r) => { const im = new Image(); im.onload = () => r(u); im.onerror = () => r(null); im.src = u; }))).then((a) => (a.every(Boolean) ? a : null));
}
const COND = { '1': ['▲', '좋음', 'up'], '0': ['–', '보통', 'mid'], '-1': ['▼', '나쁨', 'down'] };
SCREENS.race = (root) => {
  syncST();
  const st = ST.race;
  if (!raceOpen()) { root.append(venueHead('경마장', ''), h('div', { class: 'vbody center' }, h('div', { class: 'empty' }, ico('venue', 'horse', 2), h('div', null, '경마장은 금 · 토 · 일에만 연다')))); return; }
  const horses = G.race.horses, tip = has('tipster');
  const list = h('div', { class: 'h-list' }), exp = h('div', { class: 'expect' }), goBtn = h('div', { class: 'row end' });
  const picker = amountPicker(st, drawExp);
  function drawList() {
    list.innerHTML = '';
    horses.forEach((x, i) => {
      const cd = COND[String(x.cond)];
      const b = h('button', { class: 'h-row' + (i === st.pick ? ' on' : '') }, h('span', { class: 'lane l' + (i + 1) }, i + 1), ico('play', 'horse' + (i + 1)), h('span', { class: 'h-name' }, x.name),
        h('span', { class: 'h-cond ' + (tip ? cd[2] : 'unk'), tip: tip ? `<div class="tt-name">컨디션 ${cd[1]}</div><div class="tt-desc">배당에는 반영되지 않은 오늘의 몸 상태.</div>` : '<div class="tt-name">컨디션 모름</div><div class="tt-desc">유물 「마방 정보원」이 있으면 보인다.</div>' }, tip ? cd[0] + ' ' + cd[1] : '?'),
        tip ? h('span', { class: 'h-p' }, pct(raceWinP(i, st.amount))) : null,
        h('span', { class: 'h-odds' }, '×' + x.odds.toFixed(1)));
      b.onclick = () => { if (BUSY) return; SFX.click(); st.pick = i; drawList(); drawExp(); };
      list.append(b);
    });
  }
  function drawExp() {
    const x = horses[st.pick];
    exp.innerHTML = `<b>${st.pick + 1}번 ${x.name}</b> 단승 · 맞히면 <b class="plus">+${won(Math.floor(st.amount * x.odds * (has('longshot') && x.odds >= 8 ? 1.5 : 1)))}</b>`;
    goBtn.innerHTML = ''; goBtn.append(btn('출발시킨다', 'main', play, G.stamina < 1 ? '체력 없음' : st.amount < 100 ? '돈 부족' : ''));
  }
  async function play() {
    const res = racePlay(st.pick, st.amount); if (!res) return;
    BUSY = true; HOLD = res.payout + res.back; hud(); SFX.horn();
    const body = $('.vbody', root); body.innerHTML = ''; body.className = 'vbody';
    const TRACK = 484, lanes = res.horses.map((x, i) => {
      const img = ico('play', 'horse' + (i + 1)), run = h('div', { class: 'runner' }, img);
      const lane = { run, img, frames: null, fi: -1 }; loadRunFrames(i).then((f) => (lane.frames = f));
      return Object.assign(lane, { el: h('div', { class: 'lane-row' + (i === res.mine ? ' mine' : '') }, h('span', { class: 'lane l' + (i + 1) }, i + 1), h('div', { class: 'lane-track' }, run), h('span', { class: 'lane-name' }, x.name)) });
    });
    const track = h('div', { class: 'track' }, lanes.map((l) => l.el), h('div', { class: 'finish' }));
    const out = h('div', { class: 'race-out' });
    body.append(h('div', { class: 'col race-view' }, track, out));
    const T = (META.opt.fast ? 2200 : 5200), fin = [], ex = [];
    res.order.forEach((hi, rank) => { fin[hi] = T * (0.86 + 0.035 * rank + (rank ? Math.random() * 0.01 : 0)); ex[hi] = 0.75 + Math.random() * 0.6; });
    await new Promise((r) => setTimeout(r, 500));
    const t0 = performance.now(); let lastG = 0;
    await new Promise((done) => {
      const frame = (now) => {
        const t = now - t0; let all = true;
        lanes.forEach((l, i) => {
          const k = Math.min(1, t / fin[i]); if (k < 1) all = false;
          const anim = l.frames && l.img.isConnected;
          if (anim) { const fi = k < 1 ? Math.floor(t / 95 + i) % l.frames.length : 0; if (fi !== l.fi) { l.fi = fi; l.img.src = l.frames[fi]; } }
          l.run.style.transform = `translate(${Math.round(TRACK * Math.pow(k, ex[i]))}px, ${!anim && k < 1 && Math.floor(t / 110 + i) % 2 ? -2 : 0}px)`;
        });
        if (t - lastG > 220 && !all) { lastG = t; SFX.gallop(); }
        if (all) done(); else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    res.order.forEach((hi, rank) => { if (rank < 3) lanes[hi].el.append(h('span', { class: 'place p' + (rank + 1) }, (rank + 1) + '착')); });
    const mineName = res.horses[res.mine].name;
    if (res.win) { out.append(resultBox(res, [[`${res.mine + 1}번 ${mineName} · ${res.place}착 적중!`, 'big'], ['+' + won(res.payout), 'plus']])); celebrate(res.payout, res.amount, res.notes); }
    else { out.append(resultBox(res, [[`${res.mine + 1}번 ${mineName} · ${res.place}착`, 'big'], [(res.back >= res.amount ? '건 돈 환급' : '−' + won(res.amount) + (res.back ? ` (환불 ${won(res.back)})` : '')), res.back >= res.amount ? '' : 'minus']])); SFX.lose(); }
    settleHold(); BUSY = false; hud();
    out.append(h('div', { class: 'row end' }, btn('다음 경주', 'main', () => { st.pick = 0; rerender(); })));
  }
  drawList(); drawExp();
  root.append(venueHead('경마장', '1착 말을 맞힌다(단승) · 배당은 인기순이라 <b>컨디션</b>은 반영되지 않는다'),
    h('div', { class: 'vbody' }, h('div', { class: 'col h-left' }, h('div', { class: 'lbl' }, '오늘의 경주'), list),
      h('div', { class: 'col h-right' }, G.buffs.syringe ? h('div', { class: 'hint hot' }, '도핑 주사 대기: 내 말 3배') : null, exp, picker, goBtn)));
};

// ───────── 로또 ─────────
const LINE_NAMES = 'ABCDEFGH';
function lottoBalls(nums, hits, known) { return h('span', { class: 'lballs' }, nums.map((n) => h('i', { class: 'lb c' + Math.floor((n - 1) / 10) + (hits && hits.includes(n) ? ' hit' : '') + (hits && !hits.includes(n) ? ' dimmed' : '') + (known && known.includes(n) ? ' known' : '') }, n))); }
SCREENS.lotto = (root) => {
  syncST();
  const st = ST.lotto, L = G.lotto, max = lottoMaxLines();
  st.nums = st.nums.filter((n) => n <= L.pool);
  const grid = h('div', { class: 'lgrid' }), goBtn = h('div', { class: 'row end' }), cnt = h('div', { class: 'lbl' });
  const picker = amountPicker(st, drawBuy);
  function drawGrid() {
    grid.innerHTML = ''; cnt.textContent = `번호 6개 고르기 (${st.nums.length}/6)`;
    for (let n = 1; n <= L.pool; n++) {
      const b = h('button', { class: 'ln' + (st.nums.includes(n) ? ' on' : '') + (L.known.includes(n) ? ' known' : ''), tip: L.known.includes(n) ? '<div class="tt-name">당첨 번호</div><div class="tt-desc">이번 주에 반드시 나오는 번호.</div>' : null }, n);
      b.onclick = () => { if (BUSY) return; const i = st.nums.indexOf(n); if (i >= 0) st.nums.splice(i, 1); else if (st.nums.length < 6) st.nums.push(n); else { SFX.deny(); return; } SFX.click(); drawGrid(); drawBuy(); };
      grid.append(b);
    }
  }
  function auto() { const s = new Set(L.known.slice(0, 6)); while (s.size < 6) s.add(1 + ri(L.pool)); st.nums = [...s]; drawGrid(); drawBuy(); }
  function drawBuy() {
    goBtn.innerHTML = '';
    const off = !lottoOpen() ? '일요일은 판매 안 함' : L.lines.length >= max ? `이번 주 ${max}줄 다 삼` : st.nums.length < 6 ? `번호 ${6 - st.nums.length}개 더 고르기` : G.stamina < 1 ? '체력 없음' : st.amount < 100 ? '돈 부족' : '';
    goBtn.append(btn(`이 번호로 산다 · ${won(st.amount)}`, 'main', () => { if (lottoBuy(st.nums, st.amount)) { SFX.buy(); floatText('−' + won(st.amount), 'minus'); st.nums = []; rerender(); } }, off));
  }
  drawGrid(); drawBuy();
  const lines = h('div', { class: 'lines' }, L.lines.length ? L.lines.map((l, i) => h('div', { class: 'line' }, h('b', null, LINE_NAMES[i]), lottoBalls(l.nums, null, L.known), h('span', { class: 'dim-t' }, wonS(l.cost)))) : h('div', { class: 'empty-line' }, '아직 산 로또가 없다'));
  const prize = h('div', { class: 'ptable two' }, [3, 4, 5, 6].map((m) => h('div', { class: 'prow', tip: `<div class="tt-name">${m}개 일치</div><div class="tt-desc">줄 값의 ${LOTTO_PRIZE[m].toLocaleString('ko-KR')}배<br>조작 없는 확률 ${pct(lottoBaseOdds(m))}</div>` }, h('span', null, m + '개'), h('span', null, '×' + LOTTO_PRIZE[m].toLocaleString('ko-KR')))));
  root.append(venueHead('로또 6/' + L.pool, `<b>토요일 밤</b> 추첨 · 공 ${L.pool}개 중 ${lottoDrawCount()}개가 나온다`),
    h('div', { class: 'vbody' },
      h('div', { class: 'col l-left' }, cnt, grid, h('div', { class: 'row' }, btn('자동', '', auto), btn('지우기', '', () => { st.nums = []; drawGrid(); drawBuy(); })), L.known.length ? h('div', { class: 'hint hot' }, '알아낸 당첨 번호: ' + L.known.join(', ')) : null),
      h('div', { class: 'col l-right' }, h('div', { class: 'lbl' }, `이번 주 내 로또 (${L.lines.length}/${max}줄)`), lines, h('div', { class: 'lbl' }, '당첨금 (줄 값의 배수)'), prize, picker, goBtn)));
};

// ───────── 연금복권 ─────────
SCREENS.pension = (root) => {
  syncST();
  const st = ST.pension, P = G.pension;
  if (P.known != null) st.d[3] = P.known;
  const dials = h('div', { class: 'dials' }), goBtn = h('div', { class: 'row end' });
  const picker = amountPicker(st, drawBuy);
  function drawDials() {
    dials.innerHTML = '';
    st.d.forEach((v, j) => {
      const lock = j === 3 && P.known != null;
      const up = h('button', { class: 'dial-b' }, '▲'), dn = h('button', { class: 'dial-b' }, '▼');
      up.onclick = () => { if (BUSY || lock) return; SFX.tick(); st.d[j] = (v + 1) % 10; drawDials(); };
      dn.onclick = () => { if (BUSY || lock) return; SFX.tick(); st.d[j] = (v + 9) % 10; drawDials(); };
      dials.append(h('div', { class: 'dial' + (lock ? ' known' : '') }, up, h('div', { class: 'dial-v' }, v), dn));
    });
  }
  function drawBuy() {
    goBtn.innerHTML = '';
    const off = !pensionOpen() ? '이번 주 추첨 끝남' : P.tickets.length >= PENSION_TICKETS ? `이번 주 ${PENSION_TICKETS}장 다 삼` : G.stamina < 1 ? '체력 없음' : st.amount < 100 ? '돈 부족' : '';
    goBtn.append(btn(`이 번호로 산다 · ${won(st.amount)}`, 'main', () => { if (pensionBuy(st.d, st.amount)) { SFX.buy(); floatText('−' + won(st.amount), 'minus'); rerender(); } }, off));
  }
  drawDials(); drawBuy();
  const eb = has('earlybird') ? 1.5 : 1;
  const rows = [['끝 1자리', '건 돈 그대로'], ['끝 2자리', '건 돈 ×10'], ['끝 3자리', `매일 건 돈 ×${2 * eb} 연금`], ['4자리 모두', `매일 건 돈 ×${20 * eb} 연금`]];
  root.append(venueHead('연금복권', '<b>목요일 밤</b> 추첨 · 끝자리부터 이어서 맞은 자리 수로 당첨'),
    h('div', { class: 'vbody' },
      h('div', { class: 'col n-left' }, h('div', { class: 'lbl' }, '번호 네 자리'), h('div', { class: 'pticket' }, dials), h('div', { class: 'row center' }, btn('아무 번호', '', () => { st.d = st.d.map((v, j) => (j === 3 && P.known != null ? v : ri(10))); drawDials(); })),
        P.known != null ? h('div', { class: 'hint hot' }, '끝자리 쪽지: 이번 주 끝자리는 ' + P.known) : null,
        h('div', { class: 'hint' }, `자리마다 내 ${P.tickets.length ? '첫 번째 복권' : '번호'}와 같을 확률 ${pct(pensionMatchP())}`)),
      h('div', { class: 'col n-right' }, h('div', { class: 'lbl' }, `이번 주 내 연금복권 (${P.tickets.length}/${PENSION_TICKETS}장)`),
        h('div', { class: 'lines' }, P.tickets.length ? P.tickets.map((t) => h('div', { class: 'line' }, h('span', { class: 'pdigits' }, t.d.map((x) => h('i', null, x))), h('span', { class: 'dim-t' }, wonS(t.cost)))) : h('div', { class: 'empty-line' }, '아직 산 연금복권이 없다')),
        h('div', { class: 'lbl' }, '당첨'), h('div', { class: 'ptable' }, rows.map(([a, b]) => h('div', { class: 'prow' }, h('span', null, a), h('span', null, b)))),
        P.daily > 0 ? h('div', { class: 'hint hot' }, '받는 연금: 매일 ' + won(P.daily)) : null, picker, goBtn)));
};

// ───────── 거래소 ─────────
function spark(hist, w, hh) {
  const c = h('canvas', { width: w, height: hh, class: 'spark' }), x = c.getContext('2d');
  const lo = Math.min(...hist), hi = Math.max(...hist), n = hist.length;
  const up = hist[n - 1] >= hist[n - 2];
  x.fillStyle = up ? '#e43b44' : '#0099db';
  const yAt = (v) => Math.round((hh - 4) * (1 - (v - lo) / (hi - lo || 1))) + 1;
  let py = null;
  for (let px = 0; px <= w - 2; px++) {
    const f = px * (n - 1) / (w - 2), k = Math.min(n - 2, Math.floor(f)), y = yAt(hist[k] + (hist[k + 1] - hist[k]) * (f - k));
    const a = py == null ? y : Math.min(py, y), b = py == null ? y : Math.max(py, y);
    x.fillRect(px, a, 2, b - a + 2); py = y;
  }
  return c;
}
const pctS = (r) => (r >= 0 ? '+' : '') + (r * 100).toFixed(1) + '%';
const priceS = (p) => (p >= 1000 ? Math.round(p).toLocaleString('ko-KR') : p.toFixed(p >= 100 ? 0 : 1));
SCREENS.market = (root) => {
  syncST();
  const st = ST.market, hints = marketHints();
  const list = h('div', { class: 'm-list' }), side = h('div', { class: 'col m-right' });
  const picker = amountPicker(st, drawSide, marketCap, '포지션 한도');
  function drawList() {
    list.innerHTML = '';
    for (const a of ASSETS) {
      const m = G.market.a[a.id], n = m.hist.length, chg = n > 1 ? m.hist[n - 1] / m.hist[n - 2] - 1 : 0, p = G.market.pos[a.id], hint = hints[a.id];
      const b = h('button', { class: 'm-row' + (st.pick === a.id ? ' on' : '') }, ico('market', a.id),
        h('div', { class: 'm-name' }, h('b', null, a.name), h('span', null, a.kind + ' · 하루 ±' + Math.round(a.vol * 100 * (has('leverage') ? 2 : 1)) + '%' + (a.pump ? ' · 가끔 떡상/떡락' : ''))),
        spark(m.hist, 56, 22),
        h('div', { class: 'm-price' }, h('b', null, priceS(m.price)), h('span', { class: chg >= 0 ? 'up' : 'dn' }, pctS(chg))),
        hint ? h('span', { class: 'm-hint ' + hint, tip: hint === 'top' ? '<div class="tt-name">찌라시</div><div class="tt-desc">내일 가장 많이 오를 종목.</div>' : '<div class="tt-name">내일 신문</div><div class="tt-desc">내일 ' + (hint === 'up' ? '오른다' : '내린다') + '.</div>' }, hint === 'top' ? '급등' : hint === 'up' ? '▲' : '▼') : h('span', { class: 'm-hint none' }),
        p ? h('div', { class: 'm-pos ' + (p.value >= p.cost ? 'up' : 'dn') }, h('b', null, (p.dir > 0 ? '롱 ' : '숏 ') + wonS(p.value)), h('span', null, pctS(p.value / p.cost - 1))) : h('div', { class: 'm-pos none' }, '–'));
      b.onclick = () => { if (BUSY) return; SFX.click(); st.pick = a.id; drawList(); drawSide(); };
      list.append(b);
    }
  }
  function drawSide() {
    side.innerHTML = '';
    const a = assetDef(st.pick), p = G.market.pos[a.id];
    side.append(h('div', { class: 'lbl' }, a.name));
    if (p) {
      const pl = p.value - p.cost;
      side.append(h('div', { class: 'kv' }, h('span', null, '방향'), h('b', null, p.dir > 0 ? '롱 (오르면 번다)' : '숏 (내리면 번다)')), h('div', { class: 'kv' }, h('span', null, '넣은 돈'), h('b', null, won(p.cost))), h('div', { class: 'kv' }, h('span', null, '지금 값'), h('b', { class: pl >= 0 ? 'plus' : 'minus' }, won(p.value))),
        h('div', { class: 'hint' }, '값은 밤마다 움직인다. 일요일 밤에는 자동으로 정리된다.'),
        h('div', { class: 'row end', style: { marginTop: 'auto' } }, btn(`정리한다 ${pl >= 0 ? '+' : '−'}${won(Math.abs(pl))}`, 'main', () => { const v = marketClose(a.id); SFX.coin(); floatText('+' + won(v), 'plus'); rerender(); })));
    } else {
      const dirB = (d, label) => { const b = h('button', { class: 'bet' + (st.dir === d ? ' on' : '') }, h('b', null, label), h('span', null, d > 0 ? '오르면 번다' : '내리면 번다')); b.onclick = () => { SFX.click(); st.dir = d; drawSide(); }; return b; };
      side.append(h('div', { class: 'pb-side' }, dirB(1, '롱'), dirB(-1, '숏')), h('div', { class: 'hint' }, `수수료 ${MARKET_FEE * 100}% · 여는 데 체력 1, 정리는 공짜 · 값이 0이 되면 청산`), picker,
        h('div', { class: 'row end' }, btn(`${st.dir > 0 ? '롱' : '숏'} 잡는다 · ${won(st.amount)}`, 'main', () => { if (marketOpen(a.id, st.dir, st.amount)) { SFX.buy(); floatText('−' + won(st.amount), 'minus'); rerender(); } }, G.stamina < 1 ? '체력 없음' : st.amount < 100 ? '돈 부족' : '')));
    }
  }
  drawList(); drawSide();
  root.append(venueHead('거래소', '포지션은 <b>밤마다</b> 값이 움직인다 · 종목마다 하나씩 · 일요일 밤 자동 정리'),
    h('div', { class: 'vbody' }, h('div', { class: 'col m-left' }, h('div', { class: 'm-head' }, h('span', null, '종목'), h('span', null, '2주 흐름 · 지금 값'), h('span', null, '내 포지션')), list), side));
};

// ───────── 내 방 ─────────
SCREENS.room = (root) => {
  const scene = h('div', { class: 'room-scene' }, h('div', { class: 'room-wall' }), h('div', { class: 'room-win' }), h('div', { class: 'room-floor' }));
  for (const it of ROOM.slice().sort((a, b) => a.pos[1] - b.pos[1])) if (G.room.includes(it.id)) scene.append(h('div', { class: 'room-it', style: { left: it.pos[0] + 'px', top: it.pos[1] + 'px' }, tip: `<div class="tt-name">${it.name}</div><div class="tt-desc">${it.desc}</div>` }, ico('room', it.id, 2)));
  if (!G.room.length) scene.append(h('div', { class: 'room-empty' }, '텅 빈 반지하. 가구를 들이면 능력치가 붙는다.'));
  const list = h('div', { class: 'room-list' }, ROOM.map((it) => {
    const own = G.room.includes(it.id);
    return h('div', { class: 'room-row' + (own ? ' own' : '') }, ico('room', it.id), h('div', { class: 'm-name' }, h('b', null, it.name), h('span', { class: 'plus' }, it.desc)),
      own ? h('span', { class: 'room-own' }, '들임') : btn(won(it.price), 'main', () => { if (buyRoom(it.id)) { SFX.buy(); floatText('−' + won(it.price), 'minus'); rerender(); } }, G.money < it.price ? `${wonS(it.price)}원 · 돈 부족` : ''));
  }));
  const stats = [['행운', '+' + roomStat('luck') + '%'], ['하루 체력', maxStamina()], ['유물 칸', relicSlots()], ['치트 칸', cheatSlots()], ['1회 한도', '+' + roomStat('limit') + '%'], ['당첨금', '+' + roomStat('payout') + '%']];
  root.append(venueHead('내 방', '가구는 <b>능력치</b>가 붙고 이번 판이 끝날 때까지 간다 · 값은 주차가 올라도 그대로'),
    h('div', { class: 'vbody' }, h('div', { class: 'col room-left' }, scene, h('div', { class: 'room-stats' }, stats.map(([a, b]) => h('div', { class: 'kv' }, h('span', null, a), h('b', null, b))))), h('div', { class: 'col room-right' }, h('div', { class: 'lbl' }, `가구 ${G.room.length}/${ROOM.length}`), list)));
};

// ───────── 사채 ─────────
function loanBox() {
  const left = loanLeft(), rate = loanRate(), unit = baseLimit();
  const opt = (amt) => btn(`${won(amt)} 빌린다`, 'main', () => { const got = borrow(amt); if (got) { closeModal(w); SFX.coin(); floatText('+' + won(got), 'plus'); toast(`이번 주 목표가 ${won(target())}이 됐다`); rerender(); } }, amt > left || amt <= 0 ? '한도 초과' : '');
  const w = modal(h('div', null,
    h('p', { class: 'p', html: `빌린 돈에 이자 <b>${Math.round(rate * 100)}%</b>가 붙어 <b>이번 주 목표</b>에 얹힌다. 일요일 밤에 한꺼번에 갚는다.` }),
    h('div', { class: 'kv' }, h('span', null, '이번 주에 더 빌릴 수 있는 돈'), h('b', null, won(left))),
    h('div', { class: 'kv' }, h('span', null, '지금 빚(이자 포함)'), h('b', { class: G.loan.owed ? 'minus' : '' }, won(G.loan.owed))),
    h('div', { class: 'kv' }, h('span', null, '이번 주 낼 돈'), h('b', null, won(target()))),
    h('div', { class: 'row end wrap' }, btn('그만둔다', '', () => closeModal(w)), opt(unit), opt(unit * 2), left > unit * 2 ? opt(left) : null)), { title: '사채 사무실' });
}
