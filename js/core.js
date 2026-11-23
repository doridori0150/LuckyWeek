// 럭키 위크 — 규칙. 화면을 모른다(상태 G를 바꾸고 결과를 돌려준다). node에서도 돈다(tools/sim.js).
'use strict';

const SAVE_V = 2;
const SAVE_KEY = 'luckyweek.save.v2', META_KEY = 'luckyweek.meta.v1';
let G = null;
let META = { runs: 0, wins: 0, bestWeek: 0, bestMoney: 0, biggestWin: 0, seenRelics: {}, seenCheats: {}, tutorialDone: false, opt: { vol: 0.6, fast: false } };
const store = (typeof localStorage !== 'undefined' && localStorage) ? localStorage : { getItem: () => null, setItem() {}, removeItem() {} };

// ── 난수 ──
let rnd = Math.random;
const ri = (n) => Math.floor(rnd() * n);
const pick = (a) => a[ri(a.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function wpick(weights) { let t = 0; for (const w of weights) t += w; let r = rnd() * t; for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; } return weights.length - 1; }
function gauss() { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

// ── 저장 ──
function saveMeta() { try { store.setItem(META_KEY, JSON.stringify(META)); } catch (e) {} }
function loadMeta() { try { const m = JSON.parse(store.getItem(META_KEY)); if (m) { META = Object.assign(META, m); META.opt = Object.assign({ vol: 0.6, fast: false }, m.opt || {}); } } catch (e) {} }
function save() { try { if (G) store.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) {} }
function hasSave() { try { const g = JSON.parse(store.getItem(SAVE_KEY)); return !!(g && g.v === SAVE_V && g.phase !== 'over' && g.phase !== 'done'); } catch (e) { return false; } }
function loadRun() { try { const g = JSON.parse(store.getItem(SAVE_KEY)); if (g && g.v === SAVE_V) { G = g; return true; } } catch (e) {} return false; }
function clearRun() { try { store.removeItem(SAVE_KEY); } catch (e) {} }

// ── 조회 ──
const relicDef = (id) => RELICS.find((r) => r.id === id);
const cheatDef = (id) => CHEATS.find((c) => c.id === id);
const assetDef = (id) => ASSETS.find((a) => a.id === id);
const has = (id) => G.relics.includes(id);
const weekK = (w) => (w <= 5 ? K_TABLE[w - 1] : 250 * Math.pow(4, w - 5));
const K = () => weekK(G.week);
const roomStat = (k) => G.room.reduce((a, id) => a + ((ROOM.find((r) => r.id === id).stat || {})[k] || 0), 0);
const relicSlots = () => RELIC_SLOTS + roomStat('relicSlot');
const cheatSlots = () => CHEAT_SLOTS + roomStat('cheatSlot');
const baseTarget = (w) => (w <= 5 ? TARGETS[w - 1] : TARGETS[4] * Math.pow(4, w - 5));
const weekTarget = () => Math.round(baseTarget(G.week) * (has('ledger') ? 0.85 : 1) / 100) * 100;
const target = () => weekTarget() + G.loan.owed;          // 사채 원리금이 얹힌 이번 주 낼 돈
const baseLimit = () => Math.round(BASE_LIMIT * K() * (has('vip') ? 2 : 1) * (1 + roomStat('limit') / 100) / 100) * 100;
const limit = () => baseLimit() * (G.buffs.limitbreak ? 3 : 1);
const priceScale = () => Math.pow(K(), 0.8);
const maxStamina = () => BASE_STAMINA + (has('energy') ? 1 : 0) + roomStat('stamina');
const eventDef = () => EVENTS.find((e) => e.id === G.event) || null;
const cheatsBlocked = () => G.event === 'crackdown';
// 당첨 확률 배수. game: 's' 'p' 'h' 'l' 'n', amount: 건 돈(모르면 0)
function luck(game, amount) {
  let m = 1 + roomStat('luck') / 100;
  if (has('clover')) m *= 1.08;
  if (G.buffs.fortune) m *= 1.2;
  if (has('mirror')) m *= 1 + 0.04 * Math.min(G.pity, 10);
  if (G.event === 'lucky') m *= 1.1;
  if (has('underdog') && G.money < weekTarget() * 0.1) m *= 1.3;
  if (has('smallbet') && amount > 0 && amount <= baseLimit() / 4) m *= 1.15;
  if (has('samegame') && game && G.lastGame === game) m *= 1.12;
  if (has('addict') && G.playsToday >= 3) m *= 1.2;
  return m;
}
const luckPct = () => Math.round((luck() - 1) * 100);
const rolls = () => 1 + (has('dice') ? 1 : 0);
function boost(p, game, amount, extraRolls) { p = Math.min(0.95, p * luck(game, amount)); return 1 - Math.pow(1 - p, rolls() + (extraRolls || 0)); }
const round100 = (n) => Math.max(100, Math.round(n / 100) * 100);

// ── 판 시작 ──
function newRun() {
  G = {
    v: SAVE_V, week: 1, day: 0, money: START_MONEY, stamina: BASE_STAMINA, relics: [], cheats: [], buffs: {}, room: [],
    pity: 0, streak: 0, sStreak: 0, snow: 0, jackpotDay: false, firstWinUsed: false, works: 0, playsToday: 0, lastGame: null,
    event: null, pbStreak: 0, endless: false, morningPension: 0, morningDividend: 0,
    loan: { owed: 0, borrowed: 0 },
    shop: { relics: [], cheats: [], rerolls: 0 },
    lotto: { pool: LOTTO_BASE_POOL, lines: [], known: [] },
    pension: { tickets: [], known: null, daily: 0 },
    market: { a: {}, pos: {} },
    race: null, phase: 'start', reward: null,
    stats: { plays: 0, wins: 0, won: 0, spent: 0, best: 0, days: 0 },
  };
  for (const a of ASSETS) { G.market.a[a.id] = { price: a.start, hist: [a.start], next: 0 }; }
  for (let d = 0; d < 6; d++) for (const a of ASSETS) { const m = G.market.a[a.id]; m.price = Math.max(1, m.price * (1 + rollReturn(a))); m.hist.push(m.price); }
  for (const a of ASSETS) G.market.a[a.id].next = rollReturn(a);
  G.reward = { kind: 'start', options: rollRelics(3, { c: 100, r: 0, l: 0 }) };
  META.runs++; saveMeta();
  startDay(true);
  G.phase = 'start';
  save();
}

function lottoPoolNow() { return LOTTO_BASE_POOL - (has('ballthief') ? 6 : 0) - (has('rigged') ? 10 : 0); }
function syncLottoPool() { if (!G.lotto.lines.length) { G.lotto.pool = lottoPoolNow(); G.lotto.known = G.lotto.known.filter((n) => n <= G.lotto.pool); } }
function addLottoKnown(n) {
  let added = 0;
  for (let i = 0; i < n && G.lotto.known.length < 4; i++) {
    const free = []; for (let x = 1; x <= G.lotto.pool; x++) if (!G.lotto.known.includes(x)) free.push(x);
    G.lotto.known.push(pick(free)); added++;
  }
  G.lotto.known.sort((a, b) => a - b);
  return added;
}

function startDay(first) {
  if (!first) G.stats.days++;
  delete G.buffs.fortune;
  G.firstWinUsed = false; G.works = 0; G.playsToday = 0; G.jackpotDay = false; G.lastGame = null;
  const pool = EVENTS.filter((e) => !e.days || e.days.includes(G.day));
  G.event = (G.week === 1 && G.day === 0) ? null : (rnd() < 0.55 ? pick(pool).id : null);
  G.stamina = Math.max(1, maxStamina() + (G.event === 'insomnia' ? 1 : 0) - (G.event === 'tired' ? 1 : 0) + (has('monday') && G.day === 0 ? 2 : 0) + (has('weekend') && G.day >= 5 ? 1 : 0));
  if (G.day === 0) {            // 새 주
    G.lotto.lines = []; G.lotto.known = []; syncLottoPool();
    if (has('insider')) addLottoKnown(2);
    G.pension.tickets = []; G.pension.known = null;
  }
  restock(true);
  G.race = (G.day >= 4) ? makeRace() : null;
}
// 아침 입금(연금 · 배당)
function morningIncome() {
  G.morningPension = G.pension.daily > 0 ? G.pension.daily : 0;
  G.morningDividend = 0;
  if (has('dividend')) { let v = 0; for (const id in G.market.pos) v += G.market.pos[id].value; G.morningDividend = Math.floor(v * 0.03); }
  G.money += G.morningPension + G.morningDividend;
}

// ── 돈 ──
function spend(n) { G.money -= n; G.stats.spent += n; }
// 당첨금 배율을 모아 준다. game = 종류, stake = 건 돈
function winPay(base, game, stake) {
  let m = 1; const notes = [];
  const add = (k, t) => { m *= k; notes.push(t); };
  if (has('horseshoe') && !G.firstWinUsed) add(1.5, '말편자 +50%');
  G.firstWinUsed = true;
  if (roomStat('payout')) m *= 1 + roomStat('payout') / 100;
  if (has('fever') && G.streak > 0) add(1 + Math.min(1, 0.1 * G.streak), `연승 열차 +${Math.min(100, 10 * G.streak)}%`);
  if (has('snowball') && G.snow > 0) add(1 + 0.15 * G.snow, `눈덩이 +${15 * G.snow}%`);
  if (has('collector')) add(1 + 0.04 * G.relics.length, `수집가 +${4 * G.relics.length}%`);
  if (has('richer') && G.money >= weekTarget()) add(1.3, '부익부 +30%');
  if (has('debtlever') && G.loan.owed > 0) add(1.3, '빚투 +30%');
  if (has('allin') && stake > 0 && stake >= baseLimit()) add(1.25, '올인 본능 +25%');
  if (has('variety') && game && G.lastGame && G.lastGame !== game) add(1.15, '팔방미인 +15%');
  if (G.jackpotDay) add(2, '잭팟 사이렌 ×2');
  if (has('doubleup') && stake > 0 && base <= stake * 2 && rnd() < 0.3) add(2, '더블 업 ×2');
  if (has('cat') && rnd() < 0.2) add(2, '마네키네코 ×2');
  if (has('calendar') && G.day === 4) add(2, '13일의 금요일 ×2');
  if (G.buffs.doublechance) { add(2, '더블 찬스 ×2'); delete G.buffs.doublechance; }
  const amount = Math.floor(base * m);
  G.money += amount; G.stats.wins++; G.stats.won += amount;
  const jackpot = stake > 0 && base >= stake * 10;
  if (jackpot) {
    if (has('snowball')) { G.snow++; notes.push('눈덩이가 커졌다'); }
    if (has('siren') && !G.jackpotDay) { G.jackpotDay = true; notes.push('잭팟 사이렌이 울린다'); }
  }
  if (amount > G.stats.best) G.stats.best = amount;
  if (amount > META.biggestWin) { META.biggestWin = amount; saveMeta(); }
  return { amount, notes, mult: m, jackpot };
}
// 덤(배율을 타지 않는 정액 보너스)
function bonus(amount, note, notes) { amount = Math.floor(amount); if (amount <= 0) return 0; G.money += amount; G.stats.won += amount; notes.push(`${note} +${amount.toLocaleString('ko-KR')}원`); return amount; }
function lossRefund(stake, game) {
  const notes = []; let back = 0;
  if (G.buffs.refund) { back = stake; notes.push('환불 영수증: 전액 환불'); delete G.buffs.refund; }
  else {
    if (game === 's' && has('receipt')) { back += Math.floor(stake * 0.4); notes.push('영수증 뭉치 40% 환불'); }
    if ((game === 'p' || game === 'h') && has('insurance')) { back += Math.floor(stake * 0.2); notes.push('낙첨 보험 20% 환불'); }
  }
  G.money += back;
  return { back, notes };
}
// 바로 결과가 나는 판(긁기 · 파워볼 · 경마)이 끝난 뒤
function afterPlay(win, game) { G.stats.plays++; G.playsToday++; G.lastGame = game; if (win) { G.pity = 0; G.streak++; } else { G.pity++; G.streak = 0; } }
function afterBuy(game) { G.stats.plays++; G.playsToday++; G.lastGame = game; }

// ── 긁는 복권 ──
function scratchTiers() {
  const out = [];
  for (let i = 0; i < TICKETS.length && i < G.week; i++) out.push(Object.assign({ base: 1000 * K_TABLE[i] }, TICKETS[i]));
  if (G.week > 5) out.push({ id: 't_black', name: 'VIP 블랙', hue: 'ink', base: 1000 * K() });
  for (const t of out) t.price = round100(t.base * (G.event === 'sale' ? 0.8 : 1));
  return out;
}
function scratchProbs(price) {
  const mul = luck('s', price) * (has('coin') ? 1.4 : 1);
  let probs = SCRATCH_TABLE.map(([m, p]) => p * mul);
  const sum = probs.reduce((a, b) => a + b, 0);
  if (sum > 0.9) probs = probs.map((p) => p * 0.9 / sum);
  return probs;
}
function scratchRollOnce(probs) { let r = rnd(); for (let i = 0; i < probs.length; i++) { r -= probs[i]; if (r < 0) return i; } return -1; }
function scratchOdds(price) {
  const probs = scratchProbs(price), n = rolls() + (has('xray') ? 1 : 0);
  const cum = []; const lose = 1 - probs.reduce((a, b) => a + b, 0); let acc = lose;
  for (let i = 0; i < probs.length; i++) { acc += probs[i]; cum.push(acc); }
  const out = []; let prev = Math.pow(lose, n);
  for (let i = 0; i < probs.length; i++) { const c = Math.pow(cum[i], n); out.push(c - prev); prev = c; }
  return { win: 1 - Math.pow(lose, n), each: out };
}
function scratchGrid(tierBase, idx) {
  const amt = (i) => SCRATCH_TABLE[i][0] * tierBase;
  const cells = [], count = {};
  const others = [0, 1, 2, 3, 4, 5, 6].filter((i) => i !== idx);
  if (idx >= 0) { for (let k = 0; k < 3; k++) cells.push(idx); }
  while (cells.length < 9) {
    const i = others[wpick(others.map((o) => [3, 3, 2.5, 2, 1.2, 1, 0.8][o]))];
    if ((count[i] || 0) >= 2) continue;
    count[i] = (count[i] || 0) + 1; cells.push(i);
  }
  return { cells: shuffle(cells).map(amt), pairs: Object.values(count).filter((c) => c === 2).length };
}
function scratchBuy(tierIdx) {
  const t = scratchTiers()[tierIdx];
  if (!t || G.stamina < 1 || G.money < t.price) return null;
  const probs = scratchProbs(t.price), n = rolls() + (has('xray') ? 1 : 0);
  spend(t.price); G.stamina--;
  let idx = -1; for (let i = 0; i < n; i++) idx = Math.max(idx, scratchRollOnce(probs));
  const res = { game: 's', tier: t, price: t.price, notes: [], win: idx >= 0, scanned: false, back: 0, payout: 0 };
  if (idx < 0 && G.buffs.scanner) {
    delete G.buffs.scanner; G.money += t.price; G.stats.spent -= t.price; G.stamina++;
    res.scanned = true; res.notes.push('복권 스캐너: 꽝이라 사지 않았다'); save(); return res;
  }
  if (idx >= 0 && has('goldfoil') && idx < SCRATCH_TABLE.length - 1 && rnd() < 0.3) { idx++; res.notes.push('금박 스티커: 한 등급 위'); }
  const g = scratchGrid(t.base, idx); res.cells = g.cells;
  if (idx >= 0) {
    let base = SCRATCH_TABLE[idx][0] * t.base;
    res.prize = base;
    if (has('scratcher')) { base *= 2; res.notes.push('황금 긁개 ×2'); }
    if (has('scombo') && G.sStreak > 0) { const k = Math.min(5, G.sStreak + 1); base *= k; res.notes.push(`긁기 콤보 ×${k}`); }
    const w = winPay(base, 's', t.price); res.payout = w.amount; res.notes.push(...w.notes); res.jackpot = w.jackpot;
    G.sStreak++;
  } else {
    G.sStreak = 0;
    const r = lossRefund(t.price, 's'); res.back = r.back; res.notes.push(...r.notes);
    if (has('pairs') && g.pairs >= 4) res.back += bonus(t.price * 3, '쌍쌍바', res.notes);
  }
  afterPlay(res.win, 's'); save();
  return res;
}

// ── 로또 ──
const lottoMaxLines = () => LOTTO_LINES + (has('syndicate') ? 3 : 0);
const lottoOpen = () => G.day <= 5;
const lottoDrawCount = () => 6 + (has('bonusball') ? 1 : 0);
function lottoBuy(nums, cost) {
  if (!lottoOpen() || G.stamina < 1 || cost < 100 || G.money < cost || cost > limit() || G.lotto.lines.length >= lottoMaxLines() || nums.length !== 6) return false;
  spend(cost); G.stamina--; delete G.buffs.limitbreak;
  G.lotto.lines.push({ nums: nums.slice().sort((a, b) => a - b), cost });
  afterBuy('l'); save(); return true;
}
function lottoDrawOnce() {
  const pool = G.lotto.pool, picked = new Set(); for (const l of G.lotto.lines) for (const n of l.nums) picked.add(n);
  const w = []; const mul = (has('magnet') ? 2 : 1) * luck('l', 0);
  for (let n = 1; n <= pool; n++) w.push(picked.has(n) ? mul : 1);
  const balls = G.lotto.known.filter((n) => n <= pool).slice(0, 6);
  for (const b of balls) w[b - 1] = 0;
  const cnt = lottoDrawCount();
  while (balls.length < cnt) { const i = wpick(w); balls.push(i + 1); w[i] = 0; }
  const results = G.lotto.lines.map((l) => { const m = Math.min(6, l.nums.filter((n) => balls.includes(n)).length); return { line: l, match: m, prize: (LOTTO_PRIZE[m] || 0) * l.cost }; });
  return { balls, results, total: results.reduce((a, r) => a + r.prize, 0) };
}
function lottoDraw() {
  if (!G.lotto.lines.length) return null;
  let best = null; for (let i = 0; i < rolls(); i++) { const d = lottoDrawOnce(); if (!best || d.total > best.total) best = d; }
  best.notes = []; best.payout = 0; best.extra = 0;
  const cost = G.lotto.lines.reduce((a, l) => a + l.cost, 0), sorted = best.balls.slice().sort((a, b) => a - b);
  let total = best.total;
  if (total > 0 && has('consecutive') && sorted.some((n, i) => i && n === sorted[i - 1] + 1)) { total *= 2; best.notes.push('연번 ×2'); }
  if (total > 0) { const w = winPay(total, 'l', cost); best.payout = w.amount; best.notes.push(...w.notes); best.jackpot = w.jackpot; }
  if (has('sevencharm')) { const k = best.balls.filter((n) => n % 10 === 7).length; if (k) best.extra += bonus(cost * k, `칠성 부적(7이 ${k}개)`, best.notes); }
  if (has('birthday') && best.balls.filter((n) => n <= 12).length >= 3) best.extra += bonus(baseLimit() * 2, '생일 번호', best.notes);
  best.balls = shuffle(best.balls);
  G.lotto.lines = []; G.lotto.known = [];
  return best;
}
function comb(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; }
function lottoBaseOdds(match) { const N = G.lotto.pool, d = lottoDrawCount(); return comb(6, match) * comb(N - 6, d - match) / comb(N, d); }

// ── 연금복권 ──
const pensionOpen = () => G.day <= 3;
function pensionBuy(digits, cost) {
  if (!pensionOpen() || G.stamina < 1 || cost < 100 || G.money < cost || cost > limit() || G.pension.tickets.length >= PENSION_TICKETS) return false;
  spend(cost); G.stamina--; delete G.buffs.limitbreak;
  G.pension.tickets.push({ d: digits.slice(), cost }); afterBuy('n'); save(); return true;
}
const pensionMatchP = () => Math.min(0.9, 0.1 * luck('n', 0) + (has('wornmachine') ? 0.15 : 0));
function pensionDrawOnce() {
  const first = G.pension.tickets[0].d, p = pensionMatchP(), d = [];
  for (let j = 0; j < 4; j++) {
    if (j === 3 && G.pension.known != null) { d.push(G.pension.known); continue; }
    if (rnd() < p) d.push(first[j]); else { let x; do { x = ri(10); } while (x === first[j]); d.push(x); }
  }
  const results = G.pension.tickets.map((t) => {
    let m = 0; for (let j = 3; j >= 0 && t.d[j] === d[j]; j--) m++;
    const pr = PENSION_PRIZE[m] || {};
    return { t, match: m, prize: (pr.mult || 0) * t.cost, daily: Math.floor((pr.daily || 0) * t.cost * (has('earlybird') ? 1.5 : 1)) };
  });
  return { digits: d, results, total: results.reduce((a, r) => a + r.prize, 0), daily: results.reduce((a, r) => a + r.daily, 0) };
}
function pensionDraw() {
  if (!G.pension.tickets.length) return null;
  let best = null; const score = (x) => x.total + x.daily * 20;
  for (let i = 0; i < rolls(); i++) { const d = pensionDrawOnce(); if (!best || score(d) > score(best)) best = d; }
  best.notes = []; best.payout = 0; best.extra = 0;
  const cost = G.pension.tickets.reduce((a, t) => a + t.cost, 0);
  if (best.total > 0) { const w = winPay(best.total, 'n', cost); best.payout = w.amount; best.notes = w.notes; }
  if (best.daily > 0) { G.pension.daily += best.daily; G.stats.wins++; }
  if (has('sevencharm')) { const k = best.digits.filter((n) => n === 7).length; if (k) best.extra += bonus(cost * k, `칠성 부적(7이 ${k}개)`, best.notes); }
  G.pension.tickets = []; G.pension.known = null;
  return best;
}

// ── 파워볼 ──
function pbWeights() {
  const w = []; for (let i = 0; i < 10; i++) w.push(1 * (has('oddball') && i % 2 ? 1.5 : 1) * (has('heavyball') && i < 5 ? 1.5 : 1) * (has('lucky7') && i === 7 ? 1.6 : 1));
  return w;
}
function pbMatch(bet, n) { if (bet === 'odd') return n % 2 === 1; if (bet === 'even') return n % 2 === 0; if (bet === 'under') return n < 5; if (bet === 'over') return n >= 5; return n === Number(bet); }
function pbInfo(bet, amount) {
  const w = pbWeights(); let a = 0, t = 0; for (let i = 0; i < 10; i++) { t += w[i]; if (pbMatch(bet, i)) a += w[i]; }
  const isNum = !isNaN(Number(bet));
  const mult = (isNum ? PB_PAY.num : PB_PAY.side) + (has('streak') ? Math.min(1.5, 0.3 * G.pbStreak) : 0) + (G.event === 'pbfever' ? 0.2 : 0);
  return { p: boost(a / t, 'p', amount || 0), mult: Math.round(mult * 100) / 100 };
}
function pbPlay(bet, amount) {
  if (G.stamina < 1 || amount < 100 || G.money < amount || amount > limit()) return null;
  const info = pbInfo(bet, amount);
  spend(amount); G.stamina--; delete G.buffs.limitbreak;
  const res = { game: 'p', bet, amount, notes: [], payout: 0, back: 0 };
  let win = rnd() < info.p;
  if (!win && G.buffs.remote) { delete G.buffs.remote; res.notes.push('추첨기 리모컨: 다시 추첨'); res.redraw = true; win = rnd() < info.p; }
  const w = pbWeights().map((x, i) => (pbMatch(bet, i) === win ? x : 0));
  res.pb = wpick(w); res.win = win;
  res.whites = shuffle(Array.from({ length: 28 }, (_, i) => i + 1)).slice(0, 5);
  const odds = res.whites.filter((n) => n % 2).length, sum = res.whites.reduce((a, b) => a + b, 0);
  if (win) {
    let base = Math.floor(amount * info.mult);
    if (has('sumodd') && sum % 2) { base = Math.floor(base * 1.3); res.notes.push('주판알: 합이 홀 +30%'); }
    const p = winPay(base, 'p', amount); res.payout = p.amount; res.notes.push(...p.notes); res.jackpot = p.jackpot; G.pbStreak++;
  } else {
    if (has('fourtaboo') && res.pb === 4) { G.money += amount; res.back = amount; res.notes.push('죽을 사: 건 돈 환급'); }
    else { const r = lossRefund(amount, 'p'); res.back = r.back; res.notes.push(...r.notes); }
    G.pbStreak = 0;
  }
  if (has('sevencharm') && res.pb === 7) res.payout += bonus(amount, '칠성 부적', res.notes);
  if (has('allsame') && (odds === 5 || odds === 0)) res.payout += bonus(amount * 8, '홀짝 통일', res.notes);
  afterPlay(win, 'p'); save();
  return res;
}

// ── 경마 ──
const raceOpen = () => G.day >= 4;
function makeRace() {
  const names = shuffle(HORSE_NAMES).slice(0, 6);
  const str = names.map(() => 0.4 + Math.pow(rnd(), 1.6) * 3);
  const sum = str.reduce((a, b) => a + b, 0);
  return {
    horses: names.map((name, i) => {
      const c = [-1, 0, 0, 1][ri(4)];
      const odds = Math.max(1.2, Math.round(HORSE_TAKEOUT / (str[i] / sum) * (G.event === 'rain' ? 1.2 : 1) * 10) / 10);
      return { name, str: str[i], cond: c, odds };
    }),
  };
}
const condFactor = (c) => (c > 0 ? 1.4 : c < 0 ? 0.7 : 1);
function raceWeights(mine) {
  return G.race.horses.map((h, i) => h.str * condFactor(h.cond) * (i === mine ? (has('jockey') ? 1.5 : 1) * (G.buffs.syringe ? 3 : 1) : 1));
}
function raceWinP(i, amount) { const w = raceWeights(i); return boost(w[i] / w.reduce((a, b) => a + b, 0), 'h', amount || 0); }
function racePlay(mine, amount) {
  if (!raceOpen() || G.stamina < 1 || amount < 100 || G.money < amount || amount > limit()) return null;
  const h = G.race.horses[mine], w = raceWeights(mine), pWin = raceWinP(mine, amount);
  spend(amount); G.stamina--; delete G.buffs.limitbreak;
  const res = { game: 'h', mine, amount, horses: G.race.horses, notes: [], payout: 0, back: 0 };
  if (G.buffs.syringe) { delete G.buffs.syringe; res.notes.push('도핑 주사'); }
  const first = rnd() < pWin;
  const order = []; const left = w.map((x, i) => ({ i, x }));
  const take = (idx) => order.push(left.splice(idx, 1)[0].i);
  if (first) take(left.findIndex((o) => o.i === mine));
  else take(wpick(left.map((o) => (o.i === mine ? 0 : o.x))));
  while (left.length) take(wpick(left.map((o) => o.x)));
  res.order = order; res.place = order.indexOf(mine) + 1;
  res.win = res.place === 1 || (res.place === 2 && has('stopwatch'));
  if (res.place === 2 && has('stopwatch')) res.notes.push('고장 난 스톱워치: 2착도 적중');
  if (res.win) {
    let base = amount * h.odds;
    if (has('longshot') && h.odds >= 8) { base *= 1.5; res.notes.push('대박 마권 +50%'); }
    const p = winPay(Math.floor(base), 'h', amount); res.payout = p.amount; res.notes.push(...p.notes); res.jackpot = p.jackpot;
  } else if (res.place === 2 && has('photo')) { G.money += amount; res.back = amount; res.notes.push('사진 판독: 2착, 건 돈 환급'); }
  else if (has('lane1') && order[0] === 0) { G.money += amount; res.back = amount; res.notes.push('1번 레인: 건 돈 환급'); }
  else { const r = lossRefund(amount, 'h'); res.back = r.back; res.notes.push(...r.notes); }
  afterPlay(res.win, 'h');
  G.race = makeRace(); save();
  return res;
}

// ── 알바 ──
const workCost = () => (has('wallet') ? 1 : 2);
const workMax = () => (has('parttimer') ? 2 : 1);
const workWage = () => Math.round(WORK_WAGE * G.week * (has('wallet') ? 2 : 1) * (G.event === 'overtime' ? 2 : 1) * (1 + roomStat('wage') / 100) / 100) * 100;
const canWork = () => G.works < workMax() && G.stamina >= workCost();
function work() { if (!canWork()) return 0; const w = workWage(); G.stamina -= workCost(); G.works++; G.money += w; save(); return w; }

// ── 사채 ──
const loanCap = () => baseLimit() * LOAN_CAP_MULT;
const loanLeft = () => Math.max(0, loanCap() - G.loan.borrowed);
const loanRate = () => (has('nointerest') ? 0 : LOAN_INTEREST);
function borrow(amount) {
  amount = Math.floor(Math.min(amount, loanLeft()) / 100) * 100; if (amount <= 0) return 0;
  G.loan.borrowed += amount; G.loan.owed += Math.round(amount * (1 + loanRate()) / 100) * 100; G.money += amount; save(); return amount;
}

// ── 거래소 ──
function rollReturn(a) {
  if (a.pump) { const pump = a.pump * ((G && G.relics.includes('whale')) ? 3 : 1); const r = rnd(); if (r < pump) return 0.8 + rnd() * 1.2; if (r < pump + a.dump) return -(0.45 + rnd() * 0.3); }
  return Math.max(-0.6, a.drift + a.vol * gauss());
}
const marketCap = () => limit() * MARKET_CAP_MULT;
// 포지션이 오늘 밤 받을 등락률(유물 포함). dir: 1 롱, -1 숏
function posReturn(dir, raw) {
  let r = raw * dir;
  if (has('pumpcrew') && dir > 0) r += 0.04;
  if (has('leverage')) r *= 2;
  if (has('stoploss')) r = Math.max(-0.05, r);
  if (has('shortseller') && dir < 0 && r > 0) r *= 1.5;
  return Math.max(-1, r);
}
function marketHints() {      // { id: 'up' | 'down' | 'top' } — 유물이 있을 때만
  const out = {};
  if (has('newspaper')) for (const a of ASSETS) out[a.id] = G.market.a[a.id].next >= 0 ? 'up' : 'down';
  if (has('tipsheet')) { let top = null; for (const a of ASSETS) if (!top || G.market.a[a.id].next > G.market.a[top].next) top = a.id; if (G.market.a[top].next > 0) out[top] = 'top'; }
  return out;
}
function marketOpen(id, dir, amount) {
  if (G.market.pos[id] || G.stamina < 1 || amount < 100 || G.money < amount || amount > marketCap()) return false;
  spend(amount); G.stamina--; delete G.buffs.limitbreak;
  G.market.pos[id] = { dir, cost: amount, value: Math.floor(amount * (1 - MARKET_FEE)) };
  G.playsToday++; save(); return true;
}
function marketClose(id) {
  const p = G.market.pos[id]; if (!p) return 0;
  delete G.market.pos[id]; G.money += p.value;
  if (p.value > p.cost) { G.stats.won += p.value - p.cost; if (p.value - p.cost > G.stats.best) G.stats.best = p.value - p.cost; }
  save(); return p.value;
}
function marketNight() {
  const rows = [];
  for (const a of ASSETS) {
    const m = G.market.a[a.id], raw = m.next, p = G.market.pos[a.id];
    m.price = Math.max(1, m.price * (1 + raw)); m.hist.push(m.price); if (m.hist.length > 14) m.hist.shift();
    const row = { id: a.id, raw, pos: null };
    if (p) { const r = posReturn(p.dir, raw), before = p.value; p.value = Math.max(0, Math.floor(p.value * (1 + r))); row.pos = { dir: p.dir, r, before, after: p.value, dead: p.value <= 0 }; if (p.value <= 0) delete G.market.pos[a.id]; }
    m.next = rollReturn(a);
    rows.push(row);
  }
  return rows;
}

// ── 내 방 ──
function buyRoom(id) {
  const it = ROOM.find((r) => r.id === id); if (!it || G.room.includes(id) || G.money < it.price) return false;
  G.money -= it.price; G.room.push(id);
  if (it.stat.stamina) G.stamina += it.stat.stamina;
  save(); return true;
}

// ── 암시장 ──
function rollRelics(n, weights, exclude) {
  const w = weights || { c: RARITY.c.w, r: RARITY.r.w, l: RARITY.l.w };
  const out = [];
  const pool = RELICS.filter((r) => !G.relics.includes(r.id) && !(exclude || []).includes(r.id));
  while (out.length < n && pool.length) {
    const i = wpick(pool.map((r) => w[r.rar] || 0.0001));
    out.push(pool[i].id); pool.splice(i, 1);
  }
  return out;
}
const shopDiscount = () => (has('coupon') ? 0.75 : 1) * (G.event === 'blackfriday' ? 0.7 : 1);
const relicPrice = (id) => round100(RARITY[relicDef(id).rar].price * priceScale() * shopDiscount());
const cheatPrice = (id) => round100(cheatDef(id).price * priceScale() * shopDiscount());
const relicSell = (id) => round100(RARITY[relicDef(id).rar].price * priceScale() * 0.4);
const rerollPrice = () => ((has('coupon') && G.shop.rerolls === 0) ? 0 : round100(1000 * priceScale() * (1 + G.shop.rerolls - (has('coupon') ? 1 : 0))));
function restock(newDay) {
  if (newDay) G.shop.rerolls = 0;
  G.shop.relics = rollRelics(4, null, G.reward ? G.reward.options : null);
  G.shop.cheats = shuffle(CHEATS).slice(0, 2).map((c) => c.id);
  for (const id of G.shop.relics) META.seenRelics[id] = META.seenRelics[id] || 1;
  for (const id of G.shop.cheats) META.seenCheats[id] = META.seenCheats[id] || 1;
  saveMeta();
}
function shopReroll() { const c = rerollPrice(); if (G.money < c) return false; G.money -= c; G.shop.rerolls++; restock(false); save(); return true; }
function gainRelic(id) {
  if (G.relics.includes(id)) return;
  G.relics.push(id); META.seenRelics[id] = 2; saveMeta();
  G.shop.relics = G.shop.relics.map((x) => (x === id ? null : x));
  if (id === 'energy') G.stamina++;
  if (id === 'ballthief' || id === 'rigged') syncLottoPool();
  if (id === 'insider' && lottoOpen()) addLottoKnown(2);
}
function dropRelic(id) {
  const i = G.relics.indexOf(id); if (i < 0) return false;
  G.relics.splice(i, 1);
  if (id === 'energy') G.stamina = Math.max(0, G.stamina - 1);
  if (id === 'ballthief' || id === 'rigged') syncLottoPool();
  return true;
}
function buyRelic(i) {
  const id = G.shop.relics[i]; if (!id || has(id) || G.relics.length >= relicSlots()) return false;
  const p = relicPrice(id); if (G.money < p) return false;
  G.money -= p; G.shop.relics[i] = null; gainRelic(id); save(); return true;
}
function buyCheat(i) {
  const id = G.shop.cheats[i]; if (!id || G.cheats.length >= cheatSlots()) return false;
  const p = cheatPrice(id); if (G.money < p) return false;
  G.money -= p; G.shop.cheats[i] = null; G.cheats.push(id); META.seenCheats[id] = 2; saveMeta(); save(); return true;
}
function sellRelic(id) { const p = relicSell(id); if (!dropRelic(id)) return 0; G.money += p; save(); return p; }
function cheatBlock(id) {
  const c = cheatDef(id);
  if (cheatsBlocked()) return '단속 중';
  if (c.use === 'arm' && G.buffs[id]) return '이미 대기 중';
  if (id === 'fortune' && G.buffs.fortune) return '이미 적용 중';
  if (id === 'note' && (!lottoOpen() || G.lotto.known.length >= 4)) return lottoOpen() ? '더 알 수 없음' : '추첨 끝남';
  if (id === 'digitnote' && (!pensionOpen() || G.pension.known != null)) return pensionOpen() ? '이미 알아냄' : '추첨 끝남';
  return '';
}
function useCheat(i) {
  const id = G.cheats[i]; if (!id || cheatBlock(id)) return null;
  const kept = has('recycle') && rnd() < 0.3;
  if (!kept) G.cheats.splice(i, 1);
  let msg = '';
  if (id === 'drink') { G.stamina += 2; msg = '체력 +2'; }
  else if (id === 'note') { addLottoKnown(1); msg = '이번 주 당첨 번호: ' + G.lotto.known.join(', '); }
  else if (id === 'digitnote') { G.pension.known = ri(10); msg = '이번 주 연금복권 끝자리: ' + G.pension.known; }
  else if (id === 'fortune') { G.buffs.fortune = true; msg = '오늘 당첨 확률 +20%'; }
  else { G.buffs[id] = true; msg = cheatDef(id).name + ' 대기'; }
  if (kept) msg += ' · 재활용: 사라지지 않았다';
  save(); return { id, msg };
}

// ── 하루 마치기 ──
// 밤 사이 일어난 일을 차례대로 돌려준다. 상태는 이미 다음 날 아침(또는 결산 뒤)으로 넘어가 있다.
function endDay() {
  const rep = { day: G.day, week: G.week, steps: [] };
  if (has('piggy') && G.money > 0) { const it = Math.floor(Math.min(G.money * 0.05, baseLimit() / 4)); if (it > 0) { G.money += it; rep.steps.push({ kind: 'interest', amount: it }); } }
  const hadPos = Object.keys(G.market.pos).length > 0, rows = marketNight();
  if (hadPos) rep.steps.push({ kind: 'market', rows });
  if (G.day === 3) { const d = pensionDraw(); if (d) rep.steps.push({ kind: 'pension', draw: d }); }
  if (G.day === 5) { const d = lottoDraw(); if (d) rep.steps.push({ kind: 'lotto', draw: d }); }
  if (G.day === 6) {
    let sold = 0; for (const id of Object.keys(G.market.pos)) sold += marketClose(id);
    const t = target(), ok = G.money >= t;
    const st = { kind: 'settle', target: t, loan: G.loan.owed, sold, money: G.money, ok, bailout: false, saver: 0 };
    if (ok) { G.money -= t; if (has('saver')) { st.saver = Math.floor(Math.min(G.money * 0.1, baseLimit() * 2)); G.money += st.saver; } }
    else if (has('bailout')) { st.bailout = true; G.relics.splice(G.relics.indexOf('bailout'), 1); G.money = 0; }
    rep.steps.push(st);
    if (ok || st.bailout) {
      if (G.week > META.bestWeek) META.bestWeek = G.week;
      const cleared = G.week;
      G.week++; G.day = 0; G.loan = { owed: 0, borrowed: 0 };
      if (cleared === FINAL_WEEK && !G.endless) { G.phase = 'won'; META.wins++; }
      else G.phase = 'reward';
      G.reward = { kind: 'week', options: rollRelics(3, { c: 30, r: 50, l: 20 }), cash: round100(baseLimit()) };
      startDay(); morningIncome();
    } else {
      G.phase = 'over';
      if (G.week - 1 > META.bestWeek) META.bestWeek = G.week - 1;
    }
    if (G.money > META.bestMoney) META.bestMoney = G.money;
    saveMeta(); save(); return rep;
  }
  G.day++; startDay(); morningIncome();
  G.phase = 'morning';
  if (G.money > META.bestMoney) { META.bestMoney = G.money; saveMeta(); }
  save(); return rep;
}
// 보상 고르기: i = 유물 번호, -1 = 현금, replace = 버릴 유물 id(칸이 찼을 때)
function takeReward(i, replace) {
  const r = G.reward; if (!r) return false;
  if (i >= 0) {
    if (G.relics.length >= relicSlots()) { if (!replace || !dropRelic(replace)) return false; }
    gainRelic(r.options[i]);
  } else if (r.cash) G.money += r.cash;
  G.reward = null; G.phase = 'weekintro'; save(); return true;
}
// 지금 할 수 있는 일이 하나도 없는가(돈이 없어 살 수 없고 알바도 못 함)
function stuck() { return G.money < 100 && !canWork() && !Object.keys(G.market.pos).length; }

if (typeof module !== 'undefined') module.exports = {};
