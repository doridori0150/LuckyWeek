// 럭키 위크 — 타이틀 · 거리 · 암시장 · 밤 · 결산 · 보상 · 끝 화면
'use strict';

// ───────── 타이틀 ─────────
SCREENS.title = (root) => {
  const cont = hasSave();
  const menu = h('div', { class: 'tmenu' },
    cont ? btn('이어서 한다', 'main big', () => { if (loadRun()) resume(); }) : null,
    btn('새로 시작한다', cont ? 'big' : 'main big', () => { const start = () => { shownMoney = null; newRun(); ST.week = 0; go('pick'); }; cont ? confirmBox('새로 시작', '하던 판이 지워진다.', '새로 시작한다', start) : start(); }),
    h('div', { class: 'row center' }, btn(['복이의 스킬 ', fishTag(META.fish)], '', () => skillBox(() => go('title'))), btn('도감 · 업적', '', () => collection()), btn('게임 방법', '', howto), btn('설정', '', settings)));
  const deco = [['venue', 'scratch', 52, 60, 0], ['venue', 'horse', 30, 150, .5], ['play', 't_clover', 84, 236, 1], ['venue', 'lotto', 524, 56, .7], ['venue', 'powerball', 548, 148, .2], ['venue', 'pension', 500, 240, 1.2]];
  const art = h('img', { class: 'tart', src: 'assets/art/title/title.png', width: 640, height: 360, draggable: 'false', alt: '' });
  art.onerror = () => art.remove(); art.onload = () => { if (art.parentNode) { art.parentNode.classList.add('art'); root.classList.add('has-art'); } };
  root.append(h('div', { class: 'tbg' }, art, deco.map(([b, id, x, y, d]) => { const i = ico(b, id, 2, 'tcoin'); i.style.left = x + 'px'; i.style.top = y + 'px'; i.style.animationDelay = d + 's'; return i; })), h('div', { class: 'tlogo' }, h('div', { class: 'tlogo-sub' }, '만 원으로 시작하는'), h('div', { class: 'tlogo-main' }, '럭키 위크'), h('div', { class: 'tlogo-tag' }, '7일 안에 못 벌면 끝. 확률은 조작하면 된다.')), menu,
    h('div', { class: 'tfoot' }, META.bestWeek ? `최고 기록 ${META.bestWeek}주 · 완납 ${META.wins}번` : '이 게임의 복권 · 경마는 모두 지어낸 것이며 실제 돈과 무관합니다'));
};
function resume() {
  shownMoney = null; ST.week = 0; HOLD = 0; BUSY = false;
  if (G.phase === 'pick') go('pick');
  else if (G.phase === 'intro' || G.phase === 'intro2') go('intro');
  else if (G.phase === 'start' || G.phase === 'reward') go('reward');
  else if (G.phase === 'won') go('won');
  else if (G.phase === 'over') go('over');
  else go('hub');
}

// ───────── 주인공 고르기 ─────────
SCREENS.pick = (root) => {
  const sw = shortcutWeeks(); let startW = 1; const hm = Math.min(META.heatMax || 0, HEAT.max);
  const card = (g, name, line) => { const c = h('button', { class: 'pickcard' }, spr('avatar', 'hero-' + g, 'jersey', 128, 128, () => h('span', { class: 'hero-ph' }, name)), h('div', { class: 'vc-name' }, name), h('div', { class: 'vc-sub' }, line)); c.onclick = () => { SFX.buy(); setHero(g); G.phase = 'intro'; if (startW > 1 && useShortcut(startW)) { shownMoney = null; go('hub'); } else go('intro'); }; return c; };
  // 지름길(고양이 스킬): 세 번 넘겨 본 주차부터 시작할 수 있다
  const sc = sw.length ? h('div', { class: 'row center sc-pick' }, h('span', null, '지름길'), [1, ...sw].map((w) => { const b = h('button', { class: 'tab' + (w === 1 ? ' on' : '') }, w === 1 ? '처음부터' : `${w}주차부터`); b.onclick = () => { startW = w; SFX.click(); sc.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === b)); }; return b; })) : null;
  root.append(h('div', { class: 'intro-scr' }, h('div', { class: 'rw-title' }, '누구로 시작할까'), h('div', { class: 'rw-sub' }, '능력은 같다. 모습만 다르다.'),
    h('div', { class: 'row center', style: { gap: '16px' } }, card('m', '백수 남자', '28세 · 츄리닝 3년 차'), card('f', '백수 여자', '27세 · 수면바지 3년 차')), sc,
    // 빚 등급(다회차): 사채 완납을 해낼 때마다 한 단계씩 열린다
    hm ? (() => { const row = h('div', { class: 'row center sc-pick' }, h('span', { tip: `<div class="tt-name">빚 등급</div><div class="tt-desc">등급마다 목표 <b>+${Math.round(HEAT.target * 100)}%</b>, 멸치 <b>+${Math.round(HEAT.fish * 100)}%</b>.<br>지금 등급에서 사채를 완납하면 다음 등급이 열린다.</div>` }, '빚 등급'), Array.from({ length: hm + 1 }, (_, n) => { const b = h('button', { class: 'tab' + (n === (G.heat || 0) ? ' on' : '') }, n ? `${n}등급` : '보통'); b.onclick = () => { setHeat(n); SFX.click(); row.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === b)); }; return b; })); return row; })() : null));
};

// ───────── 컷신 ─────────
// 도우미 고양이 그림(assets/mascot/boki/<pose>.png, 1배 64)
function mascot(pose, size) { return spr('mascot', 'boki', pose || 'idle', size || 128, size || 128, () => h('span', { class: 'hero-ph' }, BOKI.name)); }
// root에 컷신을 깐다. cuts = CUTS의 한 묶음. 화면을 누르면 글이 한 줄씩 넘어가고, 다 넘기면 onEnd().
// opt.last = [단추 글, 함수] — 마지막 줄에서는 누르기 대신 이 단추. opt.onSkip = 「건너뛴다」를 눌렀을 때(없으면 onEnd)
function cutscene(root, cuts, onEnd, opt) {
  opt = opt || {};
  let ci = 0, li = 0, timer = 0, finish = null;
  const art = h('div', { class: 'cut-art' }), face = h('div', { class: 'cut-face' }), who = h('div', { class: 'cut-who' }), text = h('div', { class: 'cut-text' }), next = h('div', { class: 'cut-next' });
  const box = h('div', { class: 'cut-box' }, who, text, next), dots = h('div', { class: 'cut-dots' });
  const stop = () => { clearInterval(timer); timer = 0; finish = null; };
  const wrap = h('div', { class: 'cut' }, art, h('div', { class: 'cut-frame' }), face, box, dots, btn('건너뛴다', 'cut-skip', () => { stop(); (opt.onSkip || onEnd)(); }));
  const isLast = () => ci === cuts.length - 1 && li === cuts[ci].lines.length - 1;
  function ready() {
    next.innerHTML = '';
    if (isLast() && opt.last) next.append(btn(opt.last[0], 'main', () => { stop(); opt.last[1](); }));
    else next.append(h('i', { class: 'cut-more' }, '▼'));
  }
  // 글자를 하나씩 찍는다(굵은 글씨 같은 태그는 그대로 두고 글자만)
  function type(html) {
    stop(); text.innerHTML = html; next.innerHTML = '';
    const nodes = [], walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT); while (walk.nextNode()) nodes.push([walk.currentNode, walk.currentNode.nodeValue]);
    nodes.forEach(([n]) => { n.nodeValue = ''; });
    let k = 0, p = 0;
    finish = () => { stop(); nodes.forEach(([n, v]) => { n.nodeValue = v; }); ready(); };
    timer = setInterval(() => { if (k >= nodes.length) { finish(); return; } const [n, v] = nodes[k]; p++; n.nodeValue = v.slice(0, p); if (p >= v.length) { k++; p = 0; } }, META.opt.fast ? 10 : 26);
  }
  function line() {
    const l = cuts[ci].lines[li], say = typeof l === 'object';
    wrap.className = 'cut ' + (say ? 'say ' + l.who : 'nar');
    who.textContent = say ? (l.name || (l.who === 'boki' ? BOKI.name : '나')) : '';
    face.innerHTML = ''; if (say && l.who === 'boki') face.append(mascot(l.pose));
    type(say ? l.t : l);
  }
  function cut() {
    const c = cuts[ci];
    const img = h('img', { src: `assets/cut/${c.art}/${c.art}.png`, width: 640, height: 360, draggable: 'false', alt: '' });
    img.onerror = () => img.replaceWith(h('div', { class: 'cut-ph' }, ico(c.ico[0], c.ico[1], 3)));
    const a = h('div', { class: 'cut-pic' + (c.fx ? ' fx-' + c.fx : '') }, img);
    art.innerHTML = ''; art.append(a);
    dots.innerHTML = ''; dots.append(...cuts.map((_, k) => h('i', { class: k === ci ? 'on' : '' })));
    line();
  }
  function advance() {
    if (finish) { finish(); return; }
    if (isLast()) { if (!opt.last) { stop(); onEnd(); } return; }
    SFX.reveal();
    if (li < cuts[ci].lines.length - 1) { li++; line(); } else { ci++; li = 0; cut(); }
  }
  wrap.addEventListener('click', advance);
  const key = (e) => { if (!wrap.isConnected) { document.removeEventListener('keydown', key); return; } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); } };
  document.addEventListener('keydown', key);
  root.append(wrap); cut();
}

// 판 위에 컷신을 덮어 띄운다(전화처럼 도중에 끼어드는 컷). 끝나면 걷고 onEnd()
function cutOverlay(cuts, onEnd) {
  const layer = h('div', { class: 'cut-layer' }); $('#overlay').append(layer);
  cutscene(layer, cuts, () => { layer.remove(); onEnd(); });
}

// ───────── 도입부 ─────────
// 방 → 수리비 → 전단지(컷신) → 첫 복권을 직접 긁는다 → 당첨 → 고양이를 만나 방으로(컷신) → 내 방에서 첫 주 시작
SCREENS.intro = (root, arg) => {
  const box = h('div', { class: 'intro-scr' }); root.append(box);
  const done = () => { shownMoney = null; go(G.phase === 'start' ? 'reward' : 'hub'); };
  if (arg === 'replay') { cutscene(box, CUTS.intro.concat(CUTS.after), () => go('title')); return; }   // 도감에서 다시 보기
  const after = () => { box.innerHTML = ''; cutscene(box, CUTS.after, () => { introDone(); done(); }); };
  function ticket() {
    const res = introTicket(); SFX.buy(); HOLD = 0;
    box.innerHTML = '';
    const mount = h('div', { class: 'col s-mid intro-ticket' });
    box.append(h('div', { class: 'intro-text' }, '은박을 긁어 보자. 같은 금액 3개면 당첨이다.'), mount);
    scratchBoard(mount, res.tier, res, (foot) => {
      confetti(60);
      box.firstChild.innerHTML = '<b>당첨!</b> 같은 금액이 3개다.';
      foot.append(btn('계속', 'main', after));
    });
  }
  if (G.phase === 'intro2') { after(); return; }
  cutscene(box, CUTS.intro, null, { last: ['한 장 산다 · 1,000원', ticket], onSkip: () => { introSkip(); done(); } });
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
// 도우미 고양이 복이가 지금 할 말 — [자세, 글]. 급한 일이 있으면 그것부터, 없으면 상황에 맞는 줄과 BOKI.idle을 돌려 가며
function bokiLine() {
  const need = target() - G.money, nextW = G.week + 1;
  if (stuck()) return ['shock', '돈도 체력도 없다냥. 오늘은 그만 자자.'];
  if (G.day === 6 && need > 0) return ['shock', `오늘 밤이 상환이다냥! <b>${wonS(need)}원</b> 모자라.`];
  if (G.stamina <= 0) return ['sit', '체력을 다 썼다냥. <b>하루 마치기</b>를 눌러.'];
  const L = [];
  if (need <= 0) L.push(['happy', '이번 주 목표는 채웠다냥. 남는 돈은 <b>방</b>에 써 두면 다음 주가 편해.']);
  else L.push([G.day >= 4 ? 'point' : 'idle', `목표까지 <b>${wonS(need)}원</b> 남았다냥. 일요일 밤까지야.`]);
  if (venueLock('shop')) L.push(['point', `<b>암시장</b>은 ${UNLOCK_WEEK.shop}주차에 데려가 줄게. 그때까진 맨손이다냥.`]);
  const soon = Object.keys(UNLOCK_WEEK).filter((id) => UNLOCK_WEEK[id] === nextW).map((id) => VENUES[id].name);
  if (soon.length) L.push(['idle', `다음 주엔 <b>${soon.join(' · ')}</b> — 새로 열린다냥.`]);
  if (G.scratch.pot >= JACKPOT.base * 3) L.push(['happy', `누적 잭팟이 <b>${wonS(G.scratch.pot)}원</b>까지 쌓였다냥. 누가 가져갈까?`]);
  BOKI.idle.forEach((t) => L.push(['idle', t]));
  const i = (ST.boki || 0) % L.length; ST.boki = i + 1;
  return L[i];
}
// 길잡이: 지금 단계의 조건이 채워졌으면 다음으로 넘긴다
function tutAdvance() {
  const t = G.tut; if (!t || !t.on) return;
  const done = [() => G.stats.plays >= 1, () => G.works > 0 || !canWork(), () => G.lotto.lines.length > 0 || G.stamina < 1 || G.money < 100, () => false];
  while (t.step < done.length - 1 && done[t.step]()) t.step++;
}
function tutOff() { if (G && G.tut) G.tut.on = false; META.tutorialDone = true; saveMeta(); save(); coach(null); }
// 왼쪽 정보 기둥(방 · 거리 공통)
// 이번 주에 걸린 대목 규칙 · 달력 행사 한 줄(없으면 다음 대목 예고)
const wonC = (n) => (Math.abs(n) >= 1e7 ? wonS(n) + '원' : won(n));   // 좁은 칸용: 천만 원부터는 줄여 쓴다
function weekRuleLine() {
  const boss = bossRule(), cal = calNow(), nb = nextBoss();
  if (boss) return h('div', { class: 'wrule ' + (boss.good ? 'good' : 'bad'), tip: `<div class="tt-name">대목 주 · ${boss.name}</div><div class="tt-desc">${boss.desc}</div>` }, boss.name);
  if (cal) return h('div', { class: 'wrule good', tip: `<div class="tt-name">${cal.name}</div><div class="tt-desc">${cal.desc}</div>` }, cal.name);
  if (nb) { const r = bossRule(nb); return h('div', { class: 'wrule', tip: `<div class="tt-name">${nb}주차 대목 · ${r.name}</div><div class="tt-desc">${r.desc}<br>목표 ${won(baseTarget(nb))}</div>` }, `${nb - G.week}주 뒤 대목`); }
  return null;
}
function infoColumn(withSched) {
  const ev = eventDef(), t = target();
  const tonight = G.day === 3 ? '오늘 밤 연금복권 추첨' : G.day === 5 ? '오늘 밤 로또 추첨' : G.day === 6 ? `오늘 밤 ${wonS(t)}원 상환` : '';
  const taxNote = taxDays().includes(G.day) ? `오늘 밤 세금 ${Math.round(taxRate() * 100)}%` : '';
  const stats = { stamina: `${G.stamina}/${maxStamina()}`, grit: '+' + gritStat() + '%', luck: '+' + luckPct() + '%', guts: '+' + ownStat('guts'), eye: '+' + eyeStat() + '%', charm: String(charm()) };
  const statIco = { stamina: ['life', 'bed'], grit: ['venue', 'job'], luck: ['life', 'luck'], guts: ['life', 'guts'], eye: ['venue', 'market'], charm: ['life', 'charm'] };
  return h('div', { class: 'col hub-left' },
    h('div', { class: 'panel news' + (ev ? (ev.good ? ' good' : ' bad') : '') }, h('div', { class: 'lbl' }, '오늘의 소식'), h('div', { class: 'news-name' }, ev ? ev.name : '조용한 날'), h('div', { class: 'news-desc' }, ev ? ev.desc : '별일 없다.')),
    G.mission ? h('div', { class: 'panel mission' + (G.mission.done ? ' done' : ''), tip: `<div class="tt-name">오늘의 도전</div><div class="tt-desc">하루에 하나. 해내면 <b>${won(G.mission.reward)}</b>을 바로 받는다.</div>` }, withSched ? null : h('div', { class: 'lbl' }, '오늘의 도전 · +' + wonS(G.mission.reward)), h('div', { class: 'kv' }, h('span', null, G.mission.text), h('b', null, G.mission.done ? '달성' : `${G.mission.got}/${G.mission.need}`))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'row between' }, h('div', { class: 'lbl' }, `${G.week}주차 · ${DAYS[G.day]}요일`), weekRuleLine()),
      h('div', { class: 'kv' }, h('span', null, '목표'), h('b', null, wonC(t))),
      G.loan.owed ? h('div', { class: 'kv' }, h('span', null, '그중 사채'), h('b', { class: 'minus' }, wonC(G.loan.owed))) : null,
      bankDue() ? h('div', { class: 'kv' }, h('span', null, '그중 은행 빚'), h('b', { class: 'minus' }, wonC(bankDue()))) : null,
      h('div', { class: 'kv' }, h('span', null, G.money >= t ? '남는 돈' : '모자란 돈'), h('b', { class: G.money >= t ? 'plus' : 'minus' }, wonC(Math.abs(G.money - t)))),
      h('div', { class: 'kv' }, h('span', null, '상환까지'), h('b', null, G.day === 6 ? '오늘 밤' : (6 - G.day) + '일')),
      tonight || taxNote ? h('div', { class: 'hint hot' }, [tonight, taxNote].filter(Boolean).join(' · ')) : null),
    withSched && chancePanel() ? chancePanel() : withSched
      ? h('div', { class: 'panel sched' }, h('div', { class: 'lbl' }, '이번 주 일정'),
        [[2, '수 밤', taxDays().includes(2) ? `세금 ${Math.round(taxRate() * 100)}%` : null], [3, '목 밤', '연금복권 추첨'], [4, '금 밤', G.toto && G.toto.slips.length ? `토토 결과 ${G.toto.slips.length}장` : null], [5, '토 밤', '로또 추첨' + (taxDays().includes(5) ? ' · 세금' : '')], [6, '금 · 토 · 일', '경마장'], [6, '일 밤', G.second ? `패자부활 ${G.second}장` : null], [6, '일 밤', '목표 상환']].filter((x) => x[2] && G.day <= x[0]).map(([d, a, b]) => h('div', { class: 'kv' + (G.day > d ? ' gone' : (a === '금 · 토 · 일' ? G.day >= 4 : G.day === d) ? ' today' : '') }, h('span', null, a), h('b', null, b))))
      : h('div', { class: 'panel statp' }, h('div', { class: 'lbl' }, '내 스탯'), h('div', { class: 'stat-grid' }, STATS.map(([k, name, desc]) => h('div', { class: 'kv', tip: `<div class="tt-name">${name}</div><div class="tt-desc">${desc}</div>` }, h('span', null, name), h('b', null, stats[k]))))));
}
// 오늘의 기회: 정보가 있는 가게들의 「지금 볼 만한 것」을 거리에 꺼내 둔다(잊고 지나치지 않게). [{ cat, html, go }]
function chances() {
  const out = [];
  if (marketDay()) out.push({ cat: 'gamble', html: '<b>오늘은 장날</b> · 떠돌이 상인 · 야바위', go: () => go('street', 'alley') });
  if (!venueLock('market')) { const t = marketTip(); if (t) out.push({ cat: 'invest', html: `찌라시 · ${assetDef(t.id).name} <b class="${t.dir > 0 ? 'up' : 'dn'}">${t.dir > 0 ? '▲' : '▼'}</b>`, go: () => go('market') }); }
  if (!venueLock('punch')) {
    const C = cardsState(), r = C.rumor, kj = kuji();
    if (r) out.push({ cat: 'lotto', html: `카드 · ${cardDef(r.id).name} <b class="${r.dir > 0 ? 'up' : 'dn'}">${r.dir > 0 ? '▲' : '▼'}</b>` + (cardOwn(r.id) ? ` · ${cardOwn(r.id)}장 있음` : ''), go: () => go('punch', 'board') });
    const hot = KUJI.boards.filter((b) => kj.boards[b.id]).map((b) => ({ b, L: kujiLeft(b.id) })).filter((x) => x.L.closed > 0 && (x.L.closed <= KUJI.keep || (x.L.left[x.b.prizes[0].id] && x.L.closed <= x.b.cells * 0.6))).sort((p, q) => p.L.closed - q.L.closed)[0];
    if (hot) out.push({ cat: 'lotto', html: `쿠지 ${hot.b.name} ${hot.L.closed}칸` + (hot.L.left[hot.b.prizes[0].id] ? ` · <b>${hot.b.prizes[0].name} 남음</b>` : ' · <b>라스트원</b>'), go: () => { ST.kujiBoard = hot.b.id; go('punch', 'kuji'); } });
  }
  const bt = scratchTiers().map((t, i) => ({ t, i })).filter((x) => x.t.book && !x.t.lock).map((x) => ({ t: x.t, b: G.scratch.books[x.t.id] })).filter((x) => x.b && x.b.left[0] > 0 && bookCount(x.b) <= x.t.book.n * 0.5).sort((p, q) => bookCount(p.b) - bookCount(q.b))[0];
  if (bt) out.push({ cat: 'lotto', html: `${bt.t.name} ${bookCount(bt.b)}장 · <b>1등 남음</b>`, go: () => go('scratch') });
  return out.slice(0, 4);
}
function chancePanel() {
  const list = chances(); if (!list.length) return null;
  return h('div', { class: 'panel chances' }, h('div', { class: 'lbl' }, '오늘의 기회'), list.map((c) => { const b = h('button', { class: 'chance c-' + c.cat }, h('span', { html: c.html }), h('i', null, '→')); b.onclick = () => { if (BUSY) return; SFX.click(); c.go(); }; return b; }));
}
function stuckBar() { return stuck() ? h('div', { class: 'hub-alert' }, h('span', null, '돈도 체력도 떨어졌다.'), loanLeft() > 0 ? btn('사채를 쓴다', '', loanBox) : null, G.day < 6 ? btn('주말까지 넘긴다', 'main', () => runNight(true)) : btn('결산하러 간다', 'main', () => runNight())) : null; }
// 메인 화면 = 내 방
SCREENS.hub = (root) => {
  syncST();
  const scene = roomScene((it) => { if (it.opens === 'market' && !BUSY) { SFX.click(); go('market'); } }, true);
  const hs = HOUSES[G.house], canMarket = !venueLock('market');
  const act = (label, kind, fn, id) => { const b = btn(label, kind + ' wide', fn); if (id) b.dataset.act = id; return b; };
  const right = h('div', { class: 'col hub-right' }, h('div', { class: 'lbl' }, '할 일'),
    canMarket ? act('컴퓨터 · 거래소', '', () => go('market')) : null,
    !venueLock('bingo') ? act(`빙고판 · ${G.bingo.lines}줄`, '', bingoBox) : null,
    act('숙련 · 테크트리', '', growBox),
    G.quest ? act(['동네 사람들', G.quest.done ? null : h('i', { class: 'qp' }, `${G.quest.got}/${G.quest.need}`)], '', townBox) : null,
    h('div', { class: 'lbl' }, '살림'),
    act(`가구 ${G.room.length}/${ROOM.length}`, '', () => lifeBox('furn')), act(`옷장 ${G.fashion.length}/${FASHION.length}`, '', () => lifeBox('wear')), act(G.car ? [spr('sprites', 'cars', G.car, 32, 32, () => ico('life', 'carkey', 0.5)), ' ' + CARS[carIndex()].name] : '차 없음', 'withico', () => lifeBox('car')), act(`이사 · ${hs.name}`, '', () => lifeBox('move')));
  root.append(h('div', { class: 'hub home' }, infoColumn(false), h('div', { class: 'col hub-mid' }, scene), right));
  const sb = stuckBar(); if (sb) root.append(sb);
  const tonight = G.day === 3 ? '오늘 밤 연금복권 추첨' : G.day === 5 ? '오늘 밤 로또 추첨' : G.day === 6 ? `오늘 밤 ${wonS(target())}원 상환` : '내일로 넘어간다';
  // 아랫줄 오른쪽: 거리로 나간다(체력이 남았으면 주 행동) · 하루 마치기(체력을 다 썼으면 주 행동, 강조)
  CTX = () => { const done = G.stamina <= 0 || stuck(); const out = btn(lottoOnly() ? '복권방으로 →' : '거리로 나간다 →', done ? '' : 'main', () => go(lottoOnly() ? 'scratch' : 'street')); out.dataset.act = 'street'; const b = btn('하루 마치기', done ? 'main focus' : '', endDayAsk); b.dataset.act = 'end'; b._tip = `<div class="tt-name">하루 마치기</div><div class="tt-desc">${tonight}</div>`; return h('div', { class: 'ctx-row' }, out, b); };
  // 주가 시작될 때: 처음 보는 이야기 컷신이 있으면 먼저 튼다
  if (G.phase === 'weekintro') cpSave();   // 장의 첫 주면 여기서 적어 둔다(실패하면 이리로 돌아온다)
  if (G.phase === 'weekintro') { if (STORY[G.week] && !META.story[G.week] && !$('#overlay .cut-layer')) { META.story[G.week] = 1; saveMeta(); cutOverlay(STORY[G.week](), weekIntro); } else if (!$('#overlay .cut-layer')) weekIntro(); } else if (G.phase === 'morning') morning();
  hubCoach();
};
// 거리 = 가게들
SCREENS.street = (root, page) => {
  if (lottoOnly()) { setTimeout(() => go('scratch'), 0); return; }   // 1장에는 거리가 없다
  syncST();
  if (page) ST.page = page;
  if (venueLock('downtown') && ST.page === 'down') ST.page = 'town';
  if (ST.page === 'alley' && !marketDay()) ST.page = 'town';
  // 거리 둘: 동네 거리 · 번화가(사채를 갚은 뒤 열린다)
  const dl = venueLock('downtown');
  // 아랫줄 오른쪽: 집으로(체력이 0이면 강조해서 눈에 띄게)
  // 아랫줄 오른쪽: 거리 셋을 오가는 단추와 집으로(체력이 0이면 강조). 어느 거리에서든 한 번에 간다
  CTX = () => { const tabs = [['town', '동네'], ['alley', '시장'], ['down', '번화가']].map(([to, name]) => { const lock = to === 'down' ? dl : to === 'alley' && !marketDay() ? (G.week < ALLEY.from ? `${ALLEY.from}주차부터 ${DAYS[ALLEY.day]}요일에 장이 선다` : `${DAYS[ALLEY.day]}요일에 장이 선다`) : '', b = h('button', { class: 'st-tab' + (ST.page === to ? ' on' : '') + (lock ? ' locked' : '') }, to === 'down' && !dl && downtownNew() ? h('i', { class: 'nbadge' }, 'N') : null, to === 'alley' && marketDay() ? h('i', { class: 'nbadge' }, '장') : null, name); b.onclick = () => { if (BUSY) return; if (lock) { SFX.deny(); toast((to === 'down' ? '번화가: ' : '시장: ') + lock); return; } if (ST.page === to) return; SFX.click(); go('street', to); }; return b; });
    const b = btn('집으로', G.stamina <= 0 ? 'main focus' : '', () => go('hub')); b.dataset.act = 'home'; b._tip = `<div class="tt-name">집으로</div><div class="tt-desc">${G.stamina <= 0 ? '체력을 다 썼다. 집에서 하루를 마친다.' : `남은 체력 ${G.stamina}`}</div>`; return h('div', { class: 'ctx-row' }, h('div', { class: 'st-tabs' }, tabs), b); };
  // 거리 바꾸기는 열두째 칸에(다른 두 거리로 가는 단추 둘)
  const PAGES = [['town', '동네 거리', '복권방 · 편의점'], ['alley', '시장 골목', '먹거리 · 경품 추첨'], ['down', '번화가', '판이 큰 가게들']];
  const gates = () => { const at = PAGES.findIndex((p) => p[0] === ST.page);
    return h('div', { class: 'vcard gates' }, PAGES.map(([to, name, sub], k) => { if (k === at) return null; const lock = to === 'down' ? dl : '';
      const b = h('button', { class: 'gate-btn' + (lock ? ' locked' : '') }, to === 'down' && !dl && downtownNew() ? h('i', { class: 'nbadge' }, 'N') : null, to === 'alley' && raffleSpins() > 0 && !venueLock('raffle') ? h('i', { class: 'dot' }) : null, h('b', null, k < at ? '← ' + name : name + ' →'), h('span', null, lock || (to === 'alley' && G.raffle > 0 ? `응모권 ${G.raffle}장` : sub)));
      b.onclick = () => { if (BUSY) return; if (lock) { SFX.deny(); toast(name + ': ' + lock); return; } SFX.click(); go('street', to); };
      if (to === 'down') b._tip = `<div class="tt-name">${VENUES.downtown.name}</div><div class="tt-desc">${VENUES.downtown.new}</div>`;
      return b; })); };
  const lots = (cards) => { while (cards.length < 11) cards.push(h('div', { class: 'vcard lot' }, h('i', { class: 'lot-sign' }, '임대'), h('div', { class: 'vc-sub' }, '곧 문을 연다'))); cards.push(h('div', { class: 'vcard lot' }, h('i', { class: 'lot-sign' }, '임대'), h('div', { class: 'vc-sub' }, '곧 문을 연다'))); return cards; };
  if (ST.page === 'alley') {   // 장날
    const F = food(), W = G.wander;
    const cards = [
      venueCard({ id: 'raffle', spr: 'stalls5', icon: 'wander', draw: () => h('i', { class: 'mini-slot' }, '떠상'), name: '떠돌이 상인', sub: '특급 치트 · 하나만', cost: W && !W.bought ? won(wanderPrice()) : '다 팔렸다', dot: !!(W && !W.bought), go: wanderBox }),
      venueCard({ id: 'yabawi', spr: 'stalls2', icon: 'yabawi', draw: () => h('i', { class: 'mini-cups' }, h('i'), h('i'), h('i')), name: '야바위', sub: `맞히면 ${YABAWI.pay}배`, cost: '체력 안 듦', dot: !!(G.yabawi && !G.yabawi.done), off: !G.yabawi ? '오늘은 안 나왔다' : G.yabawi.done ? '판을 접었다' : '', go: yabawiBox }),
      venueCard({ id: 'job', icon: 'job', name: '일일 알바', sub: `<b class="plus">+${won(dayJobPay())}</b>`, cost: '남은 체력 전부', off: dayJobLock(), go: () => confirmBox('일일 알바', `남은 체력 <b>${G.stamina}</b>을 다 쓰고 <b>${won(dayJobPay())}</b>을 받는다. 오늘은 더 못 논다.`, '일한다', () => { const p = dayJob(); if (p) { SFX.coin(); floatText('+' + won(p), 'plus'); rerender(); } }, 'main') }),
      venueCard({ id: 'raffle', spr: 'stalls4', icon: 'raffle', draw: () => h('i', { class: 'mini-slot' }, '추첨'), name: '경품 추첨소', sub: `응모권 <b>${G.raffle || 0}</b>장`, cost: '체력 안 듦', dot: raffleSpins() > 0, off: raffleSpins() > 0 ? '' : '응모권이 없다', go: raffleBox })];
    for (const f of FOODS) { const lock = foodLock(f.id); cards.push(venueCard({ id: 'food', spr: 'stalls4', icon: f.id, draw: () => h('i', { class: 'mini-slot' }, f.name.slice(0, 3)), name: f.name, sub: f.sub, cost: `${won(foodPrice(f.id))} · ${F.n}/${mealsMax()}끼`, off: venueLock('food') ? '' : lock, go: () => foodBox(f.id) })); }
    root.append(h('div', { class: 'hub' }, infoColumn(true), h('div', { class: 'vgrid six' }, lots(cards))));
    const sb3 = stuckBar(); if (sb3) root.append(sb3);
    hubCoach();
    return;
  }
  if (ST.page === 'down') {
    ST.downSeen = G.week;
    const T = G.toto;
    const cards = [
      venueCard({ id: 'slot', spr: 'stalls3', icon: 'slot', draw: () => h('i', { class: 'mini-slot' }, '7 7 7'), name: '슬롯머신', sub: `단골 ${regLevel('z')}등급 · ${wonS(vLimit('z'))}원까지`, cost: '체력 1', go: () => go('slot') }),
      venueCard({ id: 'toto', spr: 'stalls3', icon: 'toto', draw: () => h('i', { class: 'mini-slot' }, '승무패'), name: '스포츠 토토', sub: `금 밤 결과 · ${T ? T.slips.length : 0}/${totoMax()}장`, cost: '체력 1', off: totoOpen() ? '' : '다음 주에 판다', go: () => go('toto') }),
      venueCard({ id: 'bj', spr: 'stalls3', icon: 'bj', draw: () => h('i', { class: 'mini-slot' }, 'A ♠'), name: '블랙잭', sub: `단골 ${regLevel('b')}등급 · ${wonS(vLimit('b'))}원까지`, cost: '체력 1', dot: !!G.bj, go: () => go('bj') }),
    ];
    cards.push(venueCard({ id: 'estate', spr: 'stalls', icon: 'realtor', icoB: 'life', name: '부동산', sub: estateIncome() ? `아침마다 +${wonS(estateIncome())}원` : '가게 · 건물', cost: '체력 안 듦', go: () => go('estate') }));
    cards.push(venueCard({ id: 'bank', spr: 'stalls', icon: 'taxoffice', icoB: 'ui', name: '은행', sub: G.bank && G.bank.debt ? `빚 ${wonS(G.bank.debt)}원` : G.bank && G.bank.deposit ? `예금 ${wonS(G.bank.deposit)}원` : `신용 ${bank().credit}단계`, cost: '체력 안 듦', go: () => go('bank') }));
    root.append(h('div', { class: 'hub' }, infoColumn(true), h('div', { class: 'vgrid six' }, lots(cards))));
    const sb2 = stuckBar(); if (sb2) root.append(sb2);
    return;
  }
  const tiers = scratchTiers();
  const kj = kuji();
  const grid = h('div', { class: 'vgrid six' },
    venueCard({ id: 'scratch', icon: 'scratch', name: '긁는 복권', sub: `${tiers.filter((x) => !x.lock).length}/${tiers.length}종 · 도장 ${G.scratch.stamps}개`, cost: '체력 1', go: () => go('scratch') }),
    venueCard({ id: 'pb', icon: 'powerball', name: '파워볼', sub: `단골 ${regLevel('p')}등급 · ${wonS(vLimit('p'))}원까지`, cost: '체력 1', go: () => go('pb') }),
    venueCard({ id: 'lotto', icon: 'lotto', name: '로또', sub: `토 밤 추첨 · ${G.lotto.lines.length}/${lottoMaxLines()}줄`, cost: '체력 안 듦', off: lottoOpen() ? '' : '일요일은 쉰다', go: () => go('lotto') }),
    venueCard({ id: 'pension', icon: 'pension', name: '연금복권', sub: `목 밤 추첨 · ${G.pension.tickets.length}/${pensionMax()}장`, cost: '체력 안 듦', off: pensionOpen() ? '' : '다음 주에 판다', go: () => go('pension') }),
    venueCard({ id: 'race', icon: 'horse', name: '경마장', sub: `금 · 토 · 일 · 단골 ${regLevel('h')}등급`, cost: '체력 1', off: raceOpen() ? '' : '금요일에 연다', go: () => go('race') }),
    venueCard({ id: 'punch', spr: 'stalls2', icon: 'punch', draw: () => h('i', { class: 'mini-punch' }), name: '뽑기방', sub: '쿠지 · 카드 · 피규어', cost: G.kujiFree ? `무료 칸 ${G.kujiFree}` : '체력 안 듦', dot: !venueLock('punch') && ST.gachaDay !== G.week * 10 + G.day, go: () => { ST.gachaDay = G.week * 10 + G.day; go('punch'); } }),
    (() => { const j = bestJob() || jobsOpen().slice(-1)[0]; return venueCard({ id: 'job', icon: 'job', name: jobsOpen().length > 1 ? '일자리 · 편의점' : cvsOpen() ? '편의점' : '편의점 알바', sub: `<b class="plus">+${won(jobWage(j))}</b>` + (jobsOpen().length > 1 ? ` · ${j.name}` : cvsOpen() ? '' : ` · 매대까지 ${CVS.need - (G.cvsWorks || 0)}번`), cost: `체력 ${jobCost(j)} · 오늘 ${G.works}/${workMax()}`, off: cvsOpen() ? '' : G.works >= workMax() ? '오늘은 했다' : !canWork() ? '체력 부족' : '', go: () => (jobsOpen().length > 1 || cvsOpen() ? jobBox() : doWork()), dot: cvsOpen() && G.cvs && cvsLeft() > 0 && G.cvs.shelf.some(Boolean) && ST.cvsDay !== G.week * 10 + G.day }); })(),
    venueCard({ id: 'shop', icon: 'market', name: '암시장', sub: '유물 · 치트', cost: '체력 안 듦', badge: ST.shopDay !== G.week * 10 + G.day, go: () => go('shop') }),
    venueCard({ id: 'omikuji', spr: 'stalls', icon: 'omikuji', icoB: 'life', name: '운세 뽑기', sub: `하루 한 번 · ${won(omikujiCost())}`, cost: '체력 안 듦', off: G.omikujiDone ? '오늘은 뽑았다' : G.money < omikujiCost() ? '돈 부족' : '', go: omikuji }),
    h('div', { class: 'vcard lot' }, h('i', { class: 'lot-sign' }, '장날'), h('div', { class: 'vc-sub' }, `야바위 · 떠돌이 상인은 ${DAYS[ALLEY.day]}요일 시장에`)),
    venueCard({ id: 'loan', icoB: 'market', icon: 'loan', name: '사채 사무실', sub: G.loan.owed ? `빚 ${wonS(G.loan.owed)}원` : `${wonS(loanLeft())}원까지`, cost: '체력 안 듦', off: loanLeft() <= 0 ? '이번 주 한도 끝' : '', go: loanBox }),
    h('div', { class: 'vcard lot' }, h('i', { class: 'lot-sign' }, '임대'), h('div', { class: 'vc-sub' }, '곧 문을 연다')));
  root.append(h('div', { class: 'hub' }, infoColumn(true), grid));
  const sb = stuckBar(); if (sb) root.append(sb);
  hubCoach();
};
// 번화가에 이번 주 새로 연 가게가 있고 아직 안 가 봤다
const downtownNew = () => ST.downSeen !== G.week && ['downtown', 'slot', 'toto', 'bj', 'estate', 'bank'].some((id) => UNLOCK_WEEK[id] === G.week);
// 떠돌이 상인: 특급 치트 셋 가운데 하나만 판다(장날)
function wanderBox() {
  const W = G.wander; if (!W) return;
  const w = modal(h('div', { class: 'call' },
    h('p', { class: 'p center', html: `「물건은 확실해. 대신 <b>대가</b>도 확실하지. 하나만 골라.」 — 하나에 <b>${won(wanderPrice())}</b>` }),
    h('div', { class: 'call-row' }, W.items.map((id, k) => { const c = cheatDef(id); return h('div', { class: 'scard call-card con-card' }, cheatIco(id), h('div', { class: 'scard-name' }, c.name), h('div', { class: 'con-good', html: c.desc }), h('div', { class: 'con-bad' }, c.bad), btn('산다', 'main', () => { if (wanderBuy(k)) { SFX.buy(); floatText('−' + won(wanderPrice()), 'minus'); closeModal(w); rerender(); } }, wanderLock())); })),
    h('div', { class: 'hint center' }, '산 물건은 치트 칸에 들어간다. 아랫줄에서 눌러 쓴다.'),
    h('div', { class: 'row center' }, btn('됐다', '', () => closeModal(w)))), { title: '떠돌이 상인', wide: true });
}
// 배달 앱: 어디서든 먹거리를 시킨다(장날 좌판보다 비싸다)
function deliveryBox() {
  const F = food();
  const w = modal(h('div', { class: 'jobs' },
    h('div', { class: 'hint' }, `오늘 ${F.n}/${mealsMax()}끼` + (marketDay() ? ' · 오늘은 장날이라 좌판 값 그대로다' : ` · 배달 값은 좌판의 ${ALLEY.delivery}배(장날에 가면 정가)`)),
    FOODS.map((f) => h('div', { class: 'room-row' }, spr('sprites', 'stalls4', f.id, 32, 32, () => ico('venue', 'job', 1)), h('div', { class: 'm-name' }, h('b', null, f.name), h('span', { class: 'plus', html: f.rule.replace(/<[^>]+>/g, '') })), btn(won(foodPrice(f.id)), 'main', () => { closeModal(w); foodBox(f.id); }, foodLock(f.id)))),
    h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)))), { title: '배달 앱', wide: true });
}
// 경품 추첨소: 응모권 한 장에 추첨기를 한 번 돌린다
const BALL_ORDER = ['gold', 'red', 'blue', 'green', 'white'];
function raffleBox() {
  const mach = h('div', { class: 'rf-mach' }, h('i', { class: 'rf-drum' }), h('i', { class: 'rf-arm' }), h('i', { class: 'rf-tray' }));
  { const im = h('img', { class: 'rf-img', src: 'assets/sprites/machines/raffle.png', width: 128, height: 128, draggable: 'false', alt: '' }); im.onerror = () => im.remove(); im.onload = () => mach.classList.add('hasimg'); mach.append(im); }
  const out = h('div', { class: 'rf-out' }), log = h('div', { class: 'rf-log' }), foot = h('div', { class: 'row center' }), table = h('div', { class: 'ptable' });
  const prizeText = (o) => (o.ball.cash && !o.ball.cheat ? won(raffleCash(o.ball)) + (o.ball.scrip ? ` · 암표 ${o.ball.scrip}` : '') : o.ball.cheat ? '치트 하나' : o.ball.text ? o.ball.text.replace('꽝. ', '') : '');
  function drawTable() { table.innerHTML = ''; const odds = raffleOdds(); table.append(...BALL_ORDER.map((id) => { const o = odds.find((x) => x.ball.id === id); return h('div', { class: 'prow' }, h('span', null, h('i', { class: 'rf-ball b-' + id }), ` ${o.ball.prize}`), h('span', { class: 'rf-p' }, prizeText(o)), h('b', null, (o.p * 100).toFixed(o.p < 0.1 ? 1 : 0) + '%')); })); }
  function drawFoot() { foot.innerHTML = ''; const n = raffleSpins(); foot.append(...[h('span', { class: 'hint' }, `응모권 ${G.raffle || 0}장 · ${ALLEY.raffle}장에 한 번`), btn('닫기', '', () => { closeModal(w); rerender(); }), n > 1 ? btn(`${Math.min(n, 10)}번 한꺼번에`, '', () => spin(Math.min(n, 10))) : null, btn('돌린다', 'main', () => spin(1), n ? '' : '응모권이 모자라다')].filter(Boolean)); }
  const line = (r) => h('div', { class: 'rf-row' }, h('i', { class: 'rf-ball b-' + r.ball }), h('span', null, r.prize), h('b', { class: r.ball === 'white' ? 'dim-t' : 'plus' }, r.cash ? '+' + won(r.cash) + (r.scrip ? ` · 암표 +${r.scrip}` : '') : r.ball === 'white' ? '꽝' : r.text));
  async function spin(n) {
    if (BUSY) return; BUSY = true; foot.innerHTML = ''; out.innerHTML = ''; mach.classList.add('spin'); SFX.tick(); await wait(n > 1 ? 500 : 800); mach.classList.remove('spin');
    const got = []; for (let i = 0; i < n; i++) { const r = raffleDraw(); if (!r) break; got.push(r); }
    const best = got.slice().sort((a, b) => BALL_ORDER.indexOf(a.ball) - BALL_ORDER.indexOf(b.ball))[0];
    if (best) { out.append(h('i', { class: 'rf-ball big pop b-' + best.ball })); SFX.ball(); await wait(260);
      out.append(h('div', { class: 'rf-res' }, h('b', null, `${best.name} — ${best.prize}`), h('span', null, best.cash ? '+' + won(best.cash) + (best.scrip ? ` · 암표 +${best.scrip}` : '') : best.text)));
      if (best.ball === 'gold') { SFX.bigwin(); confetti(50); } else if (best.ball === 'white') SFX.lose(); else SFX.win();
      got.forEach((r) => log.prepend(line(r))); while (log.childNodes.length > 10) log.lastChild.remove(); }
    BUSY = false; hud(); luckFx(); drawTable(); drawFoot();
  }
  const w = modal(h('div', { class: 'raffle' },
    h('div', { class: 'rf-cols' }, h('div', { class: 'rf-left' }, mach, out), h('div', { class: 'rf-right' }, h('div', { class: 'lbl' }, '공마다 나올 가능성(행운이 높으면 흰 공이 준다)'), table, h('div', { class: 'lbl' }, '나온 공'), log)),
    h('div', { class: 'hint center' }, '응모권은 먹거리를 사 먹을 때, 알바를 할 때, 편의점 매대나 카드 팩을 살 때 한 장씩 생긴다. 추첨은 장날에만 한다.'), foot), { title: '경품 추첨소', cls: 'xwide', lock: true });
  drawTable(); drawFoot();
}
// 먹거리 좌판: 사 먹으면 그날 밤까지 가는 버프. 좌판마다 뽑는 법이 다르다
function foodBox(id) {
  const f = foodDef(id), body = h('div', { class: 'food-body' }), status = h('div', { class: 'hint center' });
  const pct = (x) => Math.round(x * 100) + '%';
  function drawStatus() { const F = food(); status.innerHTML = `오늘 <b>${F.n}/${mealsMax()}끼</b>` + (F.luckN > 0 ? ` · 다음 ${F.luckN}판 확률 +${pct(FOOD_LUCK)}` : '') + (F.payQ.length ? ` · 다음 당첨 ×${F.payQ[0]}` : '') + ` · 응모권 ${G.raffle || 0}장`; }
  const off = () => foodLock(id);
  function menu() {
    body.innerHTML = ''; const price = foodPrice(id);
    body.append(h('p', { class: 'p center', html: f.rule }));
    if (f.fill) body.append(h('div', { class: 'food-opts' }, f.fill.map((x) => h('div', { class: 'food-chip' }, h('b', null, x.name), h('span', null, x.text), h('i', null, x.w + '%')))), h('div', { class: 'row center' }, btn(`한 봉지 · ${won(price)}`, 'main', () => buy(), off())));
    else if (f.opts) body.append(h('div', { class: 'food-opts' }, f.opts.map((o, k) => h('div', { class: 'scard food-card' }, h('div', { class: 'scard-name' }, o.name), h('div', { class: 'food-p' }, `성공 ${pct(o.p)}`), h('div', { class: 'food-g' }, o.text), btn(won(price), 'main', () => buy(k), off())))));
    else body.append(h('div', { class: 'row center' }, h('i', { class: 'vd-win' }, '? ? ?')), h('div', { class: 'row center' }, btn(`한 캔 · ${won(price)}`, 'main', () => buy(), off())));
    drawStatus();
  }
  async function buy(k) {
    if (BUSY) return; const r = eat(id, k); if (!r) return;
    BUSY = true; SFX.buy(); floatText('−' + won(r.price), 'minus'); hud(); body.innerHTML = '';
    let head = '', good = r.ok;
    if (r.fish) { const row = h('div', { class: 'food-opts' }); body.append(row);
      for (const i of r.fish) { await wait(260); SFX.reveal(); row.append(h('div', { class: 'food-chip pop' + (r.triple ? ' hot' : '') }, h('b', null, f.fill[i].name), h('span', null, f.fill[i].text))); }
      await wait(200); head = r.triple ? `${f.fill[r.fish[0]].name} 셋! 한 봉지 더 — 효과 두 배` : '세 마리를 다 먹었다';
    } else if (r.digits) { const win = h('i', { class: 'vd-win roll' }, '? ? ?'); body.append(h('div', { class: 'row center' }, win)); SFX.tick(); await wait(600); win.classList.remove('roll'); win.textContent = r.digits.join(' '); if (r.bonus) win.classList.add('hot');
      head = r.bonus ? '숫자 셋이 같다! 하나 더 나왔다' : '캔 하나가 덜컹 떨어졌다';
    } else { await wait(420); head = r.ok ? `${f.opts[r.opt].name} 성공!` : f.fail; }
    body.append(h('div', { class: 'food-res ' + (good ? 'good' : 'bad') }, h('b', null, head), r.gain.length ? h('span', { class: 'plus' }, r.gain.join(' · ')) : null, r.ticket ? h('span', { class: 'hint' }, '경품 응모권 +1') : null));
    good ? (r.triple || r.bonus ? SFX.bigwin() : SFX.win()) : SFX.lose();
    if (!foodLock(id)) body.append(h('div', { class: 'row center' }, btn('하나 더', 'main', menu)));
    BUSY = false; hud(); luckFx(); drawStatus();
  }
  const w = modal(h('div', { class: 'food' }, body, status, h('div', { class: 'row end' }, btn('닫기', '', () => { closeModal(w); rerender(); }))), { title: f.name, wide: true, lock: true });
  menu();
}
// 살림(가구 · 옷장 · 차 · 이사): 내 방 위에 뜨는 창. 물건을 카드로 늘어놓는다(작가 2026-11-25: 목록이 잘 보이게)
const LIFE_TABS = [['furn', '가구'], ['wear', '옷장'], ['car', '차'], ['move', '이사']];
function lifeBox(tab, scroll) {
  tab = tab || 'furn';
  const re = () => { const b = $('#overlay .life-body'), y = b ? b.scrollTop : 0; closeModal(w); rerender(); lifeBox(tab, y); };
  const tag = (t) => h('span', { class: 'lc-tag' }, t);
  const soon = (it) => tag((lifeLock(it) ? lifeLock(it) + ' · ' : '') + wonS(it.price) + '원');   // 아직 못 사는 것: 열리는 주차와 값
  const buy = (price, fn, label) => btn(label || won(price), 'main', () => { if (fn()) { SFX.buy(); floatText('−' + won(price), 'minus'); re(); } }, G.money < price ? `${wonS(price)}원 · 부족` : '');
  const card = (icon, it, state, foot) => h('div', { class: 'lcard ' + state, tip: `<div class="tt-name">${it.name}</div><div class="tt-desc">${it.desc}</div>` }, h('div', { class: 'lc-top' }, icon, h('b', null, it.name)), h('div', { class: 'lc-desc' }, it.desc), foot);
  let body, title;
  if (tab === 'furn') {
    title = `가구 ${G.room.length}/${ROOM.length} · 사 두면 이번 판이 끝날 때까지 간다`;
    body = h('div', { class: 'lgrid c4' }, ROOM.slice().sort((a, b) => a.tier - b.tier || a.price - b.price).map((it) => { const own = G.room.includes(it.id), locked = it.tier > G.house, wl = lifeLock(it);
      return card(ico('room', it.id), it, own ? 'own' : locked || wl ? 'lock' : '', own ? tag('들임') : locked ? tag(`${HOUSES[it.tier].name}부터 · ${wonS(it.price)}원`) : wl ? soon(it) : btn(won(it.price), 'main', () => { if (!buyRoom(it.id)) return; SFX.buy(); floatText('−' + won(it.price), 'minus');
        if (it.opens) { closeModal(w); rerender(); SFX.bigwin(); const m = modal(h('div', null, h('p', { class: 'p', html: `<b>${VENUES[it.opens].name}</b>가 열렸다. ${VENUES[it.opens].new}<br>방에 놓인 컴퓨터를 누르면 들어간다.` }), h('div', { class: 'row end' }, btn('알겠다', 'main', () => closeModal(m)))), { title: '새로 열린 곳' }); } else re(); }, G.money < it.price ? `${wonS(it.price)}원 · 부족` : '')); }));
  } else if (tab === 'wear') {
    title = `옷 · 장신구 ${G.fashion.length}/${FASHION.length} · 같은 세트를 모으면 덤이 붙는다`;
    const piece = (it) => { const own = G.fashion.includes(it.id), wl = lifeLock(it); return card(ico(it.b || 'fashion', it.id), it, own ? 'own' : wl ? 'lock' : '', own ? tag(it.kind === 'outfit' && it.lv === outfitLevel() ? '입는 중' : '가짐') : wl ? soon(it) : buy(it.price, () => buyFashion(it.id))); };
    const rows = FASHION_SETS.map((st) => { const n = setOwned(st.id);
      return h('div', { class: 'lset' + (n >= 3 ? ' full' : n >= 2 ? ' half' : '') }, h('div', { class: 'lset-head' }, h('b', null, st.name), h('i', null, `${n}/3`), h('span', { class: n >= 2 ? 'on' : '' }, `2개 · ${st.desc2}`), h('span', { class: n >= 3 ? 'on' : '' }, `3개 · ${st.desc3}`)), FASHION.filter((it) => it.set === st.id).map(piece)); });
    const solo = FASHION.filter((it) => !it.set); if (solo.length) rows.push(h('div', { class: 'lset' }, h('div', { class: 'lset-head' }, h('b', null, '따로 파는 것'), h('span', null, '세트 덤 없음')), solo.map(piece)));
    body = h('div', { class: 'lsets' }, rows);
  } else if (tab === 'car') {
    title = (G.car ? `타는 차: ${CARS[carIndex()].name}` : '차가 없다') + ' · 한 대만 탄다(더 좋은 차를 사면 바뀐다)';
    body = h('div', { class: 'lgrid c3' }, CARS.map((it, i) => { const ci = carIndex(); return card(spr('sprites', 'cars', it.id, 32, 32, () => ico('life', 'carkey', 1)), it, i === ci ? 'own' : i < ci || lifeLock(it) ? 'lock' : '', i === ci ? tag('타는 중') : i < ci ? tag('지난 차') : lifeLock(it) ? soon(it) : buy(it.price, () => buyCar(it.id))); }));
  } else {
    title = `지금 집: ${HOUSES[G.house].name} · 차례로 옮겨 간다`;
    body = h('div', { class: 'lgrid c3' }, HOUSES.map((it, i) => card(ico('life', 'house', 1), it, i === G.house ? 'own' : i < G.house ? 'lock' : i > G.house + 1 || lifeLock(it) ? 'later' : '', i === G.house ? tag('사는 중') : i < G.house ? tag('떠난 집') : i === G.house + 1 && !lifeLock(it) ? buy(it.price, () => { const ok = buyHouse(); if (ok) { SFX.bigwin(); confetti(30); toast(`${it.name}으로 이사했다`); } return ok; }) : soon(it))));
  }
  const w = modal(h('div', { class: 'life' },
    h('div', { class: 'life-head' }, h('div', { class: 'tabs' }, LIFE_TABS.map(([id, name]) => { const b = h('button', { class: 'tab' + (id === tab ? ' on' : '') }, name); b.onclick = () => { SFX.click(); closeModal(w); lifeBox(id); }; return b; })), h('span', { class: 'life-money' }, '가진 돈 ', h('b', null, won(G.money)))),
    h('div', { class: 'hint' }, title), h('div', { class: 'life-body' }, body),
    h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)))), { title: '살림', cls: 'xwide life-modal' });
  if (scroll) $('#overlay .life-body').scrollTop = scroll;
  firstVisit('room');
}
function omikuji() {
  const r = omikujiDraw(); if (!r) return;
  SFX.tick(); const great = r.id === 'great', bad = r.id === 'bad' || r.id === 'worst';
  const w = modal(h('div', { class: 'omi' }, h('div', { class: 'omi-name ' + (great ? 'great' : bad ? 'bad' : '') }, r.name), h('p', { class: 'p center', html: r.text }), r.extra ? h('p', { class: 'hint hot center' }, r.extra) : null,
    h('div', { class: 'row center' }, btn('알겠다', 'main', () => { closeModal(w); rerender(); }))), { title: '운세 뽑기', lock: true });
  great ? (SFX.bigwin(), confetti(40)) : bad ? SFX.lose() : SFX.win();
  hud();
}
// 일한다(화면): 일당과 덤(점심값 복권)을 알린다
function doWork(id) {
  const w = work(id); if (!w) return;
  SFX.coin(); floatText('+' + won(w), 'plus');
  if (G.cvsJust) { G.cvsJust = false; save(); SFX.win(); const m = modal(h('div', null, h('div', { class: 'boki-row' }, mascot('happy', 64), h('div', { class: 'boki-say', html: '편의점 사장님이 얼굴을 익혔다냥. 이제 <b>매대</b>에서 하루에 하나씩 물건을 살 수 있고, 일당 대신 <b>물건</b>으로 받을 수도 있어.' })), h('div', { class: 'row center' }, btn('알겠다', 'main', () => { closeModal(m); rerender(); }))), { title: '편의점 매대가 열렸다', lock: true }); }
  const x = G.workExtra; if (x) toast(x.lunch ? `점심값 복권 「${x.name}」 당첨 +${won(x.lunch)}` : `점심값 복권 「${x.name}」 — 꽝`);
  rerender();
}
// 일자리 · 편의점: 일을 고르고(편의점은 일당 대신 물건으로도), 매대에서 치트를 산다
function jobBox() {
  ST.cvsDay = G.week * 10 + G.day;
  const lv = catLv('work'), open = cvsOpen(), full = G.cheats.length >= cheatSlots();
  const re = () => { closeModal(w); rerender(); jobBox(); };
  const chip = (id) => h('span', { class: 'cv-item', tip: cheatTip(id) }, cheatIco(id, 0.5), cheatDef(id).name);
  const jobRows = JOBS.map((j) => { const ok = lv >= j.lv, off = G.works >= workMax() ? '오늘은 했다' : G.stamina < jobCost(j) ? '체력 부족' : '';
    return h('div', { class: 'room-row' + (ok ? '' : ' lock') }, ico('venue', 'job', 1), h('div', { class: 'm-name' }, h('b', null, j.name), h('span', { class: 'plus' }, ok ? `${j.desc} · 체력 ${jobCost(j)}` : `노동 숙련 ${j.lv}단계에 열린다`)),
      ok ? btn('+' + won(jobWage(j)), 'main', () => { closeModal(w); doWork(j.id); }, off) : h('span', { class: 'room-own' }, '잠김')); });
  // 편의점 알바의 보수를 물건으로
  const offer = open ? h('div', { class: 'panel cv' }, h('div', { class: 'lbl' }, '편의점 알바 — 일당 대신 물건으로 받기'),
    G.cvs.offer.some(Boolean) ? G.cvs.offer.map((id, k) => (id ? h('div', { class: 'kv' }, chip(id), btn('이걸로 받는다', '', () => { const got = workForItem(k); if (got) { SFX.buy(); toast(`일당 대신 「${cheatDef(got).name}」을 받았다`); re(); } }, full ? '치트 칸 가득' : G.works >= workMax() ? '오늘은 했다' : G.stamina < jobCost(JOBS[0]) ? '체력 부족' : '')) : null)) : h('div', { class: 'hint' }, '오늘 물건은 다 나갔다.')) : null;
  const left = cvsLeft();
  const shelf = open ? h('div', { class: 'panel cv' }, h('div', { class: 'lbl' }, `매대 — 늘 같은 물건, 하루에 ${CVS.buy}개만(체력 안 듦)`),
    !left ? h('div', { class: 'hint' }, '오늘은 하나 샀다. 내일 물건이 바뀐다.') : G.cvs.shelf.some(Boolean) ? G.cvs.shelf.map((id, k) => (id ? h('div', { class: 'kv' }, chip(id), btn(won(cvsPrice(id)), 'main', () => { const p = cvsPrice(id); if (cvsBuy(k)) { SFX.buy(); floatText('−' + won(p), 'minus'); re(); } }, full ? '치트 칸 가득' : G.money < cvsPrice(id) ? '돈 부족' : '')) : null)) : h('div', { class: 'hint' }, '오늘은 다 팔렸다.'))
    : h('div', { class: 'panel cv' }, h('div', { class: 'lbl' }, '매대 — 아직 닫혀 있다'), h('div', { class: 'hint', html: `편의점 알바를 <b>${CVS.need}번</b> 하면 사장님이 물건(치트)을 내준다. 지금 <b>${G.cvsWorks || 0}/${CVS.need}번</b>.` }));
  const w = modal(h('div', { class: 'jobs two' },
    h('div', { class: 'col-l' }, h('div', { class: 'hint' }, `노동 숙련 ${lv}단계 · 오늘 ${G.works}/${workMax()}번 · 성실 +${gritStat()}%`), jobRows,
      h('div', { class: 'lbl' }, '자격증 — 따 두면 이번 판 내내 일당이 오른다'), h('div', { class: 'lic-list' }, LICENSES.map((l) => { const lock = licLock(l.id), own = (G.lic || []).includes(l.id); return h('div', { class: 'lic' + (own ? ' own' : '') }, h('b', null, l.name), h('span', { class: 'plus' }, `성실 +${l.wage}`), own ? h('span', { class: 'room-own' }, '땄다') : btn(wonS(licPrice(l.id)) + '원', 'main', () => { if (buyLicense(l.id)) { SFX.buy(); floatText('−' + won(licPrice(l.id)), 'minus'); re(); } }, lock)); }))),
    h('div', { class: 'col-r' }, offer, shelf, h('div', { class: 'hint' }, `치트 ${G.cheats.length}/${cheatSlots()}칸. 아랫줄에서 눌러 쓴다.`), h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w))))), { title: '일자리 · 편의점', cls: 'xwide' });
}
// 숙련 · 테크트리: 네 갈래의 단계와 열린 것
function growBox() {
  const statV = { work: `성실 +${gritStat()}%`, lotto: `복권 확률 ×${lottoLuck().toFixed(2)}`, gamble: `도박 한도 ×${gambleLimit().toFixed(1)}`, invest: `안목 +${eyeStat()}%` };
  const w = modal(h('div', { class: 'grow' },
    h('div', { class: 'grow-cols' }, Object.keys(CATS).map((c) => { const lv = catLv(c), nx = catNext(c);
      return h('div', { class: 'grow-col c-' + c }, h('div', { class: 'grow-head' }, h('b', null, CATS[c].name), h('span', null, `${lv}단계`)), h('div', { class: 'grow-desc' }, CATS[c].desc), h('div', { class: 'grow-stat' }, statV[c]),
        h('div', { class: 'grow-bar' }, h('i', { style: { width: (nx ? Math.round((catXp(c) - CAT_XP[lv - 1]) / (CAT_XP[lv] - CAT_XP[lv - 1]) * 100) : 100) + '%' } })),
        h('div', { class: 'grow-next' }, nx ? `다음 단계까지 ${nx}번 (${CATS[c].what})` : '끝까지 올렸다'),
        TECH[c].map((t, i) => h('div', { class: 'grow-node' + (i < lv ? ' on' : '') + (i === lv ? ' next' : '') }, h('i', null, i + 1), h('span', null, t)))); })),
    h('div', { class: 'hint center' }, '그 갈래에서 놀수록 숙련이 오른다. 숙련은 이번 판 안에서만 간다(다음 판에도 가는 것은 복이의 스킬).'),
    h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)))), { title: '숙련 · 테크트리', cls: 'xwide' });
}
// 동네 사람들: 이번 주 의뢰 · 호감 · 라이벌
function townBox() {
  const q = G.quest, R = G.rival, hearts = Object.entries(G.hearts || {});
  const w = modal(h('div', { class: 'town' },
    h('div', { class: 'panel' + (q.done ? ' news good' : '') }, h('div', { class: 'lbl' }, `이번 주 의뢰 · ${q.who}`), h('div', { class: 'kv' }, h('span', null, q.text), h('b', null, q.done ? '해결' : `${q.got}/${q.need}`)), h('div', { class: 'kv' }, h('span', null, '사례'), h('b', { class: 'plus' }, '+' + won(q.reward))),
      h('div', { class: 'hint' }, `같은 사람의 의뢰를 ${QUEST.giftEvery}번 들어주면 선물(치트)을 준다. 일요일 밤까지.`)),
    hearts.length ? h('div', { class: 'panel' }, h('div', { class: 'lbl' }, '호감'), hearts.map(([who, n]) => h('div', { class: 'kv' }, h('span', null, who), h('b', { class: 'hearts' }, '♥'.repeat(Math.min(n, 9)))))) : null,
    R ? h('div', { class: 'panel' }, h('div', { class: 'lbl' }, `라이벌 · ${R.name}`), h('div', { class: 'kv' }, h('span', null, '이번 주에 내가 딴 돈'), h('b', null, wonC(weekWon()))), h('div', { class: 'kv' }, h('span', null, '상대가 어젯밤까지 딴 돈'), h('b', { class: weekWon() > rivalSoFar() ? 'plus' : 'minus' }, wonC(rivalSoFar()))),
      h('div', { class: 'hint' }, `일요일 밤에 더 많이 딴 쪽이 이긴다. 이기면 ${won(round100(baseTarget(G.week) * RIVAL.prize))}과 멸치 ${RIVAL.fish}마리.`)) : h('div', { class: 'hint center' }, `라이벌은 ${RIVAL.from}주차부터 나타난다.`),
    h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)))), { title: '동네 사람들' });
}
// 이번 주의 계약: 둘 중 하나를 맺거나 그냥 넘긴다
function contractBox(next) {
  const done = () => { closeModal(w); next(); };
  const w = modal(h('div', { class: 'call' },
    h('div', { class: 'boki-row' }, mascot('point', 64), h('div', { class: 'boki-say', html: '이번 주의 <b>계약</b>이다냥. 좋은 것과 대가가 한 쌍이야. 싫으면 그냥 넘겨도 돼.' })),
    h('div', { class: 'call-row' }, G.contractOffer.map((id) => { const c = CONTRACTS.find((x) => x.id === id); return h('div', { class: 'scard call-card con-card' }, h('div', { class: 'scard-name' }, c.name), h('div', { class: 'con-good' }, c.good), h('div', { class: 'con-bad' }, c.bad), btn('맺는다', 'main', () => { if (contractTake(id)) { SFX.buy(); done(); } })); })),
    h('div', { class: 'row center' }, btn('그냥 넘긴다', '', () => { contractSkip(); done(); }))), { title: `${G.week}주차 · 이번 주의 계약`, lock: true, wide: true });
}
// 토요일 아침의 전화: 제안 셋 중 하나를 받거나 끊는다
function callBox() {
  const who = chapterNow().who, L = baseLimit();
  if (!G.callSeen) { G.callSeen = true; save(); SFX.tick(); cutOverlay(callCuts(who), callBox); return; }   // 판에서 처음 걸려 온 전화는 컷신부터
  const done = (r) => { closeModal(w); if (r) { SFX.buy(); const m = modal(h('div', null, h('p', { class: 'p center' }, r.msg), h('div', { class: 'row center' }, btn('알겠다', 'main', () => { closeModal(m); rerender(); }))), { title: '거래 성사', lock: true }); } else rerender(); };
  const w = modal(h('div', { class: 'call' },
    h('p', { class: 'p center', html: `「일요일이 코앞이지? 목표는 <b>${won(target())}</b>이야. 제안이 있는데.」` }),
    h('div', { class: 'call-row' }, G.call.offers.map((id) => { const o = CALL_OFFERS.find((x) => x.id === id); return h('div', { class: 'scard call-card' }, h('div', { class: 'scard-name' }, o.name), h('div', { class: 'scard-desc', html: o.desc(L) }), btn('받는다', 'main', () => done(callTake(id)))); })),
    h('div', { class: 'row center' }, btn('됐다, 끊는다', '', () => { callSkip(); done(null); }))), { title: `따르릉 — ${who}의 전화`, lock: true, wide: true });
  SFX.tick();
}
function hubCoach() {
  if (G.tut && G.tut.on && G.week > 1) tutOff();   // 길잡이는 첫 주까지만
  if (!['hub', 'street'].includes(SCREEN) || !G.tut || !G.tut.on || G.phase !== 'hub') { coach(null); return; }
  tutAdvance();
  const st = TUT_STEPS[G.tut.step], tag = `<i>${BOKI.name}의 길잡이 ${G.tut.step + 1}/${TUT_STEPS.length}</i> `;
  if (SCREEN === 'hub') {
    if (st.target === 'end') coach($('#ctx [data-act="end"]'), tag + st.text, tutOff);
    else coach($('#ctx [data-act="street"]'), tag + (lottoOnly() ? '여기가 네 방이다냥. <b>복권방</b>에 가서 긁고, 로또도 걸고, 알바도 거기서 구해.' : '여기가 네 방이다냥. <b>거리로 나가면</b> 복권방과 가게들이 있어.'), tutOff);
  } else if (st.target === 'end') coach($('#ctx [data-act="home"]'), tag + '<b>집으로</b> 돌아가서 하루를 마치자냥.', tutOff);
  else coach($(`#screen .vcard[data-venue="${st.target}"]`), tag + st.text, tutOff);
}
function endDayAsk() {
  if (G.stamina <= 0 && !stuck()) { runNight(); return; }
  const w = modal(h('div', null, h('p', { class: 'p', html: G.stamina > 0 ? `체력이 <b>${G.stamina}</b> 남았다. 남은 체력은 내일로 넘어가지 않는다.` : '오늘은 더 할 수 있는 일이 없다.' }),
    G.day < 6 ? h('p', { class: 'hint', html: '주말까지 넘기면 알바만 하면서 일요일 밤 결산까지 건너뛴다.' }) : null,
    h('div', { class: 'row end' }, btn('그만둔다', '', () => closeModal(w)), G.day < 6 ? btn('주말까지 넘긴다', '', () => { closeModal(w); runNight(true); }) : null, btn('잔다', 'main', () => { closeModal(w); runNight(); }))), { title: '하루 마치기' });
}
function weekIntro() {
  const opened = G.week > 1 && G.skip !== G.week ? Object.keys(UNLOCK_WEEK).filter((id) => UNLOCK_WEEK[id] === G.week && !(id === 'shop' && skill('backdoor'))) : [];
  const boss = bossRule(), cal = calNow(), nb = !boss ? nextBoss() : 0, nbr = nb && nb <= G.week + 1 ? bossRule(nb) : null;
  const news = opened.length || boardNew() || boss || cal || nbr || G.week > 1;
  const start = () => { closeModal(w); const next = () => { G.phase = 'morning'; save(); rerender(); }; if (G.contractOffer && G.contractOffer.length) contractBox(next); else next(); };
  // 왼쪽: 목표와 내 형편. 새로 열린 곳 · 판갈이가 있으면 오른쪽에 따로 둔다(한 줄로 쌓으면 화면을 넘는다)
  const left = h('div', { class: 'col wi-main' },
    h('div', { class: 'intro-big' }, won(target())), h('div', { class: 'p center' }, '일요일 밤까지 이 돈을 만들어야 한다.'),
    h('div', { class: 'kv' }, h('span', null, '가진 돈'), h('b', null, won(G.money))),
    h('div', { class: 'kv' }, h('span', null, '1회 구매 한도'), h('b', null, won(limit()))),
    h('div', { class: 'kv' }, h('span', null, '알바 일당'), h('b', null, won(workWage()))),
    h('div', { class: 'kv', tip: '<div class="tt-name">한 방 상한</div><div class="tt-desc">한 번에 받을 수 있는 당첨금은 여기까지다. 큰 판은 뒤 장에서 열린다.</div>' }, h('span', null, '한 방 상한'), h('b', null, won(winCap()))),
    !G.endless && cpStart(G.week) ? h('div', { class: 'hint center' }, G.week > 1 ? `새 장의 시작. 이 장에서 파산하면 여기로 돌아온다(목숨 ${G.cpLives == null ? CP.lives : G.cpLives}/${CP.lives}).` : '첫 장에서 파산하면 처음부터 다시 한다. 둘째 장부터는 그 장의 처음으로 돌아온다.') : null,
    G.week === 1 ? h('div', { class: 'hint center', html: '1장은 <b>복권방 편</b>이다. 살짝 긁으면 <b>공</b>만 보이고, 반 넘게 긁어야 열린다. <b>검은 공</b>은 벌점일 수도 당첨일 수도 있다. 꽝일 것 같으면 아래 <b>치트 칸의 도구</b>를 긁는 중에 누른다. 다른 가게는 장이 넘어가면 열린다.' }) : null,
    !G.endless && chapterAt(G.week) ? h('div', { class: 'hint hot center' }, `${chapterNow().name} 주. 이번만 넘기면 ${chapterNow().who}와의 셈이 끝난다.`) : isBoss() ? h('div', { class: 'hint hot center' }, '대목 주. 목표가 평소보다 크다.') : null,
    G.potGift ? h('div', { class: 'kv' }, h('span', null, '탐욕의 항아리'), h('b', { class: 'plus' }, '+' + won(G.potGift))) : null,
    G.heat ? h('div', { class: 'hint center' }, `빚 ${G.heat}등급 · 목표 +${Math.round(HEAT.target * G.heat * 100)}%`) : null,
    h('div', { class: 'row center' }, btn('시작한다', 'main', start)));
  const right = news ? h('div', { class: 'col wi-news' },
    boss ? h('div', { class: 'panel news ' + (boss.good ? 'good' : 'bad') }, h('div', { class: 'lbl' }, `대목 주 · 목표 ${chapterAt(G.week) ? FLOW.chapMult : FLOW.bossMult}배`), h('div', { class: 'newv' }, h('b', null, boss.name), h('span', { html: boss.desc }))) : null,
    cal ? h('div', { class: 'panel news good' }, h('div', { class: 'lbl' }, `${monthOf()}월의 행사`), h('div', { class: 'newv' }, h('b', null, cal.name), h('span', { html: cal.desc + (G.calGift ? ` <b>+${won(G.calGift)}</b>` : '') }))) : null,
    nbr ? h('div', { class: 'panel news' }, h('div', { class: 'lbl' }, '다음 주는 대목'), h('div', { class: 'newv' }, h('b', null, nbr.name), h('span', { html: nbr.desc + ` 목표는 <b>${wonS(baseTarget(nb))}원</b>.` }))) : null,
    opened.length ? h('div', { class: 'boki-row' }, mascot(opened.includes('shop') ? 'point' : 'happy', 64), h('div', { class: 'boki-say', html: opened.includes('shop') ? '약속한 <b>암시장</b>이다냥. 유물로 확률을 네 쪽으로 기울여.' : '새로 열린 곳이 있다냥. 거리에서 <b>N</b> 표시를 찾아 봐.' })) : null,
    opened.length ? h('div', { class: 'panel news good' }, h('div', { class: 'lbl' }, '새로 열린 곳'), opened.map((id) => h('div', { class: 'newv' }, h('b', null, VENUES[id].name), h('span', null, VENUES[id].new)))) : null,
    G.week > 1 && G.quest ? h('div', { class: 'panel news' }, h('div', { class: 'lbl' }, '동네 사람들'), h('div', { class: 'newv' }, h('b', null, G.quest.who), h('span', null, `「${G.quest.text}」 · 사례 ${wonS(G.quest.reward)}원`)), G.rival ? h('div', { class: 'newv' }, h('b', null, '라이벌'), h('span', null, `${G.rival.name} — 이번 주에 더 많이 따면 상금`)) : null) : null,
    boardNew() ? h('div', { class: 'panel news board' }, h('div', { class: 'lbl' }, '복권방 판갈이'), h('div', { class: 'newv' }, h('b', null, boardName()), h('span', null, `${wonS(boardTickets()[0].price)}원 ~ ${wonS(boardTickets()[4].price)}원짜리 다섯 장 · 도장은 새로 모은다${G.scratch.carry ? `(소개로 ${G.scratch.carry}개 받고 시작)` : ''}`))) : null) : null;
  const w = modal(h('div', { class: 'intro' + (news ? ' wi-two' : '') }, left, right), { title: `${G.week}주차 목표`, lock: true, wide: !!news });
  SFX.morning();
}
function morning() {
  const ev = eventDef();
  const after = () => { if (G.call && !G.call.done) callBox(); else hubCoach(); };
  const news = (G.scratch.news || []);
  if (!ev && !news.length && !G.onsenMorning && !G.morningPension && !G.morningDividend && !G.morningRent && !(G.week === 1 && G.day === 0)) { G.phase = 'hub'; save(); if (G.day) toast(`${DAYS[G.day]}요일 아침`); after(); return; }
  const w = modal(h('div', { class: 'intro' },
    ev ? h('div', { class: 'panel news ' + (ev.good ? 'good' : 'bad') }, h('div', { class: 'lbl' }, '오늘의 소식'), h('div', { class: 'news-name' }, ev.name), h('div', { class: 'news-desc' }, ev.desc)) : null,
    G.morningPension ? h('div', { class: 'kv' }, h('span', null, '연금 입금'), h('b', { class: 'plus' }, '+' + won(G.morningPension))) : null,
    G.morningDividend ? h('div', { class: 'kv' }, h('span', null, '배당 입금'), h('b', { class: 'plus' }, '+' + won(G.morningDividend))) : null,
    G.morningRent ? h('div', { class: 'kv' }, h('span', null, '가게 · 임대 수입'), h('b', { class: 'plus' }, '+' + won(G.morningRent))) : null,
    G.onsenMorning ? h('div', { class: 'onsen' }, (() => { const im = h('img', { src: 'assets/art/onsen/onsen.png', width: 256, height: 144, class: 'onsen-art', alt: '' }); im.onerror = () => im.replaceWith(ico('life', 'onsen', 2)); return im; })(), h('div', { class: 'p center', html: '온천에 다녀왔다. 카피바라 옆자리였다.<br><b>체력 +2 · 오늘 행운 +15%</b>' })) : null,
    news.length ? h('div', { class: 'panel' }, h('div', { class: 'lbl' }, '복권방 소식'), news.map((n) => h('div', { class: 'news-desc' }, n))) : null,
    (G.week === 1 && G.day === 0) ? h('div', { class: 'p', html: '복권 한 번에 <b>체력 1</b>. 체력을 다 쓰면 <b>하루 마치기</b>.<br>' + (G.tut.on ? '처음이니 <b>길잡이</b>가 하나씩 짚어 준다.' : `<b>편의점 알바</b>는 잃을 일이 없는 돈이다. 확률을 사는 <b>암시장</b>은 ${UNLOCK_WEEK.shop}주차에 열린다.`) }) : null,
    h('div', { class: 'row center' }, btn('나간다', 'main', () => { G.phase = 'hub'; G.morningPension = G.morningDividend = G.morningRent = 0; G.scratch.news = []; G.onsenMorning = false; save(); closeModal(w); after(); }))), { title: `${G.week}주차 · ${DAYS[G.day]}요일 아침`, lock: true });
  if (G.morningPension || G.morningDividend || G.morningRent) SFX.coin();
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
// 암시장: 팩을 사서 뜯고, 나온 것 가운데 고른다
function packCard(st, i) {
  if (st.sold) return h('div', { class: 'scard sold' }, h('div', { class: 'sold-t' }, '팔림'));
  const d = packDef(st.id), price = packPrice(st.id);
  return h('div', { class: 'scard pack' }, h('div', { class: 'scard-kind' }, { relic: '유물 · 계속 간다', cheat: '치트 · 한 번', cert: '자격증 · 숙련' }[d.type]),
    h('i', { class: 'pack-art p-' + d.type }, h('b', null, d.show), h('span', null, '장')), h('div', { class: 'scard-name' }, d.name), h('div', { class: 'scard-desc', html: d.desc }),
    btn(scripTag(price), 'main', () => { if (packOpen(i)) { SFX.buy(); floatText(`암표 −${price}`, 'minus'); rerender(); } }, (G.scrip || 0) < price ? `암표 ${price}장` : ''));
}
function packBox() {
  const o = G.shop.open; if (!o) return;
  const re = () => { closeModal(w); hud(); if (G.shop.open) packBox(); else rerender(); };
  const take = (k, replace) => { if (packTake(k, replace)) { SFX.buy(); re(); } };
  const card = (id, k) => {
    if (id == null) return h('div', { class: 'scard sold' }, h('div', { class: 'sold-t' }, '골랐다'));
    if (o.type === 'relic') { const d = relicDef(id), full = G.relics.length >= relicSlots();
      return h('div', { class: 'scard rar-b-' + d.rar }, h('div', { class: 'scard-kind', html: `<span class="rar rar-${d.rar}">${RARITY[d.rar].ko}</span> ${TAGS[d.tag]}` }), relicIco(id, 2), h('div', { class: 'scard-name' }, d.name), h('div', { class: 'scard-desc', html: d.desc }),
        btn(full ? '바꿔 든다' : '고른다', 'main', () => { if (!full) return take(k);
          const m = modal(h('div', null, h('p', { class: 'p' }, '유물 칸이 가득 찼다. 버릴 유물을 고른다.'), h('div', { class: 'row center wrap' }, G.relics.map((rid) => { const b = h('button', { class: 'slot rar-b-' + relicDef(rid).rar, tip: relicTip(rid) }, relicIco(rid)); b.onclick = () => { closeModal(m); take(k, rid); }; return b; })), h('div', { class: 'row end' }, btn('그만둔다', '', () => closeModal(m)))), { title: '유물 바꾸기' }); }, has(id) ? '이미 있다' : '')); }
    if (o.type === 'cheat') { const d = cheatDef(id);
      return h('div', { class: 'scard cheat' }, h('div', { class: 'scard-kind' }, '치트 · 한 번'), cheatIco(id, 2), h('div', { class: 'scard-name' }, d.name), h('div', { class: 'scard-desc', html: d.desc }), btn('고른다', 'main', () => take(k), G.cheats.length >= cheatSlots() ? '치트 칸 가득' : '')); }
    const c = CERTS.find((x) => x.id === id), lv = catLv(c.cat), after = CAT_XP.filter((n) => catXp(c.cat) + c.xp >= n).length;
    return h('div', { class: 'scard cert c-' + c.cat }, h('div', { class: 'scard-kind' }, `자격증 · ${CATS[c.cat].name}`), h('i', { class: 'cert-art' }, CATS[c.cat].name), h('div', { class: 'scard-name' }, c.name), h('div', { class: 'scard-desc', html: `${CATS[c.cat].name} 숙련 <b>+${c.xp}</b><br>${lv}단계 → ${after > lv ? `<b>${after}단계</b>` : `${lv}단계(다음까지 ${Math.max(0, catNext(c.cat) - c.xp)})`}` }), btn('고른다', 'main', () => take(k)));
  };
  const w = modal(h('div', { class: 'packbox' }, h('p', { class: 'p center', html: `<b>${o.left}개</b>를 고른다. 마음에 드는 게 없으면 그만 골라도 된다.` }), h('div', { class: 'shop-row' }, o.options.map(card)),
    h('div', { class: 'row center' }, btn('그만 고른다', '', () => { packSkip(); closeModal(w); rerender(); }))), { title: `${o.name} 개봉`, lock: true, cls: 'xwide' });
  SFX.reveal();
}
SCREENS.shop = (root) => {
  ST.shopDay = G.week * 10 + G.day; if (G.tut && !G.tut.shop) { G.tut.shop = true; save(); }
  const rp = rerollPrice();
  root.append(venueHead('암시장', `가진 암표 <b>${G.scrip || 0}장</b> · 팩을 사서 <b>뜯고</b> 고른다 · 암표는 주를 넘기거나 도전 · 의뢰로 번다`),
    h('div', { class: 'vbody shop' }, h('div', { class: 'shop-row six' }, (G.shop.packs || []).map(packCard)),
      h('div', { class: 'row end' }, h('span', { class: 'hint' }, `유물 ${G.relics.length}/${relicSlots()} · 치트 ${G.cheats.length}/${cheatSlots()} · 아랫줄 유물을 누르면 팔 수 있다`), btn(rp ? ['물건 바꾸기 · ', scripTag(rp)] : '물건 바꾸기 · 공짜', '', () => { if (shopReroll()) { SFX.buy(); rerender(); } }, (G.scrip || 0) < rp ? '암표 부족' : ''))));
  firstVisit('shop');
  if (G.shop.open) packBox();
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
    if (st.kind === 'toto') await showToto(stage, st, addCash);
    if (st.kind === 'second') await showSecond(stage, st, addCash);
    if (st.kind === 'bank') { stage.append(h('div', { class: 'draw' }, h('div', { class: 'draw-title' }, '은행 정산'), st.interest ? h('div', { class: 'kv' }, h('span', null, '마이너스 통장 이자'), h('b', { class: 'minus' }, '빚 +' + won(st.interest))) : null, st.save ? h('div', { class: 'kv' }, h('span', null, '예금 이자'), h('b', { class: 'plus' }, '예금 +' + won(st.save))) : null, st.up ? h('div', { class: 'kv' }, h('span', null, '신용'), h('b', { class: st.up > 0 ? 'plus' : 'minus' }, `${st.credit}단계 (${st.up > 0 ? '한 단계 올랐다' : '한 단계 내려갔다'})`)) : null)); SFX.tick(); }
    if (st.kind === 'saving') { stage.append(h('div', { class: 'night-quiet' }, mascot('happy', 64), h('div', null, st.label || '풍차 적금이 만기가 됐다'), h('div', { class: 'plus big' }, '+' + won(st.amount)))); SFX.coin(); addCash(st.amount); }
    if (st.kind === 'rival') await showRival(stage, st, addCash);
    if (st.kind === 'settle') await showSettle(stage, st, addCash);
    if (quick) await wait(900); else await nextClick(foot, st.kind === 'settle' ? (st.ok || st.bailout || st.nine ? '다음 주로' : '결과 보기') : '다음');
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
async function showRival(stage, st, addCash) {
  const box = h('div', { class: 'draw' }, h('div', { class: 'draw-title' }, `이번 주 당첨왕 — ${st.name}와 겨루기`), h('div', { class: 'kv' }, h('span', null, '상대가 딴 돈'), h('b', null, won(st.rival))), h('div', { class: 'kv' }, h('span', null, '내가 딴 돈'), h('b', { class: st.win ? 'plus' : 'minus' }, won(st.me))));
  stage.append(box); await wait(700);
  if (st.win) { box.append(h('div', { class: 'draw-total plus' }, `이겼다! 상금 +${won(st.prize)}`, st.fish ? h('span', { class: 'note' }, ['멸치 ', fishTag('+' + st.fish)]) : null)); SFX.win(); addCash(st.prize); }
  else { box.append(h('div', { class: 'draw-total dim-t' }, '이번 주는 졌다')); SFX.lose(); }
}
async function showToto(stage, st, addCash) {
  const rows = st.games.map((g) => ({ g, out: h('span', { class: 'line-out' }, '?') }));
  const box = h('div', { class: 'draw wide' }, h('div', { class: 'draw-title' }, '스포츠 토토 결과'), rows.map((x) => h('div', { class: 'line mline' }, h('b', { class: 'mname' }, x.g.a), h('span', { class: 'dim-t' }, 'vs'), h('b', { class: 'mname' }, x.g.b), x.out)));
  stage.append(box); await wait(500);
  for (const x of rows) { x.out.textContent = `${x.g.score[0]} : ${x.g.score[1]} · ${['홈 승', '무승부', '원정 승'][x.g.r]}`; x.out.classList.add('pop'); SFX.ball(); await wait(600); }
  for (const s of st.slips) box.append(h('div', { class: 'line pop' }, h('span', null, s.picks.map((k, i) => (k == null ? null : `${i + 1}경기 ${['승', '무', '패'][k]}`)).filter(Boolean).join(' · ')), h('span', { class: 'line-out ' + (s.hit ? 'plus' : 'dim-t') }, s.hit ? `적중 ×${s.odds.toFixed(2)} · +${won(s.payout)}` : '빗나감')));
  const cost = st.slips.reduce((a, s) => a + s.amount, 0), notes = st.slips.flatMap((s) => s.notes);
  if (st.total) { box.append(h('div', { class: 'draw-total plus' }, '+' + won(st.total))); celebrate(st.total, cost, notes); addCash(st.total); }
  else { box.append(h('div', { class: 'draw-total dim-t' }, '이번 주는 꽝')); mourn('꽝', '스포츠 토토'); }
}
// 로또 추첨 방송: 추첨기가 돌고, 공이 하나씩 굴러 나와 자리에 앉는다. 맞을 때마다 내 줄에 불이 들어오고, 많이 맞은 줄이 있으면 남은 공은 뜸을 들인다
async function showLotto(stage, d, addCash) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), fast = META.opt.fast ? 0.4 : 1;
  const cap = h('div', { class: 'ltv-cap' }), slots = d.balls.map(() => h('i', { class: 'lb big ltv-slot' }, '?')), drum = h('div', { class: 'ltv-drum' }, Array.from({ length: 10 }, (_, i) => h('i', { class: 'lb c' + (i % 5), style: { '--i': i, left: (10 + (i * 37) % 68) + 'px', top: (50 + (i * 23) % 32) + 'px' } })));
  const rows = d.results.map((r, i) => ({ r, m: 0, balls: r.line.nums.map((n) => h('i', { class: 'lb c' + Math.floor((n - 1) / 10) }, n)), cnt: h('b', { class: 'ltv-cnt' }, '0'), out: h('span', { class: 'line-out' }), name: LINE_NAMES[i] }));
  rows.forEach((x) => { x.el = h('div', { class: 'line' }, h('b', null, x.name), h('span', { class: 'lballs' }, x.balls), x.cnt, x.out); });
  const img = h('img', { class: 'ltv-bg', src: 'assets/cut/lottotv/lottotv.png', width: 640, height: 360, draggable: 'false', alt: '' }); img.onerror = () => img.remove();
  const box = h('div', { class: 'ltv' }, img,
    h('div', { class: 'ltv-top' }, h('i', { class: 'ltv-live' }, 'LIVE'), h('span', null, '럭키 로또 추첨 방송'), h('span', { class: 'ltv-pool' }, `1~${G.lotto.pool}번 가운데 ${d.balls.length}개`)),
    h('div', { class: 'ltv-body' }, h('div', { class: 'ltv-left' }, (() => { const m = h('img', { class: 'ltv-mach', src: 'assets/sprites/machines/lotto.png', width: 128, height: 128, draggable: 'false', alt: '' }); m.onerror = () => { m.remove(); box.classList.add('nomach'); }; return m; })(), drum, h('i', { class: 'ltv-chute' })),
      h('div', { class: 'ltv-right' }, h('div', { class: 'ltv-tray' }, slots), h('div', { class: 'lines scroll' }, rows.map((x) => x.el)))), cap);
  stage.append(box);
  cap.textContent = '토요일 밤, 추첨 방송을 시작합니다.'; drum.classList.add('roll'); await wait(1100);
  for (let k = 0; k < d.balls.length; k++) {
    const b = d.balls[k], last = k === d.balls.length - 1, top = Math.max(0, ...rows.map((x) => x.m)), tense = top >= 2 && k >= 2;
    cap.textContent = last ? '마지막 공입니다…' : tense ? `${k + 1}번째 공. ${top}개 맞은 줄이 있습니다…` : `${k + 1}번째 공!`;
    box.classList.toggle('tense', tense); drum.classList.add('roll'); slots[k].classList.add('rolling');
    const t0 = performance.now(), dur = (tense ? 1700 : 850) * fast;
    while (performance.now() - t0 < dur) { slots[k].textContent = 1 + ri(G.lotto.pool); SFX.tick(); await sleep(tense ? 95 : 60); }
    slots[k].textContent = b; slots[k].className = 'lb big ltv-slot pop c' + Math.floor((b - 1) / 10); SFX.ball();
    const hits = rows.filter((x) => x.r.line.nums.includes(b));
    hits.forEach((x) => { x.m++; x.balls[x.r.line.nums.indexOf(b)].classList.add('hit'); x.cnt.textContent = x.m; x.el.classList.remove('flash'); void x.el.offsetWidth; x.el.classList.add('flash'); });
    if (hits.length) { SFX.reveal(); const best = Math.max(...hits.map((x) => x.m)); cap.textContent = `${b}번 — ${hits.map((x) => x.name).join(' · ')}줄 맞았다!` + (best >= 3 ? ` ${best}개째!` : ''); box.classList.remove('hitfx'); void box.offsetWidth; box.classList.add('hitfx'); }
    else cap.textContent = `${b}번.`;
    await wait(hits.length ? 750 : 420);
  }
  drum.classList.remove('roll'); box.classList.remove('tense');
  rows.forEach((x) => { x.balls.forEach((el) => { if (!el.classList.contains('hit')) el.classList.add('dimmed'); }); x.out.textContent = x.r.prize ? won(x.r.prize) : '꽝'; x.out.classList.add(x.r.prize ? 'plus' : 'dim-t'); });
  if (d.payout) { cap.innerHTML = ''; cap.append(h('span', { class: 'plus' }, '당첨! +' + won(d.payout)), ...d.notes.map((n) => h('span', { class: 'note' }, n))); const cost = d.results.reduce((a, r) => a + r.line.cost, 0); celebrate(d.payout, cost, d.notes); addCash(d.payout); }
  else { cap.textContent = '이번 주는 꽝. 다음 주 이 시간에 다시 뵙겠습니다.'; mourn('꽝', '로또'); }
}
async function showSettle(stage, st, addCash) {
  const stamp = h('div', { class: 'stamp' });
  stage.append(h('div', { class: 'settle' }, ico('ui', 'debt', 2), h('div', { class: 'draw-title' }, `${chapterNow(st.week || G.week).who}${'이가'.charAt(((chapterNow(st.week || G.week).who.charCodeAt(chapterNow(st.week || G.week).who.length - 1) - 0xAC00) % 28) ? 0 : 1)} 문을 두드린다`),
    h('div', { class: 'kv' }, h('span', null, st.loan ? '이번 주 목표 + 사채' : '이번 주 목표'), h('b', null, won(st.target))),
    st.bankDue ? h('div', { class: 'kv' }, h('span', null, '그중 은행 빚(장 결산)'), h('b', { class: 'minus' }, won(st.bankDue))) : null,
    st.sold ? h('div', { class: 'kv' }, h('span', null, '거래소 포지션 정리'), h('b', { class: 'plus' }, '+' + won(st.sold))) : null,
    st.fromSave ? h('div', { class: 'kv' }, h('span', null, '예금에서 꺼냄'), h('b', { class: 'plus' }, '+' + won(st.fromSave))) : null,
    h('div', { class: 'kv' }, h('span', null, '가진 돈'), h('b', { class: st.ok ? 'plus' : 'minus' }, won(st.money))), stamp));
  await wait(900);
  stamp.textContent = st.ok ? '상환 완료' : st.bailout || st.nine ? '한 주 연장' : '파산'; stamp.classList.add('on', st.ok ? 'ok' : st.bailout || st.nine ? 'warn' : 'bad'); SFX.stamp();
  if (st.ok) { addCash(-st.target); await wait(300); SFX.win(); if (st.saver) { stage.firstChild.append(h('div', { class: 'hint hot center' }, `저축왕: 남은 돈의 10% +${won(st.saver)}`)); addCash(st.saver); } }
  else if (st.bailout) { addCash(-st.money); stage.firstChild.append(h('div', { class: 'hint hot center' }, '사채 연장서를 썼다. 가진 돈은 전부 가져갔다.')); }
  else if (st.nine) { addCash(-st.money); stage.firstChild.append(h('div', { class: 'boki-row' }, mascot('shock', 64), h('div', { class: 'boki-say', html: `<b>아홉 목숨</b> 하나를 썼다냥. 모자란 <b>${won(st.nine)}</b>은 다음 주 목표에 얹힌다.` }))); }
  else SFX.lose();
  if (st.fish || st.scrip) stage.firstChild.append(h('div', { class: 'hint center' }, st.fish ? [fishTag('+' + st.fish), ' 멸치 '] : null, st.scrip ? [scripTag('+' + st.scrip), ' 암표'] : null, '를 받았다'));
}

// ───────── 보상 ─────────
SCREENS.reward = (root) => {
  const r = G.reward; if (!r) { go('hub'); return; }
  const start = r.kind === 'start';
  const pickRelic = (i) => {
    if (G.relics.length < relicSlots()) { takeReward(i); SFX.buy(); go('hub'); return; }
    const w = modal(h('div', null, h('p', { class: 'p' }, '유물 칸이 가득 찼다. 버릴 유물을 고른다.'), h('div', { class: 'row center wrap' }, G.relics.map((id) => { const b = h('button', { class: 'slot rar-b-' + relicDef(id).rar, tip: relicTip(id) }, relicIco(id)); b.onclick = () => { closeModal(w); takeReward(i, id); SFX.buy(); go('hub'); }; return b; })), h('div', { class: 'row end' }, btn('그만둔다', '', () => closeModal(w)))), { title: '유물 바꾸기' });
  };
  root.append(h('div', { class: 'reward' }, h('div', { class: 'rw-title' }, start ? '복이가 주워 온 물건' : `${G.week - 1}주차를 넘겼다`), h('div', { class: 'rw-sub' }, start ? '셋 중 하나를 들고 시작한다냥.' : '사채업자가 기분이 좋다. 하나를 가져간다.'),
    h('div', { class: 'shop-row' }, r.options.map((id, i) => { const d = relicDef(id); return h('div', { class: 'scard rar-b-' + d.rar }, h('div', { class: 'scard-kind', html: `<span class="rar rar-${d.rar}">${RARITY[d.rar].ko}</span> ${TAGS[d.tag]}` }), relicIco(id, 2), h('div', { class: 'scard-name' }, d.name), h('div', { class: 'scard-desc', html: d.desc }), btn('가져간다', 'main', () => pickRelic(i))); }),
      r.cash ? h('div', { class: 'scard cash' }, h('div', { class: 'scard-kind' }, '현금'), ico('ui', 'won', 2), h('div', { class: 'scard-name' }, '+' + won(r.cash)), h('div', { class: 'scard-desc' }, '유물 대신 돈으로 받는다.'), btn('돈으로 받는다', '', () => { takeReward(-1); SFX.coin(); go('hub'); })) : null)));
  r.options.forEach((id) => { if (!META.seenRelics[id]) META.seenRelics[id] = 1; }); saveMeta();
};

// ───────── 끝 ─────────
function statRows() {
  const s = G.stats;
  return [['넘긴 주', (G.phase === 'over' ? G.week - 1 : G.week - 1) + '주'], ['복권 · 경주', s.plays + '번'], ['당첨', s.wins + '번'], ['당첨금 합계', won(s.won)], ['가장 큰 한 방', won(s.best)]].map(([a, b]) => h('div', { class: 'kv' }, h('span', null, a), h('b', null, b)));
}
// 이번 판에서 번 멸치와 새로 딴 업적(끝 화면)
function runMeta() {
  const got = (G.achJust || []).splice(0).map((id) => ACH.find((a) => a.id === id)).filter(Boolean);
  return h('div', { class: 'panel runmeta' }, h('div', { class: 'kv' }, h('span', null, '이번 판에서 번 멸치'), h('b', null, fishTag('+' + (G.fishRun || 0)))),
    got.length ? h('div', { class: 'lbl' }, '새로 딴 업적') : null, got.map((a) => h('div', { class: 'kv' }, h('span', null, a.name), h('b', { class: 'plus' }, a.desc))));
}
SCREENS.over = (root) => {
  root.append(h('div', { class: 'endscr bad' }, ico('ui', 'broke', 2), h('div', { class: 'end-title' }, '파산'), h('div', { class: 'rw-sub' }, `${G.week}주차 목표 ${won(target())}을 채우지 못했다.`),
    h('div', { class: 'row center top' }, h('div', { class: 'panel stats' }, statRows()), runMeta()), h('div', { class: 'row center' }, G.relics.map((id) => h('div', { class: 'slot rar-b-' + relicDef(id).rar, tip: relicTip(id) }, relicIco(id)))),
    h('div', { class: 'row center' }, (() => { const c = cpRead(); return c && c.lives > 0 && c.week > 1 ? btn(`${c.week}주차(이 장의 처음)로 · 목숨 ${c.lives}/${CP.lives}`, 'main', () => { if (cpRestore()) { shownMoney = null; ST.week = 0; go('hub'); } }) : null; })(), btn('타이틀로', '', () => { clearRun(); G = null; go('title'); }), btn(['복이의 스킬 ', fishTag(META.fish)], '', () => skillBox()), btn((() => { const c = cpRead(); return c && c.lives > 0 && c.week > 1 ? '처음부터 다시' : '다시 한다'; })(), 'main', () => { shownMoney = null; newRun(); ST.week = 0; go('pick'); }))));
  SFX.lose();
};
// 장 결산(FLOW.chapters의 주를 넘겼을 때): 끝낼지 이어 갈지 고른다
SCREENS.won = (root) => {
  const ch = chapterAt(G.chapter || G.week - 1) || CHAPTERS[0], last = ch === CHAPTERS[CHAPTERS.length - 1];
  const end = () => { runEndFish(false); G.phase = 'done'; save(); clearRun(); G = null; go('title'); };
  const on = () => { if (last) G.endless = true; G.phase = 'reward'; save(); go('reward'); };
  root.append(h('div', { class: 'endscr good' }, ico('ui', 'trophy', 2), h('div', { class: 'end-title' }, ch.name + '!'), h('div', { class: 'rw-sub' }, `${ch.w}주째. ${ch.text} 남은 돈 ${won(G.money)}.`),
    h('div', { class: 'row center top' }, h('div', { class: 'panel stats' }, statRows()), runMeta()),
    ch.next ? h('div', { class: 'boki-row' }, mascot('point', 64), h('div', { class: 'boki-say' }, ch.next + ' 계속할 거냥?')) : null,
    h('div', { class: 'row center' }, btn('여기서 끝낸다', '', end), btn(last ? '무한 모드로 계속한다' : `계속한다 · ${ch.w + 1}주차로`, 'main', on))));
  SFX.bigwin(); confetti(90);
  // 1년 결산을 처음 넘겼을 때: 마지막 이야기부터
  if (last && STORY.end && !META.story.end && !$('#overlay .cut-layer')) { META.story.end = 1; saveMeta(); cutOverlay(STORY.end(), () => {}); }
};
// ───────── 복이의 스킬(영구 성장) ─────────
const scripTag = (n) => h('span', { class: 'scrip' }, h('i'), String(n));
const fishTag = (n) => h('span', { class: 'fish' }, h('i'), String(n));
function skillBox(after, tab) {
  tab = tab || 'tail';
  const re = () => { w._onClose = null; closeModal(w); skillBox(after, tab); };
  const card = (d) => {
    const lv = skill(d.id), max = d.cost.length, c = skillCost(d.id);
    const miss = lv ? [] : skillNeed(d.id), nd = (d.need || []).map((n) => skillDef(n).name).join(' · ');
    // 카드는 모두 같은 크기: 머리 줄(이름 · 단계 점 | 배우기 단추나 상태) + 설명 세 줄
    const act = miss.length ? h('span', { class: 'sk-need', title: '먼저 배울 것: ' + nd }, '← ' + nd) : lv >= max ? h('span', { class: 'room-own' }, '다 배움') : (() => { const b = btn(fishTag(c), 'main', () => { if (buySkill(d.id)) { SFX.buy(); re(); } }, META.fish < c ? `멸치 ${c}` : ''); b._tip = `<div class="tt-name">${lv ? '한 단계 더 배운다' : '배운다'}</div><div class="tt-desc">멸치 ${c}마리</div>`; return b; })();
    return h('div', { class: 'sk' + (lv >= max ? ' full' : '') + (miss.length ? ' locked' : '') + (lv ? ' got' : '') },
      h('div', { class: 'sk-head' }, h('b', null, d.name), h('span', { class: 'pips' }, d.cost.map((_, i) => h('i', { class: i < lv ? 'on' : '' }))), d.mix && !miss.length ? h('em', null, d.mix) : null, h('span', { class: 'sk-act' }, act)),
      h('div', { class: 'sk-desc', html: d.desc }));
  };
  const list = SKILLS.filter((d) => d.branch === tab), deep = Math.max(...list.map((d) => skillDepth(d.id)));
  // 테크 트리: 왼쪽 칸에서 오른쪽 칸으로 이어진다(선행 스킬을 배워야 다음이 열린다). 한 칸짜리 갈래(섞기)는 셋으로 나눠 놓는다
  const per = Math.ceil(list.length / 3), cols = deep > 0 ? [...Array(deep + 1).keys()].map((k) => h('div', { class: 'sk-col skdan' }, h('div', { class: 'sk-tier' }, (k ? '→ ' : '') + `${k + 1}단`), list.filter((d) => skillDepth(d.id) === k).map(card))) : [0, 1, 2].map((k) => h('div', { class: 'sk-col' }, list.slice(k * per, k * per + per).map(card)));
  const say = { tail: '<b>꼬리</b>는 밑천이다냥. 시작이 넉넉해져.', paw: '<b>발바닥</b>은 운이다냥. 한번 배운 건 다음 판에도 가.', whisker: '<b>수염</b>은 눈치다냥. 남보다 먼저 알고 먼저 간다.', work: '<b>노동</b>은 바닥을 받쳐 주는 갈래다냥. 일만 해서는 못 넘겨.', lotto: '<b>복권</b>은 초반을 끌고 가는 갈래다냥.', gamble: '<b>도박</b>은 판이 큰 대신 흔들린다냥.', invest: '<b>투자</b>는 느리지만 자는 동안에도 번다냥.', mix: '두 갈래를 <b>섞으면</b> 길이 하나 더 생긴다냥.' }[tab];
  const w = modal(h('div', { class: 'skills' },
    h('div', { class: 'boki-row' }, mascot('idle', 64), h('div', { class: 'boki-say', html: `멸치 <b>${META.fish}마리</b>. ${say}<br><span class="dim-t">멸치는 주를 넘길 때, 업적을 딸 때 받는다.</span>` }), h('div', { class: 'fishbig' }, fishTag(META.fish))),
    h('div', { class: 'tabs' }, SKILL_TABS.map(([id, name]) => { const b = h('button', { class: 'tab' + (id === tab ? ' on' : '') }, name); b.onclick = () => { SFX.click(); tab = id; re(); }; return b; })),
    h('div', { class: 'sk-cols n' + cols.length }, cols),
    h('div', { class: 'row end' }, skillSpent() ? btn(['스킬 초기화 · 돌려받기 ', fishTag(skillSpent())], '', () => confirmBox('스킬 초기화', `배운 스킬을 모두 잊고 멸치 ${skillSpent()}마리를 돌려받는다.`, '초기화한다', () => { resetSkills(); re(); })) : null, btn('닫기', '', () => closeModal(w)))), { title: '복이의 스킬', cls: 'xwide', onClose: after });
}
// ───────── 도감 · 업적 ─────────
const COLL_TABS = [['relic', '유물 · 치트'], ['tix', '복권'], ['life', '살림'], ['ach', '업적'], ['rec', '기록']];
function collection(tab) {
  tab = tab || 'relic';
  const cell = (seen, icon, tip) => h('div', { class: 'slot mini' + (seen ? '' : ' unseen'), tip: seen ? tip : '<div class="tt-name">???</div><div class="tt-desc">아직 본 적 없다.</div>' }, seen ? icon() : h('span', { class: 'q' }, '?'));
  const tipOf = (name, sub) => `<div class="tt-name">${name}</div><div class="tt-desc">${sub}</div>`;
  let body;
  if (tab === 'relic') {
    const rs = Object.keys(META.seenRelics).length, cs = Object.keys(META.seenCheats).length;
    body = [h('div', { class: 'lbl' }, `유물 ${rs}/${RELICS.length}`), h('div', { class: 'coll-grid' }, RELICS.map((r) => cell(META.seenRelics[r.id], () => relicIco(r.id, 0.75), relicTip(r.id)))),
      h('div', { class: 'lbl' }, `치트 ${cs}/${CHEATS.length}`), h('div', { class: 'coll-grid' }, CHEATS.map((c) => cell(META.seenCheats[c.id], () => cheatIco(c.id, 0.75), cheatTip(c.id))))];
  } else if (tab === 'tix') {
    const n = BOARDS.reduce((a, b, bi) => a + b.tickets.filter((_, i) => META.tix[`b${bi + 1}_${i}`]).length, 0);
    body = [h('div', { class: 'lbl' }, `긁어 본 복권 ${n}/${BOARDS.length * TICKET_SLOTS.length}`), BOARDS.map((b, bi) => h('div', { class: 'coll-row' }, h('b', null, b.name), h('div', { class: 'coll-grid' }, b.tickets.map((t, i) => { const x = META.tix[`b${bi + 1}_${i}`]; return cell(x, () => ico(b.b, t[1], 0.75), x ? tipOf(t[0], `긁은 장수 ${x.n.toLocaleString('ko-KR')}장<br>최고 당첨 ${won(x.best)}`) : ''); }))))];
  } else if (tab === 'life') {
    const own = (id) => META.items[id];
    const grp = (label, list, icon) => [h('div', { class: 'lbl' }, `${label} ${list.filter((x) => own(x.id)).length}/${list.length}`), h('div', { class: 'coll-grid' }, list.map((x) => cell(own(x.id), () => icon(x), tipOf(x.name, x.desc))))];
    body = [grp('가구', ROOM, (x) => ico('room', x.id, 0.75)), grp('옷 · 장신구', FASHION, (x) => ico(x.b || 'fashion', x.id, 0.75)), grp('차', CARS, (x) => spr('sprites', 'cars', x.id, 24, 24, () => ico('life', 'carkey', 0.75))), grp('집', HOUSES.slice(1), () => ico('life', 'house', 0.75)),
      [h('div', { class: 'lbl' }, `피규어 ${FIGURES.filter((f) => (META.figs || {})[f.id]).length}/${FIGURES.length}`), h('div', { class: 'coll-grid' }, FIGURES.map((f) => cell((META.figs || {})[f.id], () => figIco(f.id, 0.75), tipOf(f.name, f.desc))))],
      [h('div', { class: 'lbl' }, `카드 ${CARDS.filter((c) => (META.cards || {})[c.id]).length}/${CARDS.length}`), h('div', { class: 'coll-grid' }, CARDS.map((c) => cell((META.cards || {})[c.id], () => cardIco(c.id, 0.75), tipOf(c.name, `${CARD_SERIES.find((x) => x.id === c.s).name} · ${CARD_RAR[c.rar]} · 뽑은 수 ${(META.cards || {})[c.id] || 0}장`))))]];
  } else if (tab === 'ach') {
    const got = ACH.filter((a) => META.ach[a.id]).length, kinds = { c: '누적', r: '한 판', h: '숨김' }, awakeOf = {}; for (const rid in AWAKE) awakeOf[AWAKE[rid][0]] = rid;
    body = [h('div', { class: 'lbl' }, `업적 ${got}/${ACH.length} · 몇몇 업적은 유물을 각성시킨다(다음 판에도 간다)`), h('div', { class: 'ach-list' }, ACH.map((a) => { const on = !!META.ach[a.id], hide = a.kind === 'h' && !on; return h('div', { class: 'ach' + (on ? ' on' : '') }, h('i', { class: 'ach-k k-' + a.kind }, kinds[a.kind]), h('b', null, hide ? '???' : a.name), h('span', null, hide ? '숨은 업적' : a.desc + (awakeOf[a.id] ? ` · 유물 「${relicDef(awakeOf[a.id]).name}」 각성` : '')), h('span', { class: 'ach-f' }, fishTag(a.fish))); }))];
  } else {
    body = [h('div', { class: 'kv4' }, [['시작한 판', META.runs + '번'], ['완납', META.wins + '번'], ['가장 멀리', META.bestWeek + '주'], ['가장 큰 한 방', won(META.biggestWin)], ['긁은 복권', tally('scratch').toLocaleString('ko-KR') + '장'], ['당첨', tally('wins').toLocaleString('ko-KR') + '번'], ['넘긴 주 합계', tally('weeks') + '주'], ['모은 멸치(누적)', META.fishTotal + '마리']].map(([a, b]) => h('div', { class: 'kv' }, h('span', null, a), h('b', null, b)))),
      !G || SCREEN === 'title' ? h('div', { class: 'row center wrap' }, btn('도입부 컷신 다시 보기', '', () => { closeModal(w); go('intro', 'replay'); }), Object.keys(STORY).filter((k) => META.story[k]).map((k) => btn(`${k === 'end' ? '끝' : k + '주'} · ${STORY_TITLE[k] || '이야기'}`, '', () => { closeModal(w); cutOverlay(STORY[k](), () => {}); }))) : null];
  }
  const w = modal(h('div', { class: 'coll' },
    h('div', { class: 'tabs' }, COLL_TABS.map(([id, name]) => { const b = h('button', { class: 'tab' + (id === tab ? ' on' : '') }, name); b.onclick = () => { SFX.click(); closeModal(w); collection(id); }; return b; })),
    h('div', { class: 'coll-body' }, body),
    h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)))), { title: '도감 · 업적', wide: true });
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
