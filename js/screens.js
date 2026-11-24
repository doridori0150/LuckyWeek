// 럭키 위크 — 타이틀 · 거리 · 암시장 · 밤 · 결산 · 보상 · 끝 화면
'use strict';

// ───────── 타이틀 ─────────
SCREENS.title = (root) => {
  const cont = hasSave();
  const menu = h('div', { class: 'tmenu' },
    cont ? btn('이어서 한다', 'main big', () => { if (loadRun()) resume(); }) : null,
    btn('새로 시작한다', cont ? 'big' : 'main big', () => { const start = () => { shownMoney = null; newRun(); ST.week = 0; go('pick'); }; cont ? confirmBox('새로 시작', '하던 판이 지워진다.', '새로 시작한다', start) : start(); }),
    h('div', { class: 'row center' }, btn('도감 · 기록', '', collection), btn('게임 방법', '', howto), btn('설정', '', settings)));
  const deco = [['venue', 'scratch', 52, 60, 0], ['venue', 'horse', 30, 150, .5], ['play', 't_clover', 84, 236, 1], ['venue', 'lotto', 524, 56, .7], ['venue', 'powerball', 548, 148, .2], ['venue', 'pension', 500, 240, 1.2]];
  const art = h('img', { class: 'tart', src: 'assets/art/title/title.png', width: 640, height: 360, draggable: 'false', alt: '' });
  art.onerror = () => art.remove(); art.onload = () => { if (art.parentNode) { art.parentNode.classList.add('art'); root.classList.add('has-art'); } };
  root.append(h('div', { class: 'tbg' }, art, deco.map(([b, id, x, y, d]) => { const i = ico(b, id, 2, 'tcoin'); i.style.left = x + 'px'; i.style.top = y + 'px'; i.style.animationDelay = d + 's'; return i; })), h('div', { class: 'tlogo' }, h('div', { class: 'tlogo-sub' }, '만 원으로 시작하는'), h('div', { class: 'tlogo-main' }, '럭키 위크'), h('div', { class: 'tlogo-tag' }, '7일 안에 못 벌면 끝. 확률은 조작하면 된다.')), menu,
    h('div', { class: 'tfoot' }, META.bestWeek ? `최고 기록 ${META.bestWeek}주 · 완납 ${META.wins}번` : '이 게임의 복권 · 경마는 모두 지어낸 것이며 실제 돈과 무관합니다'));
};
function resume() {
  shownMoney = null; ST.week = 0; HOLD = 0; BUSY = false;
  if (G.phase === 'pick') go('pick');
  else if (G.phase === 'intro') go('intro');
  else if (G.phase === 'start' || G.phase === 'reward') go('reward');
  else if (G.phase === 'won') go('won');
  else if (G.phase === 'over') go('over');
  else go('hub');
}

// ───────── 주인공 고르기 ─────────
SCREENS.pick = (root) => {
  const card = (g, name, line) => { const c = h('button', { class: 'pickcard' }, spr('avatar', 'hero-' + g, 'jersey', 128, 128, () => h('span', { class: 'hero-ph' }, name)), h('div', { class: 'vc-name' }, name), h('div', { class: 'vc-sub' }, line)); c.onclick = () => { SFX.buy(); setHero(g); go('intro'); }; return c; };
  root.append(h('div', { class: 'intro-scr' }, h('div', { class: 'rw-title' }, '누구로 시작할까'), h('div', { class: 'rw-sub' }, '능력은 같다. 모습만 다르다.'),
    h('div', { class: 'row center', style: { gap: '16px' } }, card('m', '백수 남자', '28세 · 츄리닝 3년 차'), card('f', '백수 여자', '27세 · 수면바지 3년 차'))));
};

// ───────── 도입부 ─────────
SCREENS.intro = (root) => {
  let i = 0;
  const box = h('div', { class: 'intro-scr' }); root.append(box);
  const done = () => { shownMoney = null; go('reward'); };
  function draw() {
    box.innerHTML = '';
    const p = INTRO[i], last = i === INTRO.length - 1;
    box.append(h('div', { class: 'intro-art' + (p.broken ? ' broken' : '') }, ico(p.art[0], p.art[1], 3)), h('div', { class: 'intro-text', html: p.text }),
      h('div', { class: 'row center' }, btn('건너뛴다', '', () => { introSkip(); done(); }), last ? btn('한 장 산다 · 1,000원', 'main', ticket) : btn('다음', 'main', () => { i++; SFX.reveal(); draw(); })),
      h('div', { class: 'intro-dots' }, INTRO.map((_, k) => h('i', { class: k === i ? 'on' : '' }))));
  }
  function ticket() {
    const res = introTicket(); SFX.buy(); HOLD = 0;
    box.innerHTML = '';
    const mount = h('div', { class: 'col s-mid intro-ticket' });
    box.append(h('div', { class: 'intro-text' }, '은박을 긁어 보자. 같은 금액 3개면 당첨이다.'), mount);
    scratchBoard(mount, res.tier, res, (foot) => {
      confetti(60);
      box.firstChild.innerHTML = '<b>2만 원!</b> … 이거다.<br>이걸로 빚도 갚고, 컴퓨터도 고친다.';
      foot.append(btn('시작한다', 'main', done));
    });
  }
  draw();
};

// ───────── 거리 ─────────
function venueCard(o) {
  const lock = o.id ? venueLock(o.id) : '';
  const c = h('button', { class: 'vcard' + (lock ? ' locked' : o.off ? ' off' : '') + (o.main ? ' main' : ''), 'data-venue': o.id || '' },
    !lock && o.badge ? h('i', { class: 'nbadge' }, 'N') : null, !lock && o.dot ? h('i', { class: 'dot' }) : null,
    spr('sprites', o.spr || 'venue', o.icon, 64, 64, () => (o.draw ? o.draw() : ico(o.icoB || 'venue', o.icon, 2))), lock ? h('span', { class: 'vc-lock' }, ico('ui', 'lock', 1)) : null,
    h('div', { class: 'vc-name' }, o.name), lock ? h('div', { class: 'vc-sub' }, lock) : h('div', { class: 'vc-sub', html: o.sub || '' }), lock ? null : o.off ? h('div', { class: 'vc-why' }, o.off) : o.cost ? h('div', { class: 'vc-cost' }, o.cost) : null);
  c.onclick = () => { if (BUSY) return; if (lock) { SFX.deny(); toast(`${o.name}: ${lock}`); return; } if (o.off) { SFX.deny(); return; } SFX.click(); o.go(); };
  return c;
}
// 길잡이: 지금 단계의 조건이 채워졌으면 다음으로 넘긴다
function tutAdvance() {
  const t = G.tut; if (!t || !t.on) return;
  const done = [() => G.stats.plays >= 1, () => t.shop, () => G.works > 0 || !canWork(), () => G.lotto.lines.length > 0 || G.stamina < 1 || G.money < 100, () => false];
  while (t.step < done.length - 1 && done[t.step]()) t.step++;
}
function tutOff() { if (G && G.tut) G.tut.on = false; META.tutorialDone = true; saveMeta(); save(); coach(null); }
// 왼쪽 정보 기둥(방 · 거리 공통)
function infoColumn(withSched) {
  const ev = eventDef(), t = target();
  const tonight = G.day === 3 ? '오늘 밤 연금복권 추첨' : G.day === 5 ? '오늘 밤 로또 추첨' : G.day === 6 ? `오늘 밤 ${wonS(t)}원 상환` : '';
  const taxNote = taxDays().includes(G.day) ? `오늘 밤 세금 ${Math.round(taxRate() * 100)}%` : '';
  const stats = { stamina: `${G.stamina}/${maxStamina()}`, luck: '+' + luckPct() + '%', guts: '+' + ownStat('guts'), charm: String(charm()) };
  return h('div', { class: 'col hub-left' },
    h('div', { class: 'panel news' + (ev ? (ev.good ? ' good' : ' bad') : '') }, h('div', { class: 'lbl' }, '오늘의 소식'), h('div', { class: 'news-name' }, ev ? ev.name : '조용한 날'), h('div', { class: 'news-desc' }, ev ? ev.desc : '별일 없다.')),
    G.mission ? h('div', { class: 'panel mission' + (G.mission.done ? ' done' : ''), tip: `<div class="tt-name">오늘의 도전</div><div class="tt-desc">하루에 하나. 해내면 <b>${won(G.mission.reward)}</b>을 바로 받는다.</div>` }, withSched ? null : h('div', { class: 'lbl' }, '오늘의 도전 · +' + wonS(G.mission.reward)), h('div', { class: 'kv' }, h('span', null, G.mission.text), h('b', null, G.mission.done ? '달성' : `${G.mission.got}/${G.mission.need}`))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'lbl' }, `${G.week}주차 · ${DAYS[G.day]}요일`),
      h('div', { class: 'kv' }, h('span', null, '목표'), h('b', null, won(t))),
      G.loan.owed ? h('div', { class: 'kv' }, h('span', null, '그중 사채'), h('b', { class: 'minus' }, won(G.loan.owed))) : null,
      h('div', { class: 'kv' }, h('span', null, G.money >= t ? '남는 돈' : '모자란 돈'), h('b', { class: G.money >= t ? 'plus' : 'minus' }, won(Math.abs(G.money - t)))),
      h('div', { class: 'kv' }, h('span', null, '상환까지'), h('b', null, G.day === 6 ? '오늘 밤' : (6 - G.day) + '일')),
      tonight || taxNote ? h('div', { class: 'hint hot' }, [tonight, taxNote].filter(Boolean).join(' · ')) : null),
    withSched
      ? h('div', { class: 'panel sched' }, h('div', { class: 'lbl' }, '이번 주 일정'),
        [[2, '수 밤', taxDays().includes(2) ? `세금 ${Math.round(taxRate() * 100)}%` : null], [3, '목 밤', '연금복권 추첨'], [5, '토 밤', '로또 추첨' + (taxDays().includes(5) ? ' · 세금' : '')], [6, '금 · 토 · 일', '경마장'], [6, '일 밤', G.second ? `패자부활 ${G.second}장` : null], [6, '일 밤', '목표 상환']].filter((x) => x[2] && G.day <= x[0]).map(([d, a, b]) => h('div', { class: 'kv' + (G.day > d ? ' gone' : (a === '금 · 토 · 일' ? G.day >= 4 : G.day === d) ? ' today' : '') }, h('span', null, a), h('b', null, b))))
      : h('div', { class: 'panel statp' }, h('div', { class: 'lbl' }, '내 스탯'), STATS.map(([k, name, desc]) => h('div', { class: 'kv', tip: `<div class="tt-name">${name}</div><div class="tt-desc">${desc}</div>` }, h('span', null, ico('life', k === 'stamina' ? 'bed' : k, 0.5), ' ' + name), h('b', null, stats[k])))));
}
function stuckBar() { return stuck() ? h('div', { class: 'hub-alert' }, h('span', null, '돈도 체력도 떨어졌다.'), loanLeft() > 0 ? btn('사채를 쓴다', '', loanBox) : null, G.day < 6 ? btn('주말까지 넘긴다', 'main', () => runNight(true)) : btn('결산하러 간다', 'main', () => runNight())) : null; }
// 메인 화면 = 내 방
SCREENS.hub = (root) => {
  syncST();
  const scene = roomScene((it) => { if (it.opens === 'market' && !BUSY) { SFX.click(); go('market'); } });
  const hs = HOUSES[G.house], canMarket = !venueLock('market');
  const act = (label, kind, fn, id) => { const b = btn(label, kind + ' wide', fn); if (id) b.dataset.act = id; return b; };
  const right = h('div', { class: 'col hub-right' }, h('div', { class: 'lbl' }, '할 일'),
    act('거리로 나간다', 'main', () => go('street'), 'street'),
    canMarket ? act('컴퓨터 · 거래소', '', () => go('market')) : null,
    !venueLock('bingo') ? act(`빙고판 · ${G.bingo.lines}줄`, '', bingoBox) : null,
    h('div', { class: 'lbl' }, '살림'),
    act(`가구 ${G.room.length}/${ROOM.length}`, '', () => go('life', 'furn')), act(`옷장 ${G.fashion.length}/${FASHION.length}`, '', () => go('life', 'wear')), act(G.car ? [spr('sprites', 'cars', G.car, 32, 32, () => ico('life', 'carkey', 0.5)), ' ' + CARS[carIndex()].name] : '차 없음', 'withico', () => go('life', 'car')), act(`이사 · ${hs.name}`, '', () => go('life', 'move')));
  root.append(h('div', { class: 'hub home' }, infoColumn(false), h('div', { class: 'col hub-mid' }, scene), right));
  const sb = stuckBar(); if (sb) root.append(sb);
  const tonight = G.day === 3 ? '오늘 밤 연금복권 추첨' : G.day === 5 ? '오늘 밤 로또 추첨' : G.day === 6 ? `오늘 밤 ${wonS(target())}원 상환` : '내일로 넘어간다';
  CTX = () => { const b = btn('하루 마치기', G.stamina <= 0 || stuck() ? 'main' : '', endDayAsk); b._tip = `<div class="tt-name">하루 마치기</div><div class="tt-desc">${tonight}</div>`; return b; };
  if (G.phase === 'weekintro') weekIntro(); else if (G.phase === 'morning') morning();
  hubCoach();
};
// 거리 = 가게들
SCREENS.street = (root) => {
  syncST();
  const tiers = scratchTiers();
  const pl = G.punch ? punchLeft() : { closed: 0, left: {} };
  const grid = h('div', { class: 'vgrid six' },
    venueCard({ id: 'scratch', icon: 'scratch', name: '긁는 복권', sub: `${tiers.filter((x) => !x.lock).length}/${tiers.length}종 · 도장 ${G.scratch.stamps}개`, cost: '체력 1', go: () => go('scratch') }),
    venueCard({ id: 'pb', icon: 'powerball', name: '파워볼', sub: `단골 ${regLevel('p')}등급 · ${wonS(vLimit('p'))}원까지`, cost: '체력 1', go: () => go('pb') }),
    venueCard({ id: 'lotto', icon: 'lotto', name: '로또', sub: `토 밤 추첨 · ${G.lotto.lines.length}/${lottoMaxLines()}줄`, cost: '체력 1', off: lottoOpen() ? '' : '일요일은 쉰다', go: () => go('lotto') }),
    venueCard({ id: 'pension', icon: 'pension', name: '연금복권', sub: `목 밤 추첨 · ${G.pension.tickets.length}/${pensionMax()}장`, cost: '체력 1', off: pensionOpen() ? '' : '다음 주에 판다', go: () => go('pension') }),
    venueCard({ id: 'race', icon: 'horse', name: '경마장', sub: `금 · 토 · 일 · 단골 ${regLevel('h')}등급`, cost: '체력 1', off: raceOpen() ? '' : '금요일에 연다', go: () => go('race') }),
    venueCard({ id: 'punch', spr: 'stalls2', icon: 'punch', draw: () => h('i', { class: 'mini-punch' }), name: '뽑기판', sub: `${pl.closed}칸 · 1등 ${pl.left.p1 ? '있음' : '없음'}`, cost: `오늘 ${G.punch ? G.punch.today : 0}/${PUNCH.daily}칸`, off: G.punch && G.punch.today >= PUNCH.daily ? '오늘은 다 뜯었다' : '', go: () => go('punch') }),
    venueCard({ id: 'job', icon: 'job', name: '편의점 알바', sub: `<b class="plus">+${won(workWage())}</b>`, cost: '체력 ' + workCost(), off: G.works >= workMax() ? '오늘은 했다' : G.stamina < workCost() ? '체력 부족' : '', go: () => { const w = work(); if (w) { SFX.coin(); floatText('+' + won(w), 'plus'); rerender(); } } }),
    venueCard({ id: 'shop', icon: 'market', name: '암시장', sub: '유물 · 치트', cost: '체력 안 듦', badge: ST.shopDay !== G.week * 10 + G.day, go: () => go('shop') }),
    venueCard({ id: 'omikuji', spr: 'stalls', icon: 'omikuji', icoB: 'life', name: '운세 뽑기', sub: `하루 한 번 · ${won(omikujiCost())}`, cost: '체력 안 듦', off: G.omikujiDone ? '오늘은 뽑았다' : G.money < omikujiCost() ? '돈 부족' : '', go: omikuji }),
    venueCard({ id: 'yabawi', spr: 'stalls2', icon: 'yabawi', draw: () => h('i', { class: 'mini-cups' }, h('i'), h('i'), h('i')), name: '야바위', sub: G.yabawi ? `맞히면 ${YABAWI.pay}배` : '가끔 나온다', cost: '체력 안 듦', dot: !!(G.yabawi && !G.yabawi.done), off: !G.yabawi ? '오늘은 안 나왔다' : G.yabawi.done ? '판을 접었다' : '', go: yabawiBox }),
    venueCard({ id: 'loan', icoB: 'market', icon: 'loan', name: '사채 사무실', sub: G.loan.owed ? `빚 ${wonS(G.loan.owed)}원` : `${wonS(loanLeft())}원까지`, cost: '체력 안 듦', off: loanLeft() <= 0 ? '이번 주 한도 끝' : '', go: loanBox }),
    venueCard({ id: 'home', icoB: 'market', icon: 'room', name: '집으로', sub: G.stamina <= 0 ? '체력을 다 썼다' : `남은 체력 ${G.stamina}`, main: G.stamina <= 0, go: () => go('hub') }));
  root.append(h('div', { class: 'hub' }, infoColumn(true), grid));
  const sb = stuckBar(); if (sb) root.append(sb);
  hubCoach();
};
function omikuji() {
  const r = omikujiDraw(); if (!r) return;
  SFX.tick(); const great = r.id === 'great', bad = r.id === 'bad' || r.id === 'worst';
  const w = modal(h('div', { class: 'omi' }, h('div', { class: 'omi-name ' + (great ? 'great' : bad ? 'bad' : '') }, r.name), h('p', { class: 'p center', html: r.text }), r.extra ? h('p', { class: 'hint hot center' }, r.extra) : null,
    h('div', { class: 'row center' }, btn('알겠다', 'main', () => { closeModal(w); rerender(); }))), { title: '운세 뽑기', lock: true });
  great ? (SFX.bigwin(), confetti(40)) : bad ? SFX.lose() : SFX.win();
  hud();
}
function hubCoach() {
  if (!['hub', 'street'].includes(SCREEN) || !G.tut || !G.tut.on || G.phase !== 'hub') { coach(null); return; }
  tutAdvance();
  const st = TUT_STEPS[G.tut.step], tag = `<i>길잡이 ${G.tut.step + 1}/${TUT_STEPS.length}</i> `;
  if (SCREEN === 'hub') {
    if (st.target === 'end') coach($('#ctx .btn'), tag + st.text, tutOff);
    else coach($('#screen [data-act="street"]'), tag + '여기는 내 방이다. <b>거리로 나가면</b> 복권방과 가게들이 있다.', tutOff);
  } else if (st.target === 'end') coach($('#screen .vcard[data-venue="home"]'), tag + '<b>집으로</b> 돌아가서 하루를 마치자.', tutOff);
  else coach($(`#screen .vcard[data-venue="${st.target}"]`), tag + st.text, tutOff);
}
function endDayAsk() {
  if (G.stamina <= 0 && !stuck()) { runNight(); return; }
  const w = modal(h('div', null, h('p', { class: 'p', html: G.stamina > 0 ? `체력이 <b>${G.stamina}</b> 남았다. 남은 체력은 내일로 넘어가지 않는다.` : '오늘은 더 할 수 있는 일이 없다.' }),
    G.day < 6 ? h('p', { class: 'hint', html: '주말까지 넘기면 알바만 하면서 일요일 밤 결산까지 건너뛴다.' }) : null,
    h('div', { class: 'row end' }, btn('그만둔다', '', () => closeModal(w)), G.day < 6 ? btn('주말까지 넘긴다', '', () => { closeModal(w); runNight(true); }) : null, btn('잔다', 'main', () => { closeModal(w); runNight(); }))), { title: '하루 마치기' });
}
function weekIntro() {
  const opened = G.week > 1 ? Object.keys(UNLOCK_WEEK).filter((id) => UNLOCK_WEEK[id] === G.week) : [];
  const w = modal(h('div', { class: 'intro' },
    h('div', { class: 'intro-big' }, won(target())), h('div', { class: 'p center' }, '일요일 밤까지 이 돈을 만들어야 한다.'),
    h('div', { class: 'kv' }, h('span', null, '가진 돈'), h('b', null, won(G.money))),
    h('div', { class: 'kv' }, h('span', null, '1회 구매 한도'), h('b', null, won(limit()))),
    h('div', { class: 'kv' }, h('span', null, '알바 일당'), h('b', null, won(workWage()))),
    opened.length ? h('div', { class: 'panel news good' }, h('div', { class: 'lbl' }, '새로 열린 곳'), opened.map((id) => h('div', { class: 'newv' }, h('b', null, VENUES[id].name), h('span', null, VENUES[id].new)))) : null,
    boardNew() ? h('div', { class: 'panel news board' }, h('div', { class: 'lbl' }, '복권방 판갈이'), h('div', { class: 'newv' }, h('b', null, boardName()), h('span', null, `${wonS(boardTickets()[0].price)}원 ~ ${wonS(boardTickets()[4].price)}원짜리 다섯 장 · 도장은 새로 모은다${G.scratch.carry ? `(소개로 ${G.scratch.carry}개 받고 시작)` : ''}`))) : null,
    G.week === 1 ? h('div', { class: 'hint center' }, '이번 주는 긁는 복권 · 로또 · 내 방만 연다. 다른 곳은 주차가 오르면 열린다.') : null,
    G.week === FINAL_WEEK && !G.endless ? h('div', { class: 'hint hot center' }, '마지막 주. 이번만 넘기면 빚이 끝난다.') : null,
    h('div', { class: 'row center' }, btn('시작한다', 'main', () => { G.phase = 'morning'; save(); closeModal(w); morning(); }))), { title: `${G.week}주차 목표`, lock: true, wide: opened.length > 0 });
  SFX.morning();
}
function morning() {
  const ev = eventDef();
  const news = (G.scratch.news || []);
  if (!ev && !news.length && !G.onsenMorning && !G.morningPension && !G.morningDividend && !(G.week === 1 && G.day === 0)) { G.phase = 'hub'; save(); if (G.day) toast(`${DAYS[G.day]}요일 아침`); hubCoach(); return; }
  const w = modal(h('div', { class: 'intro' },
    ev ? h('div', { class: 'panel news ' + (ev.good ? 'good' : 'bad') }, h('div', { class: 'lbl' }, '오늘의 소식'), h('div', { class: 'news-name' }, ev.name), h('div', { class: 'news-desc' }, ev.desc)) : null,
    G.morningPension ? h('div', { class: 'kv' }, h('span', null, '연금 입금'), h('b', { class: 'plus' }, '+' + won(G.morningPension))) : null,
    G.morningDividend ? h('div', { class: 'kv' }, h('span', null, '배당 입금'), h('b', { class: 'plus' }, '+' + won(G.morningDividend))) : null,
    G.onsenMorning ? h('div', { class: 'onsen' }, (() => { const im = h('img', { src: 'assets/art/onsen/onsen.png', width: 256, height: 144, class: 'onsen-art', alt: '' }); im.onerror = () => im.replaceWith(ico('life', 'onsen', 2)); return im; })(), h('div', { class: 'p center', html: '온천에 다녀왔다. 카피바라 옆자리였다.<br><b>체력 +2 · 오늘 행운 +15%</b>' })) : null,
    news.length ? h('div', { class: 'panel' }, h('div', { class: 'lbl' }, '복권방 소식'), news.map((n) => h('div', { class: 'news-desc' }, n))) : null,
    (G.week === 1 && G.day === 0) ? h('div', { class: 'p', html: '복권 한 번에 <b>체력 1</b>. 체력을 다 쓰면 <b>하루 마치기</b>.<br>' + (G.tut.on ? '처음이니 <b>길잡이</b>가 하나씩 짚어 준다.' : '<b>편의점 알바</b>는 잃을 일이 없는 돈이다. 진짜 확률로는 못 이기니 <b>암시장</b>에서 확률을 사자.') }) : null,
    h('div', { class: 'row center' }, btn('나간다', 'main', () => { G.phase = 'hub'; G.morningPension = G.morningDividend = 0; G.scratch.news = []; G.onsenMorning = false; save(); closeModal(w); hubCoach(); }))), { title: `${G.week}주차 · ${DAYS[G.day]}요일 아침`, lock: true });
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
  ST.shopDay = G.week * 10 + G.day; if (G.tut && !G.tut.shop) { G.tut.shop = true; save(); }
  const rp = rerollPrice();
  root.append(venueHead('암시장', '유물은 <b>계속</b> 간다 · 치트는 <b>한 번</b> 쓴다 · 물건은 매일 바뀐다'),
    h('div', { class: 'vbody shop' }, h('div', { class: 'shop-row six' }, G.shop.relics.map((id, i) => shopCard('r', id, i)), h('div', { class: 'shop-sep' }), G.shop.cheats.map((id, i) => shopCard('c', id, i))),
      h('div', { class: 'row end' }, h('span', { class: 'hint' }, `유물 ${G.relics.length}/${relicSlots()} · 치트 ${G.cheats.length}/${cheatSlots()} · 아랫줄 유물을 누르면 팔 수 있다`), btn(rp ? `물건 바꾸기 · ${won(rp)}` : '물건 바꾸기 · 공짜', '', () => { if (shopReroll()) { SFX.buy(); rerender(); } }, G.money < rp ? '돈 부족' : ''))));
  firstVisit('shop');
};

// ───────── 밤 ─────────
function nextClick(box, label, kind) { return new Promise((res) => { const b = btn(label, kind || 'main', () => { b.remove(); res(); }); b.classList.add('always'); box.append(b); }); }
// skip = 주말까지 넘기기(알바만 하면서 결산까지)
async function runNight(skip) {
  closeAllModals(); coach(null);
  if (G.tut && G.tut.on && G.tut.step >= TUT_STEPS.length - 1) tutOff();
  const before = G.money, dayWas = G.day, weekWas = G.week;
  const rep = endDay();
  BGM.play('night');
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
    if (st.kind === 'tax') { stage.append(h('div', { class: 'settle' }, ico('life', 'tax', 2), h('div', { class: 'draw-title' }, '세무서에서 나왔습니다'), h('div', { class: 'p center' }, '「벌었으면 세금 내야지.」'), h('div', { class: 'kv' }, h('span', null, '지난번 뒤로 번 돈'), h('b', null, won(st.base))), h('div', { class: 'kv' }, h('span', null, '세율'), h('b', null, Math.round(st.rate * 1000) / 10 + '%')), h('div', { class: 'kv' }, h('span', null, '낸 세금'), h('b', { class: 'minus' }, '−' + won(st.paid))))); SFX.stamp(); addCash(-st.paid); }
    if (st.kind === 'pension') await showPension(stage, st.draw, addCash);
    if (st.kind === 'lotto') await showLotto(stage, st.draw, addCash);
    if (st.kind === 'second') await showSecond(stage, st, addCash);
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
// 패자부활 추첨: 이번 주 꽝을 한 장씩 까 본다
async function showSecond(stage, st, addCash) {
  const tix = Array.from({ length: st.n }, () => h('i', { class: 'sc-tk' })), out = h('div', { class: 'col sc-out' });
  stage.append(h('div', { class: 'draw' }, h('div', { class: 'draw-title' }, '패자부활 추첨'), h('div', { class: 'p center' }, `이번 주에 모은 꽝 ${st.n}장이 추첨함에 들어갔다.`), h('div', { class: 'sc-grid' }, tix), out));
  await wait(500);
  for (let i = 0; i < st.n; i++) {
    const w = st.wins.find((x) => x.i === i);
    tix[i].classList.add(w ? 'hit' : 'miss');
    if (w) { tix[i].textContent = w.name.slice(0, 1); SFX.win(); out.append(h('div', { class: 'plus' }, `${w.name} +${won(w.amount)}`)); addCash(w.amount); await wait(380); }
    else { SFX.tick(); await wait(70); }
  }
  if (st.wins.length) { SFX.bigwin(); confetti(40); out.append(h('div', { class: 'big plus' }, '합쳐서 +' + won(st.total))); }
  else { SFX.lose(); out.append(h('div', { class: 'dim-t' }, '전부 꽝. 꽝도 두 번은 서럽다.')); }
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
  if (d.payout || d.daily) { stage.firstChild.append(h('div', { class: 'draw-total plus' }, [d.payout ? '+' + won(d.payout) : '', d.daily ? `연금 매일 +${won(d.daily)}` : ''].filter(Boolean).join(' · '), d.notes.map((n) => h('span', { class: 'note' }, n)))); const pc = d.results.reduce((a, r) => a + r.t.cost, 0); if (d.daily >= 1) { SFX.jackpot(); confetti(90); splash('mega', '연금 당첨!!', d.payout || 0, `매일 +${won(d.daily)}`); } else celebrate(d.payout, pc, d.notes); if (d.payout) addCash(d.payout); }
  else { stage.firstChild.append(h('div', { class: 'draw-total dim-t' }, '이번 주는 꽝')); mourn('꽝', '연금복권'); }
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
  if (d.payout) { stage.firstChild.append(h('div', { class: 'draw-total plus' }, '+' + won(d.payout), d.notes.map((n) => h('span', { class: 'note' }, n)))); const cost = d.results.reduce((a, r) => a + r.line.cost, 0); celebrate(d.payout, cost, d.notes); addCash(d.payout); }
  else { stage.firstChild.append(h('div', { class: 'draw-total dim-t' }, '이번 주는 꽝')); mourn('꽝', '로또'); }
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
    h('div', { class: 'row center' }, btn('타이틀로', '', () => { clearRun(); G = null; go('title'); }), btn('다시 한다', 'main', () => { shownMoney = null; newRun(); ST.week = 0; go('pick'); }))));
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
    const v = Math.round(META.opt.vol * 5), mv = Math.round(META.opt.music * 5);
    body.append(
      h('div', { class: 'kv' }, h('span', null, '효과음 크기'), h('div', { class: 'row' }, btn('−', 'sq', () => { META.opt.vol = Math.max(0, (v - 1) / 5); saveMeta(); SFX.setVol(); draw(); }), h('span', { class: 'volbar' }, [0, 1, 2, 3, 4].map((i) => h('i', { class: i < v ? 'on' : '' }))), btn('+', 'sq', () => { META.opt.vol = Math.min(1, (v + 1) / 5); saveMeta(); SFX.setVol(); SFX.coin(); draw(); }))),
      h('div', { class: 'kv' }, h('span', null, '효과음 종류'), btn(META.opt.sfxFiles !== false ? '받은 소리' : '합성 소리', '', () => { META.opt.sfxFiles = META.opt.sfxFiles === false; saveMeta(); draw(); SFX.coin(); })),
      h('div', { class: 'kv' }, h('span', null, '배경음 크기'), h('div', { class: 'row' }, btn('−', 'sq', () => { META.opt.music = Math.max(0, (mv - 1) / 5); saveMeta(); BGM.setVol(); draw(); }), h('span', { class: 'volbar' }, [0, 1, 2, 3, 4].map((i) => h('i', { class: i < mv ? 'on' : '' }))), btn('+', 'sq', () => { META.opt.music = Math.min(1, (mv + 1) / 5); saveMeta(); BGM.setVol(); draw(); }))),
      h('div', { class: 'kv' }, h('span', null, '배경음 고르기'), btn('곡 바꾸기', '', bgmPicker, BGM_LIBRARY.length ? '' : '곡이 아직 없다')),
      h('div', { class: 'kv' }, h('span', null, '길잡이 · 첫 방문 안내'), btn('다시 본다', '', () => { META.tips = {}; META.tutorialDone = false; saveMeta(); if (G && G.tut) { G.tut.on = true; G.tut.step = 0; save(); } toast('다음에 들어갈 때 안내가 다시 나온다'); })),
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

// 배경음 고르기: 자리마다 곡을 넘겨 가며 듣고 정한다(기본 = data.js BGM_TRACKS)
function bgmPicker() {
  const body = h('div', { class: 'sett' }), was = SCREEN;
  const nameOf = (f) => (BGM_LIBRARY.find((t) => t.file === f) || { name: f }).name;
  const draw = () => {
    body.innerHTML = '';
    for (const [key, label] of BGM_SLOTS) {
      const cur = META.bgm[key] || null, i = cur ? BGM_LIBRARY.findIndex((t) => t.file === cur) : -1;
      const step = (d) => { const n = BGM_LIBRARY.length + 1, k = ((i + 1 + d) % n + n) % n; if (k === 0) delete META.bgm[key]; else META.bgm[key] = BGM_LIBRARY[k - 1].file; saveMeta(); BGM.audition(key); draw(); };
      const def = (BGM_TRACKS[key] || []).map(nameOf).join(' · ') || '없음';
      body.append(h('div', { class: 'kv' }, h('span', null, label), h('div', { class: 'row' }, btn('◀', 'sq', () => step(-1)), h('span', { class: 'bgm-name' }, cur ? nameOf(cur) : '기본: ' + def), btn('▶', 'sq', () => step(1)), btn('듣기', 'sq2', () => BGM.audition(key)))));
    }
    body.append(h('div', { class: 'hint' }, '◀ ▶로 넘기면 그 곡이 바로 나온다. 「기본」은 게임이 정해 둔 곡이다.'), h('div', { class: 'row end' }, btn('닫기', 'main', () => closeModal(w))));
  };
  const w = modal(body, { title: '배경음 고르기', wide: true, onClose: () => BGM.audition(was === 'title' ? 'title' : was === 'night' ? 'night' : was === 'over' ? 'over' : was === 'won' ? 'won' : 'day') });
  draw();
}
