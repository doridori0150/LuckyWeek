// 럭키 위크 — 화면 공통(부품 · HUD · 창 · 풍선 도움말). 색 · 크기는 css/style.css 토큰만 쓴다.
'use strict';

const $ = (s, r) => (r || document).querySelector(s);
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k]; if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'tip') e._tip = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') { for (const p in v) { if (p.startsWith('--')) e.style.setProperty(p, v[p]); else e.style[p] = v[p]; } }   // --이름 = CSS 변수
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
}
const won = (n) => { n = Math.floor(n); if (Math.abs(n) >= 1e12) { const v = n / 1e12; return (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(2).replace(/\.?0+$/, '')) + '조 원'; } if (Math.abs(n) >= 1e8) { const v = n / 1e8; return (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(2).replace(/\.?0+$/, '')) + '억 원'; } return n.toLocaleString('ko-KR') + '원'; };
const wonS = (n) => { n = Math.floor(n); const a = Math.abs(n); if (a >= 1e12) return (n / 1e12).toFixed(a >= 1e13 ? 0 : 1).replace(/\.0$/, '') + '조'; if (a >= 1e8) return (n / 1e8).toFixed(a >= 1e9 ? 0 : 1).replace(/\.0$/, '') + '억'; if (a >= 1e4) return (n / 1e4).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '만'; return n.toLocaleString('ko-KR'); };
const pct = (p) => { const v = p * 100; return (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v >= 0.01 ? v.toFixed(2) : v > 0 ? v.toPrecision(1) : '0') + '%'; };
const wait = (ms) => new Promise((r) => setTimeout(r, META.opt.fast ? ms * 0.4 : ms));

let SCALE = 1, BUSY = false, HOLD = 0;   // HOLD = 연출이 끝날 때까지 윗줄 잔고에서 가려 두는 돈
function fit() {
  const s = Math.min(innerWidth / 640, innerHeight / 360);
  SCALE = s >= 2 ? Math.floor(s) : s;
  $('#stage').style.transform = `translate(-50%,-50%) scale(${SCALE})`;
}

// ── 아이콘 ──
function ico(bundle, id, scale, cls) {
  const s = 32 * (scale || 1);
  const img = h('img', { class: 'ico ' + (cls || ''), src: `assets/icons/${bundle}/${id}.png`, width: s, height: s, draggable: 'false', alt: '' });
  img.onerror = () => { const d = h('span', { class: 'ico ph ' + (cls || ''), style: { width: s + 'px', height: s + 'px', lineHeight: s + 'px', fontSize: Math.round(s * 0.45) + 'px' } }, (img._ph || id || '?').slice(0, 1).toUpperCase()); d._tip = img._tip; img.replaceWith(d); };
  return img;
}
// 납품 그림(assets/<kind>/<bundle>/<id>.png)이 있으면 쓰고, 없으면 fallback()으로
function spr(kind, bundle, id, w, hh, fallback) {
  const img = h('img', { class: 'ico spr', src: `assets/${kind}/${bundle}/${id}.png`, width: w, height: hh, draggable: 'false', alt: '' });
  img.onerror = () => img.replaceWith(fallback());
  return img;
}
const relicIco = (id, scale) => { const d = relicDef(id), i = ico(d.b, id, scale); i._ph = d.name; return i; };
const cheatIco = (id, scale) => { const i = ico(cheatDef(id).sp ? 'cheat-sp' : cheatDef(id).sc ? 'cheat-sc' : 'cheat', id, scale); i._ph = cheatDef(id).name; return i; };
const relicTip = (id) => { const d = relicDef(id), n = G && SETS.tags.includes(d.tag) ? setCount(d.tag) : -1; return `<div class="tt-name">${d.name}</div><div class="tt-sub"><span class="rar rar-${d.rar}">${RARITY[d.rar].ko}</span> ${TAGS[d.tag]} 유물</div><div class="tt-desc">${d.desc}</div>` + (n >= 0 ? `<div class="tt-sub">${TAGS[d.tag]} 세트 ${n}개 — ${SETS.luckAt}개: 당첨 확률 +${Math.round(SETS.luck * 100)}% · ${SETS.payAt}개: 당첨금 +${Math.round(SETS.pay * 100)}%</div>` : '') + (AWAKE[id] ? `<div class="tt-sub awk${META.ach[AWAKE[id][0]] ? ' on' : ''}">${META.ach[AWAKE[id][0]] ? '★ 각성' : `업적 「${(ACH.find((a) => a.id === AWAKE[id][0]) || {}).name}」을 따면 각성`}: ${AWAKE[id][1]}</div>` : ''); };
const cheatTip = (id) => { const d = cheatDef(id); return `<div class="tt-name">${d.name}</div><div class="tt-sub">치트 · ${d.use === 'now' ? '누르면 바로' : d.use === 'live' ? '긁는 중에 누른다' : '쓰면 대기'}</div><div class="tt-desc">${d.desc}${d.bad ? `<br><span class="tt-bad">대가: ${d.bad}</span>` : ''}</div>`; };

// ── 단추 ──
// kind: 'main' 주 행동 · '' 보조 · 'danger' 되돌릴 수 없음.  off = 꺼진 이유(글자가 이유로 바뀐다)
function btn(label, kind, fn, off) {
  const b = h('button', { class: 'btn ' + (kind || '') + (off ? ' off' : '') }, off || label);
  b.addEventListener('click', (e) => { e.stopPropagation(); if (BUSY && !b.classList.contains('always')) return; if (off) { SFX.deny(); return; } SFX.click(); fn(e); });
  return b;
}

// ── 풍선 도움말 ──
function tipFor(e) { let t = e.target; while (t && t !== document.body) { if (t._tip) return t; t = t.parentNode; } return null; }
document.addEventListener('mouseover', (e) => {
  const t = tipFor(e), tip = $('#tip'); if (!t) { tip.style.display = 'none'; return; }
  tip.innerHTML = typeof t._tip === 'function' ? t._tip() : t._tip; tip.style.display = 'block';
  const sr = $('#stage').getBoundingClientRect(), r = t.getBoundingClientRect();
  const x = (r.left - sr.left) / SCALE, y = (r.top - sr.top) / SCALE, w = r.width / SCALE, hh = r.height / SCALE;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  let tx = Math.max(4, Math.min(640 - tw - 4, x + w / 2 - tw / 2)), ty = y - th - 4;
  if (ty < 4) ty = Math.min(360 - th - 4, y + hh + 4);
  tip.style.left = Math.round(tx) + 'px'; tip.style.top = Math.round(ty) + 'px';
});
function hideTip() { $('#tip').style.display = 'none'; }

// ── 알림 줄 · 떠오르는 글 ──
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.innerHTML = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
function floatText(text, cls, x, y) {
  const f = h('div', { class: 'float ' + (cls || ''), style: { left: (x == null ? 520 : x) + 'px', top: (y == null ? 30 : y) + 'px' } }, text);
  $('#fx').append(f); setTimeout(() => f.remove(), 1300);
}
function confetti(n) {
  const cols = ['#fee761', '#f77622', '#e43b44', '#63c74d', '#2ce8f5', '#ffffff'];
  for (let i = 0; i < (n || 40); i++) {
    const c = h('div', { class: 'confetti', style: { left: (Math.random() * 640) + 'px', background: cols[i % cols.length], animationDelay: (Math.random() * 0.5) + 's', animationDuration: (1.2 + Math.random()) + 's' } });
    $('#fx').append(c); setTimeout(() => c.remove(), 2800);
  }
}

// ── 결과 연출(화면 가운데) ──
// 건 돈 대비 몇 배를 받았나로 단계를 나눈다
const WIN_TIERS = [[30, 'mega', '초대박!!'], [10, 'big', '대박!'], [3, 'mid', '중박!'], [0, 'win', '당첨!']];
function winTier(payout, stake) { const r = stake > 0 ? payout / stake : 1; return WIN_TIERS.find((t) => r >= t[0]); }
const SPLASH_MS = { lose: 750, win: 1150, mid: 1600, big: 2400, mega: 4200 };
// kind: lose · win · mid · big · mega. amount > 0 이면 숫자가 올라간다
function splash(kind, title, amount, sub) {
  const fx = $('#fx'), dur = SPLASH_MS[kind] * (META.opt.fast ? 0.6 : 1);
  fx.querySelectorAll('.splash').forEach((x) => x.remove());
  const amt = h('div', { class: 'sp-amt' }, amount ? '+' + won(0) : '');
  const el = h('div', { class: 'splash k-' + kind, style: { animationDuration: dur + 'ms' } },
    kind === 'mega' ? h('div', { class: 'sp-prism' }) : null, kind === 'big' || kind === 'mega' ? h('div', { class: 'sp-rays' }) : null, kind !== 'lose' && kind !== 'win' ? h('div', { class: 'sp-flash' }) : null,
    h('div', { class: 'sp-box' }, h('div', { class: 'sp-title', 'data-t': title }, title), amount ? amt : null, sub ? h('div', { class: 'sp-sub', html: sub }) : null));
  fx.append(el);
  if (amount) { const t0 = performance.now(), run = dur * (kind === 'mega' ? 0.55 : 0.45); const step = (t) => { const k = Math.min(1, (t - t0) / run); amt.textContent = '+' + won(Math.round(amount * (1 - Math.pow(1 - k, 3)))); if (k < 1 && el.isConnected) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  const n = { mid: 14, big: 30, mega: 60 }[kind] || 0;
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * (kind === 'mega' ? 260 : 170); const c = h('i', { class: 'sp-coin', style: { '--dx': Math.round(Math.cos(a) * d) + 'px', '--dy': Math.round(Math.sin(a) * d * 0.7 - 30) + 'px', animationDelay: Math.round(Math.random() * (kind === 'mega' ? 900 : 250)) + 'ms' } }); el.append(c); }
  if (kind === 'big' || kind === 'mega') { const sc = $('#screen'); sc.classList.remove('shake', 'shake-l'); void sc.offsetWidth; sc.classList.add(kind === 'mega' ? 'shake-l' : 'shake'); setTimeout(() => sc.classList.remove('shake', 'shake-l'), 900); }
  if (kind === 'lose') { const sc = $('#screen'); sc.classList.remove('thud'); void sc.offsetWidth; sc.classList.add('thud'); setTimeout(() => sc.classList.remove('thud'), 300); }
  return new Promise((r) => setTimeout(() => { el.remove(); r(); }, dur));
}

// ── 창 ──
// opts: { title, wide, lock(골라야 닫힘), onClose }
function modal(body, opts) {
  opts = opts || {};
  hideTip();
  const m = h('div', { class: 'modal' + (opts.wide ? ' wide' : '') + (opts.cls ? ' ' + opts.cls : '') }, opts.title && h('div', { class: 'modal-title' }, opts.title), h('div', { class: 'modal-body' }, body));
  const wrap = h('div', { class: 'dim' }, m);
  wrap._lock = !!opts.lock; wrap._onClose = opts.onClose;
  if (!opts.lock) wrap.addEventListener('click', (e) => { if (e.target === wrap) closeModal(wrap); });
  $('#overlay').append(wrap);
  return wrap;
}
function closeModal(w) { w = w || $('#overlay').lastElementChild; if (!w) return; w.remove(); hideTip(); if (w._onClose) w._onClose(); }
function closeAllModals() { $('#overlay').innerHTML = ''; }
// 되돌릴 수 없는 일 확인: 단추는 행동 이름
function confirmBox(title, text, yes, fn, kind) {
  const w = modal(h('div', null, h('p', { class: 'p', html: text }), h('div', { class: 'row end' }, btn('그만둔다', '', () => closeModal(w)), btn(yes, kind || 'danger', () => { closeModal(w); fn(); }))), { title });
}

// ── 금액 고르기 ──
// state.amount를 바꾼다. unit = 올림 단위
function amountPicker(state, onChange, capFn, capName) {
  const box = h('div', { class: 'amt' });
  const lim = () => (capFn ? capFn() : limit());
  const cap = () => Math.max(0, Math.floor(Math.min(lim(), G.money) / 100) * 100);
  const step = () => Math.max(100, round100(baseLimit() / 10));
  function set(v) { state.amount = Math.max(Math.min(100, cap()), Math.min(cap(), Math.floor(v / 100) * 100)); draw(); onChange && onChange(); }
  function draw() {
    box.innerHTML = '';
    box.append(
      h('div', { class: 'amt-top' }, h('span', { class: 'lbl' }, '거는 돈'), h('span', { class: 'amt-val' }, won(state.amount))),
      h('div', { class: 'row' }, btn('−', 'sq', () => set(state.amount - step())), btn('+', 'sq', () => set(state.amount + step())), btn('¼', 'sq', () => set(lim() / 4)), btn('½', 'sq', () => set(lim() / 2)), btn('최대', 'sq2', () => set(lim()))),
      h('div', { class: 'amt-lim' + (G.buffs.limitbreak ? ' hot' : '') }, (capName || '1회 한도') + ' ' + won(lim()) + (G.buffs.limitbreak ? ' (한도 해제)' : '')),
    );
  }
  if (state.amount == null) state.amount = round100(lim() / 4);
  state.amount = Math.max(Math.min(100, cap()), Math.min(cap(), state.amount));
  draw(); box.refresh = () => set(state.amount);
  return box;
}

// ── 윗줄 · 아랫줄 ──
let shownMoney = null, moneyRaf = 0;
function setMoneyText(v) { const e = $('#hud-money'); if (e) e.textContent = won(v); }
function tweenMoney() {
  const tgt = G.money - HOLD;
  if (shownMoney == null) { shownMoney = tgt; setMoneyText(tgt); return; }
  cancelAnimationFrame(moneyRaf);
  const from = shownMoney, t0 = performance.now(), dur = 500;
  if (from === tgt) { setMoneyText(tgt); return; }
  const stepF = (t) => { const k = Math.min(1, (t - t0) / dur); shownMoney = Math.round(from + (tgt - from) * (1 - Math.pow(1 - k, 3))); setMoneyText(shownMoney); if (k < 1) moneyRaf = requestAnimationFrame(stepF); else { shownMoney = tgt; refreshTarget(); } };
  moneyRaf = requestAnimationFrame(stepF);
}
function refreshTarget() {
  const f = $('#hud-fill'); if (!f) return;
  const t = target(), m = Math.max(0, G.money - HOLD), k = Math.min(1, m / t);
  f.style.width = Math.round(k * 100) + '%'; f.classList.toggle('full', k >= 1);
  $('#hud-target').textContent = (k >= 1 ? '목표 달성 ' : '목표 ') + won(t) + (G.loan.owed ? ' (빚 포함)' : '');
}
const DAY_MARK = { 3: ['mk-n', '목요일 밤: 연금복권 추첨'], 5: ['mk-l', '토요일 밤: 로또 추첨'], 6: ['mk-d', '일요일 밤: 목표 금액 상환'] };
function hud() {
  const top = $('#top'), bot = $('#bottom');
  if (!G || ['title', 'pick', 'intro', 'night', 'over', 'won'].includes(SCREEN)) { top.style.display = bot.style.display = 'none'; return; }
  top.style.display = bot.style.display = 'flex';
  top.innerHTML = ''; bot.innerHTML = '';
  const days = h('div', { class: 'days' }, DAYS.map((d, i) => h('span', { class: 'day' + (i === G.day ? ' now' : i < G.day ? ' past' : '') + (i >= 4 ? ' race' : ''), tip: `<div class="tt-name">${d}요일</div><div class="tt-desc">${[DAY_MARK[i] ? DAY_MARK[i][1] : '', i >= 4 ? '경마장 여는 날' : ''].filter(Boolean).join('<br>') || '추첨 없는 날'}</div>` }, d, DAY_MARK[i] && h('i', { class: 'mk ' + DAY_MARK[i][0] }))));
  const stam = h('div', { class: 'stam', tip: '<div class="tt-name">체력</div><div class="tt-desc">복권 한 번에 1, 알바에 2가 든다.<br>자고 나면 다시 찬다.</div>' }, ico('ui', 'stamina', 0.5), h('b', { class: G.stamina <= 0 ? 'zero' : '' }, G.stamina));
  top.append(
    h('div', { class: 'wk', tip: `<div class="tt-name">${SEASONS[seasonOf()]} · ${monthOf()}월</div><div class="tt-desc">${chapterNow().name}까지 ${Math.max(0, chapterNow().w - G.week + 1)}주${isBoss() ? '<br><b>대목 주</b> — 목표가 크다' : ''}</div>` }, G.week + '주차'), h('div', { class: 'ssn s' + seasonOf() + (isBoss() ? ' boss' : '') }, isBoss() ? '대목' : SEASONS[seasonOf()]), days,
    h('div', { class: 'tgt', tip: () => `<div class="tt-name">이번 주 목표</div><div class="tt-desc">일요일 밤까지 <b>${won(target())}</b>이 있어야 한다.${G.loan.owed ? '<br>이 중 사채 ' + won(G.loan.owed) : ''}<br>지금 ${won(G.money)} · ${G.money >= target() ? '채웠다' : '모자란 돈 ' + won(target() - G.money)}</div>` }, h('div', { class: 'tgt-bar' }, h('div', { id: 'hud-fill' }), h('span', { id: 'hud-target' }))),
    h('div', { class: 'money' }, ico('ui', 'won', 0.5), h('b', { id: 'hud-money' })),
    h('div', { class: 'scrip top', tip: `<div class="tt-name">${SCRIP.name} ${G.scrip || 0}장</div><div class="tt-desc">암시장에서만 쓴다. 주를 넘길 때(+${SCRIP.week}), 오늘의 도전(+${SCRIP.mission}) · 의뢰(+${SCRIP.quest}) · 라이벌(+${SCRIP.rival}) · 잭팟(+${SCRIP.jackpot})으로 번다.</div>` }, h('i'), String(G.scrip || 0)),
    stam,
    G && !venueLock('food') && skill('delivery') && typeof deliveryBox === 'function' && ['hub', 'street', 'scratch', 'pb', 'race', 'slot', 'bj', 'lotto', 'pension', 'punch', 'toto', 'market'].includes(SCREEN) ? (() => { const b = h('button', { class: 'gear phone', tip: '<div class="tt-name">배달 앱</div><div class="tt-desc">먹거리를 시킨다. 다음 판에 바로 듣는다.</div>' }, '배달'); b.onclick = () => { if (!BUSY) { SFX.click(); deliveryBox(); } }; return b; })() : '',
    (() => { const b = h('button', { class: 'gear', tip: '<div class="tt-name">메뉴 (Esc)</div>' }, ico('ui', 'gear', 0.5)); b.onclick = () => { if (!BUSY) { SFX.click(); pauseMenu(); } }; return b; })(),
  );
  setMoneyText(shownMoney == null ? G.money - HOLD : shownMoney); tweenMoney(); refreshTarget();
  // 아랫줄: 유물 · 치트 · 대기 중인 효과
  const relics = h('div', { class: 'slots' }, h('span', { class: 'slots-lbl' }, '유물'));
  for (let i = 0; i < relicSlots(); i++) {
    const id = G.relics[i];
    const s = h('div', { class: 'slot' + (id ? ' rar-b-' + relicDef(id).rar + (awake(id) ? ' awk' : '') : ' empty'), tip: id ? relicTip(id) : null }, id && relicIco(id));
    if (id) s.onclick = () => { if (!BUSY) { SFX.click(); relicPopup(id); } };
    relics.append(s);
  }
  const cheats = h('div', { class: 'slots' }, h('span', { class: 'slots-lbl' }, '치트'));
  for (let i = 0; i < cheatSlots(); i++) {
    const id = G.cheats[i];
    const s = h('div', { class: 'slot cheat' + (id ? '' : ' empty') + (id && cheatDef(id).sp ? ' sp' : '') + (id && cheatDef(id).use === 'live' ? ' live' : ''), tip: id ? cheatTip(id) : null }, id && cheatIco(id));
    if (id) s.onclick = () => { if (typeof LIVE !== 'undefined' && LIVE) { if (cheatsBlocked()) { SFX.deny(); toast('단속 중에는 못 쓴다'); } else if (LIVE.use(id) === false && !BUSY) { SFX.click(); cheatPopup(i); } } else if (!BUSY) { SFX.click(); cheatPopup(i); } };   // LIVE.use가 false면 그 판이 받지 않는 도구다: 평소처럼 설명 창
    cheats.append(s);
  }
  const buffs = h('div', { class: 'buffs' });
  $('#stage').classList.toggle('fever', G.fever > 0);
  if (G.fever > 0) buffs.append(h('span', { class: 'buff fever', tip: `<div class="tt-name">피버 타임</div><div class="tt-desc">복권(긁는 복권 · 쿠지)에서 ${FEVER.need}번 연달아 당첨되면 켜진다. 복권에만 듣는다.<br>남은 ${G.fever}판 동안 당첨금 <b>×${FEVER.mult}</b>, 당첨 확률 <b>+${Math.round(FEVER.luck * 100)}%</b></div>` }, `피버 ×${FEVER.mult} · ${G.fever}판`));
  if (G.contract) { const c = CONTRACTS.find((x) => x.id === G.contract); buffs.append(h('span', { class: 'buff pen', tip: `<div class="tt-name">이번 주의 계약 · ${c.name}</div><div class="tt-desc"><b>${c.good}</b><br>대가: ${c.bad}</div>` }, '계약 · ' + c.name)); }
  if (cheerOn()) buffs.append(h('span', { class: 'buff pen', tip: `<div class="tt-name">복이의 응원</div><div class="tt-desc">첫 주에는 복이가 확률을 밀어 준다.<br>모든 당첨 확률 <b>+${Math.round(cheerLuck() * 100)}%</b></div>` }, `복이의 응원 +${Math.round(cheerLuck() * 100)}%`));
  if (G.food && (G.food.luckN > 0 || (G.food.payQ && G.food.payQ.length))) buffs.append(h('span', { class: 'buff pen', tip: `<div class="tt-name">든든한 한 끼</div><div class="tt-desc">시장 골목에서 사 먹은 것. 오늘 밤까지 간다.${G.food.luckN > 0 ? `<br>다음 <b>${G.food.luckN}판</b> 당첨 확률 +${Math.round(FOOD_LUCK * 100)}%` : ''}${G.food.payQ.length ? `<br>다음 당첨 <b>×${G.food.payQ[0]}</b>` + (G.food.payQ.length > 1 ? ` (뒤로 ${G.food.payQ.length - 1}번 더)` : '') : ''}</div>` }, '한 끼' + (G.food.luckN > 0 ? ` · 확률↑ ${G.food.luckN}판` : '') + (G.food.payQ.length ? ` · 다음 당첨 ×${G.food.payQ[0]}` : '')));
  if (G.jackpotDay) buffs.append(h('span', { class: 'buff', tip: relicTip('siren') }, '잭팟 사이렌 ×2'));
  if (has('fever') && G.streak > 0) buffs.append(h('span', { class: 'buff pen', tip: relicTip('fever') }, `${G.streak}연승 +${Math.min(100, G.streak * 10)}%`));
  if (has('snowball') && G.snow > 0) buffs.append(h('span', { class: 'buff pen', tip: relicTip('snowball') }, `눈덩이 +${G.snow * 15}%`));
  for (const id of Object.keys(G.buffs)) if (G.buffs[id]) buffs.append(h('span', { class: 'buff', tip: cheatTip(id) }, cheatIco(id, 0.5), cheatDef(id).name));
  if (G.pension.daily > 0) buffs.append(h('span', { class: 'buff pen', tip: `<div class="tt-name">연금</div><div class="tt-desc">매일 아침 <b>${won(G.pension.daily)}</b>이 들어온다.</div>` }, ico('venue', 'pension', 0.5), '매일 +' + wonS(G.pension.daily)));
  bot.append(relics, cheats, h('div', { id: 'ctx' }));
  $('#screen').querySelectorAll('.buffs').forEach((x) => x.remove());
  const hubLeft = SCREEN === 'hub' && $('#screen .hub-left');
  if (buffs.childNodes.length) (hubLeft || $('#ctx')).append(buffs);
  if (typeof CTX === 'function') { const c = CTX(); if (c) $('#ctx').append(c); }
  if (!BUSY) luckFx();
}
// 띠 알림(화면 위쪽) — 오늘의 도전 달성 · 피버 시작
function strip(kind, title, sub, delay) {
  setTimeout(() => { const el = h('div', { class: 'strip ' + kind }, h('b', null, title), h('span', null, sub)); $('#fx').append(el); if (kind === 'fever') SFX.horn(); else if (kind === 'num') SFX.tick(); else SFX.coin(); setTimeout(() => el.remove(), kind === 'num' ? 1500 : 2400); }, delay || 0);
}
function luckFx() {
  if (!G) return; let d = 500;
  if (G.missionJust) { G.missionJust = false; strip('mission', '오늘의 도전 달성', `${G.mission.text} · +${won(G.mission.reward)}`, d); d += 1500; }
  if (G.bingoJust) { const b = G.bingoJust; G.bingoJust = null; if (b.pay) { strip('bingo', b.full ? '빙고판을 다 채웠다!' : `빙고 ${b.lines}줄!`, `행운 번호 ${b.num} · +${won(b.pay)}`, d); d += 1500; } else strip('num', '행운 번호 ' + b.num, b.dup ? '이미 찍은 칸' : '빙고판에 찍었다', 200); }
  if (G.catUp && G.catUp.length) for (const c of G.catUp.splice(0)) { strip('mission', `${CATS[c].name} 숙련 ${catLv(c)}단계`, TECH[c][catLv(c) - 1], d); d += 1500; }
  if (G.scripJust) { const n = G.scripJust; G.scripJust = 0; strip('num', `암표 +${n}`, `가진 암표 ${G.scrip}장`, 100); }
  if (G.questJust) { G.questJust = false; const q = G.quest; strip('mission', `의뢰 해결 · ${q.who}`, `${q.text} · +${won(q.reward)}${q.gift ? ` · 선물 「${q.gift}」` : ''}`, d); d += 1500; }
  if (G.achJust && G.achJust.length) for (const id of G.achJust.splice(0)) { const x = ACH.find((q) => q.id === id); if (x) { strip('ach', '업적 · ' + x.name, `${x.desc} · 멸치 +${x.fish}`, d); d += 1500; } }
  if (G.feverStart) { G.feverStart = false; strip('fever', '피버 타임!', `다음 ${FEVER.plays}판 당첨금 ×${FEVER.mult} · 당첨 확률 +${Math.round(FEVER.luck * 100)}%`, d); }
}
let CTX = null;      // 아랫줄 오른쪽 단추(화면마다)
let SCREEN = 'title';

function relicPopup(id) {
  const d = relicDef(id), canSell = ['hub', 'street', 'shop', 'life', 'market'].includes(SCREEN);
  const w = modal(h('div', { class: 'item-pop' }, h('div', { class: 'item-head' }, relicIco(id, 2), h('div', null, h('div', { class: 'tt-sub', html: `<span class="rar rar-${d.rar}">${RARITY[d.rar].ko}</span> ${TAGS[d.tag]} 유물` }), h('div', { class: 'p', html: d.desc }))),
    h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)), btn(`판다 · 암표 +${relicSell(id)}`, 'danger', () => { closeModal(w); const p = sellRelic(id); SFX.coin(); floatText('암표 +' + p, 'plus'); rerender(); }, canSell ? '' : '방 · 거리 · 암시장에서 팔 수 있음'))), { title: d.name });
}
function cheatPopup(i) {
  const id = G.cheats[i], d = cheatDef(id), block = cheatBlock(id);
  const w = modal(h('div', { class: 'item-pop' }, h('div', { class: 'item-head' }, cheatIco(id, 2), h('div', null, h('div', { class: 'tt-sub' }, '치트 · ' + (d.use === 'now' ? '누르면 바로' : d.use === 'live' ? '긁는 중에 누른다' : '쓰면 대기')), h('div', { class: 'p', html: d.desc }))),
    h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)), btn('쓴다', 'main', () => { closeModal(w); const r = useCheat(i); if (r) { SFX.buy(); toast(r.msg); rerender(); } }, block))), { title: d.name });
}

// 화면 전환
const SCREENS = {};
let rerender = () => {};
function go(name, arg) {
  hideTip(); SCREEN = name; CTX = null;
  const s = $('#screen'); s.innerHTML = ''; s.className = 'scr-' + name;
  $('#stage').dataset.screen = name;
  rerender = () => go(name, arg);
  SCREENS[name](s, arg);
  hud();
  BGM.play(name === 'title' ? 'title' : name === 'over' ? 'over' : name === 'won' ? 'won' : 'day', G ? G.day : 0);
}
// 처음 들어간 곳의 안내(한 번만). 설정에서 다시 켤 수 있다
function firstVisit(id) {
  const v = VENUES[id]; if (!v || !v.tip.length || META.tips[id]) return;
  META.tips[id] = 1; saveMeta();
  const w = modal(h('div', null, v.tip.map((t) => h('p', { class: 'p', html: t })), h('div', { class: 'row end' }, btn('알겠다', 'main', () => closeModal(w)))), { title: v.name + ' — 처음 왔다' });
}
// 길잡이 풍선: 대상 요소 옆에 붙는다
function coach(target, html, onSkip) {
  $('#screen').querySelectorAll('.coach').forEach((x) => x.remove());
  document.querySelectorAll('.coach-hi').forEach((x) => x.classList.remove('coach-hi'));
  if (!target) return;
  target.classList.add('coach-hi');
  const face = h('img', { class: 'coach-face', src: 'assets/mascot/boki/idle.png', width: 64, height: 64, draggable: 'false', alt: '' }); face.onerror = () => { face.remove(); c.classList.remove('has-face'); };
  const c = h('div', { class: 'coach has-face' }, h('i', { class: 'coach-fbox' }, face), h('div', { class: 'coach-t', html }), (() => { const b = h('button', { class: 'coach-x' }, '길잡이 끄기'); b.onclick = (e) => { e.stopPropagation(); SFX.back(); onSkip(); }; return b; })());
  $('#screen').append(c);
  requestAnimationFrame(() => {
    const sr = $('#screen').getBoundingClientRect(), r = target.getBoundingClientRect();
    const x = (r.left - sr.left) / SCALE, y = (r.top - sr.top) / SCALE, w = r.width / SCALE, hh = r.height / SCALE, cw = c.offsetWidth, ch = c.offsetHeight;
    const below = y + hh + ch + 6 < 290 - 4;
    c.style.left = Math.round(Math.max(4, Math.min(640 - cw - 4, x + w / 2 - cw / 2))) + 'px';
    c.style.top = Math.round(below ? y + hh + 5 : Math.max(2, y - ch - 5)) + 'px';
    c.classList.add(below ? 'below' : 'above');
  });
}
