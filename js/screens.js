// 럭키 위크 — 타이틀 · 거리 · 암시장 · 밤 · 결산 · 보상 · 끝 화면
'use strict';

// ───────── 타이틀 ─────────
SCREENS.title = (root) => {
  const cont = hasSave();
  const menu = h('div', { class: 'tmenu' },
    cont ? btn('이어서 한다', 'main big', () => { if (loadRun()) resume(); }) : null,
    btn('새로 시작한다', cont ? 'big' : 'main big', () => { const start = () => { shownMoney = null; newRun(); ST.week = 0; go('reward'); }; cont ? confirmBox('새로 시작', '하던 판이 지워진다.', '새로 시작한다', start) : start(); }),
    h('div', { class: 'row center' }, btn('도감 · 기록', '', collection), btn('게임 방법', '', howto), btn('설정', '', settings)));
  const deco = [['venue', 'scratch', 52, 60, 0], ['venue', 'horse', 30, 150, .5], ['play', 't_clover', 84, 236, 1], ['venue', 'lotto', 524, 56, .7], ['venue', 'powerball', 548, 148, .2], ['venue', 'pension', 500, 240, 1.2]];
  const art = h('img', { class: 'tart', src: 'assets/art/title/title.png', width: 640, height: 360, draggable: 'false', alt: '' });
  art.onerror = () => art.remove(); art.onload = () => { if (art.parentNode) { art.parentNode.classList.add('art'); root.classList.add('has-art'); } };
  root.append(h('div', { class: 'tbg' }, art, deco.map(([b, id, x, y, d]) => { const i = ico(b, id, 2, 'tcoin'); i.style.left = x + 'px'; i.style.top = y + 'px'; i.style.animationDelay = d + 's'; return i; })), h('div', { class: 'tlogo' }, h('div', { class: 'tlogo-sub' }, '만 원으로 시작하는'), h('div', { class: 'tlogo-main' }, '럭키 위크'), h('div', { class: 'tlogo-tag' }, '7일 안에 못 벌면 끝. 확률은 조작하면 된다.')), menu,
    h('div', { class: 'tfoot' }, META.bestWeek ? `최고 기록 ${META.bestWeek}주 · 완납 ${META.wins}번` : '이 게임의 복권 · 경마는 모두 지어낸 것이며 실제 돈과 무관합니다'));
};
function resume() {
  shownMoney = null; ST.week = 0; HOLD = 0; BUSY = false;
  if (G.phase === 'start' || G.phase === 'reward') go('reward');
  else if (G.phase === 'won') go('won');
  else if (G.phase === 'over') go('over');
  else go('hub');
}

// ───────── 거리 ─────────
function venueCard(o) {
  const c = h('button', { class: 'vcard' + (o.off ? ' off' : '') + (o.main ? ' main' : '') },
    o.badge ? h('i', { class: 'nbadge' }, 'N') : null, o.dot ? h('i', { class: 'dot' }) : null,
    spr('sprites', 'venue', o.icon, 64, 64, () => ico(o.icoB || 'venue', o.icon, 2)), h('div', { class: 'vc-name' }, o.name), h('div', { class: 'vc-sub', html: o.sub || '' }), o.off ? h('div', { class: 'vc-why' }, o.off) : o.cost ? h('div', { class: 'vc-cost' }, o.cost) : null);
  c.onclick = () => { if (BUSY) return; if (o.off) { SFX.deny(); return; } SFX.click(); o.go(); };
  return c;
}
SCREENS.hub = (root) => {
  syncST();
  const tiers = scratchTiers(), ev = eventDef(), t = target(), posN = Object.keys(G.market.pos).length;
  const tonight = G.day === 3 ? '오늘 밤 연금복권 추첨' : G.day === 5 ? '오늘 밤 로또 추첨' : G.day === 6 ? `오늘 밤 ${wonS(t)}원 상환` : '내일로 넘어간다';
  const left = h('div', { class: 'col hub-left' },
    h('div', { class: 'panel news' + (ev ? (ev.good ? ' good' : ' bad') : '') }, h('div', { class: 'lbl' }, '오늘의 소식'), h('div', { class: 'news-name' }, ev ? ev.name : '조용한 날'), h('div', { class: 'news-desc' }, ev ? ev.desc : '별일 없다.')),
    h('div', { class: 'panel' }, h('div', { class: 'lbl' }, `${G.week}주차 · ${DAYS[G.day]}요일`),
      h('div', { class: 'kv' }, h('span', null, '목표'), h('b', null, won(t))),
      G.loan.owed ? h('div', { class: 'kv' }, h('span', null, '그중 사채'), h('b', { class: 'minus' }, won(G.loan.owed))) : null,
      h('div', { class: 'kv' }, h('span', null, G.money >= t ? '남는 돈' : '모자란 돈'), h('b', { class: G.money >= t ? 'plus' : 'minus' }, won(Math.abs(G.money - t)))),
      h('div', { class: 'kv' }, h('span', null, '상환까지'), h('b', null, G.day === 6 ? '오늘 밤' : (6 - G.day) + '일')),
      h('div', { class: 'kv' }, h('span', null, '1회 한도'), h('b', null, won(limit()))),
      h('div', { class: 'kv', tip: '<div class="tt-name">행운</div><div class="tt-desc">모든 당첨 확률에 곱해진다.<br>가구 · 유물 · 치트 · 오늘의 소식을 합친 값.</div>' }, h('span', null, '행운'), h('b', { class: luckPct() > 0 ? 'plus' : '' }, '+' + luckPct() + '%'))),
    h('div', { class: 'panel sched' }, h('div', { class: 'lbl' }, '이번 주 일정'),
      [[3, '목 밤', '연금복권 추첨'], [5, '토 밤', '로또 추첨'], [6, '금 · 토 · 일', '경마장'], [6, '일 밤', '목표 상환']].map(([d, a, b], i) => h('div', { class: 'kv' + (G.day > d ? ' gone' : (i === 2 ? G.day >= 4 : G.day === d) ? ' today' : '') }, h('span', null, a), h('b', null, b)))));
  const grid = h('div', { class: 'vgrid' },
    venueCard({ icon: 'scratch', name: '긁는 복권', sub: `${tiers.length}종 · ${wonS(tiers[0].price)}원부터`, cost: '체력 1', go: () => go('scratch') }),
    venueCard({ icon: 'powerball', name: '파워볼', sub: '바로 추첨', cost: '체력 1', go: () => go('pb') }),
    venueCard({ icon: 'lotto', name: '로또', sub: `토 밤 추첨 · ${G.lotto.lines.length}/${lottoMaxLines()}줄`, cost: '체력 1', off: lottoOpen() ? '' : '일요일은 쉰다', go: () => go('lotto') }),
    venueCard({ icon: 'pension', name: '연금복권', sub: `목 밤 추첨 · ${G.pension.tickets.length}/${PENSION_TICKETS}장`, cost: '체력 1', off: pensionOpen() ? '' : '다음 주에 판다', go: () => go('pension') }),
    venueCard({ icon: 'horse', name: '경마장', sub: '금 · 토 · 일', cost: '체력 1', off: raceOpen() ? '' : '금요일에 연다', go: () => go('race') }),
    venueCard({ icoB: 'market', icon: 'exchange', name: '거래소', sub: posN ? `포지션 ${posN}개` : '선물 · FX · 코인', cost: '체력 1', dot: posN > 0, go: () => go('market') }),
    venueCard({ icon: 'job', name: '편의점 알바', sub: `<b class="plus">+${won(workWage())}</b>`, cost: '체력 ' + workCost(), off: G.works >= workMax() ? '오늘은 했다' : G.stamina < workCost() ? '체력 부족' : '', go: () => { const w = work(); if (w) { SFX.coin(); floatText('+' + won(w), 'plus'); rerender(); } } }),
    venueCard({ icon: 'market', name: '암시장', sub: '유물 · 치트', cost: '체력 안 듦', badge: ST.shopDay !== G.week * 10 + G.day, go: () => go('shop') }),
    venueCard({ icoB: 'market', icon: 'room', name: '내 방', sub: `가구 ${G.room.length}/${ROOM.length}`, cost: '체력 안 듦', go: () => go('room') }),
    venueCard({ icoB: 'market', icon: 'loan', name: '사채 사무실', sub: G.loan.owed ? `빚 ${wonS(G.loan.owed)}원` : `${wonS(loanLeft())}원까지`, cost: '체력 안 듦', off: loanLeft() <= 0 ? '이번 주 한도 끝' : '', go: loanBox }));
  root.append(h('div', { class: 'hub' }, left, grid));
  if (stuck()) root.append(h('div', { class: 'hub-alert' }, h('span', null, '돈도 체력도 떨어졌다.'), loanLeft() > 0 ? btn('사채를 쓴다', '', loanBox) : null, G.day < 6 ? btn('주말까지 넘긴다', 'main', () => runNight(true)) : btn('결산하러 간다', 'main', () => runNight())));
  CTX = () => { const b = btn('하루 마치기', G.stamina <= 0 || stuck() ? 'main' : '', endDayAsk); b._tip = `<div class="tt-name">하루 마치기</div><div class="tt-desc">${tonight}</div>`; return b; };
  if (G.phase === 'weekintro') weekIntro(); else if (G.phase === 'morning') morning();
};
function endDayAsk() {
  if (G.stamina <= 0 && !stuck()) { runNight(); return; }
  const w = modal(h('div', null, h('p', { class: 'p', html: G.stamina > 0 ? `체력이 <b>${G.stamina}</b> 남았다. 남은 체력은 내일로 넘어가지 않는다.` : '오늘은 더 할 수 있는 일이 없다.' }),
    G.day < 6 ? h('p', { class: 'hint', html: '주말까지 넘기면 알바만 하면서 일요일 밤 결산까지 건너뛴다.' }) : null,
    h('div', { class: 'row end' }, btn('그만둔다', '', () => closeModal(w)), G.day < 6 ? btn('주말까지 넘긴다', '', () => { closeModal(w); runNight(true); }) : null, btn('잔다', 'main', () => { closeModal(w); runNight(); }))), { title: '하루 마치기' });
}
function weekIntro() {
  const tiers = scratchTiers(), newT = G.week <= 5 ? tiers[tiers.length - 1] : null;
  const w = modal(h('div', { class: 'intro' },
    h('div', { class: 'intro-big' }, won(target())), h('div', { class: 'p center' }, '일요일 밤까지 이 돈을 만들어야 한다.'),
    h('div', { class: 'kv' }, h('span', null, '가진 돈'), h('b', null, won(G.money))),
    h('div', { class: 'kv' }, h('span', null, '1회 구매 한도'), h('b', null, won(limit()))),
    h('div', { class: 'kv' }, h('span', null, '알바 일당'), h('b', null, won(workWage()))),
    G.week > 1 && newT ? h('div', { class: 'kv' }, h('span', null, '새 긁는 복권'), h('b', null, `${newT.name} (${won(newT.base)})`)) : null,
    G.week === FINAL_WEEK && !G.endless ? h('div', { class: 'hint hot center' }, '마지막 주. 이번만 넘기면 빚이 끝난다.') : null,
    h('div', { class: 'row center' }, btn('시작한다', 'main', () => { G.phase = 'morning'; save(); closeModal(w); morning(); }))), { title: `${G.week}주차 목표`, lock: true });
  SFX.morning();
}
function morning() {
  const ev = eventDef();
  if (!ev && !G.morningPension && !G.morningDividend && !(G.week === 1 && G.day === 0)) { G.phase = 'hub'; save(); if (G.day) toast(`${DAYS[G.day]}요일 아침`); return; }
  const w = modal(h('div', { class: 'intro' },
    ev ? h('div', { class: 'panel news ' + (ev.good ? 'good' : 'bad') }, h('div', { class: 'lbl' }, '오늘의 소식'), h('div', { class: 'news-name' }, ev.name), h('div', { class: 'news-desc' }, ev.desc)) : null,
    G.morningPension ? h('div', { class: 'kv' }, h('span', null, '연금 입금'), h('b', { class: 'plus' }, '+' + won(G.morningPension))) : null,
    G.morningDividend ? h('div', { class: 'kv' }, h('span', null, '배당 입금'), h('b', { class: 'plus' }, '+' + won(G.morningDividend))) : null,
    (G.week === 1 && G.day === 0) ? h('div', { class: 'p', html: '복권 한 번에 <b>체력 1</b>. 체력을 다 쓰면 <b>하루 마치기</b>.<br><b>편의점 알바</b>는 잃을 일이 없는 돈이다. 첫 주는 알바만 해도 넘긴다.<br>그다음부터는 진짜 확률로 못 이긴다. <b>암시장</b>에서 확률을 사자.' }) : null,
    h('div', { class: 'row center' }, btn('나간다', 'main', () => { G.phase = 'hub'; G.morningPension = G.morningDividend = 0; save(); closeModal(w); }))), { title: `${G.week}주차 · ${DAYS[G.day]}요일 아침`, lock: true });
  if (G.morningPension || G.morningDividend) SFX.coin();
}

// ───────── 암시장 ─────────
function shopCard(kind, id, i) {
  if (!id) return h('div', { class: 'scard sold' }, h('div', { class: 'sold-t' }, '팔림'));
  const d = kind === 'r' ? relicDef(id) : cheatDef(id), price = kind === 'r' ? relicPrice(id) : cheatPrice(id);
  const full = kind === 'r' ? G.relics.length >= relicSlots() : G.cheats.length >= cheatSlots();
  const off = full ? `${wonS(price)}원 · 칸 가득` : G.money < price ? `${wonS(price)}원 · 돈 부족` : '';
  return h('div', { class: 'scard ' + (kind === 'r' ? 'rar-b-' + d.rar : 'cheat') },
    h('div', { class: 'scard-kind', html: kind === 'r' ? `<span class="rar rar-${d.rar}">${RARITY[d.rar].ko}</span> ${TAGS[d.tag]}` : '치트 · 한 번' }),
    kind === 'r' ? relicIco(id, 2) : cheatIco(id, 2), h('div', { class: 'scard-name' }, d.name), h('div', { class: 'scard-desc', html: d.desc }),
    btn(won(price), 'main', () => { if (kind === 'r' ? buyRelic(i) : buyCheat(i)) { SFX.buy(); floatText('−' + won(price), 'minus'); rerender(); } }, off));
}
SCREENS.shop = (root) => {
  ST.shopDay = G.week * 10 + G.day;
  const rp = rerollPrice();
  root.append(venueHead('암시장', '유물은 <b>계속</b> 간다 · 치트는 <b>한 번</b> 쓴다 · 물건은 매일 바뀐다'),
    h('div', { class: 'vbody shop' }, h('div', { class: 'shop-row six' }, G.shop.relics.map((id, i) => shopCard('r', id, i)), h('div', { class: 'shop-sep' }), G.shop.cheats.map((id, i) => shopCard('c', id, i))),
      h('div', { class: 'row end' }, h('span', { class: 'hint' }, `유물 ${G.relics.length}/${relicSlots()} · 치트 ${G.cheats.length}/${cheatSlots()} · 아랫줄 유물을 누르면 팔 수 있다`), btn(rp ? `물건 바꾸기 · ${won(rp)}` : '물건 바꾸기 · 공짜', '', () => { if (shopReroll()) { SFX.buy(); rerender(); } }, G.money < rp ? '돈 부족' : ''))));
};

// ───────── 밤 ─────────
function nextClick(box, label, kind) { return new Promise((res) => { const b = btn(label, kind || 'main', () => { b.remove(); res(); }); b.classList.add('always'); box.append(b); }); }
// skip = 주말까지 넘기기(알바만 하면서 결산까지)
async function runNight(skip) {
  closeAllModals();
  const before = G.money, dayWas = G.day, weekWas = G.week;
  const rep = endDay();
  BUSY = true; SCREEN = 'night'; CTX = null; hideTip();
  $('#stage').dataset.screen = 'night';
  const s = $('#screen'); s.innerHTML = ''; s.className = 'scr-night'; hud();
  let cash = before;
  const cashEl = h('b', null, won(cash));
  const stage = h('div', { class: 'night-stage' }), foot = h('div', { class: 'night-foot' });
  s.append(h('div', { class: 'night' }, h('div', { class: 'night-head' }, h('span', null, `${weekWas}주차 · ${DAYS[dayWas]}요일 밤` + (skip ? ' · 넘기는 중' : '')), h('span', { class: 'night-cash' }, ico('ui', 'won', 0.5), cashEl)), stage, foot));
  const addCash = (n) => { cash += n; cashEl.textContent = won(cash); cashEl.className = n >= 0 ? 'pulse' : 'pulse neg'; setTimeout(() => (cashEl.className = ''), 500); };
  SFX.night();
  if (!rep.steps.length) { stage.append(h('div', { class: 'night-quiet' }, ico('ui', 'moon', 2), h('div', null, '별일 없는 밤이다.'))); await wait(skip ? 350 : 500); }
  for (const st of rep.steps) {
    stage.innerHTML = '';
    const quick = skip && (st.kind === 'interest' || st.kind === 'market');
    if (st.kind === 'interest') { stage.append(h('div', { class: 'night-quiet' }, relicIco('piggy', 2), h('div', null, '돼지 저금통 이자'), h('div', { class: 'plus big' }, '+' + won(st.amount)))); SFX.coin(); addCash(st.amount); }
    if (st.kind === 'market') await showMarket(stage, st.rows);
    if (st.kind === 'pension') await showPension(stage, st.draw, addCash);
    if (st.kind === 'lotto') await showLotto(stage, st.draw, addCash);
    if (st.kind === 'settle') await showSettle(stage, st, addCash);
    if (quick) await wait(900); else await nextClick(foot, st.kind === 'settle' ? (st.ok || st.bailout ? '다음 주로' : '결과 보기') : '다음');
  }
  if (!rep.steps.length && !skip) await nextClick(foot, '아침으로');
  BUSY = false; shownMoney = null;
  if (G.phase === 'over') go('over'); else if (G.phase === 'won') go('won'); else if (G.phase === 'reward') go('reward');
  else if (skip) { G.phase = 'hub'; G.morningPension = G.morningDividend = 0; while (canWork()) work(); save(); runNight(G.day < 6); }
  else go('hub');
}
async function showMarket(stage, rows) {
  const box = h('div', { class: 'draw wide' }, h('div', { class: 'draw-title' }, '거래소 마감'));
  stage.append(box);
  for (const r of rows) {
    const a = assetDef(r.id), p = r.pos;
    box.append(h('div', { class: 'line mline pop' }, ico('market', r.id, 0.5), h('b', { class: 'mname' }, a.name), h('span', { class: r.raw >= 0 ? 'up' : 'dn' }, pctS(r.raw)),
      p ? h('span', { class: 'line-out ' + (p.r >= 0 ? 'plus' : 'minus') }, `${p.dir > 0 ? '롱' : '숏'} ${wonS(p.before)} → ${p.dead ? '청산' : wonS(p.after)} (${pctS(p.r)})`) : h('span', { class: 'line-out dim-t' }, '–')));
    if (p) (p.r >= 0 ? SFX.reveal() : SFX.tick());
    await wait(p ? 260 : 80);
  }
  const d = rows.reduce((a, r) => a + (r.pos ? r.pos.after - r.pos.before : 0), 0);
  box.append(h('div', { class: 'draw-total ' + (d >= 0 ? 'plus' : 'minus') }, `포지션 평가 ${d >= 0 ? '+' : '−'}${won(Math.abs(d))}`));
  d >= 0 ? SFX.win() : SFX.lose();
}
async function showPension(stage, d, addCash) {
  const reels = d.digits.map(() => h('div', { class: 'reel' }, '?'));
  const rows = d.results.map((r) => ({ r, digs: r.t.d.map((x) => h('i', null, x)), out: h('span', { class: 'line-out' }) }));
  stage.append(h('div', { class: 'draw' }, h('div', { class: 'draw-title' }, '연금복권 추첨'), h('div', { class: 'reels' }, reels),
    h('div', { class: 'lines' }, rows.map((x) => h('div', { class: 'line' }, h('span', { class: 'pdigits' }, x.digs), x.out)))));
  await wait(500);
  for (let j = 3; j >= 0; j--) {
    const t0 = performance.now(), dur = META.opt.fast ? 250 : 650; reels[j].classList.add('spin');
    while (performance.now() - t0 < dur) { reels[j].textContent = ri(10); SFX.tick(); await new Promise((r) => setTimeout(r, 60)); }
    reels[j].textContent = d.digits[j]; reels[j].classList.remove('spin'); reels[j].classList.add('set'); SFX.ball();
    rows.forEach((x) => { const alive = x.r.t.d.slice(j + 1).every((v, k) => v === d.digits[j + 1 + k]); x.digs[j].classList.add(alive && x.r.t.d[j] === d.digits[j] ? 'hit' : 'dimmed'); });
    await wait(350);
  }
  rows.forEach((x) => { x.out.textContent = x.r.daily ? `${x.r.match}자리 · 매일 +${won(x.r.daily)}` : x.r.prize ? `${x.r.match}자리 · ${won(x.r.prize)}` : '꽝'; x.out.classList.add(x.r.daily || x.r.prize ? 'plus' : 'dim-t'); });
  if (d.payout || d.daily) { stage.firstChild.append(h('div', { class: 'draw-total plus' }, [d.payout ? '+' + won(d.payout) : '', d.daily ? `연금 매일 +${won(d.daily)}` : ''].filter(Boolean).join(' · '), d.notes.map((n) => h('span', { class: 'note' }, n)))); d.daily >= 1 ? (SFX.bigwin(), confetti(50)) : SFX.win(); if (d.payout) addCash(d.payout); }
  else { stage.firstChild.append(h('div', { class: 'draw-total dim-t' }, '이번 주는 꽝')); SFX.lose(); }
}
async function showLotto(stage, d, addCash) {
  const tray = h('div', { class: 'tray' });
  const rows = d.results.map((r, i) => ({ r, balls: r.line.nums.map((n) => h('i', { class: 'lb c' + Math.floor((n - 1) / 10) }, n)), out: h('span', { class: 'line-out' }), name: LINE_NAMES[i] }));
  stage.append(h('div', { class: 'draw' }, h('div', { class: 'draw-title' }, '로또 추첨'), tray, h('div', { class: 'lines scroll' }, rows.map((x) => h('div', { class: 'line' }, h('b', null, x.name), h('span', { class: 'lballs' }, x.balls), x.out)))));
  await wait(500);
  for (const b of d.balls) {
    tray.append(h('i', { class: 'lb big pop c' + Math.floor((b - 1) / 10) }, b)); SFX.ball();
    rows.forEach((x) => { const k = x.r.line.nums.indexOf(b); if (k >= 0) { x.balls[k].classList.add('hit'); SFX.reveal(); } });
    await wait(650);
  }
  rows.forEach((x) => { x.balls.forEach((el) => { if (!el.classList.contains('hit')) el.classList.add('dimmed'); }); x.out.textContent = x.r.prize ? `${x.r.match}개 · ${won(x.r.prize)}` : `${x.r.match}개`; x.out.classList.add(x.r.prize ? 'plus' : 'dim-t'); });
  if (d.payout) { stage.firstChild.append(h('div', { class: 'draw-total plus' }, '+' + won(d.payout), d.notes.map((n) => h('span', { class: 'note' }, n)))); const cost = d.results.reduce((a, r) => a + r.line.cost, 0); d.payout >= cost * 10 ? (SFX.bigwin(), confetti(70)) : SFX.win(); addCash(d.payout); }
  else { stage.firstChild.append(h('div', { class: 'draw-total dim-t' }, '이번 주는 꽝')); SFX.lose(); }
}
async function showSettle(stage, st, addCash) {
  const stamp = h('div', { class: 'stamp' });
  stage.append(h('div', { class: 'settle' }, ico('ui', 'debt', 2), h('div', { class: 'draw-title' }, '사채업자가 문을 두드린다'),
    h('div', { class: 'kv' }, h('span', null, st.loan ? '이번 주 목표 + 사채' : '이번 주 목표'), h('b', null, won(st.target))),
    st.sold ? h('div', { class: 'kv' }, h('span', null, '거래소 포지션 정리'), h('b', { class: 'plus' }, '+' + won(st.sold))) : null,
    h('div', { class: 'kv' }, h('span', null, '가진 돈'), h('b', { class: st.ok ? 'plus' : 'minus' }, won(st.money))), stamp));
  await wait(900);
  stamp.textContent = st.ok ? '상환 완료' : st.bailout ? '한 주 연장' : '파산'; stamp.classList.add('on', st.ok ? 'ok' : st.bailout ? 'warn' : 'bad'); SFX.stamp();
  if (st.ok) { addCash(-st.target); await wait(300); SFX.win(); if (st.saver) { stage.firstChild.append(h('div', { class: 'hint hot center' }, `저축왕: 남은 돈의 10% +${won(st.saver)}`)); addCash(st.saver); } }
  else if (st.bailout) { addCash(-st.money); stage.firstChild.append(h('div', { class: 'hint hot center' }, '사채 연장서를 썼다. 가진 돈은 전부 가져갔다.')); }
  else SFX.lose();
}

// ───────── 보상 ─────────
SCREENS.reward = (root) => {
  const r = G.reward; if (!r) { go('hub'); return; }
  const start = r.kind === 'start';
  const pickRelic = (i) => {
    if (G.relics.length < relicSlots()) { takeReward(i); SFX.buy(); go('hub'); return; }
    const w = modal(h('div', null, h('p', { class: 'p' }, '유물 칸이 가득 찼다. 버릴 유물을 고른다.'), h('div', { class: 'row center wrap' }, G.relics.map((id) => { const b = h('button', { class: 'slot rar-b-' + relicDef(id).rar, tip: relicTip(id) }, relicIco(id)); b.onclick = () => { closeModal(w); takeReward(i, id); SFX.buy(); go('hub'); }; return b; })), h('div', { class: 'row end' }, btn('그만둔다', '', () => closeModal(w)))), { title: '유물 바꾸기' });
  };
  root.append(h('div', { class: 'reward' }, h('div', { class: 'rw-title' }, start ? '밑천 하나를 고른다' : `${G.week - 1}주차를 넘겼다`), h('div', { class: 'rw-sub' }, start ? '공짜로 유물 하나를 들고 시작한다.' : '사채업자가 기분이 좋다. 하나를 가져간다.'),
    h('div', { class: 'shop-row' }, r.options.map((id, i) => { const d = relicDef(id); return h('div', { class: 'scard rar-b-' + d.rar }, h('div', { class: 'scard-kind', html: `<span class="rar rar-${d.rar}">${RARITY[d.rar].ko}</span> ${TAGS[d.tag]}` }), relicIco(id, 2), h('div', { class: 'scard-name' }, d.name), h('div', { class: 'scard-desc', html: d.desc }), btn('가져간다', 'main', () => pickRelic(i))); }),
      r.cash ? h('div', { class: 'scard cash' }, h('div', { class: 'scard-kind' }, '현금'), ico('ui', 'won', 2), h('div', { class: 'scard-name' }, '+' + won(r.cash)), h('div', { class: 'scard-desc' }, '유물 대신 돈으로 받는다.'), btn('돈으로 받는다', '', () => { takeReward(-1); SFX.coin(); go('hub'); })) : null)));
  r.options.forEach((id) => { if (!META.seenRelics[id]) META.seenRelics[id] = 1; }); saveMeta();
};

// ───────── 끝 ─────────
function statRows() {
  const s = G.stats;
  return [['넘긴 주', (G.phase === 'over' ? G.week - 1 : G.week - 1) + '주'], ['복권 · 경주', s.plays + '번'], ['당첨', s.wins + '번'], ['당첨금 합계', won(s.won)], ['가장 큰 한 방', won(s.best)]].map(([a, b]) => h('div', { class: 'kv' }, h('span', null, a), h('b', null, b)));
}
SCREENS.over = (root) => {
  root.append(h('div', { class: 'endscr bad' }, ico('ui', 'broke', 2), h('div', { class: 'end-title' }, '파산'), h('div', { class: 'rw-sub' }, `${G.week}주차 목표 ${won(target())}을 채우지 못했다.`),
    h('div', { class: 'panel stats' }, statRows()), h('div', { class: 'row center' }, G.relics.map((id) => h('div', { class: 'slot rar-b-' + relicDef(id).rar, tip: relicTip(id) }, relicIco(id)))),
    h('div', { class: 'row center' }, btn('타이틀로', '', () => { clearRun(); G = null; go('title'); }), btn('다시 한다', 'main', () => { shownMoney = null; newRun(); ST.week = 0; go('reward'); }))));
  SFX.lose();
};
SCREENS.won = (root) => {
  root.append(h('div', { class: 'endscr good' }, ico('ui', 'trophy', 2), h('div', { class: 'end-title' }, '완납!'), h('div', { class: 'rw-sub' }, `${FINAL_WEEK}주 만에 빚을 다 갚았다. 남은 돈 ${won(G.money)}.`),
    h('div', { class: 'panel stats' }, statRows()),
    h('div', { class: 'row center' }, btn('여기서 끝낸다', '', () => { G.phase = 'done'; save(); clearRun(); G = null; go('title'); }), btn('무한 모드로 계속한다', 'main', () => { G.endless = true; G.phase = 'reward'; save(); go('reward'); }))));
  SFX.bigwin(); confetti(90);
};

// ───────── 창: 도감 · 방법 · 설정 · 메뉴 ─────────
function collection() {
  const rs = Object.values(META.seenRelics).length, cs = Object.values(META.seenCheats).length;
  const cell = (seen, icon, tip) => h('div', { class: 'slot mini' + (seen ? '' : ' unseen'), tip: seen ? tip : '<div class="tt-name">???</div><div class="tt-desc">아직 본 적 없다.</div>' }, seen ? icon() : h('span', { class: 'q' }, '?'));
  const w = modal(h('div', { class: 'coll' },
    h('div', { class: 'lbl' }, `유물 ${rs}/${RELICS.length}`), h('div', { class: 'coll-grid' }, RELICS.map((r) => cell(META.seenRelics[r.id], () => relicIco(r.id, 0.75), relicTip(r.id)))),
    h('div', { class: 'lbl' }, `치트 ${cs}/${CHEATS.length}`), h('div', { class: 'coll-grid' }, CHEATS.map((c) => cell(META.seenCheats[c.id], () => cheatIco(c.id, 0.75), cheatTip(c.id)))),
    h('div', { class: 'lbl' }, '기록'), h('div', { class: 'kv4' }, [['시작한 판', META.runs + '번'], ['완납', META.wins + '번'], ['가장 멀리', META.bestWeek + '주'], ['가장 큰 한 방', won(META.biggestWin)]].map(([a, b]) => h('div', { class: 'kv' }, h('span', null, a), h('b', null, b)))),
    h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)))), { title: '도감 · 기록', wide: true });
}
function howto() {
  const w = modal(h('div', null, HOWTO.map(([a, b]) => h('div', { class: 'how' }, h('b', null, a), h('span', { html: b }))), h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)))), { title: '게임 방법', wide: true });
}
function settings() {
  const body = h('div', { class: 'sett' });
  const draw = () => {
    body.innerHTML = '';
    const v = Math.round(META.opt.vol * 5);
    body.append(
      h('div', { class: 'kv' }, h('span', null, '소리 크기'), h('div', { class: 'row' }, btn('−', 'sq', () => { META.opt.vol = Math.max(0, (v - 1) / 5); saveMeta(); SFX.setVol(); draw(); }), h('span', { class: 'volbar' }, [0, 1, 2, 3, 4].map((i) => h('i', { class: i < v ? 'on' : '' }))), btn('+', 'sq', () => { META.opt.vol = Math.min(1, (v + 1) / 5); saveMeta(); SFX.setVol(); SFX.coin(); draw(); }))),
      h('div', { class: 'kv' }, h('span', null, '연출 빠르게'), btn(META.opt.fast ? '켜짐' : '꺼짐', META.opt.fast ? 'main' : '', () => { META.opt.fast = !META.opt.fast; saveMeta(); draw(); })),
      h('div', { class: 'kv' }, h('span', null, '도감 · 기록'), btn('전부 지운다', 'danger', () => confirmBox('기록 지우기', '도감과 기록, 하던 판이 모두 지워진다.', '전부 지운다', () => { store.removeItem(META_KEY); clearRun(); location.reload(); }))),
      h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w))));
  };
  const w = modal(body, { title: '설정' }); draw();
}
function pauseMenu() {
  if (!G || SCREEN === 'title') return;
  const w = modal(h('div', { class: 'tmenu in' }, btn('계속한다', 'main', () => closeModal(w)), btn('게임 방법', '', howto), btn('도감 · 기록', '', collection), btn('설정', '', settings), btn('타이틀로 나간다', '', () => { closeAllModals(); save(); go('title'); })), { title: '잠깐 멈춤' });
}
