// 럭키 위크 — 복권 화면 다섯(긁는 복권 · 파워볼 · 경마 · 로또 · 연금복권)
'use strict';

// 화면을 다시 그려도 남는 고른 값
const ST = { week: 0, scratch: { tier: 0, res: null }, pb: { bet: 'odd', amount: null, last: null }, race: { pick: 0, amount: null, res: null }, lotto: { nums: [], amount: null }, pension: { d: [7, 7, 7, 7], amount: null }, market: { pick: 'a_index', dir: 1, amount: null }, slot: { amount: null }, bj: { amount: null }, toto: { picks: [], amount: null }, page: 'town' };
function syncST() { if (ST.week !== G.week) { ST.week = G.week; ST.pb.amount = ST.race.amount = ST.lotto.amount = ST.pension.amount = ST.market.amount = ST.slot.amount = ST.bj.amount = ST.toto.amount = null; ST.toto.picks = []; ST.scratch.tier = null; ST.scratch.res = null; ST.pb.last = null; ST.race.res = null; ST.lotto.nums = []; } }

function venueHead(title, sub) {
  const home = SCREEN === 'market' || (lottoOnly() && SCREEN === 'scratch'), back = home ? 'hub' : lottoOnly() ? 'scratch' : 'street';
  return h('div', { class: 'vhead' }, btn(SCREEN === 'market' ? '← 방으로' : home ? '← 집으로' : lottoOnly() ? '← 복권방으로' : ST.page === 'down' ? '← 번화가로' : '← 거리로', '', () => { SFX.back(); go(back); }), h('div', { class: 'vtitle' }, title), h('div', { class: 'vsub', html: sub || '' }));
}
// 단골 등급 표시(가게 머리줄)
function regChip(g) { const lv = regLevel(g), nx = regNext(g); return `<span class="regchip" title="">단골 ${lv}등급</span> 한 번에 <b>${won(vLimit(g))}</b>까지` + (nx ? ` · 다음 등급까지 ${nx}번` : ' · 최고 등급'); }
function resultBox(res, lines) {
  // lines: [[글, 클래스]] — 결과 요약 상자
  return h('div', { class: 'result ' + (res.win ? 'win' : 'lose') }, lines.map(([t, c]) => h('div', { class: c || '' }, t)), res.notes && res.notes.length ? h('div', { class: 'notes' }, res.notes.map((n) => h('span', { class: 'note' }, n))) : null);
}
// 당첨 연출: 건 돈 대비 배수로 당첨 · 중박 · 대박 · 초대박
function celebrate(payout, stake, notes) {
  const [, kind, title] = winTier(payout, stake), combo = (notes || []).filter((n) => /[×+]\d/.test(n)).length;
  if (kind === 'mega') { SFX.jackpot(); confetti(110); setTimeout(() => confetti(80), 900); }
  else if (kind === 'big') { SFX.bigwin(); confetti(60); }
  else SFX.win();
  floatText('+' + won(payout), 'plus');
  return splash(kind, title, payout, combo >= 2 ? `콤보 ${combo}단 · ` + notes.slice(0, 4).join(' · ') : (notes && notes.length ? notes.slice(0, 3).join(' · ') : ''));
}
// 꽝 · 빗나감
function mourn(title, sub) { SFX.lose(); return splash('lose', title, 0, sub || ''); }
function settleHold() { HOLD = 0; tweenMoney(); luckFx(); }

// ───────── 긁는 복권 ─────────
// 긁는 판: res.cells를 은박으로 덮고 긁게 한다. 칸은 동전이 한 번 지나가면 열린다(OPEN_AT). 다 열리면 바로 끝난다.
// 긁는 도중에 아래 치트 칸의 도구를 눌러 쓸 수 있다(LIVE). 꽝으로 끝나면 결과 밑에 「딱풀로 뒤집는다」 단추가 붙는다(post). 끝나면 onDone(아래 줄)
let LIVE = null;   // 지금 긁는 판(치트 칸이 부른다): { use(id) }
const SC_SYM = ['s1', 's2', 's3', 's7', 's4', 's5', 's6', 's8'];   // 클로버 · 체리 · 종 · 편자 · 별 · 다이아 · 왕관 · 돈자루(낮은 금액부터)
const PIP_MARK = { yel: '●', blu: '▲', red: '■', grn: '◆', gold: '★' };
const bagTone = (m) => ({ 1: 'yel', 2: 'blu', 3: 'grn', 5: 'red' }[m] || 'gold');   // 복주머니 공의 색(배수별)
function scratchBoard(mount, t, res, onDone) {
  BUSY = true; mount.innerHTML = '';
  const btn = (...a) => { const b = window.btn(...a); b.classList.add('always'); return b; };
  const W = 216, H = 132, CW = 72, CH = 44;
  const kind = res.kind || 'match', p3 = kind === 'pick3';
  const vals = p3 ? Array(9).fill(null) : res.cells.slice();   // 칸의 값(세 칸 긁기는 긁는 차례대로 정해진다). 'T' = 벌점 무늬
  const trap = res.trap ? TRAPS[res.trap] : null;
  const SYM = SC_SYM, tw = res.tw || null, isBag = kind === 'bag', lim = res.maxOpen || 0;   // tw = 별난 복권의 규칙 · lim = 열 수 있는 칸 수(0 = 다)
  const symOf = (a) => { if (isBag) return SYM[Math.max(0, BAG.tiers.indexOf(Math.round(a / t.base)))]; const m = scratchMults(t).map((x) => x * t.base), i = m.indexOf(a); return i < 0 ? null : SYM[Math.max(0, SYM.length - m.length + i)] || SYM[0]; };   // 금액마다 무늬 하나
  const isBonus = (a) => typeof a === 'string' && a !== 'J' && a !== 'T' && a !== 'X';
  const pad = (n) => String(n).padStart(2, '0');
  const open = Array(9).fill(false);
  const dark = new Set(res.dark || []);   // 검은 공이 든 칸
  const cells = vals.map((_, k) => h('div', { class: 'cell' }));
  // 칸마다 로또 공이 들어 있다(작가 2026-11-26 「로또 공처럼, 공 안에 숫자」). 공은 은박 밑에 처음부터 그려져 있어 긁는 만큼 보이고, 열려도 공 그대로다.
  //   행운 번호: 공 색 = 번호대(1~10 노랑 · 11~20 파랑 · 21~30 빨강). 금액은 번호가 맞았을 때 나온다.
  //   금액 복권: 공 색 = 금액대(이웃한 두 금액이 같은 색 — 색만 보고는 같은 금액인지 모른다).
  //   검은 공 = 열기 전에는 속을 모른다(벌점 무늬이거나 보통 공). 세 칸 긁기는 열어야 정해지므로 회색 공.
  const TONES = ['yel', 'blu', 'red', 'grn'], ballOf = (cls, txt, big) => h('div', { class: 'lb c-' + cls + (big ? ' big' : '') }, h('b', null, txt));
  const toneOf = (a) => { if (isBag) return bagTone(Math.round(a / t.base)); if (tw === 'wear') return TONES[Math.max(0, scratchMults(t).indexOf(Math.round(a / t.base))) % 3];   // 닳은 동전: 색 셋, 색 하나에 금액 둘(흔한 것 하나 · 드문 것 하나)
    const m = scratchMults(t).map((x) => x * t.base), i = Math.max(0, m.indexOf(a)); return TONES[Math.min(TONES.length - 1, Math.floor(i * TONES.length / Math.max(1, m.length)))]; };
  const fakeTone = vals.map(() => TONES[ri(TONES.length)]);   // 벌점 무늬가 숨는 공의 겉 색(판마다 아무 색)
  function paint(k, full) {
    const a = vals[k], el = cells[k], shown = !!(open[k] || full); el.innerHTML = '';   // 꼭 참 · 거짓으로(undefined면 classList.toggle이 뒤집어 붙인다)
     el.classList.toggle('jack', a === 'J' && shown); el.classList.toggle('bonus', isBonus(a) && shown); el.classList.toggle('trap', a === 'T' && shown);
    if (!shown && (dark.has(k) || a == null)) { el.append(ballOf(dark.has(k) ? 'dark' : 'gry', '?', true)); return; }
    if (a == null) return;
    if (a === 'X') { el.append(ballOf('gry', shown ? '꽝' : '')); return; }   // 복주머니의 꽝 공
    if (a === 'T' && !shown) { const n = kind === 'lucky' ? res.nums[k] : 0; el.append(kind === 'lucky' ? ballOf(n <= 10 ? 'yel' : n <= 20 ? 'blu' : 'red', pad(n), true) : ballOf(fakeTone[k], '')); return; }   // 안 열린 벌점 무늬는 보통 공으로 보인다
    if (a === 'T') { const i = ico('scratch-sym', res.trap === 'cat' ? 'blackcat' : res.trap, 1); i._ph = trap.name; el.append(i, h('span', { class: 'c-trap' }, trap.name)); }
    else if (typeof a === 'number') {
      if (kind === 'lucky') { const n = res.nums[k], hit = n === res.lucky; el.append(ballOf(n <= 10 ? 'yel' : n <= 20 ? 'blu' : 'red', pad(n), true)); if (shown) el.append(h('span', { class: 'c-amt' + (hit ? ' on' : '') }, full || hit ? wonS(a) : '?')); }
      else { const sy = symOf(a); el.append(ballOf(toneOf(a), shown ? wonS(a) : '')); if (shown && sy) el.append(ico('scratch-sym', sy, 0.5)); }   // 금액은 열려야 공에 찍힌다(안 열면 공 색만: 같은 색이어도 금액은 다를 수 있다)
    }
    else el.append(ballOf('gold', shown ? (a === 'J' ? '잭팟' : BONUS[a].label) : ''));
  }
  const cv = h('canvas', { width: W, height: H, class: 'foil' });
  const banner = h('div', { class: 'tk-banner' });
  const rule = h('div', { class: 'tk-rule' }, kind === 'lucky' ? ['행운 번호 ', h('i', { class: 'lb mini c-' + (res.lucky <= 10 ? 'yel' : res.lucky <= 20 ? 'blu' : 'red') }, h('b', null, pad(res.lucky)))] : tw ? TWISTS[tw].rule : kind === 'match' ? null : TICKET_KINDS[kind][0]);
  const tk = h('div', { class: 'ticket hue-' + t.hue + (res.gold ? ' gold' : '') }, h('div', { class: 'tk-head' }, (res.gold ? '황금 ' : '') + t.name), rule, h('div', { class: 'grid', style: { width: W + 'px', height: H + 'px' } }, cells, cv), banner);
  const info = h('div', { class: 'lv-info' }), foot = h('div', { class: 'row center wrap' });
  mount.append(tk, info, foot);
  const c = cv.getContext('2d');
  const foil = (x, y, w, hh) => { c.globalCompositeOperation = 'source-over'; c.fillStyle = '#8b9bb4'; c.fillRect(x, y, w, hh); for (let yy = y; yy < y + hh; yy += 4) for (let xx = x + ((yy / 4) % 2) * 4; xx < x + w; xx += 8) { c.fillStyle = '#c0cbdc'; c.fillRect(xx, yy, 4, 4); } c.fillStyle = '#5a6988'; for (let i = 1; i < 3; i++) { c.fillRect(i * CW - 1, 0, 2, H); c.fillRect(0, i * CH - 1, W, 2); } c.globalCompositeOperation = 'destination-out'; };
  foil(0, 0, W, H);
  const BS = 4, cols = W / BS, rows = H / BS, done = new Uint8Array(cols * rows), peeked = {};
  cells.forEach((_, k) => paint(k));
  // 덧판: 은박 위로 비치는 것 — 공 색(닳은 동전 · 줄줄이) · 별 공(무늬 수첩) · 줄 끝 숫자(줄 힌트)
  const ov = h('div', { class: 'sc-ov' }), pips = {}; tk.querySelector('.grid').append(ov);
  const toneAt = (k) => (typeof vals[k] === 'number' ? toneOf(vals[k]) : 'gold');
  if (tw === 'wear' || tw === 'chain') cells.forEach((_, k) => { pips[k] = h('i', { class: 'sc-pip c-' + toneAt(k), style: { left: (k % 3) * CW + CW / 2 - 8 + 'px', top: Math.floor(k / 3) * CH + CH / 2 - 8 + 'px' } }, PIP_MARK[toneAt(k)] || ''); ov.append(pips[k]); });   // 칸 가운데 색 점 + 모양(색만으로 가르지 않게)
  if (tw === 'card' && res.star >= 0) { pips[res.star] = h('i', { class: 'sc-star', style: { left: (res.star % 3) * CW + 3 + 'px', top: Math.floor(res.star / 3) * CH + 2 + 'px' } }, '★'); ov.append(pips[res.star]); }
  if (tw === 'hint') { res.hintRows.forEach((n, r) => ov.append(h('i', { class: 'sc-hint', style: { left: W + 3 + 'px', top: r * CH + CH / 2 - 6 + 'px' } }, '◀' + n))); res.hintCols.forEach((n, cc) => ov.append(h('i', { class: 'sc-hint', style: { left: cc * CW + CW / 2 - 10 + 'px', top: H + 3 + 'px' } }, '▲' + n))); }   // 줄 끝 숫자는 판 바깥에(칸의 값으로 읽히지 않게)
  let links = 0, lastTone = null;   // 줄줄이: 같은 색을 연달아 연 횟수
  let finished = false, down = false, pick = null, peeks = p3 ? 0 : spPeeks(), waiting = false;
  const openIdx = () => [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => open[i]);
  const B = () => ({ cells: vals, open: openIdx(), peeked, links });
  const openLeft = () => (lim ? Math.max(0, lim - openIdx().length) : leftAll()), mates = () => (res.hintSet || []).filter((i) => open[i]).length;
  const leftAll = () => (p3 ? 3 - openIdx().length : open.filter((x) => !x).length), leftWhite = () => (p3 ? leftAll() : open.filter((x, i) => !x && !dark.has(i)).length);
  const darkLeft = () => [...dark].filter((i) => !open[i]), trapLeft = () => darkLeft().filter((i) => vals[i] === 'T').length, trapHid = () => (p3 ? 0 : vals.filter((v, i) => v === 'T' && !open[i]).length);
  const liveTools = () => (cheatsBlocked() ? [] : G.cheats.filter((id) => cheatDef(id).use === 'live'));
  const reached = {}, reachTag = h('div', { class: 'reach-tag' }); tk.append(reachTag);
  const flash = (text) => { reachTag.textContent = text; reachTag.classList.remove('on'); void reachTag.offsetWidth; reachTag.classList.add('on'); };
  const reach = (key, idx, text) => { if (reached[key]) return; reached[key] = true; idx.forEach((i) => cells[i].classList.add('reach')); SFX.reach(); flash(text); tk.classList.add('tense'); };
  // 열린 칸을 보고 「하나만 더」(리치)와 이미 선 당첨을 표시한다
  function tension() {
    cells.forEach((el) => el.classList.remove('hit'));
    const opened = openIdx(), same = (a) => opened.filter((i) => vals[i] === a);
    if (same('J').length === 2) reach('J', same('J'), '리치! 잭팟 하나만 더');
    if (same('J').length === 3) same('J').forEach((i) => cells[i].classList.add('hit'));
    if (kind === 'lucky') { opened.forEach((k) => { if (typeof vals[k] === 'number' && res.nums[k] === res.lucky) cells[k].classList.add('hit'); }); return; }
    if (tw === 'hint') { const m = res.hintSet.filter((i) => open[i]); if (m.length === 2 && vals[m[0]] === vals[m[1]] && typeof vals[m[0]] === 'number') reach('H', m, '리치! 남은 후보 하나가 같으면 당첨'); const am = {}; opened.forEach((i) => { if (typeof vals[i] === 'number') (am[vals[i]] = am[vals[i]] || []).push(i); }); Object.values(am).forEach((s) => { if (s.length >= 3) s.forEach((i) => cells[i].classList.add('hit')); }); return; }   // 줄 힌트: 「하나만 더」는 후보 둘이 같을 때만(없는 셋째를 기다리게 하지 않는다)
    if (kind === 'line') {
      for (const L of SLINES) {
        const o = L.filter((i) => open[i]);
        if (o.length === 2 && typeof vals[o[0]] === 'number' && vals[o[0]] === vals[o[1]]) reach('L' + L.join(''), o, `리치! 이 줄에 ${wonS(vals[o[0]])}원 하나만 더`);
        if (o.length === 3 && typeof vals[o[0]] === 'number' && vals[o[0]] === vals[o[1]] && vals[o[1]] === vals[o[2]]) o.forEach((i) => cells[i].classList.add('hit'));
      }
      return;
    }
    const amts = [...new Set(opened.map((i) => vals[i]).filter((a) => typeof a === 'number'))].sort((x, y) => y - x);
    const real = tw === 'wear' || tw === 'chain', still = (a) => vals.some((v, i) => v === a && !open[i]) && openLeft() > 0;   // 색이 비치거나 칸 수가 모자란 복권은 그 금액이 정말 남았을 때만 리치
    for (const a of amts) { const s = same(a); if (s.length === 2 && (!real || still(a))) { reach('A' + a, s, `리치! ${wonS(a)}원 하나만 더`); break; } }
    for (const a of amts) { const s = same(a); if (s.length >= 3) s.forEach((i) => cells[i].classList.add('hit')); }
  }
  function draw() {
    if (finished) return;
    info.innerHTML = pick ? `<b>${cheatDef(pick).name}</b>: 칸을 누른다` : pick === 0 ? '<b>톡톡</b>: 엿볼 칸을 누른다' : waiting ? '다 긁었다. <b>꽝</b>이다 — 아래 도구로 뒤집을 수 있다.' : dark.size ? (darkLeft().length ? `<b>검은 공</b> ${darkLeft().length}개 가운데 <b class="minus">${trap.name}</b> ${trapLeft()} · 당첨은 <b>연 칸</b>으로만 친다` : '검은 공을 다 열었다') : tw === 'hint' ? `후보 공 <b>${mates()}/3</b> · 남은 긁기 <b>${openLeft()}칸</b> · 셋이 같은 금액이면 당첨` : tw === 'wear' ? `남은 긁기 <b>${openLeft()}칸</b> · 색 하나에 금액이 둘씩이다` : tw === 'chain' ? `같은 색을 이어서 연다 · 줄줄이 <b>${Math.min(CHAIN.max, links)}</b>번(+${Math.round(Math.min(CHAIN.max, links) * CHAIN.per * 100)}%)` : tw === 'card' ? '<b>★ 별 공</b>의 무늬가 수첩에 찍힌다.' : tw === 'layer' ? '같은 금액 셋이면 당첨. 당첨되면 <b>한 겹 더</b>를 고를 수 있다.' : isBag ? '내 주머니에서 뽑은 공이다. 같은 공 셋이면 당첨.' : trapHid() ? `이 장 어딘가에 <b class="minus">${trap.name}</b> ${trapHid()} · 겉으로는 모른다` : kind === 'lucky' ? '행운 번호와 같은 공을 찾는다. <b class="plus">금빛 공</b>은 덤이다.' : p3 ? '세 칸만 연다.' : kind === 'line' ? '같은 금액이 한 줄이면 당첨. <b class="plus">금빛 공</b>은 덤이다.' : '같은 금액 셋이면 당첨. <b class="plus">금빛 공</b>은 덤이다.';
    foot.innerHTML = '';
    if (pick != null) { foot.append(btn('그만둔다', '', () => { pick = null; draw(); })); return; }
    if (peeks > 0 && !waiting) { const b = btn(`톡톡 · ${peeks}번`, '', () => { pick = 0; draw(); }); b._tip = '<div class="tt-name">톡톡</div><div class="tt-desc">동전으로 두드려, 안 긁은 칸이 무엇인지 미리 본다. 좋은 동전일수록 여러 번.</div>'; foot.append(b); }
    if (waiting) foot.append(btn('이대로 끝낸다', 'main', () => finish()));
    else if (!p3 && leftAll() > 0 && !res.jackpotHit && scPrize(res, vals, openIdx()) > 0 && scPrize(res, vals, openIdx()) >= (typeof res.prize === 'number' ? res.prize : 0)) foot.append(btn('당첨! 여기서 받는다', 'main', () => finish()));   // 당첨이 섰으면 나머지는 안 긁어도 된다
    else if (!p3 && leftWhite() === 0 && leftAll() > 0) { const b = btn('여기까지 긁는다', '', () => finish()); b._tip = '<div class="tt-desc">남은 검은 공은 열지 않고 끝낸다. 그 안에 당첨 칸이 있었다면 못 받는다.</div>'; foot.append(b); }
  }
  function peekTag(k) { const v = vals[k]; peeked[k] = true; cells[k].dataset.peek = v === 'T' ? trap.name : v === 'J' ? '잭팟' : typeof v === 'number' ? (kind === 'lucky' ? pad(res.nums[k]) + ' · ' : '') + wonS(v) : BONUS[v].label; cells[k].classList.add('peeked', v === 'T' ? 'bad' : 'safe'); }
  // 다 열렸나: 당첨이거나 쓸 도구가 없으면 바로 끝내고, 꽝인데 도구가 있으면 기다린다
  function settle() {
    if (finished) return; if (leftAll() > 0 && !(lim && openIdx().length >= lim) && !(tw === 'hint' && mates() === 3)) { draw(); return; }   // 줄 힌트는 후보 셋이 다 열리면 바로 끝난다
    finish();   // 꽝이어도 기다리지 않는다: 뒤집기 단추는 결과 밑에 붙는다(post)
  }
  function openCell(k, quiet) {
    if (open[k] || finished || (p3 && openIdx().length >= 3) || (lim && openIdx().length >= lim)) return;
    if (p3) vals[k] = res.seq[openIdx().length];
    open[k] = true; paint(k); delete cells[k].dataset.peek; cells[k].classList.remove('peeked', 'bad', 'safe');
    c.fillRect((k % 3) * CW, Math.floor(k / 3) * CH, CW, CH); cells[k].classList.add('open'); if (pips[k]) pips[k].remove();
    if (tw === 'hint' && res.hintSet.includes(k)) { cells[k].classList.add('mate'); SFX.reach(); }
    if (tw === 'chain') { const tn = toneAt(k); if (lastTone == null) lastTone = tn; else if (tn === 'gold' || lastTone === 'gold' || tn === lastTone) { links++; if (links <= CHAIN.max) flash(`줄줄이 ${links}! +${Math.round(links * CHAIN.per * 100)}%`); if (tn !== 'gold') lastTone = tn; } else lastTone = tn; }
    if (vals[k] === 'T') {
      const r = scTrapHit(res); cells[k].classList.add('sprung'); down = false;
      if (r.free) { SFX.reach(); toast(`${trap.name}! 등산 갈고리 덕에 그냥 지나갔다`); }
      else if (r.warn) { SFX.reach(); flash(`${trap.name} 하나! 한 번 더 나오면 벌금`); }
      else { SFX.deny(); if (r.voided) HOLD = Math.max(0, HOLD - r.voided); floatText('−' + won(r.fine + r.voided), 'minus'); flash(`${trap.name}! −${wonS(r.fine + r.voided)}원`); tk.classList.add('shake'); setTimeout(() => tk.classList.remove('shake'), 400); }
      hud(); settle(); return;
    }
    if (!quiet) { if (isBonus(vals[k])) SFX.stamp(); else SFX.reveal(); }
    if (kind === 'lucky' && typeof vals[k] === 'number') { if (res.nums[k] === res.lucky) { SFX.reach(); flash(`행운 번호 ${pad(res.lucky)}!`); } else if (Math.abs(res.nums[k] - res.lucky) === 1) cells[k].classList.add('near'); }
    tension(); settle();
  }
  function scratchAt(x, y) {
    const R = coinNow().r; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); SFX.scratch();
    for (let by = Math.max(0, Math.floor((y - R) / BS)); by <= Math.min(rows - 1, Math.floor((y + R) / BS)); by++)
      for (let bx = Math.max(0, Math.floor((x - R) / BS)); bx <= Math.min(cols - 1, Math.floor((x + R) / BS)); bx++) {
        const dx = bx * BS + 2 - x, dy = by * BS + 2 - y; if (dx * dx + dy * dy <= R * R) done[by * cols + bx] = 1;
      }
    for (let k = 0; k < 9; k++) {
      if (open[k] || finished) continue;
      const x0 = (k % 3) * CW / BS, y0 = Math.floor(k / 3) * CH / BS; let n = 0;
      for (let yy = 0; yy < CH / BS; yy++) for (let xx = 0; xx < CW / BS; xx++) n += done[(y0 + yy) * cols + x0 + xx];
      if (n >= (CW / BS) * (CH / BS) * OPEN_AT) openCell(k);
    }
  }
  // 도구로 바뀐 칸: 다시 그리고, 닫힌 칸이면 은박을 새로 덮는다
  function refresh(k) { paint(k); if (!open[k]) { const x0 = (k % 3) * CW, y0 = Math.floor(k / 3) * CH; foil(x0, y0, CW, CH); for (let yy = 0; yy < CH / BS; yy++) for (let xx = 0; xx < CW / BS; xx++) done[(y0 / BS + yy) * cols + x0 / BS + xx] = 0; } else { cells[k].classList.add('fixed'); } }
  function useTool(id, k) {
    const before = res.payout, r = scTool(res, id, B(), k);
    if (r.no) { SFX.deny(); toast(r.no); return false; }
    SFX.buy(); (r.changed || []).forEach(refresh); (r.peek || []).forEach(peekTag);
    if (r.undo) { cells.forEach((el, i) => { if (el.classList.contains('sprung') && !el.classList.contains('erased')) el.classList.add('erased'); }); if (r.undo.voided) HOLD += r.undo.voided; floatText('+' + won(r.add), 'plus'); }
    else if (r.add > 0) { HOLD += res.payout - before; SFX.win(); flash(r.msg); confetti(30); }
    else if (r.tell) { flash(r.msg); if (r.tell !== 'lose') tk.classList.add('tense'); }
    toast(r.msg); waiting = false; tk.classList.toggle('tense', false); hud(); tension(); settle(); return true;
  }
  LIVE = { use(id) { if (finished) return; const d = cheatDef(id); if (d.use !== 'live') { SFX.deny(); toast('긁는 중에는 못 쓴다'); return; } if (d.pick) { pick = pick === id ? null : id; SFX.click(); draw(); } else useTool(id); } };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / SCALE, (e.clientY - r.top) / SCALE]; };
  const cellAt = (x, y) => Math.min(2, Math.max(0, Math.floor(x / CW))) + 3 * Math.min(2, Math.max(0, Math.floor(y / CH)));
  let lx = 0, ly = 0;
  cv.addEventListener('pointerdown', (e) => {
    if (finished) return; [lx, ly] = pos(e);
    if (pick != null) { const k = cellAt(lx, ly), id = pick; if (id === 0) { if (open[k] || peeked[k]) { SFX.deny(); return; } peeks--; SFX.tick(); peekTag(k); pick = null; draw(); } else if (useTool(id, k)) { pick = null; draw(); } return; }
    if (waiting) return;
    down = true; try { cv.setPointerCapture(e.pointerId); } catch (err) {} scratchAt(lx, ly);
  });
  cv.addEventListener('pointermove', (e) => { if (!down || finished) return; const [x, y] = pos(e), d = Math.hypot(x - lx, y - ly), n = Math.max(1, Math.ceil(d / 4)); for (let i = 1; i <= n && down; i++) scratchAt(lx + (x - lx) * i / n, ly + (y - ly) * i / n); lx = x; ly = y; });
  const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function finish() {
    if (finished) return; finished = true; BUSY = false; LIVE = null; cv.remove(); tk.classList.remove('tense'); reachTag.classList.remove('on'); cells.forEach((el) => el.classList.remove('reach'));
    const before = res.payout, fin = p3 ? scDone(res) : scDone(res, B()); HOLD = Math.max(0, HOLD + (res.payout - before) + fin.back + (fin.coin || 0)); if (fin.lost) floatText('−' + won(fin.lost), 'minus'); if (fin.coin) floatText('용돈 +' + won(fin.coin), 'plus');
    const canFlip = !res.win && !res.jackpotHit && flipTools().some((id) => id !== 'glue' || scAutoPick(res, vals, openIdx()).prize > 0); ov.remove();
    if (fin.chain) floatText('줄줄이 +' + won(fin.chain), 'plus');
    if (fin.card) { const cd = fin.card; if (cd.pay) { HOLD += cd.pay; floatText('수첩 +' + won(cd.pay), 'plus'); SFX.stamp(); flash(cd.full ? '수첩을 다 채웠다!' : `수첩 ${cd.add}줄! +${wonS(cd.pay)}원`); } else flash(cd.dup ? '수첩: 이미 있는 무늬' : '수첩에 도장!'); }
    if (tw === 'card' && res.star >= 0) cells[res.star].classList.add('starred');
    if (p3) { let r = 0; for (let k = 0; k < 9; k++) if (!open[k]) { vals[k] = res.rest[r++]; paint(k, true); cells[k].classList.add('rest'); } }   // 안 긁은 칸은 흐리게 보여 준다
    else cells.forEach((el, k) => { paint(k, true); if (!open[k]) el.classList.add('rest'); else el.classList.add('open'); });
    cells.forEach((el, k) => { if (isBonus(vals[k])) el.classList.add('hit'); });
    if (tw === 'hint') res.hintSet.forEach((i) => cells[i].classList.add('mate'));   // 못 찾은 후보 공도 보여 준다
    if (res.missed) { const am = {}; vals.forEach((v, i) => { if (typeof v === 'number') (am[v] = am[v] || []).push(i); }); Object.values(am).forEach((s) => { if (s.length >= 3) s.forEach((i) => cells[i].classList.add('mate')); }); }   // 놓친 당첨이 어디 있었는지
    const fine = res.fines ? ` · 벌금 −${wonS(res.fines)}원` : '';
    if (res.jackpotHit) { cells.forEach((el, k) => { if (vals[k] === 'J' && !el.classList.contains('rest')) el.classList.add('hit'); }); banner.textContent = '잭팟! +' + won(res.payout); banner.className = 'tk-banner win'; SFX.jackpot(); confetti(110); setTimeout(() => confetti(80), 900); floatText('+' + won(res.payout), 'plus'); splash('mega', '잭팟!!', res.payout, '쌓인 잭팟을 통째로'); }
    else if (res.win && res.payout > 0) { tension(); banner.textContent = (res.flipped ? '뒤집었다! +' : '당첨! +') + won(res.payout) + fine; banner.className = 'tk-banner win'; celebrate(res.payout, res.price, res.notes); }
    else if (res.bonus === 'free') { banner.textContent = '꽝 · 한 장 더!'; banner.className = 'tk-banner win'; SFX.win(); splash('win', '한 장 더!', 0, '복권 값과 체력을 돌려받았다'); floatText('+' + won(res.back), 'plus'); }
    else if (res.missed && !res.win) { banner.textContent = '놓쳤다 · 당첨이 숨어 있었다' + fine; banner.className = 'tk-banner lose'; mourn('놓쳤다', '안 연 공에 당첨 칸이 있었다'); }
    else if (tw === 'hint' && mates() === 3) { banner.textContent = '꽝 · 후보 셋이 달랐다' + (res.back ? ` · ${won(res.back)} 환불` : ''); banner.className = 'tk-banner lose'; if (canFlip) SFX.lose(); else mourn('꽝', '후보 셋이 같은 금액이 아니었다'); }
    else { banner.textContent = '꽝' + (res.back ? ` · ${won(res.back)} 환불` : '') + fine; banner.className = 'tk-banner lose'; if (canFlip) SFX.lose(); else mourn('꽝', res.back ? `${won(res.back)} 환불` : ''); if (res.back) floatText('+' + won(res.back), 'plus'); }
    settleHold(); hud();
    info.innerHTML = ''; foot.innerHTML = '';
    info.append(notesEl); drawNotes();   // 덧붙은 것(딱지)은 안내 줄에, 단추는 아래 줄에
    onDone(foot); post();
  }
  // 꽝으로 끝난 뒤: 딱풀 · 수정테이프가 있으면 결과 밑에 뒤집기 단추. 칸은 대신 골라 준다(scAutoPick)
  const notesEl = h('div', { class: 'notes' }), drawNotes = () => { notesEl.innerHTML = ''; notesEl.style.display = res.notes.length ? '' : 'none'; res.notes.forEach((n) => notesEl.append(h('span', { class: 'note' }, n))); };
  const flipTools = () => [...new Set(liveTools().filter((id) => id === 'glue' || id === 'tape'))];
  function post() {
    LIVE = null; if (!tk.isConnected) return;
    foot.querySelectorAll('.post-btn').forEach((b) => b.remove()); const put = (b) => { b.classList.add('post-btn'); foot.insertBefore(b, foot.firstChild); };
    if (tw === 'layer' && res.win && res.payout > 0 && !res.jackpotHit && !res.layered) { put(btn(`한 겹 더 · ×2 ${Math.round(LAYER.p * 100)}%`, '', layerRound)); return; }
    if (res.win || res.jackpotHit) return;
    const glueOk = scAutoPick(res, vals, openIdx()).prize > 0, ids = flipTools().filter((id) => id !== 'glue' || glueOk); if (!ids.length) return;   // 붙여도 당첨이 안 서면 딱풀 단추는 내지 않는다
    LIVE = { use(id) { if (!tk.isConnected) { LIVE = null; return false; } if (id === 'glue' || id === 'tape') { flip(id); return true; } return false; } };
    ids.slice().reverse().forEach((id) => { const b = btn(id === 'glue' ? '딱풀 쓰기' : '테이프 쓰기', '', () => flip(id)); b._tip = `<div class="tt-desc">${id === 'glue' ? '꽝을 뒤집는다: 당첨이 가장 커지는 칸에 딱풀을 붙인다.' : '칸 하나를 다시 뽑는다. 당첨이 설 수도, 안 설 수도 있다.'}</div>`; put(b); });
  }
  // 한 겹 더: 은박을 다시 덮고, 조금 긁으면 ×2 또는 절반이 나온다
  function layerRound() {
    if (res.layered || !tk.isConnected) return; info.innerHTML = `<b>한 겹 더</b>: 금박을 긁는다 · ×2 ${Math.round(LAYER.p * 100)}% / 절반 ${Math.round((1 - LAYER.p) * 100)}%`; foot.querySelectorAll('.post-btn').forEach((b) => b.remove()); SFX.click();
    const cv2 = h('canvas', { width: W, height: H, class: 'foil' }), c2 = cv2.getContext('2d'); tk.querySelector('.grid').append(cv2);
    c2.fillStyle = '#b89a3c'; c2.fillRect(0, 0, W, H); for (let yy = 0; yy < H; yy += 4) for (let xx = ((yy / 4) % 2) * 4; xx < W; xx += 8) { c2.fillStyle = '#e6cf7a'; c2.fillRect(xx, yy, 4, 4); } c2.globalCompositeOperation = 'destination-out';
    let n = 0, dn = false, px = 0, py = 0, shown = false;
    const rub = (x, y) => { c2.beginPath(); c2.arc(x, y, coinNow().r, 0, 7); c2.fill(); SFX.scratch(); if (++n >= 14 && !shown) reveal(); };
    function reveal() {
      shown = true; const r = scLayer(res); cv2.remove(); if (!r) return;
      tk.querySelector('.grid').append(h('div', { class: 'layer-out ' + (r.up ? 'up' : 'down') }, r.up ? '×2!' : '절반…'));
      if (r.up) { banner.textContent = '한 겹 더! +' + won(res.payout); banner.className = 'tk-banner win'; floatText('+' + won(r.add), 'plus'); celebrate(res.payout, res.price, res.notes); }
      else { banner.textContent = '절반이 날아갔다 · +' + won(res.payout); banner.className = 'tk-banner lose'; floatText('−' + won(-r.add), 'minus'); SFX.lose(); }
      info.innerHTML = ''; info.append(notesEl); drawNotes(); hud();
    }
    cv2.addEventListener('pointerdown', (e) => { dn = true; try { cv2.setPointerCapture(e.pointerId); } catch (err) {} const r = cv2.getBoundingClientRect(); px = (e.clientX - r.left) / SCALE; py = (e.clientY - r.top) / SCALE; rub(px, py); });
    cv2.addEventListener('pointermove', (e) => { if (!dn || shown) return; const r = cv2.getBoundingClientRect(), x = (e.clientX - r.left) / SCALE, y = (e.clientY - r.top) / SCALE, d = Math.hypot(x - px, y - py), m = Math.max(1, Math.ceil(d / 6)); for (let i = 1; i <= m && !shown; i++) rub(px + (x - px) * i / m, py + (y - py) * i / m); px = x; py = y; });
    const stop = () => { dn = false; }; cv2.addEventListener('pointerup', stop); cv2.addEventListener('pointercancel', stop);
  }
  function flip(id) {
    if (!tk.isConnected || res.win) { LIVE = null; return; }
    const ap = scAutoPick(res, vals, openIdx()), k = ap.k; if (k < 0) { SFX.deny(); toast('붙일 칸이 없다'); return; }
    if (id === 'glue' && ap.prize <= 0) { SFX.deny(); toast('붙여도 당첨이 안 된다'); return; }
    const r = scTool(res, id, { cells: vals, open: openIdx(), done: true }, k);
    if (r.no) { SFX.deny(); toast(r.no); return; }
    SFX.buy(); paint(k, true); cells[k].classList.add('open', 'fixed');
    if (r.add > 0) { tension(); banner.textContent = '뒤집었다! +' + won(res.payout); banner.className = 'tk-banner win'; floatText('+' + won(r.add), 'plus'); celebrate(res.payout, res.price, res.notes); }
    else toast(r.msg);
    drawNotes(); hud(); post();
  }
  draw();
}
// 복주머니 손질: 셋 가운데 하나를 고른다
function bagBox(onClose) {
  const offers = bagOffer(), cost = bagUpCost();
  const w = modal(h('div', { class: 'call' },
    h('p', { class: 'p center', html: `「주머니 좀 봐 줄까? 한 번에 하나만이야.」 지금 당첨 ${pct(bagWinP())} · ×${bagEV().toFixed(2)}` }),
    h('div', { class: 'call-row shelf-row' }, offers.map((id) => h('div', { class: 'scard call-card shelf-card' }, h('div', { class: 'scard-name' }, BAG_UPS[id].name), h('div', { class: 'con-good', html: BAG_UPS[id].desc }), (() => { const p = bagPeek(id); return h('div', { class: 'bag-peek' }, `→ 공 ${p.n}개 · 당첨 ${pct(p.win)} · ×${p.ev.toFixed(2)}`); })(), btn(`이걸로 · ${won(cost)}`, 'main always', () => { if (bagUp(id)) { SFX.buy(); floatText('−' + won(cost), 'minus'); closeModal(w); onClose && onClose(); } else SFX.deny(); })))),
    h('div', { class: 'row center' }, btn('됐다', 'always', () => { closeModal(w); onClose && onClose(); }))), { title: '복주머니 손질', wide: true });
}
// 1장의 복권방: 로또 창구 · 알바 · (열렸으면) 암시장으로 가는 단추. 거리가 열리기 전에는 여기가 전부다
function shopActs() {
  const j = bestJob() || jobsOpen().slice(-1)[0];
  const acts = [];
  if (lottoOnly()) { acts.push(btn(`로또 ${G.lotto.lines.length}/${lottoMaxLines()}줄`, '', () => go('lotto'), lottoOpen() ? '' : '일요일은 쉰다'), btn(`알바 +${wonS(jobWage(j))}원`, '', () => jobBox())); if (!venueLock('shop')) acts.push(btn('암시장', '', () => go('shop'))); }
  return h('div', { class: 'vhead-acts' }, acts);
}
// 도구 매대: 긁기 도구 셋과 긁기 유물 하나. 날마다 바뀐다
function shelfBox(onClose) {
  const items = scShelfItems();
  const body = h('div', { class: 'call-row shelf-row' });
  const w = modal(h('div', { class: 'call' },
    h('p', { class: 'p center', html: '「오늘 들어온 거야. 내일이면 다른 게 놓여.」' }), body,
    h('div', { class: 'hint center' }, '도구는 아래 치트 칸에 들어간다. 복권을 긁는 도중에 눌러 쓴다.'),
    h('div', { class: 'row center' }, btn('됐다', 'always', () => { closeModal(w); onClose && onClose(); }))), { title: '복권방 도구 매대', wide: true });
  function draw() {
    body.innerHTML = '';
    items.forEach((it, i) => { const rel = it.kind === 'relic', d = rel ? relicDef(it.id) : cheatDef(it.id), lock = scShelfLock(i);
      const b = btn(it.sold ? '팔림' : won(scShelfPrice(i)), 'main always', () => { if (scShelfBuy(i)) { SFX.buy(); floatText('−' + won(scShelfPrice(i)), 'minus'); hud(); draw(); } }, lock);
      body.append(h('div', { class: 'scard call-card shelf-card' + (it.sold ? ' sold' : '') }, rel ? relicIco(it.id) : cheatIco(it.id), h('div', { class: 'scard-name' }, d.name), h('div', { class: 'shelf-kind' + (rel ? ' rel' : '') }, rel ? '유물 · 이번 주 하나' : '도구 · 한 번 쓴다'), h('div', { class: 'con-good', html: d.desc }), b)); });
  }
  draw();
}
SCREENS.scratch = (root) => {
  syncST();
  const st = ST.scratch;
  if (st.tier == null || st.tier >= TICKET_SLOTS.length || scratchTiers()[st.tier].lock) st.tier = Math.max(0, scratchTiers().slice(0, TWIST_FROM).map((x) => !x.lock).lastIndexOf(true));   // 기본은 보통 복권 가운데 가장 비싼 것
  const left = h('div', { class: 'col s-left' }), mid = h('div', { class: 'col s-mid' }), right = h('div', { class: 'col s-right' });
  root.append(venueHead('긁는 복권', `<span class="regchip">${boardNo()}판</span> <b>${boardName()}</b> · 복권마다 규칙이 다르다 · ${G.week + 1 === boardNextWeek() ? '<b>다음 주 판갈이</b>' : '살 때마다 <b>도장</b>'}`), h('div', { class: 'vbody' }, left, mid, right));
  root.querySelector('.vhead').append(shopActs());
  const tier = () => scratchTiers()[st.tier];
  const toolLine = () => { const n = scShelfLeft(), b = h('button', { class: 'sc-shelf go' + (n ? '' : ' empty') }, h('span', { class: 'lbl' }, '도구 매대'), h('span', { class: 'shelf-icos' }, scShelfItems().map((it) => { const i = it.kind === 'relic' ? relicIco(it.id, 0.5) : cheatIco(it.id, 0.5); if (it.sold) i.classList.add('sold'); return i; })), h('b', null, n ? '산다 →' : '다 팔렸다')); b.onclick = () => { SFX.click(); shelfBox(() => { hud(); drawRight(); if (!BUSY) idle(); }); }; b.classList.add('always'); return b; };
  const nearLine = () => h('div', { class: 'pity-line' + ((G.sNear || 0) >= nearNeed() ? ' on' : ''), tip: `<div class="tt-name">아깝다 게이지</div><div class="tt-desc">긁는 복권이 꽝일 때마다 한 칸. <b>${nearNeed()}칸</b>이 차면 다음 보통 복권은 당첨이면 <b>2배</b>, 꽝이면 값과 체력을 <b>돌려받는다</b>.</div>` }, '아깝다 ', h('span', { class: 'pips' }, Array.from({ length: nearNeed() }, (_, i) => h('i', { class: i < (G.sNear || 0) ? 'on' : '' }))), (G.sNear || 0) >= nearNeed() ? ' 보너스!' : '');
  function drawLeft() {
    left.innerHTML = '';
    const tiers = scratchTiers(), nextT = tiers.find((x) => x.lock);
    left.append(h('div', { class: 'stampcard', tip: '<div class="tt-name">단골 도장</div><div class="tt-desc">긁는 복권을 한 장 살 때마다 하나.<br>모이면 더 비싼 복권이 열린다.</div>' }, h('span', null, '단골 도장'), h('b', null, G.scratch.stamps + '개'), nextT ? h('i', null, `${nextT.need}개에 ${nextT.name}`) : h('i', null, '전부 열림')));
    tiers.forEach((x, i) => {
      if (i === TWIST_FROM) left.append(h('div', { class: 'sp-lbl' }, '별난 복권'));
      const evx = x.lock ? 0 : scratchEV(i);
      const b = h('button', { class: 'tier hue-' + x.hue + (i === st.tier ? ' on' : '') + (x.lock ? ' lock' : '') }, h('div', { class: 'tier-ico' }, ico(x.icoB, x.ico)), h('div', { class: 'tier-txt' }, h('div', { class: 'tier-name' }, x.name, x.lock ? null : h('span', { class: 'tier-ev' + (evx >= 1 ? ' good' : '') }, '×' + evx.toFixed(2))),
        h('div', { class: 'tier-price' }, x.lock ? `도장 ${x.lock}개 더` : won(x.price) + ' · ' + (x.tw ? TWISTS[x.tw].short : TICKET_KINDS[x.kind || 'match'][2]), !x.lock && x.price < x.base ? h('s', null, wonS(x.base)) : null, !x.lock && x.book ? ` · ${x.left}장` : '')));
      if (!x.lock) { const ev = scratchEV(i); b._tip = `<div class="tt-name">${x.name} · 기대값 ${ev.toFixed(2)}배</div><div class="tt-desc">${won(x.price)}을 내면 평균 <b>${won(Math.round(ev * x.price))}</b>이 돌아온다.<br>지금 가진 유물 · 행운 · 잭팟 통 · 황금 복권이 반영된 값이다.</div>`; }
      b.onclick = () => { if (BUSY) return; if (x.lock) { SFX.deny(); toast(`${x.name}: 도장 ${x.lock}개가 더 필요하다`); return; } SFX.click(); st.tier = i; drawLeft(); drawRight(); idle(); };
      left.append(b);
    });
  }
  function drawRight() {
    right.innerHTML = '';
    right.append(h('div', { class: 'potbox', tip: `<div class="tt-name">누적 잭팟</div><div class="tt-desc">꽝이 날 때마다 복권 값의 ${Math.round(JACKPOT.feed * 100)}%가 쌓인다.<br><b>잭팟</b> 무늬 셋이 나오면 통째로 받는다.<br>비싼 복권일수록 잘 나온다 · 이 복권 ${pct(jackpotChance(tier()))}</div>` }, h('span', null, '누적 잭팟'), h('b', null, won(BUSY && st.potShown != null ? st.potShown : G.scratch.pot))));   // 긁는 중에는 사기 전 값(잭팟이 미리 새지 않게)
    const t = tier(), o = scratchOdds(st.tier), k = (has('scratcher') ? 2 : 1) * (G.scratch.nextGold && !BUSY ? GOLD.mult : 1), rows = o.rows.slice().reverse();
    if (t.kind === 'bag') {
      const bag = bagNow(), ups = G.scratch.bagUps || 0, lock = bagUpLock();
      right.append(h('div', { class: 'lbl' }, `내 주머니 ${bag.length}개 · 1 = ${wonS(t.base)}원`), h('div', { class: 'bagbox', tip: '<div class="tt-desc">복권을 사면 여기서 <b>아홉 개</b>를 뽑는다. 같은 공 셋이면 그 배수만큼 받는다.<br>판갈이 때 처음 주머니로 돌아간다.</div>' }, bag.map((v) => h('i', { class: 'lb mini c-' + (v ? bagTone(v) : 'gry') }, h('b', null, v ? v : '꽝')))),
        h('div', { class: 'pfoot' }, '당첨 확률 ', h('b', null, pct(bagWinP()))), evLine(),
        (() => { const b = btn(`손질 ${ups}/${BAG.max} · ${won(bagUpCost())}`, 'always', () => bagBox(() => { hud(); drawLeft(); drawRight(); if (!BUSY) idle(); }), lock); return b; })());
    } else if (t.tw === 'card') {
      const cd = symCard();
      right.append(h('div', { class: 'lbl' }, `이번 주 수첩 · 도장 ${cd.hit.filter(Boolean).length - 1}/8 · ${cd.lines}줄`), h('div', { class: 'symcard', tip: '<div class="tt-desc">무늬 수첩 복권의 <b>★ 별 공</b> 무늬가 찍힌다. 가운데는 공짜 칸이다. 노란 칸이 찍힌 칸이다. 수첩은 주마다 새로 받는다.</div>' }, cd.grid.map((s, i) => h('i', { class: (cd.hit[i] ? 'on' : '') + (cd.last === i ? ' last' : '') }, s < 0 ? '★' : ico('scratch-sym', SC_SYM[s], 0.5)))),
        h('div', { class: 'card-pay' }, `줄 ${won(round100(t.base * SYMCARD.line))} · 전부 ${won(round100(t.base * SYMCARD.full))}`),
        h('div', { class: 'pfoot' }, '당첨 확률 ', h('b', null, pct(o.win))), evLine());
    } else if (t.book) {
      right.append(h('div', { class: 'lbl' }, '이번 묶음에 남은 당첨'), h('div', { class: 'bookleft', tip: '<div class="tt-desc">밤마다 다른 손님이 사 간다. 월요일에 새 묶음이 들어온다.</div>' }, h('b', null, o.left), `/${o.of}장 남음`),
        h('div', { class: 'ptable' }, rows.map((r) => h('div', { class: 'prow' + (r.left ? '' : ' gone') }, h('span', null, won(r.mult * t.base * k)), h('span', { class: r.left ? 'plus' : 'dim-t' }, `${r.left}/${r.of}장`)))),
        h('div', { class: 'pfoot', tip: o.capped ? '<div class="tt-name">운 감쇠</div><div class="tt-desc">긁는 복권은 운이 겹칠수록 효과가 줄어든다. 기대 당첨금이 그 복권 맨 값의 1.25배를 넘으면, 넘는 몫은 15%만 든다. 남는 행운은 다른 가게에서 그대로 쓰인다.</div>' : null }, '지금 당첨 확률 ', h('b', null, pct(o.win)), o.capped ? h('i', { class: 'capchip' }, '감쇠') : null),
        evLine());
    } else {
      right.append(h('div', { class: 'lbl' }, '당첨금과 지금 확률'),
        h('div', { class: 'ptable' }, rows.map((r) => h('div', { class: 'prow' }, h('span', null, won(r.mult * t.base * k)), h('span', { class: 'dim-t' }, pct(r.pn))))),
        h('div', { class: 'pfoot', tip: o.capped ? '<div class="tt-name">운 감쇠</div><div class="tt-desc">긁는 복권은 운이 겹칠수록 효과가 줄어든다. 기대 당첨금이 그 복권 맨 값의 1.25배를 넘으면, 넘는 몫은 15%만 든다. 남는 행운은 다른 가게에서 그대로 쓰인다.</div>' : null }, '당첨 확률 ', h('b', null, pct(o.win)), o.capped ? h('i', { class: 'capchip' }, '감쇠') : null), evLine());
    }
    { const tr = trapOf(t); if (tr && (t.kind || 'match') !== 'pick3') right.append(h('div', { class: 'trap-line', tip: `<div class="tt-name">벌점 무늬 · ${TRAPS[tr[0]].name}</div><div class="tt-desc">${TRAPS[tr[0]].rule}.<br>보통 공 속에 숨어 있어 겉으로는 모른다. 돋보기 · 톡톡으로 미리 볼 수 있다. 당첨은 <b>연 칸</b>으로만 친다.</div>` }, ico('scratch-sym', tr[0] === 'cat' ? 'blackcat' : tr[0], 0.5), h('span', null, `공 속에 ${TRAPS[tr[0]].name} ${tr[1]}`), h('i', null, TRAPS[tr[0]].rule))); }
    right.append(nearLine(), toolLine());
    if (G.buffs.scanner) right.append(h('div', { class: 'hint hot' }, '스캐너 대기: 꽝이면 사지 않는다'));
  }
  // 기대값 한 줄: 낸 돈의 몇 배가 평균으로 돌아오나(지금 유물 · 행운 · 잭팟 통 반영)
  // 기대값 한 줄 + 천장. 천장은 스킬 · 물건으로 생기기 전에는 보이지 않는다. 긁는 중에는 긁기 전 값을 보여 준다(결과가 먼저 새지 않게)
  const evLine = () => {
    const t = tier(), ev = scratchEV(st.tier), need = pityNeed(), n = Math.min(BUSY && st.pityShown != null ? st.pityShown : (G.sPity || 0), need), left = need - n;
    return h('div', null, h('div', { class: 'ev-line' + (ev >= 1 ? ' good' : '') }, '기대값 ', h('b', null, '×' + ev.toFixed(2)), ` · ${wonS(t.price)}원을 내면 평균 ${wonS(Math.round(ev * t.price / 10) * 10)}원`),
      need ? h('div', { class: 'pity-line' + (left <= 0 ? ' on' : ''), tip: `<div class="tt-name">천장 · 꽝 ${need}번</div><div class="tt-desc">긁는 복권이 <b>${need}번</b> 연달아 꽝이면 다음 장은 가장 작은 당첨을 보장한다.<br>복이 스킬 「든든한 천장」과 몇몇 물건이 천장을 낮춘다.</div>` }, '천장 ', h('span', { class: 'pips' }, Array.from({ length: need }, (_, i) => h('i', { class: i < n ? 'on' : '' }))), left <= 0 ? ' 다음 장 당첨 보장!' : ` 꽝 ${left}번 더면 보장`) : null);
  };
  const buyBtn = (label) => { const t = tier(); return btn(`${label} · ${won(t.price)}`, 'main', buy, G.stamina < 1 ? '체력 없음' : t.book && t.left <= 0 ? '다 팔림' : G.money < t.price ? '돈 부족' : ''); };
  function idle() {
    const t = tier(); mid.innerHTML = '';
    const top = t.kind === 'bag' ? bagTop() : t.table ? t.table[t.table.length - 1][0] : t.book.prizes[0][0];
    const gold = G.scratch.nextGold;
    mid.append(h('div', { class: 'ticket back hue-' + t.hue + (gold ? ' gold' : '') }, gold ? h('div', { class: 'gold-tag' }, `황금 복권 · 당첨금 ×${GOLD.mult}`) : null, h('div', { class: 'tk-head' }, (gold ? '황금 ' : '') + t.name), ico(t.icoB, t.ico, 2), h('div', { class: 'tk-kind', html: t.tw ? TWISTS[t.tw].desc : TICKET_KINDS[t.kind || 'match'][1] }), h('div', { class: 'tk-sub' }, '최고 ' + won(top * t.base * (has('scratcher') ? 2 : 1) * (gold ? GOLD.mult : 1)))), h('div', { class: 'row center' }, buyBtn(gold ? '황금 복권 산다' : '한 장 산다')));
    const coin = coinNow(), nextC = COINS.find((c) => !G.scratch.coins.includes(c.id));
    const cb = h('button', { class: 'coinbtn', tip: `<div class="tt-name">${coin.name}</div><div class="tt-desc">${coin.desc}${nextC ? `<br>다음: ${nextC.name} ${won(nextC.price)}` : ''}</div>` }, h('i', { class: 'coin-dot c-' + coin.id }), h('span', null, coin.name), h('b', null, nextC ? '바꾸기' : '최고'));
    cb.onclick = () => { if (BUSY) return; SFX.click(); coinShop(() => { drawRight(); idle(); }); };
    mid.append(cb);
    if (estateOwn('machine')) { const n = Math.min(BATCH_MAX, G.stamina, Math.floor(G.money / t.price), t.book ? t.left : BATCH_MAX); mid.append(h('div', { class: 'row center' }, btn(`몰아 긁기 ×${Math.max(n, 0)}`, '', batch, t.tw ? '별난 복권은 손으로' : n < 2 ? '두 장부터' : ''))); }
  }
  // 자동 긁기 기계: 한꺼번에 사서 결과만 본다
  function batch() {
    const t = tier(), res = scratchBatch(st.tier); if (!res) return;
    SFX.buy(); BUSY = true; HOLD = res.payout + res.back; hud(); drawLeft(); drawRight();
    const w = modal(h('div', { class: 'batch' },
      h('div', { class: 'batch-grid' }, res.tickets.map((x) => h('div', { class: 'batch-t' + (x.jackpot ? ' jack' : x.win ? ' win' : '') + (x.gold ? ' gold' : '') }, x.jackpot ? '잭팟' : x.win ? '+' + wonS(x.payout) : x.back ? '환불' : '꽝'))),
      h('div', { class: 'kv' }, h('span', null, `${res.tickets.length}장 · 쓴 돈`), h('b', { class: 'minus' }, '−' + won(res.spent))),
      h('div', { class: 'kv' }, h('span', null, `당첨 ${res.wins}장`), h('b', { class: 'plus' }, '+' + won(res.payout + res.back))),
      res.notes.length ? h('div', { class: 'notes' }, res.notes.slice(0, 6).map((n) => h('span', { class: 'note' }, n))) : null,
      h('div', { class: 'row center' }, btn('알겠다', 'main always', () => { closeModal(w); BUSY = false; settleHold(); hud(); if (res.unlocked) toast(`「${res.unlocked}」가 열렸다`); drawLeft(); drawRight(); idle(); }))), { title: `몰아 긁기 · ${t.name}`, lock: true });
    if (res.payout > 0) celebrate(res.payout, res.spent, res.notes); else SFX.lose();
  }
  function buy() {
    const pot0 = G.scratch.pot, t = tier(), res = scratchBuy(st.tier); if (!res) return;
    SFX.buy(); st.potShown = res.jackpotHit ? pot0 : null;
    if (res.scanned) { toast('스캐너: 꽝이라 사지 않았다'); drawLeft(); drawRight(); idle(); hud(); return; }
    st.pityShown = res.win ? (res.pity ? pityNeed() : Math.min(pityNeed(), G.sPityBefore || 0)) : Math.max(0, (G.sPity || 0) - 1);   // 긁기 전의 천장
    BUSY = true; HOLD = res.payout + res.back; hud(); drawLeft(); drawRight();
    scratchBoard(mid, t, res, (foot) => {
      drawLeft(); drawRight();
      if (res.rebook) toast(`「${t.name}」 당첨이 다 나가서 새 묶음이 들어왔다`);
      if (res.unlocked) { SFX.bigwin(); toast(`도장 ${G.scratch.stamps}개! 「${res.unlocked}」가 열렸다`); }
      else if (G.scratch.nextGold) { SFX.coin(); toast('다음 복권이 황금 복권이다! 어느 복권에 쓸지 골라라'); }
      const d = dblBtn(); if (d) foot.append(d);
      foot.append(buyBtn(G.scratch.nextGold ? '황금 복권 산다' : '한 장 더'));
    });
  }
  drawLeft(); drawRight(); idle();
  firstVisit('scratch');
};

// 긁는 동전 가게
function coinShop(after) {
  const body = h('div', { class: 'col coinshop' });
  const draw = () => {
    body.innerHTML = ''; const now = coinNow();
    COINS.forEach((c) => {
      const own = G.scratch.coins.includes(c.id);
      body.append(h('div', { class: 'coinrow' + (c.id === now.id ? ' on' : '') }, h('i', { class: 'coin-dot c-' + c.id }), h('div', { class: 'grow' }, h('div', { class: 'tier-name' }, c.name), h('div', { class: 'tier-price' }, c.desc)),
        own ? h('span', { class: 'dim-t' }, c.id === now.id ? '쓰는 중' : '있음') : btn(won(c.price), 'main', () => { if (buyCoin(c.id)) { SFX.buy(); hud(); draw(); if (after) after(); } }, G.money < c.price ? '돈 부족' : '')));
    });
    body.append(h('div', { class: 'hint' }, '가진 것 중 가장 좋은 동전으로 긁는다.'));
  };
  draw(); modal(body, { title: '긁는 동전' });
}

// ───────── 따블 승부 ─────────
// 방금 딴 돈이 걸려 있으면 단추를 돌려준다(없으면 null)
function dblBtn() {
  if (!G.dbl || G.dbl.n >= dblMax() || G.money < G.dbl.amount) return null;
  const b = btn(`따블 승부 · ${wonS(G.dbl.amount)}원`, 'dblbtn', () => { b.remove(); dblBox(); });
  b._tip = (`<div class="tt-name">따블 승부</div><div class="tt-desc">방금 딴 돈을 건다(이길 확률 ${Math.round(dblP() * 100)}%).<br>맞히면 두 배, 틀리면 0원. ${dblMax()}번까지.</div>`);
  return b;
}
function dblBox() {
  const body = h('div', { class: 'col dbl' }); let lock = false;
  const w = modal(body, { title: '따블 승부', lock: true });
  const close = () => { dblSet(0); save(); closeModal(w); hud(); };
  function ask() {
    const d = G.dbl; body.innerHTML = '';
    const cards = [0, 1].map((k) => { const c = h('button', { class: 'dcard' }, '?'); c.onclick = () => flip(k); return c; });
    body.append(h('p', { class: 'p center', html: `방금 딴 <b>${won(d.amount)}</b>을 건다.<br>맞히면 <b class="plus">${won(d.amount * 2)}</b>, 틀리면 <b class="minus">0원</b>.` }),
      h('div', { class: 'row center dcards' }, cards), h('div', { class: 'hint center' }, `카드 한 장을 고른다 · 이길 확률 ${Math.round(dblP() * 100)}% · ${d.n + 1}/${dblMax()}번째`),
      h('div', { class: 'row center' }, btn('그냥 받는다', '', close)));
    body._cards = cards;
  }
  async function flip(k) {
    if (lock) return; lock = true;
    const r = dblPlay(); if (!r) { close(); return; }
    const cards = body._cards; SFX.tick(); cards[k].classList.add('flip'); await wait(350);
    cards[k].textContent = r.win ? '×2' : '꽝'; cards[k].classList.add(r.win ? 'hit' : 'miss'); cards[1 - k].textContent = r.win ? '꽝' : '×2'; cards[1 - k].classList.add('other');
    hud();
    const foot = body.lastElementChild; foot.innerHTML = '';
    if (r.win) {
      SFX.bigwin(); confetti(30); floatText('+' + won(r.stake), 'plus');
      body.children[2].textContent = r.more ? `두 배! 지금 ${won(r.total)}` : `${dblMax()}번을 다 맞혔다! ${won(r.total)}`; body.children[2].className = 'hint hot center';
      foot.append(btn(r.more ? `${wonS(r.total)}원 받는다` : '받는다', r.more ? '' : 'main', close));
      if (r.more) foot.append(btn('한 번 더', 'main', () => { lock = false; ask(); }));
    } else {
      SFX.lose(); const sc = $('#screen'); sc.classList.remove('thud'); void sc.offsetWidth; sc.classList.add('thud');
      body.children[2].textContent = `날렸다. −${won(r.stake)}`; body.children[2].className = 'hint center minus';
      foot.append(btn('닫는다', 'main', close));
    }
  }
  ask();
}

// ───────── 문방구 뽑기판 ─────────
// ───────── 뽑기방 ───────── 가게 화면의 새 틀: 배경 그림 위에, 왼쪽에 주인(NPC)과 한마디, 오른쪽에 내용(탭)
// 가게 틀: bg = assets/plate/<bg>/<bg>.png, npc = assets/avatar/<npc>/idle.png(없으면 이름표만). say = 주인이 할 말(html)
function shopScene(o) {
  const bg = h('img', { class: 'sc-bg', src: `assets/plate/${o.bg}/${o.bg}.png`, width: 640, height: 360, draggable: 'false', alt: '' }); bg.onerror = () => bg.remove();
  const npc = h('img', { class: 'sc-npc', src: `assets/avatar/${o.npc}/idle.png`, draggable: 'false', alt: '' }); npc.onerror = () => npc.replaceWith(h('div', { class: 'sc-npc ph' }, o.who));
  return h('div', { class: 'vbody scene' }, bg, h('div', { class: 'sc-left' }, h('div', { class: 'sc-say' }, h('b', null, o.who), h('span', { html: o.say })), npc), h('div', { class: 'sc-main' }, o.main));
}
const GACHA_TABS = [['kuji', '쿠지판'], ['pack', '카드 팩'], ['binder', '바인더 · 시세'], ['board', '게시판'], ['shelf', '진열장']];
const cardIco = (id, scale) => { const c = cardDef(id), i = ico('card-' + c.s, id, scale); i._ph = c.rar; return i; };
const figIco = (id, scale) => { const f = figDef(id), i = ico(FIG_SERIES.find((x) => x.id === f.s).b, id, scale); i._ph = f.name; return i; };
const cardTip = (id) => { const c = cardDef(id), mv = cardMove(id); return `<div class="tt-name">${c.name}</div><div class="tt-sub">${CARD_SERIES.find((x) => x.id === c.s).name} · ${CARD_RAR[c.rar]}</div><div class="tt-desc">시세 <b>${won(cardValue(id))}</b>(평소의 ${Math.round(G.cards.idx[id] * 100)}%, 어제보다 ${mv >= 0 ? '+' : ''}${Math.round(mv * 100)}%)<br>가게 매입 ${won(cardSellPrice(id))} · 가진 것 ${cardOwn(id)}장</div>`; };
const cardFace = (id, cls) => { const c = cardDef(id); return h('div', { class: 'tcard r-' + c.rar + ' ' + (cls || ''), tip: G && G.cards ? cardTip(id) : null }, cardIco(id), h('b', null, c.name), h('i', null, CARD_RAR[c.rar])); };
// 뜯은 카드를 한 장씩 뒤집어 보여 준다
async function packReveal(title, cards, price) {
  const row = h('div', { class: 'pk-row' }), foot = h('div', { class: 'row center' }), sum = h('div', { class: 'hint center' });
  const w = modal(h('div', { class: 'pk' }, row, sum, foot), { title, cls: 'xwide', lock: true });
  BUSY = true;
  const show = cards.length > 10 ? cards.filter((id) => cardDef(id).rar !== 'C') : cards;   // 박스는 레어 이상만 보여 준다
  for (const id of show) { const c = cardDef(id), el = cardFace(id, 'flip'); row.append(el); 'SU'.includes(c.rar) ? (SFX.bigwin(), c.rar === 'U' && confetti(40)) : c.rar === 'R' ? SFX.win() : SFX.reveal(); await wait('SU'.includes(c.rar) ? 520 : cards.length > 10 ? 90 : 230); }
  const worth = cards.reduce((a, id) => a + cardSellPrice(id), 0);
  sum.innerHTML = (cards.length > show.length ? `일반 카드 ${cards.length - show.length}장은 바인더로 들어갔다. ` : '') + `지금 팔면 <b>${won(worth)}</b>` + (price ? `(산 값 ${won(price)})` : '');
  BUSY = false; foot.append(btn(`바로 다 판다 · +${won(worth)}`, '', () => { let got = 0; const cnt0 = {}; for (const id of cards) cnt0[id] = (cnt0[id] || 0) + 1; for (const id in cnt0) got += cardSell(id, cnt0[id]); SFX.coin(); floatText('+' + won(got), 'plus'); closeModal(w); rerender(); }), btn('바인더에 넣는다', 'main', () => { closeModal(w); rerender(); }));
}
SCREENS.punch = (root, tab) => {
  const K0 = kuji(), C = cardsState();
  if (tab) ST.gacha = tab; ST.gacha = ST.gacha || 'kuji'; ST.kujiBoard = K0.boards[ST.kujiBoard] ? ST.kujiBoard : 'coin'; ST.cardSeries = ST.cardSeries || CARD_SERIES[0].id;
  const T = ST.gacha, main = h('div', { class: 'gc-body' });
  const ser = FIG_SERIES.find((x) => x.id === K0.series), r = C.rumor, rc = r && cardDef(r.id);
  // 주인의 한마디: 탭마다 쓸모 있는 정보를 흘린다
  const tops = KUJI.boards.filter((b) => K0.boards[b.id]).map((b) => ({ b, L: kujiLeft(b.id) })).filter((x) => x.L.closed && x.L.left[x.b.prizes[0].id]).sort((a, c) => a.L.closed - c.L.closed)[0];
  const say = T === 'kuji' ? (tops ? `<b>${tops.b.name}</b>은 ${tops.L.closed}칸 남았는데 ${tops.b.prizes[0].name}이 아직 안 나왔어. 마지막 칸을 뜯는 사람한테는 <b>라스트원 상</b>도 주지.` : '큰 상은 다 나갔어. 그래도 마지막 칸의 <b>라스트원 상</b>은 남았지.')
    : T === 'shelf' ? `이번 주 피규어판은 <b>「${ser.name}」</b>이야. 여섯을 다 모으면 덤이 붙어.`
    : r ? `어디서 들었는데, <b>「${rc.name}」</b>${r.dir > 0 ? '가 내일 오른대' : ' 값이 내일 빠진대'}. ` + (r.known == null ? '믿거나 말거나.' : r.known ? '<b>…진짜인 것 같더라.</b>' : '<b>…헛소문 같아.</b>') : '오늘은 조용하네.';
  const re = () => { rerender(); };
  if (T === 'kuji') {
    const bid = ST.kujiBoard, b = kujiDef(bid), B = K0.boards[bid], price = kujiPrice(bid), L = kujiLeft(bid);
    const chips = h('div', { class: 'gc-chips' }, KUJI.boards.map((x) => { const on = !!K0.boards[x.id], c = h('button', { class: 'gc-chip' + (x.id === bid ? ' on' : '') + (on ? '' : ' off') }, h('b', null, x.name), h('span', null, on ? `${kujiLeft(x.id).closed}칸 · ${wonS(kujiPrice(x.id))}원` : `${VENUES[x.need].name}이 열리면`)); c.onclick = () => { if (!on || BUSY) { SFX.deny(); return; } SFX.click(); ST.kujiBoard = x.id; re(); }; return c; }));
    const board = h('div', { class: 'pn-grid', style: { gridTemplateColumns: `repeat(${b.cols}, 1fr)` } }), foot = h('div', { class: 'hint' });
    const prize = (id) => b.prizes.find((x) => x.id === id);
    B.cells.forEach((id, i) => { const o = B.open[i], p = prize(id), c = h('button', { class: 'pn-cell' + (o ? ' open' : '') + (o === 2 ? ' other' : '') + (o === 1 && p ? ' got' : '') }, o === 1 ? (p ? p.name : '꽝') : o === 2 ? '' : String(i + 1)); if (!o) c.onclick = () => pull(i, c); board.append(c); });
    foot.textContent = kujiLock(bid) || (L.closed <= KUJI.keep ? `${L.closed}칸 남았다. 다 뜯으면 라스트원 상!` : '뜯을 칸을 고른다.');
    const lastText = b.last.mult ? won(b.last.mult * price) : b.last.text;
    const right = h('div', { class: 'gc-side' }, h('div', { class: 'lbl' }, `${b.name} — ${b.what}`), h('div', { class: 'bookleft' }, h('b', null, L.closed), `/${b.cells}칸 남음 · 한 칸 ${won(price)}`),
      h('div', { class: 'ptable' }, b.prizes.map((p) => { const n = L.left[p.id] || 0; return h('div', { class: 'prow' + (n ? '' : ' gone') }, h('span', null, `${p.name} ` + (p.mult ? wonS(p.mult * price) + '원' : p.text)), h('span', { class: n ? 'plus' : 'dim-t' }, `${n}/${p.n}`)); }),
        h('div', { class: 'prow last' }, h('span', null, `라스트원 ${lastText}`), h('span', { class: 'plus' }, '마지막 칸'))),
      bid === 'fig' ? h('div', { class: 'hint' }, `이번 주 시리즈: 「${ser.name}」`) : null,
      h('div', { class: 'pfoot' }, G.kujiFree ? ['무료 칸 ', h('b', null, String(G.kujiFree))] : ['다음 칸 ', h('b', null, won(kujiPrice(bid))), K0.today >= kujiDaily() ? ' (정가 칸을 다 써서 비싸졌다)' : ` · 정가 ${kujiDaily() - K0.today}칸 남음`]),
      btn(`일반 카드 ${KUJI.cardSwap}장 → 무료 한 칸 (${commonCount()}장 있음)`, '', () => { if (cardsToKuji()) { SFX.buy(); re(); } }, commonCount() >= KUJI.cardSwap ? '' : `일반 카드 ${KUJI.cardSwap}장 → 무료 한 칸 (${commonCount()}/${KUJI.cardSwap})`), h('div', { class: 'hint' }, (skill('l_card') ? '꽝 칸에서도 카드 한 장이 나온다. ' : '') + `밤마다 다른 손님이 ${KUJI.night}칸쯤 뜯어 가고, 마지막 ${KUJI.keep}칸은 남겨 둔다.`), (() => { const d = dblBtn(); return d || null; })());
    main.append(chips, h('div', { class: 'gc-cols' }, h('div', { class: 'gc-board' }, board, foot), right));
    async function pull(i, cell) {
      if (BUSY) return; const lock = kujiLock(bid); if (lock) { SFX.deny(); toast(lock); return; }
      const res = kujiPull(bid, i); if (!res) return;
      BUSY = true; HOLD = res.payout; hud(); SFX.scratch(); cell.classList.add('tear'); await wait(420);
      if (res.payout && !res.fig && !res.cards && !res.relic) celebrate(res.payout, res.price, res.notes);
      else if (res.prize) { SFX.win(); splash('win', res.prize.name, 0, res.got.join('<br>')); }
      else if (res.cards) { SFX.reveal(); splash('win', '카드 한 장', 0, res.got.join('<br>')); }
      else mourn('꽝', '');
      settleHold(); BUSY = false;
      if (res.last) { await wait(500); SFX.bigwin(); confetti(50); const m = modal(h('div', null, h('p', { class: 'p center', html: `마지막 칸을 뜯었다.<br><b>${res.lastGot.join(' · ')}</b>` }), h('div', { class: 'row center' }, btn('받는다', 'main', () => { closeModal(m); if (res.cards && res.cards.length > 1) packReveal('카드 팩', res.cards); else re(); }))), { title: `${b.name} · 라스트원 상`, lock: true }); return; }
      if (res.cards && res.cards.length > 1) { await wait(500); packReveal('카드 팩', res.cards); return; }
      re();
    }
  } else if (T === 'pack') {
    const sid = ST.cardSeries;
    const chips = h('div', { class: 'gc-chips' }, CARD_SERIES.map((x) => { const have = CARDS.filter((c) => c.s === x.id && cardOwn(c.id)).length, c = h('button', { class: 'gc-chip' + (x.id === sid ? ' on' : '') }, h('b', null, x.name), h('span', null, `가진 종류 ${have}/10`)); c.onclick = () => { SFX.click(); ST.cardSeries = x.id; re(); }; return c; }));
    const odds = (o) => Object.keys(o).map((k) => `${CARD_RAR[k]} ${o[k]}%`).join(' · ');
    main.append(chips, h('div', { class: 'gc-packs' }, CARD_PACKS.map((pk) => { const lock = cardPackLock(pk.id), price = cardPackPrice(pk.id);
      return h('div', { class: 'scard pack-c p-' + pk.id }, h('div', { class: 'scard-name' }, pk.name), h('div', { class: 'pk-art' }, pk.mix ? '?' : CARD_SERIES.find((x) => x.id === sid).name.slice(0, 2)), h('div', { class: 'scard-desc' }, pk.desc), h('div', { class: 'hint' }, pk.weekly ? `이번 주 ${cardPackLeft(pk.id)}개` : `오늘 ${cardPackLeft(pk.id)}/${pk.stock}개`),
        btn(won(price), 'main', async () => { const o = packBuy(pk.id, sid); if (!o) return; SFX.buy(); floatText('−' + won(o.price), 'minus'); hud(); await packReveal(pk.name + (pk.mix ? '' : ` · ${CARD_SERIES.find((x) => x.id === sid).name}`), o.cards, o.price); }, lock)); })),
      h('div', { class: 'hint center' }, `레어 이상 칸: ${odds(CARD_SLOT.rare)} · 나머지 칸: ${odds(CARD_SLOT.common)} · 떨이 팩: ${odds(CARD_SLOT.mix)}`));
  } else if (T === 'binder') {
    const sid = ST.cardSeries, list = CARDS.filter((c) => c.s === sid);
    const chips = h('div', { class: 'gc-chips' }, CARD_SERIES.map((x) => { const c = h('button', { class: 'gc-chip' + (x.id === sid ? ' on' : '') }, h('b', null, x.name), h('span', null, cardSetReady(x.id) ? '풀셋!' : `${CARDS.filter((k) => k.s === x.id && cardOwn(k.id)).length}/10`)); c.onclick = () => { SFX.click(); ST.cardSeries = x.id; re(); }; return c; }));
    const cell = (c) => { const n = cardOwn(c.id), mv = cardMove(c.id), hot = r && r.id === c.id;
      return h('div', { class: 'bd-cell r-' + c.rar + (n ? '' : ' none'), tip: cardTip(c.id) }, hot ? h('i', { class: 'bd-hot' }, '소문') : null, h('div', { class: 'bd-top' }, cardIco(c.id, 0.75), h('div', { class: 'bd-n' }, h('b', null, c.name), h('i', null, `${CARD_RAR[c.rar]} · ${n}장`))),
        h('div', { class: 'bd-val' }, h('span', null, wonS(cardValue(c.id)) + '원'), h('em', { class: mv > 0.005 ? 'up' : mv < -0.005 ? 'dn' : '' }, (mv > 0.005 ? '▲' : mv < -0.005 ? '▼' : '–') + Math.abs(Math.round(mv * 100)) + '%')),
        n ? h('div', { class: 'bd-btns' }, btn('판다', '', () => { const got = cardSell(c.id, 1); if (got) { SFX.coin(); floatText('+' + won(got), 'plus'); re(); } }), n > 1 ? btn('다', '', () => { const got = cardSell(c.id, n); if (got) { SFX.coin(); floatText('+' + won(got), 'plus'); re(); } }) : null) : h('div', { class: 'bd-btns none' }, '없음')); };
    main.append(chips, h('div', { class: 'bd-grid' }, list.map(cell)),
      h('div', { class: 'row gc-foot' }, h('span', { class: 'hint' }, `다 팔면 ${won(cardsWorth())} · 매입가는 시세의 ${Math.round(CARD_MKT.sell * 100)}% · 일요일 밤에 남은 카드는 ${Math.round(CARD_MKT.clear * 100)}%에 정리된다`),
        btn(`풀셋 넘기기 · ${wonS(cardSetPrice(sid))}원 + 암표 ${CARD_MKT.setScrip}`, 'main', () => { const got = cardSetSell(sid); if (got) { SFX.bigwin(); confetti(40); floatText('+' + won(got), 'plus'); if (G.setFig) toast(`덤으로 피규어 「${figDef(G.setFig).name}」을 받았다`); luckFx(); re(); } }, cardSetReady(sid) ? '' : '풀셋(+피규어): 열 종류를 한 장씩')));
  } else if (T === 'board') {
    const rum = h('div', { class: 'panel gc-pan' }, h('div', { class: 'lbl' }, '오늘의 소문'), r ? [h('div', { class: 'gc-rum' }, cardFace(r.id, 'sm'), h('div', null, h('b', { class: r.dir > 0 ? 'plus' : 'minus' }, r.dir > 0 ? '내일 오른다' : '내일 내린다'), h('span', { class: 'hint' }, `지금 ${wonS(cardValue(r.id))}원 · 가진 것 ${cardOwn(r.id)}장`), h('span', { class: 'hint ' + (r.known == null ? '' : 'hot') }, r.known == null ? `소문은 열에 ${Math.round(CARD_MKT.rumorTrue * 10)}번쯤 맞는다` : r.known ? '눈팅 결과: 진짜다' : '눈팅 결과: 헛소문이다'))),
      btn(`커뮤니티 눈팅 · 체력 ${CARD_MKT.research}`, '', () => { const k = cardResearch(); if (k != null) { SFX.reveal(); toast(k ? '여러 글이 같은 말을 한다. 진짜다.' : '글쓴이가 한 명이다. 헛소문이다.'); re(); } }, r.known != null ? '이미 알아봤다' : G.stamina < CARD_MKT.research ? '체력 부족' : '')] : h('div', { class: 'hint' }, '오늘은 소문이 없다.'));
    const sing = h('div', { class: 'panel gc-pan' }, h('div', { class: 'lbl' }, `낱장 진열 — 시세의 ${Math.round(CARD_MKT.buy * 100)}%`), C.singles.some(Boolean) ? C.singles.map((id, k) => (id ? h('div', { class: 'kv' }, h('span', { class: 'cv-item', tip: cardTip(id) }, cardIco(id, 0.5), cardDef(id).name), btn(won(cardBuyPrice(id)), 'main', () => { if (cardBuySingle(k)) { SFX.buy(); floatText('−' + won(cardBuyPrice(id)), 'minus'); re(); } }, G.money < cardBuyPrice(id) ? '돈 부족' : '')) : null)) : h('div', { class: 'hint' }, '오늘 낱장은 다 나갔다.'));
    const want = h('div', { class: 'panel gc-pan' }, h('div', { class: 'lbl' }, `구함 — 시세의 ${Math.round(CARD_MKT.want * 100)}%에 사 간다`), C.wants.length ? C.wants.map((x, k) => h('div', { class: 'kv' }, h('span', { class: 'cv-item', tip: cardTip(x.id) }, cardIco(x.id, 0.5), cardDef(x.id).name, h('i', { class: 'gc-days' }, `${x.days}일 남음`)), btn('+' + won(cardWantPrice(x.id)), 'main', () => { const got = cardWantSell(k); if (got) { SFX.coin(); floatText('+' + won(got), 'plus'); re(); } }, cardOwn(x.id) ? '' : '그 카드가 없다'))) : h('div', { class: 'hint' }, '지금은 구하는 사람이 없다.'));
    main.append(h('div', { class: 'gc-cols three' }, rum, sing, want), h('div', { class: 'hint center' }, '시세는 밤마다 움직이고, 한 주가 한 시즌이다(일요일 밤에 남은 카드는 절반 값에 정리). 소문난 카드를 낱장으로 사 뒀다가 오른 뒤에 파는 것도 방법이다.'));
  } else {
    main.append(h('div', { class: 'gc-shelf' }, FIG_SERIES.map((fs) => { const lock = fs.need && venueLock(fs.need), n = FIGURES.filter((f) => f.s === fs.id && (G.figs || []).includes(f.id)).length;
      return h('div', { class: 'sh-row' + (fs.id === K0.series ? ' now' : '') + (lock ? ' lock' : '') + (n >= 6 ? ' full' : '') }, h('div', { class: 'sh-head' }, h('b', null, fs.name + (fs.adult ? ' ⑲' : '')), h('i', null, lock ? `${VENUES[fs.need].name}이 열리면` : `${n}/6` + (fs.id === K0.series ? ' · 이번 주 피규어판' : '')), h('span', { class: n >= 6 ? 'on' : '' }, `다 모으면 ${fs.fullDesc}`)),
        FIGURES.filter((f) => f.s === fs.id).map((f) => { const own = (G.figs || []).includes(f.id), seen = (META.figs || {})[f.id]; return h('div', { class: 'sh-fig' + (own ? ' own' : '') + ' r-' + f.rar, tip: own || seen ? `<div class="tt-name">${f.name}</div><div class="tt-sub">${f.rar === 's' ? '한정(라스트원 상)' : f.rar === 'r' ? '희귀(A상)' : '일반(B상)'}</div><div class="tt-desc">${f.desc}${own ? '' : '<br>이번 판에는 아직 없다'}</div>` : '<div class="tt-name">???</div><div class="tt-desc">아직 뽑아 본 적 없다.</div>' }, own || seen ? figIco(f.id, 1) : h('span', { class: 'q' }, '?'), h('i', null, own ? f.desc : seen ? f.name : f.rar === 's' ? '한정' : f.rar === 'r' ? 'A상' : 'B상')); })); })));
  }
  const tabs = h('div', { class: 'tabs gc-tabs' }, GACHA_TABS.map(([id, name]) => { const b = h('button', { class: 'tab' + (id === T ? ' on' : '') }, name); b.onclick = () => { if (BUSY) return; SFX.click(); go('punch', id); }; return b; }));
  root.append(venueHead('뽑기방', `쿠지 정가 <b>${Math.max(0, kujiDaily() - K0.today)}칸</b> 남음 · 피규어 <b>${(G.figs || []).length}</b>개 · 카드 <b>${Object.values(C.own).reduce((a, n) => a + n, 0)}</b>장 · 체력 안 듦`),
    shopScene({ bg: 'gachabg', npc: 'gachanpc', who: '뽑기방 사장', say, main: [tabs, main] }));
  firstVisit('punch');
};

// ───────── 야바위 아저씨 ─────────
function yabawiBox() {
  const y = G.yabawi; if (!y || y.done) return;
  const body = h('div', { class: 'col yab' }), say = h('p', { class: 'p center yab-say' }), table = h('div', { class: 'yab-table' }), foot = h('div', { class: 'row center' });
  body.append(say, table, foot);
  const w = modal(body, { title: '야바위 아저씨', lock: true });
  const close = () => { closeModal(w); rerender(); };
  const cups = [0, 1, 2].map((k) => { const ball = h('i', { class: 'yball' }), cup = h('i', { class: 'ycup' }); const slot = h('button', { class: 'yslot' }, ball, cup); slot._ball = ball; return slot; });
  table.append(...cups);
  let stage = 'bet', busy = false;
  const talk = (t) => { say.innerHTML = t; };
  function bets() {
    talk('「자, 돈 놓고 돈 먹기! 공이 든 컵만 맞히면 <b>' + YABAWI.pay + '배</b>야.」');
    foot.innerHTML = '';
    yabawiBets().forEach((a) => foot.append(btn(won(a), 'main', () => start(a), G.money < a ? '돈 부족' : '')));
    foot.append(btn('안 한다', '', () => closeModal(w)));
    cups.forEach((c) => c.classList.add('up'));
  }
  async function start(a) {
    if (busy || !yabawiStart(a)) return; busy = true; hud(); SFX.buy(); foot.innerHTML = '';
    talk('「눈 크게 뜨고 봐. 손은 눈보다 빠르니까.」');
    cups[1]._ball.classList.add('on'); await wait(500);
    cups.forEach((c) => c.classList.remove('up')); await wait(350); cups[1]._ball.classList.remove('on');
    const pos = [0, 1, 2];
    for (let n = 0; n < 7; n++) { const a1 = ri(3); let b1 = ri(3); if (b1 === a1) b1 = (a1 + 1) % 3; [pos[a1], pos[b1]] = [pos[b1], pos[a1]]; cups.forEach((c, k) => { c.style.transform = `translateX(${(pos[k] - k) * 70}px)`; }); SFX.tick(); await wait(170); }
    cups.forEach((c) => { c.style.transition = 'none'; c.style.transform = ''; void c.offsetWidth; c.style.transition = ''; });
    talk('「자, 어느 컵?」'); stage = 'pick'; busy = false;
  }
  cups.forEach((c, k) => { c.onclick = () => choose(k); });
  async function choose(k) {
    if (busy || stage !== 'pick') return; busy = true;
    const r = yabawiPick(k); if (!r) { busy = false; return; }
    SFX.click(); cups[k].classList.add('mine');
    if (r.shown == null) { await wait(300); return final(k); }
    await wait(400); cups[r.shown].classList.add('up', 'dead'); SFX.reveal();
    talk('「…학생이 마음에 들어서 하는 말인데, <b>이 컵은 아니야.</b> 바꿀 텐가?」');
    const other = [0, 1, 2].find((x) => x !== k && x !== r.shown);
    foot.append(btn('그대로 간다', '', () => final(k)), btn('바꾼다', 'main', () => { cups[k].classList.remove('mine'); cups[other].classList.add('mine'); final(other); }));
    stage = 'swap'; busy = false;
  }
  async function final(k) {
    if (stage === 'done') return; stage = 'done'; foot.innerHTML = '';
    const res = yabawiFinal(k); if (!res) { close(); return; }
    await wait(350); cups[res.ball]._ball.classList.add('on'); cups.forEach((c) => c.classList.add('up')); SFX.reveal(); await wait(300);
    if (res.win) { talk('「허, 오늘은 내가 졌네. 가져가.」'); celebrate(res.payout, res.amount, res.notes); }
    else { talk('「아이고 아까워라. 내일 또 와.」'); mourn('빗나감', `−${won(res.amount)}`); }
    luckFx(); hud();
    const d = dblBtn(); if (d) foot.append(d);
    foot.append(btn('돌아간다', 'main', close));
  }
  // 하다 만 판(껐다 켠 경우): 고르기부터 잇는다
  if (y.round && y.round.pick == null) { talk('「자, 어느 컵?」'); stage = 'pick'; }
  else if (y.round) { stage = 'swap'; final(y.round.pick); }
  else bets();
}

// ───────── 주간 빙고 ─────────
function bingoBox() {
  const B = G.bingo, inLine = new Set(bingoLines().flat()), unit = round100(baseLimit() * BINGO.line);
  const hits = B.hit.filter(Boolean).length;
  modal(h('div', { class: 'col bingo' },
    h('div', { class: 'bg-grid' }, B.card.map((n, i) => h('i', { class: 'bg-cell' + (B.hit[i] ? ' hit' : '') + (inLine.has(i) ? ' line' : '') + (n === B.last ? ' last' : '') }, n))),
    h('div', { class: 'col bg-side' },
      h('div', { class: 'kv' }, h('span', null, '찍은 칸'), h('b', null, `${hits}/${B.card.length}`)),
      h('div', { class: 'kv' }, h('span', null, '선 줄'), h('b', null, `${B.lines}줄`)),
      h('div', { class: 'kv' }, h('span', null, '줄마다'), h('b', { class: 'plus' }, '+' + won(unit))),
      h('div', { class: 'kv' }, h('span', null, '다 채우면'), h('b', { class: 'plus' }, '+' + won(round100(baseLimit() * BINGO.full)))),
      h('div', { class: 'kv' }, h('span', null, '방금 번호'), h('b', null, B.last || '-')),
      h('div', { class: 'hint' }, '어디서든 한 판 할 때마다 행운 번호가 하나 나온다. 월요일에 새 판을 받는다.'))), { title: '주간 빙고', wide: true });
}

// ───────── 은행(번화가) ─────────
SCREENS.bank = (root) => {
  syncST();
  const B = bank(), max = BANK.limit.length;
  const act = (label, kind, fn, off) => btn(label, kind, () => { const v = fn(); if (v) { SFX.coin(); rerender(); } }, off);
  const pips = h('span', { class: 'pips' }, Array.from({ length: max }, (_, i) => h('i', { class: i < B.credit ? 'on' : '' })));
  const due = chapterAt(G.week) && !G.endless;
  root.append(venueHead('은행', `신용 <b>${B.credit}단계</b> · 마이너스 통장 한도 <b>${won(bankLimit())}</b>`),
    h('div', { class: 'vbody' },
      h('div', { class: 'col est-left' },
        h('div', { class: 'boki-row' }, mascot(B.debt > 0 ? 'point' : 'idle', 64), h('div', { class: 'boki-say', html: B.debt > 0 ? (due ? '이번 주는 <b>장 결산</b>이다냥. 은행 빚도 일요일 밤에 같이 나간다.' : '은행 빚은 넘겨도 되지만 주마다 이자가 붙는다냥.') : '사채는 그 주에 갚아야 하지만 <b>은행 빚은 넘길 수 있다</b>냥. 이자도 훨씬 싸.' })),
        h('div', { class: 'panel' }, h('div', { class: 'row between' }, h('div', { class: 'lbl' }, '신용'), pips),
          h('div', { class: 'hint', html: `사채 · 유예 없이 주를 넘기면 <b>+1</b>, 그 주에 사채를 쓰거나 유예를 받으면 <b>−1</b>.<br>한도는 그 주 목표의 ${BANK.limit.map((x) => Math.round(x * 100)).join(' · ')}%.` }))),
      h('div', { class: 'col room-right' },
        h('div', { class: 'panel bank-p' }, h('div', { class: 'lbl' }, `마이너스 통장 · 주 이자 ${Math.round(BANK.rate * 100)}%`),
          h('div', { class: 'kv' }, h('span', null, '빌린 돈'), h('b', { class: B.debt ? 'minus' : '' }, won(B.debt))),
          h('div', { class: 'kv' }, h('span', null, '더 빌릴 수 있는 돈'), h('b', null, won(bankRoom()))),
          h('div', { class: 'row' }, h('span', { class: 'lbl' }, '빌린다'), act('¼', 'sq2', () => bankBorrow(bankRoom() / 4), bankRoom() < 400 ? '한도 끝' : ''), act('½', 'sq2', () => bankBorrow(bankRoom() / 2), bankRoom() < 200 ? '한도 끝' : ''), act('전부', 'main', () => bankBorrow(bankRoom()), bankRoom() < 100 ? '한도 끝' : ''),
            h('span', { class: 'lbl' }, '갚는다'), act('½', 'sq2', () => bankRepay(B.debt / 2), !B.debt ? '빚 없음' : G.money < 100 ? '돈 없음' : ''), act('전부', '', () => bankRepay(B.debt), !B.debt ? '빚 없음' : G.money < 100 ? '돈 없음' : '')),
          h('div', { class: 'hint' }, due ? '장 결산 주: 은행 빚이 이번 주 목표에 얹힌다.' : `다음 장 결산(${chapterNow().w}주차)에는 다 갚아야 한다.`)),
        h('div', { class: 'panel bank-p' }, h('div', { class: 'lbl' }, `예금 · 주 이자 ${(bankSaveRate() * 100).toFixed(1)}%`),
          h('div', { class: 'kv' }, h('span', null, '넣어 둔 돈'), h('b', { class: B.deposit ? 'plus' : '' }, won(B.deposit))),
          h('div', { class: 'kv' }, h('span', null, '예금 한도'), h('b', null, won(bankSaveCap()))),
          h('div', { class: 'row' }, h('span', { class: 'lbl' }, '넣는다'), act('¼', 'sq2', () => bankDeposit(G.money / 4), G.money < 400 ? '돈 없음' : B.deposit >= bankSaveCap() ? '한도 끝' : ''), act('½', 'sq2', () => bankDeposit(G.money / 2), G.money < 200 ? '돈 없음' : B.deposit >= bankSaveCap() ? '한도 끝' : ''), act('전부', 'main', () => bankDeposit(G.money), G.money < 100 ? '돈 없음' : B.deposit >= bankSaveCap() ? '한도 끝' : ''),
            h('span', { class: 'lbl' }, '뺀다'), act('½', 'sq2', () => bankWithdraw(B.deposit / 2), !B.deposit ? '예금 없음' : ''), act('전부', '', () => bankWithdraw(B.deposit), !B.deposit ? '예금 없음' : '')),
          h('div', { class: 'hint' }, '일요일 밤에 돈이 모자라면 예금에서 알아서 빠져나간다.')))));
  firstVisit('bank');
};

// ───────── 부동산 · 사업(번화가) ─────────
SCREENS.estate = (root) => {
  syncST();
  const rows = ESTATE.map((e) => { const own = estateOwn(e.id), p = estatePrice(e.id);
    return h('div', { class: 'room-row' + (own ? ' own' : '') }, e.spr ? spr('sprites', e.spr[0], e.spr[1], 32, 32, () => ico('life', 'house', 1)) : ico(e.ico[0], e.ico[1], 1),
      h('div', { class: 'm-name' }, h('b', null, e.name), h('span', { class: 'plus', html: e.desc + (e.income ? ` (지금 ${won(round100(estateUnit() * e.income))})` : e.wage ? ` (지금 ${won(workWage())})` : '') })),
      own ? h('span', { class: 'room-own' }, '가짐') : btn(won(p), 'main', () => { if (buyEstate(e.id)) { SFX.bigwin(); confetti(30); floatText('−' + won(p), 'minus'); rerender(); } }, G.money < p ? `${wonS(p)}원 · 돈 부족` : '')); });
  root.append(venueHead('부동산', `매일 아침 들어오는 돈 <b>${won(estateIncome())}</b>`),
    h('div', { class: 'vbody' }, h('div', { class: 'col est-left' }, h('div', { class: 'boki-row' }, mascot(estateIncome() ? 'happy' : 'point', 64), h('div', { class: 'boki-say', html: estateIncome() ? '자는 동안에도 돈이 들어온다냥.' : '복권은 운이지만 <b>임대료는 약속</b>이다냥. 값은 주마다 오르니 일찍 사 둬.' })),
      h('div', { class: 'hint', html: '값과 임대료는 그 주의 <b>판 크기</b>를 따른다. 한번 사면 판이 끝날 때까지 간다.' })),
      h('div', { class: 'col room-right' }, h('div', { class: 'lbl' }, `가진 것 ${(G.estate || []).length}/${ESTATE.length}`), h('div', { class: 'room-list' }, rows))));
  firstVisit('estate');
};

// ───────── 슬롯머신(번화가) ─────────
SCREENS.slot = (root) => {
  syncST();
  const st = ST.slot, sym = (id, sc) => ico('slot', id, sc || 2);
  const reels = [0, 1, 2].map((i) => h('div', { class: 'reel' }, sym(SLOT.sym[4 - i])));
  const lamps = h('div', { class: 'sl-lamps' }, Array.from({ length: SLOT.spins }, () => h('i')));
  const out = h('div', { class: 'pb-out' }), exp = h('div', { class: 'expect' }), goBtn = h('div', { class: 'row end' }), table = h('div', { class: 'sl-table' });
  const per = () => Math.floor((st.amount || 0) / SLOT.spins / 100) * 100;
  const picker = amountPicker(st, () => { drawExp(); }, () => vLimit('z'), '이 가게 한도');
  function drawTable() { table.innerHTML = ''; table.append(...slotOdds().slice().reverse().map((o) => h('div', { class: 'sl-row' }, h('span', { class: 'sl-syms' }, sym(o.sym, 0.5), sym(o.sym, 0.5), sym(o.sym, 0.5)), h('b', null, o.name), h('span', { class: 'sl-m' }, '×' + o.mult), h('span', { class: 'p' }, pct(o.p))))); }
  function drawExp() {
    exp.innerHTML = `한 번에 <b>${won(per())}</b>씩 ${SLOT.spins}번 · 7이 서면 <b class="plus">+${won(per() * 100)}</b>`;
    goBtn.innerHTML = ''; goBtn.append(btn('돌린다', 'main', play, G.stamina < 1 ? '체력 없음' : per() < 100 ? '돈 부족' : ''));
  }
  async function spinOnce(sp, k) {
    const dur = (ms) => (META.opt.fast ? ms * 0.4 : ms), t0 = performance.now(), stop = [dur(450), dur(750), dur(1100)];
    const near = sp.reels[0] === sp.reels[1];
    if (near && !sp.mult) stop[2] += dur(500);   // 둘이 맞으면 마지막 릴을 뜸 들인다
    reels.forEach((r) => r.classList.add('spin')); reels.forEach((r) => r.classList.remove('hit', 'miss'));
    const done = [false, false, false];
    while (done.includes(false)) {
      const t = performance.now() - t0;
      reels.forEach((r, i) => { if (done[i]) return; if (t >= stop[i]) { done[i] = true; r.innerHTML = ''; r.append(sym(sp.reels[i])); r.classList.remove('spin'); SFX.ball(); } else { r.innerHTML = ''; r.append(sym(pick(SLOT.sym))); } });
      await new Promise((r) => setTimeout(r, 70));
    }
    lamps.children[k].className = sp.mult ? 'win' : 'lose';
    if (sp.mult) { reels.forEach((r) => r.classList.add('hit')); SFX.win(); out.append(h('div', { class: 'note plus' }, `${SLOT.names[SLOT.sym.indexOf(sp.reels[0])]} ×${sp.mult} · +${won(sp.pay)}`)); await wait(500); }
    else { reels[2].classList.add('miss'); await wait(near ? 350 : 150); }
  }
  async function play() {
    const res = slotPlay(st.amount); if (!res) return;
    BUSY = true; HOLD = res.payout + res.back; hud(); SFX.buy(); out.innerHTML = ''; [...lamps.children].forEach((x) => { x.className = ''; });
    for (let k = 0; k < res.spins.length; k++) await spinOnce(res.spins[k], k);
    out.innerHTML = '';
    if (res.win) { out.append(resultBox(res, [[`${res.spins.filter((x) => x.mult).length}번 맞았다`, 'big'], ['+' + won(res.payout), 'plus']])); celebrate(res.payout, res.amount, res.notes); }
    else { out.append(resultBox(res, [['세 번 다 꽝', 'big'], ['−' + won(res.amount) + (res.back ? ` (환불 ${won(res.back)})` : ''), 'minus']])); mourn('꽝', '슬롯머신' + (res.back ? ` · 환불 ${won(res.back)}` : '')); }
    settleHold(); BUSY = false; hud(); { const d = dblBtn(); if (d) out.append(h('div', { class: 'row center' }, d)); } drawTable(); picker.refresh(); const vs = $('.vsub', root); if (vs) vs.innerHTML = regChip('z');
  }
  drawTable(); drawExp();
  root.append(venueHead('슬롯머신', regChip('z')),
    h('div', { class: 'vbody' },
      h('div', { class: 'col pb-left' }, h('div', { class: 'lbl' }, '같은 무늬 셋 — 배당과 지금 확률(한 번 돌릴 때)'), table, h('div', { class: 'hint' }, `체력 1에 ${SLOT.spins}번 돌린다. 건 돈은 셋으로 나뉜다.`)),
      h('div', { class: 'col pb-right' }, h('div', { class: 'machine slotm' }, h('div', { class: 'reels' }, reels), lamps), out, exp, picker, goBtn)));
  firstVisit('slot');
};

// ───────── 블랙잭(번화가) ─────────
const BJ_RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], BJ_SUIT = ['♠', '♥', '♦', '♣'];
const bjCardEl = (c, hide) => (hide ? h('div', { class: 'card back' }) : h('div', { class: 'card pop' + (c.s === 1 || c.s === 2 ? ' red' : '') }, h('b', null, BJ_RANK[c.r]), h('i', null, BJ_SUIT[c.s])));
SCREENS.bj = (root) => {
  syncST();
  const st = ST.bj, dHand = h('div', { class: 'hand' }), pHand = h('div', { class: 'hand' }), dSum = h('b', { class: 'bj-sum' }), pSum = h('b', { class: 'bj-sum' });
  const out = h('div', { class: 'pb-out' }), exp = h('div', { class: 'expect' }), goBtn = h('div', { class: 'row end' });
  const picker = amountPicker(st, () => drawCtl(), () => vLimit('b'), '이 가게 한도');
  function drawHands(b, open) {
    dHand.innerHTML = ''; pHand.innerHTML = '';
    if (!b) { dSum.textContent = pSum.textContent = ''; dHand.append(bjCardEl(null, true), bjCardEl(null, true)); pHand.append(bjCardEl(null, true), bjCardEl(null, true)); return; }
    b.d.forEach((c, i) => dHand.append(bjCardEl(c, !open && i === 1))); b.p.forEach((c) => pHand.append(bjCardEl(c)));
    dSum.textContent = open ? bjVal(b.d) : bjVal([b.d[0]]) + ' + ?'; pSum.textContent = bjVal(b.p);
  }
  function drawCtl() {
    goBtn.innerHTML = '';
    if (G.bj) {
      exp.innerHTML = `판돈 <b>${won(G.bj.amount)}</b> · 이기면 <b class="plus">+${won(Math.floor(G.bj.amount * BJ.win))}</b>` + (bjSaveP() > 0 ? ` · 터질 카드 다시 뽑기 <b>${pct(bjSaveP())}</b>` : '');
      picker.style.display = 'none';
      goBtn.append(btn('더블', '', () => act(bjDouble), G.bj.p.length !== 2 ? '첫 두 장에서만' : G.money < G.bj.amount ? '돈 부족' : ''), btn('스탠드', '', () => act(bjEnd)), btn('히트', 'main', () => act(bjHit)));
    } else {
      exp.innerHTML = `이기면 <b class="plus">+${won(Math.floor((st.amount || 0) * BJ.win))}</b> · 처음 두 장이 21이면 ×${BJ.pay}` + (bjSaveP() > 0 ? ` · 터질 카드 다시 뽑기 <b>${pct(bjSaveP())}</b>` : '');
      picker.style.display = '';
      goBtn.append(btn('카드를 받는다', 'main', () => act(() => bjStart(st.amount)), G.stamina < 1 ? '체력 없음' : (st.amount || 0) < 100 ? '돈 부족' : ''));
    }
  }
  async function act(fn) {
    if (BUSY) return;
    const m0 = G.money, r = fn(); if (!r) return;
    SFX.ball();
    if (!r.res) { out.innerHTML = ''; drawHands(r.state, false); drawCtl(); hud(); return; }
    const res = r.res, b = r.state;
    BUSY = true; HOLD = res.payout + res.back; hud();
    drawHands({ p: b.p, d: b.d.slice(0, 2) }, false); await wait(350);
    for (let n = 2; n <= b.d.length; n++) { drawHands({ p: b.p, d: b.d.slice(0, n) }, true); SFX.ball(); await wait(450); }
    out.innerHTML = '';
    const label = { bust: `${res.pv} · 넘었다`, blackjack: '블랙잭!', win: `${res.pv} 대 ${res.dv > 21 ? '딜러 버스트' : res.dv} · 이겼다`, push: `${res.pv} 대 ${res.dv} · 비겼다`, lose: `${res.pv} 대 ${res.dv} · 졌다` }[res.out];
    if (res.win) { out.append(resultBox(res, [[label, 'big'], ['+' + won(res.payout), 'plus']])); celebrate(res.payout, res.amount, res.notes); }
    else if (res.out === 'push') { out.append(resultBox(res, [[label, 'big'], ['판돈을 돌려받았다', '']])); SFX.tick(); }
    else { out.append(resultBox(res, [[label, 'big'], ['−' + won(res.amount) + (res.back ? ` (환불 ${won(res.back)})` : ''), 'minus']])); mourn(res.out === 'bust' ? '버스트' : '졌다', '블랙잭' + (res.back ? ` · 환불 ${won(res.back)}` : '')); }
    settleHold(); BUSY = false; hud(); { const d = dblBtn(); if (d) out.append(h('div', { class: 'row center' }, d)); } drawCtl(); picker.refresh(); const vs = $('.vsub', root); if (vs) vs.innerHTML = regChip('b');
  }
  drawHands(G.bj, false); drawCtl();
  root.append(venueHead('블랙잭', regChip('b')),
    h('div', { class: 'vbody' },
      h('div', { class: 'col bj-table' }, h('div', { class: 'bj-side' }, h('span', { class: 'lbl' }, '딜러'), dSum), dHand, h('div', { class: 'bj-side' }, h('span', { class: 'lbl' }, '나'), pSum), pHand),
      h('div', { class: 'col pb-right' }, h('div', { class: 'hint', html: '21에 가까운 쪽이 이긴다. 넘으면 진다.<br>그림 카드 10 · A는 1 또는 11 · 딜러는 17까지 받는다.' }), out, exp, picker, goBtn)));
  firstVisit('bj');
};

// ───────── 스포츠 토토(번화가) ─────────
const TOTO_PICK = ['승', '무', '패'], totoForm = (f) => f.split('').map((c) => h('i', { class: 'tf ' + c }, c === 'W' ? '○' : c === 'D' ? '△' : '×'));
SCREENS.toto = (root) => {
  syncST();
  const st = ST.toto, T = G.toto, list = h('div', { class: 'col toto-list' }), exp = h('div', { class: 'expect' }), goBtn = h('div', { class: 'row end' }), mine = h('div', { class: 'col toto-mine' });
  const picker = amountPicker(st, () => drawExp(), () => vLimit('t'), '이 가게 한도');
  const n = () => st.picks.filter((k) => k != null).length;
  function drawList() {
    list.innerHTML = '';
    T.games.forEach((g, i) => list.append(h('div', { class: 'toto-game' },
      h('div', { class: 'toto-teams' }, h('span', null, h('b', null, g.a), h('span', { class: 'tform' }, totoForm(g.fa))), h('i', null, 'vs'), h('span', null, h('b', null, g.b), h('span', { class: 'tform' }, totoForm(g.fb)))),
      h('div', { class: 'toto-odds' }, g.odds.map((o, k) => { const b = h('button', { class: 'bet' + (st.picks[i] === k ? ' on' : '') }, h('b', null, TOTO_PICK[k]), h('span', null, '×' + o.toFixed(2))); b.onclick = () => { if (BUSY) return; SFX.click(); st.picks[i] = st.picks[i] === k ? null : k; drawList(); drawExp(); }; return b; })))));
  }
  function drawExp() {
    const odds = totoSlipOdds(T.games.map((_, i) => st.picks[i])), full = T.slips.length >= totoMax();
    exp.innerHTML = n() ? `${n()}경기 묶음 · 배당 <b>×${odds.toFixed(2)}</b> · 다 맞으면 <b class="plus">+${won(Math.floor((st.amount || 0) * odds))}</b>` : '경기를 하나 이상 찍는다. 여러 경기를 묶으면 배당이 곱해진다.';
    goBtn.innerHTML = ''; goBtn.append(btn('산다', 'main', buy, !totoOpen() ? '이번 주는 끝났다' : full ? `이번 주 ${totoMax()}장 다 샀다` : !n() ? '경기를 찍는다' : G.stamina < 1 ? '체력 없음' : (st.amount || 0) < 100 ? '돈 부족' : ''));
    mine.innerHTML = ''; mine.append(h('div', { class: 'lbl' }, `산 표 ${T.slips.length}/${totoMax()} · 금요일 밤 결과`), ...T.slips.map((s) => h('div', { class: 'toto-slip' }, h('span', null, s.picks.map((k, i) => (k == null ? null : `${i + 1}경기 ${TOTO_PICK[k]}`)).filter(Boolean).join(' · ')), h('b', null, `${wonS(s.amount)}원 ×${s.odds.toFixed(2)}`))));
  }
  function buy() { const s = totoBuy(T.games.map((_, i) => st.picks[i]), st.amount); if (!s) return; SFX.buy(); floatText('−' + won(s.amount), 'minus'); st.picks = []; hud(); drawList(); drawExp(); picker.refresh(); const vs = $('.vsub', root); if (vs) vs.innerHTML = regChip('t'); }
  drawList(); drawExp();
  root.append(venueHead('스포츠 토토', regChip('t')),
    h('div', { class: 'vbody' },
      h('div', { class: 'col pb-left' }, h('div', { class: 'lbl' }, '이번 주 경기 — 이름 옆은 최근 다섯 경기(○ 승 △ 무 × 패)'), list),
      h('div', { class: 'col pb-right' }, mine, exp, picker, goBtn)));
  firstVisit('toto');
};

// ───────── 파워볼 ─────────
const PB_SIDE = [['odd', '홀'], ['even', '짝'], ['under', '언더 0~4'], ['over', '오버 5~9']];
const pbBetName = (b) => (PB_SIDE.find((x) => x[0] === b) || [0, '숫자 ' + b])[1];
SCREENS.pb = (root) => {
  syncST();
  const st = ST.pb; if (pbBetLock(st.bet)) st.bet = 'odd';
  const info = () => pbInfo(st.bet, st.amount);
  const slots = Array.from({ length: 5 }, () => h('div', { class: 'ball white' }, '?'));
  const pslot = h('div', { class: 'ball power' }, '?');
  const out = h('div', { class: 'pb-out' });
  const sideBtns = h('div', { class: 'pb-side' }), numBtns = h('div', { class: 'pb-nums' });
  const exp = h('div', { class: 'expect' });
  const picker = amountPicker(st, () => { drawBets(); drawExp(); }, () => vLimit('p'), '이 가게 한도');
  const goBtn = h('div', { class: 'row end' });
  function drawBets() {
    sideBtns.innerHTML = ''; numBtns.innerHTML = '';
    for (const [id, name] of PB_SIDE) { const i = pbInfo(id, st.amount), lk = pbBetLock(id); const b = h('button', { class: 'bet' + (st.bet === id ? ' on' : '') + (lk ? ' lock' : '') }, h('b', null, name), lk ? h('span', null, `단골 ${lk}등급부터`) : [h('span', null, '×' + i.mult), h('span', { class: 'p' }, pct(i.p))]); b.onclick = () => { if (BUSY) return; if (lk) { SFX.deny(); return; } SFX.click(); st.bet = id; drawBets(); drawExp(); }; sideBtns.append(b); }
    for (let n = 0; n < 10; n++) { const i = pbInfo(String(n), st.amount), lk = pbBetLock(String(n)); const b = h('button', { class: 'bet num' + (st.bet === String(n) ? ' on' : '') + (lk ? ' lock' : ''), tip: `<div class="tt-name">숫자 ${n}</div><div class="tt-desc">배당 ×${i.mult}<br>지금 확률 ${pct(i.p)}</div>` }, h('b', null, n), h('span', { class: 'p' }, pct(i.p))); b.onclick = () => { if (BUSY) return; if (lk) { SFX.deny(); toast(`숫자 맞히기는 단골 ${lk}등급부터`); return; } SFX.click(); st.bet = String(n); drawBets(); drawExp(); }; numBtns.append(b); }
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
    else { out.append(resultBox(res, [[`파워볼 ${res.pb} · 빗나감`, 'big'], ['−' + won(res.amount) + (res.back ? ` (환불 ${won(res.back)})` : ''), 'minus']])); mourn('빗나감', `파워볼 ${res.pb}` + (res.back ? ` · 환불 ${won(res.back)}` : '')); }
    settleHold(); BUSY = false; hud(); { const d = dblBtn(); if (d) out.append(h('div', { class: 'row center' }, d)); } drawBets(); picker.refresh(); const vs = $('.vsub', root); if (vs) vs.innerHTML = regChip('p');
  }
  drawBets(); drawExp();
  root.append(venueHead('파워볼', regChip('p')),
    h('div', { class: 'vbody' },
      h('div', { class: 'col pb-left' }, h('div', { class: 'lbl' }, '어디에 걸까'), sideBtns, h('div', { class: 'lbl' }, pbBetLock('0') ? `숫자 하나 — 단골 ${pbBetLock('0')}등급부터` : '숫자 하나 (×' + pbInfo('0').mult + ')'), numBtns, has('streak') ? h('div', { class: 'hint hot' }, `연승 팔찌: ${G.pbStreak}연승 · 배당 +${Math.min(1.5, 0.3 * G.pbStreak).toFixed(1)}`) : null, G.buffs.remote ? h('div', { class: 'hint hot' }, '리모컨 대기: 빗나가면 다시 추첨') : null),
      h('div', { class: 'col pb-right' }, h('div', { class: 'machine' }, h('div', { class: 'balls' }, slots, h('span', { class: 'plus-sign' }, '+'), pslot)), out, exp, picker, goBtn)));
  firstVisit('pb');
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
  const picker = amountPicker(st, drawExp, () => vLimit('h'), '이 가게 한도');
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
    else { out.append(resultBox(res, [[`${res.mine + 1}번 ${mineName} · ${res.place}착`, 'big'], [(res.back >= res.amount ? '건 돈 환급' : '−' + won(res.amount) + (res.back ? ` (환불 ${won(res.back)})` : '')), res.back >= res.amount ? '' : 'minus']])); mourn(`${res.place}착`, res.back >= res.amount ? '건 돈 환급' : (res.back ? `환불 ${won(res.back)}` : '')); }
    settleHold(); BUSY = false; hud();
    out.append(h('div', { class: 'row end' }, dblBtn(), btn('다음 경주', 'main', () => { st.pick = 0; rerender(); })));
  }
  drawList(); drawExp();
  root.append(venueHead('경마장', regChip('h')),
    h('div', { class: 'vbody' }, h('div', { class: 'col h-left' }, h('div', { class: 'lbl' }, '오늘의 경주'), list),
      h('div', { class: 'col h-right' }, G.buffs.syringe ? h('div', { class: 'hint hot' }, '도핑 주사 대기: 내 말 3배') : null, exp, picker, goBtn)));
  firstVisit('race');
};

// ───────── 로또 ─────────
const LINE_NAMES = 'ABCDEFGH';
function lottoBalls(nums, hits, known) { return h('span', { class: 'lballs' }, nums.map((n) => h('i', { class: 'lb c' + Math.floor((n - 1) / 10) + (hits && hits.includes(n) ? ' hit' : '') + (hits && !hits.includes(n) ? ' dimmed' : '') + (known && known.includes(n) ? ' known' : '') }, n))); }
SCREENS.lotto = (root) => {
  syncST();
  const st = ST.lotto, L = G.lotto, max = lottoMaxLines();
  st.nums = st.nums.filter((n) => n <= L.pool);
  const grid = h('div', { class: 'lgrid' }), goBtn = h('div', { class: 'row end' }), cnt = h('div', { class: 'lbl' });
  // 로또는 거는 돈을 고르지 않는다: 한 줄 값 = 이 가게 한도(돈이 모자라면 가진 만큼)
  const lineCost = () => Math.max(0, Math.floor(Math.min(vLimit('l'), G.money) / 100) * 100);
  st.amount = lineCost();
  const picker = h('div', { class: 'amt' }, h('div', { class: 'amt-top' }, h('span', { class: 'lbl' }, '한 줄 값'), h('span', { class: 'amt-val' }, won(vLimit('l')))), h('div', { class: 'amt-lim' + (G.buffs.limitbreak ? ' hot' : '') }, '이 가게 한도만큼 산다' + (G.buffs.limitbreak ? ' (한도 해제)' : '') + (st.amount < vLimit('l') && st.amount >= 100 ? ` · 돈이 모자라 ${won(st.amount)}` : '')));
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
    const off = !lottoOpen() ? '일요일은 판매 안 함' : L.lines.length >= max ? `이번 주 ${max}줄 다 삼` : st.nums.length < 6 ? `번호 ${6 - st.nums.length}개 더 고르기` : st.amount < 100 ? '돈 부족' : '';
    goBtn.append(btn(`이 번호로 산다 · ${won(st.amount)}`, 'main', () => { if (lottoBuy(st.nums, st.amount)) { SFX.buy(); floatText('−' + won(st.amount), 'minus'); st.nums = []; rerender(); } }, off));
  }
  drawGrid(); drawBuy();
  const lines = h('div', { class: 'lines' }, L.lines.length ? L.lines.map((l, i) => h('div', { class: 'line' }, h('b', null, LINE_NAMES[i]), lottoBalls(l.nums, null, L.known), h('span', { class: 'dim-t' }, wonS(l.cost)))) : h('div', { class: 'empty-line' }, '아직 산 로또가 없다'));
  const prize = h('div', { class: 'ptable two' }, [3, 4, 5, 6].map((m) => h('div', { class: 'prow', tip: `<div class="tt-name">${m}개 일치</div><div class="tt-desc">줄 값의 ${LOTTO_PRIZE[m].toLocaleString('ko-KR')}배<br>조작 없는 확률 ${pct(lottoBaseOdds(m))}</div>` }, h('span', null, m + '개'), h('span', null, '×' + LOTTO_PRIZE[m].toLocaleString('ko-KR')))));
  root.append(venueHead('로또 6/' + L.pool, `<b>토 밤</b> 추첨 · ` + regChip('l')),
    h('div', { class: 'vbody' },
      h('div', { class: 'col l-left' }, cnt, grid, h('div', { class: 'row' }, btn('자동', '', auto), btn('지우기', '', () => { st.nums = []; drawGrid(); drawBuy(); })), L.known.length ? h('div', { class: 'hint hot' }, '알아낸 당첨 번호: ' + L.known.join(', ')) : null),
      h('div', { class: 'col l-right' }, h('div', { class: 'lbl' }, `이번 주 내 로또 (${L.lines.length}/${max}줄)`), lines, h('div', { class: 'lbl' }, '당첨금 (줄 값의 배수)'), prize, picker, goBtn)));
  firstVisit('lotto');
};

// ───────── 연금복권 ─────────
SCREENS.pension = (root) => {
  syncST();
  const st = ST.pension, P = G.pension;
  if (P.known != null) st.d[3] = P.known;
  const dials = h('div', { class: 'dials' }), goBtn = h('div', { class: 'row end' });
  const picker = amountPicker(st, drawBuy, () => vLimit('n'), '이 가게 한도');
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
    const off = !pensionOpen() ? '이번 주 추첨 끝남' : P.tickets.length >= pensionMax() ? `이번 주 ${pensionMax()}장 다 삼` : st.amount < 100 ? '돈 부족' : '';
    goBtn.append(btn(`이 번호로 산다 · ${won(st.amount)}`, 'main', () => { if (pensionBuy(st.d, st.amount)) { SFX.buy(); floatText('−' + won(st.amount), 'minus'); rerender(); } }, off));
  }
  drawDials(); drawBuy();
  const eb = has('earlybird') ? 1.5 : 1;
  const rows = [['끝 1자리', '건 돈 그대로'], ['끝 2자리', '건 돈 ×10'], ['끝 3자리', `매일 건 돈 ×${2 * eb} 연금`], ['4자리 모두', `매일 건 돈 ×${20 * eb} 연금`]];
  root.append(venueHead('연금복권', '<b>목 밤</b> 추첨 · ' + regChip('n')),
    h('div', { class: 'vbody' },
      h('div', { class: 'col n-left' }, h('div', { class: 'lbl' }, '번호 네 자리'), h('div', { class: 'pticket' }, dials), h('div', { class: 'row center' }, btn('아무 번호', '', () => { st.d = st.d.map((v, j) => (j === 3 && P.known != null ? v : ri(10))); drawDials(); })),
        P.known != null ? h('div', { class: 'hint hot' }, '끝자리 쪽지: 이번 주 끝자리는 ' + P.known) : null,
        h('div', { class: 'hint' }, `자리마다 내 ${P.tickets.length ? '첫 번째 복권' : '번호'}와 같을 확률 ${pct(pensionMatchP())}`)),
      h('div', { class: 'col n-right' }, h('div', { class: 'lbl' }, `이번 주 내 연금복권 (${P.tickets.length}/${pensionMax()}장)`),
        h('div', { class: 'lines' }, P.tickets.length ? P.tickets.map((t) => h('div', { class: 'line' }, h('span', { class: 'pdigits' }, t.d.map((x) => h('i', null, x))), h('span', { class: 'dim-t' }, wonS(t.cost)))) : h('div', { class: 'empty-line' }, '아직 산 연금복권이 없다')),
        h('div', { class: 'lbl' }, '당첨'), h('div', { class: 'ptable' }, rows.map(([a, b]) => h('div', { class: 'prow' }, h('span', null, a), h('span', null, b)))),
        P.daily > 0 ? h('div', { class: 'hint hot' }, '받는 연금: 매일 ' + won(P.daily)) : null, picker, goBtn)));
  firstVisit('pension');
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
  const st = ST.market, hints = marketHints(); if (assetLock(st.pick)) st.pick = 'a_index';
  const list = h('div', { class: 'm-list' }), side = h('div', { class: 'col m-right' });
  const picker = amountPicker(st, drawSide, marketCap, '포지션 한도');
  function drawList() {
    list.innerHTML = '';
    for (const a of ASSETS) {
      const m = G.market.a[a.id], n = m.hist.length, chg = n > 1 ? m.hist[n - 1] / m.hist[n - 2] - 1 : 0, p = G.market.pos[a.id], hint = hints[a.id];
      const lk = assetLock(a.id);
      if (lk) { const b0 = h('button', { class: 'm-row lock' }, ico('market', a.id), h('div', { class: 'm-name' }, h('b', null, a.name), h('span', null, `단골 ${lk}등급부터 거래할 수 있다`))); b0.onclick = () => SFX.deny(); list.append(b0); continue; }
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
      side.append(h('div', { class: 'pb-side' }, dirB(1, '롱'), dirB(-1, '숏')), h('div', { class: 'hint' }, `수수료 ${MARKET_FEE * 100}% · 체력 안 듦 · 하루 ±30%까지 · 포지션 하나는 가진 돈의 ${Math.round(INVEST_SHARE * 100)}%까지`), picker,
        h('div', { class: 'row end' }, btn(`${st.dir > 0 ? '롱' : '숏'} 잡는다 · ${won(st.amount)}`, 'main', () => { if (marketOpen(a.id, st.dir, st.amount)) { SFX.buy(); floatText('−' + won(st.amount), 'minus'); rerender(); } }, st.amount < 100 ? '돈 부족' : '')));
    }
  }
  drawList(); drawSide();
  const tip = marketTip(), tipLine = tip ? h('div', { class: 'm-tip' }, h('b', null, '증권가 찌라시'), h('span', { html: `「${assetDef(tip.id).name}」 내일 <b class="${tip.dir > 0 ? 'up' : 'dn'}">${tip.dir > 0 ? '오른다' : '내린다'}</b>더라` }), h('i', null, `열에 ${Math.round(MARKET_TIP.real * 10)}번쯤 맞는다`)) : null;
  root.append(venueHead('거래소', regChip('m').replace('한 번에', '포지션 하나에').replace(won(vLimit('m')), won(marketCap()))),
    h('div', { class: 'vbody' }, h('div', { class: 'col m-left' }, tipLine, h('div', { class: 'm-head' }, h('span', null, '종목'), h('span', null, '2주 흐름 · 지금 값'), h('span', null, '내 포지션')), list), side));
  firstVisit('market');
};

// ───────── 내 방(그림) · 살림 ─────────
// 방 그림: 바탕(집 단계) + 들인 가구 + 주인공. 가구 자리는 324×190 기준 값을 360×240으로 늘려 쓴다
function roomScene(onItem, withCat) {
  const hs = HOUSES[G.house];
  const scene = h('div', { class: 'room-scene house-' + G.house });
  const plate = h('img', { class: 'room-plate', src: `assets/plate/${hs.id}/${hs.id}.png`, width: 360, height: 240, draggable: 'false', alt: '' });
  plate.onerror = () => { plate.remove(); scene.classList.add('noplate'); };
  scene.append(plate, h('div', { class: 'room-wall' }), h('div', { class: 'room-win' }), h('div', { class: 'room-floor' }));
  for (const it of ROOM.slice().sort((a, b) => a.pos[1] - b.pos[1])) if (G.room.includes(it.id)) {
    const el = h('div', { class: 'room-it' + (onItem && it.opens ? ' act' : ''), style: { left: Math.round(it.pos[0] * 1.11) + 'px', top: Math.round(it.pos[1] * 1.26) + 'px' }, tip: `<div class="tt-name">${it.name}</div><div class="tt-desc">${it.desc}${onItem && it.opens ? '<br>누르면 ' + VENUES[it.opens].name + '로' : ''}</div>` }, ico('room', it.id, 2));
    if (onItem && it.opens) el.onclick = () => onItem(it);
    scene.append(el);
  }
  const fit = OUTFITS[outfitLevel()];
  scene.append(h('div', { class: 'room-hero', tip: `<div class="tt-name">나</div><div class="tt-desc">${HOUSES[G.house].name}에 산다.</div>` }, spr('avatar', 'hero-' + G.hero, fit, 128, 128, () => h('span', { class: 'hero-ph' }, G.hero === 'f' ? '여' : '남'))));
  // 차는 방 안에 두지 않는다(가구와 겹친다) — 내 방 오른쪽 단추에 그림으로 보인다
  // 도우미 고양이: 누르면 지금 상황에 맞는 한마디
  if (withCat) {
    const cat = h('button', { class: 'room-cat', tip: `<div class="tt-name">${BOKI.name}</div><div class="tt-desc">누르면 한마디 한다.</div>` }, mascot('sit', 64));
    let t = 0;
    cat.onclick = (e) => {
      e.stopPropagation(); if (BUSY) return; SFX.click(); cnt('cat'); if (tally('cat') % 10 === 0) { saveMeta(); save(); }
      const [pose, html] = bokiLine();
      scene.querySelectorAll('.room-say').forEach((x) => x.remove());
      cat.innerHTML = ''; cat.append(mascot(pose, 64));
      scene.append(h('div', { class: 'room-say' }, h('b', null, BOKI.name), h('span', { html })));
      clearTimeout(t); t = setTimeout(() => { scene.querySelectorAll('.room-say').forEach((x) => x.remove()); cat.innerHTML = ''; cat.append(mascot('sit', 64)); }, 4200);
    };
    scene.append(cat);
  }
  return scene;
}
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
