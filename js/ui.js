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
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
}
const won = (n) => { n = Math.floor(n); if (Math.abs(n) >= 1e8) { const v = n / 1e8; return (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(2).replace(/\.?0+$/, '')) + '억 원'; } return n.toLocaleString('ko-KR') + '원'; };
const wonS = (n) => { n = Math.floor(n); const a = Math.abs(n); if (a >= 1e8) return (n / 1e8).toFixed(a >= 1e9 ? 0 : 1).replace(/\.0$/, '') + '억'; if (a >= 1e4) return (n / 1e4).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '만'; return n.toLocaleString('ko-KR'); };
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
const cheatIco = (id, scale) => { const i = ico('cheat', id, scale); i._ph = cheatDef(id).name; return i; };
const relicTip = (id) => { const d = relicDef(id); return `<div class="tt-name">${d.name}</div><div class="tt-sub"><span class="rar rar-${d.rar}">${RARITY[d.rar].ko}</span> ${TAGS[d.tag]} 유물</div><div class="tt-desc">${d.desc}</div>`; };
const cheatTip = (id) => { const d = cheatDef(id); return `<div class="tt-name">${d.name}</div><div class="tt-sub">치트 · ${d.use === 'now' ? '누르면 바로' : '쓰면 대기'}</div><div class="tt-desc">${d.desc}</div>`; };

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
  if (!G || ['title', 'night', 'over', 'won'].includes(SCREEN)) { top.style.display = bot.style.display = 'none'; return; }
  top.style.display = bot.style.display = 'flex';
  top.innerHTML = ''; bot.innerHTML = '';
  const days = h('div', { class: 'days' }, DAYS.map((d, i) => h('span', { class: 'day' + (i === G.day ? ' now' : i < G.day ? ' past' : '') + (i >= 4 ? ' race' : ''), tip: `<div class="tt-name">${d}요일</div><div class="tt-desc">${[DAY_MARK[i] ? DAY_MARK[i][1] : '', i >= 4 ? '경마장 여는 날' : ''].filter(Boolean).join('<br>') || '추첨 없는 날'}</div>` }, d, DAY_MARK[i] && h('i', { class: 'mk ' + DAY_MARK[i][0] }))));
  const stam = h('div', { class: 'stam', tip: '<div class="tt-name">체력</div><div class="tt-desc">복권 한 번에 1, 알바에 2가 든다.<br>자고 나면 다시 찬다.</div>' }, ico('ui', 'stamina', 0.5), h('b', { class: G.stamina <= 0 ? 'zero' : '' }, G.stamina));
  top.append(
    h('div', { class: 'wk' }, G.week + '주차'), days,
    h('div', { class: 'tgt', tip: () => `<div class="tt-name">이번 주 목표</div><div class="tt-desc">일요일 밤까지 <b>${won(target())}</b>이 있어야 한다.${G.loan.owed ? '<br>이 중 사채 ' + won(G.loan.owed) : ''}<br>지금 ${won(G.money)} · ${G.money >= target() ? '채웠다' : '모자란 돈 ' + won(target() - G.money)}</div>` }, h('div', { class: 'tgt-bar' }, h('div', { id: 'hud-fill' }), h('span', { id: 'hud-target' }))),
    h('div', { class: 'money' }, ico('ui', 'won', 0.5), h('b', { id: 'hud-money' })),
    stam,
    (() => { const b = h('button', { class: 'gear', tip: '<div class="tt-name">메뉴 (Esc)</div>' }, ico('ui', 'gear', 0.5)); b.onclick = () => { if (!BUSY) { SFX.click(); pauseMenu(); } }; return b; })(),
  );
  setMoneyText(shownMoney == null ? G.money - HOLD : shownMoney); tweenMoney(); refreshTarget();
  // 아랫줄: 유물 · 치트 · 대기 중인 효과
  const relics = h('div', { class: 'slots' }, h('span', { class: 'slots-lbl' }, '유물'));
  for (let i = 0; i < relicSlots(); i++) {
    const id = G.relics[i];
    const s = h('div', { class: 'slot' + (id ? ' rar-b-' + relicDef(id).rar : ' empty'), tip: id ? relicTip(id) : null }, id && relicIco(id));
    if (id) s.onclick = () => { if (!BUSY) { SFX.click(); relicPopup(id); } };
    relics.append(s);
  }
  const cheats = h('div', { class: 'slots' }, h('span', { class: 'slots-lbl' }, '치트'));
  for (let i = 0; i < cheatSlots(); i++) {
    const id = G.cheats[i];
    const s = h('div', { class: 'slot cheat' + (id ? '' : ' empty'), tip: id ? cheatTip(id) : null }, id && cheatIco(id));
    if (id) s.onclick = () => { if (!BUSY) { SFX.click(); cheatPopup(i); } };
    cheats.append(s);
  }
  const buffs = h('div', { class: 'buffs' });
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
}
let CTX = null;      // 아랫줄 오른쪽 단추(화면마다)
let SCREEN = 'title';

function relicPopup(id) {
  const d = relicDef(id), canSell = ['hub', 'shop', 'room', 'market'].includes(SCREEN);
  const w = modal(h('div', { class: 'item-pop' }, h('div', { class: 'item-head' }, relicIco(id, 2), h('div', null, h('div', { class: 'tt-sub', html: `<span class="rar rar-${d.rar}">${RARITY[d.rar].ko}</span> ${TAGS[d.tag]} 유물` }), h('div', { class: 'p', html: d.desc }))),
    h('div', { class: 'row end' }, btn('닫기', '', () => closeModal(w)), btn(`판다 +${won(relicSell(id))}`, 'danger', () => { closeModal(w); const p = sellRelic(id); SFX.coin(); floatText('+' + won(p), 'plus'); rerender(); }, canSell ? '' : '거리 · 암시장에서 팔 수 있음'))), { title: d.name });
}
function cheatPopup(i) {
  const id = G.cheats[i], d = cheatDef(id), block = cheatBlock(id);
  const w = modal(h('div', { class: 'item-pop' }, h('div', { class: 'item-head' }, cheatIco(id, 2), h('div', null, h('div', { class: 'tt-sub' }, '치트 · ' + (d.use === 'now' ? '누르면 바로' : '쓰면 대기')), h('div', { class: 'p', html: d.desc }))),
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
}
