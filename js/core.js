// 럭키 위크 — 규칙. 화면을 모른다(상태 G를 바꾸고 결과를 돌려준다). node에서도 돈다(tools/sim.js).
'use strict';

const SAVE_V = 9;
const SAVE_KEY = 'luckyweek.save.v9', META_KEY = 'luckyweek.meta.v1';
let G = null;
let META = { runs: 0, wins: 0, bestWeek: 0, bestMoney: 0, biggestWin: 0, seenRelics: {}, seenCheats: {}, tips: {}, bgm: {}, tutorialDone: false, opt: { vol: 0.6, music: 0.5, fast: false, sfxFiles: true } };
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
function loadMeta() { try { const m = JSON.parse(store.getItem(META_KEY)); if (m) { META = Object.assign(META, m); META.opt = Object.assign({ vol: 0.6, music: 0.5, fast: false, sfxFiles: true }, m.opt || {}); META.tips = META.tips || {}; META.bgm = META.bgm || {}; } } catch (e) {} }
function save() { try { if (G) store.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) {} }
function hasSave() { try { const g = JSON.parse(store.getItem(SAVE_KEY)); return !!(g && g.v === SAVE_V && g.phase !== 'over' && g.phase !== 'done'); } catch (e) { return false; } }
function loadRun() { try { const g = JSON.parse(store.getItem(SAVE_KEY)); if (g && g.v === SAVE_V) { G = g; return true; } } catch (e) {} return false; }
function clearRun() { try { store.removeItem(SAVE_KEY); } catch (e) {} }

// ── 조회 ──
const relicDef = (id) => RELICS.find((r) => r.id === id);
const cheatDef = (id) => CHEATS.find((c) => c.id === id);
const assetDef = (id) => ASSETS.find((a) => a.id === id);
const has = (id) => G.relics.includes(id);
const weekK = (w) => (w <= 5 ? K_TABLE[w - 1] : K_TABLE[4] * Math.pow(2, w - 5));
const K = () => weekK(G.week);
// 가진 것(가구 · 옷 · 차 · 집)이 올려 주는 스탯 합
function ownStat(k) {
  let v = 0;
  for (const id of G.room) v += (ROOM.find((r) => r.id === id).stat || {})[k] || 0;
  for (const id of G.fashion) v += (FASHION.find((r) => r.id === id).stat || {})[k] || 0;
  if (G.car) v += (CARS.find((c) => c.id === G.car).stat || {})[k] || 0;
  v += (HOUSES[G.house].stat || {})[k] || 0;
  return v;
}
const roomStat = ownStat;
const charm = () => ownStat('charm');
const outfitLevel = () => G.fashion.reduce((a, id) => Math.max(a, (FASHION.find((f) => f.id === id).lv) || 0), 0);
const relicSlots = () => RELIC_SLOTS + roomStat('relicSlot');
const cheatSlots = () => CHEAT_SLOTS + roomStat('cheatSlot');
const baseTarget = (w) => (w <= 5 ? TARGETS[w - 1] : TARGETS[4] * Math.pow(2, w - 5));
const weekTarget = () => Math.round(baseTarget(G.week) * (has('ledger') ? 0.85 : 1) / 100) * 100;
const target = () => weekTarget() + G.loan.owed;          // 사채 원리금이 얹힌 이번 주 낼 돈
const baseLimit = () => Math.round(BASE_LIMIT * K() * (has('vip') ? 2 : 1) * (1 + ownStat('guts') / 100) / 100) * 100;
const limit = () => baseLimit() * (G.buffs.limitbreak ? 3 : 1);
// 단골 등급(1~4): 그 가게에서 논 횟수. g = 'p' 'h' 'l' 'n' 'm'
const regLevel = (g) => REG_NEED.filter((n) => (G.reg[g] || 0) >= n).length;
const regNext = (g) => { const lv = regLevel(g); return lv >= REG_NEED.length ? 0 : REG_NEED[lv] - (G.reg[g] || 0); };
// 그 가게에서 한 번에 걸 수 있는 돈
const vLimit = (g) => Math.max(500, Math.round(baseLimit() * REG_FACTOR[regLevel(g) - 1] / 100) * 100) * (G.buffs.limitbreak ? 3 : 1);
const priceScale = () => Math.pow(K(), 0.8);
const maxStamina = () => BASE_STAMINA + (has('energy') ? 1 : 0) + roomStat('stamina');
const eventDef = () => EVENTS.find((e) => e.id === G.event) || null;
// 단계 개방: 열렸으면 '', 아니면 잠긴 이유
function venueLock(id) {
  if (id === 'market') return G.room.includes('monitors') ? '' : (G.week < UNLOCK_WEEK.room ? `${UNLOCK_WEEK.room}주차에 내 방이 열린다` : '내 방에서 컴퓨터를 사면 열린다');
  const w = UNLOCK_WEEK[id] || 1;
  return G.week >= w ? '' : `${w}주차에 열린다`;
}
// 그 종류 유물이 지금(ahead주 뒤) 쓸모가 있는가 — 암시장 · 보상이 잠긴 곳의 유물을 내놓지 않게
function relicUsable(r) {
  const wk = G.week;
  if (r.tag === 'p') return wk >= UNLOCK_WEEK.pb;
  if (r.tag === 'n') return wk >= UNLOCK_WEEK.pension;
  if (r.tag === 'h') return wk >= UNLOCK_WEEK.race;
  if (r.tag === 'm') return G.room.includes('monitors');
  if (r.id === 'nointerest' || r.id === 'debtlever') return wk >= UNLOCK_WEEK.loan;
  return true;
}
const cheatsBlocked = () => G.event === 'crackdown';
// 당첨 확률 배수. game: 's' 'p' 'h' 'l' 'n', amount: 건 돈(모르면 0)
function luck(game, amount) {
  let m = 1 + roomStat('luck') / 100;
  if (has('clover')) m *= 1.08;
  if (G.buffs.fortune) m *= 1.2;
  if (has('mirror')) m *= 1 + 0.04 * Math.min(G.pity, 10);
  if (G.event === 'lucky') m *= 1.1;
  if (G.fortuneLuck) m *= 1 + G.fortuneLuck;
  if (G.fever > 0) m *= 1 + FEVER.luck;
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
    v: SAVE_V, week: 1, day: 0, money: START_MONEY, stamina: BASE_STAMINA, relics: [], cheats: [], buffs: {}, room: [], house: 0,
    tut: { on: !META.tutorialDone, step: 0, shop: false },
    hero: 'm', fashion: [], car: null, reg: { p: 0, h: 0, l: 0, n: 0, m: 0 }, taxBase: 0, fortuneLuck: 0, omikujiDone: false, onsen: false, onsenMorning: false,
    scratch: { stamps: 0, books: {}, news: [], pot: JACKPOT.base, nextGold: false, coins: ['c10'], board: 1, carry: 0 },
    fever: 0, feverStart: false, mission: null, missionJust: false, kindsToday: [],
    punch: null, dbl: null, second: 0, yabawi: null, bingo: null, bingoJust: null,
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
  G.phase = 'pick';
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
  G.omikujiDone = false; G.fortuneLuck = 0; G.onsenMorning = false;
  G.dbl = null; G.bingoJust = null;
  if (!G.punch || G.punch.week !== G.week) punchNew(); else G.punch.today = 0;
  if (!G.bingo || G.bingo.week !== G.week) bingoNew();
  G.yabawi = !venueLock('yabawi') && rnd() < YABAWI.chance ? { done: false, round: null } : null;
  G.kindsToday = []; rollMission(); if (!G.scratch.nextGold) G.scratch.nextGold = rnd() < GOLD.chance * (coinNow().gold || 1);
  const pool = EVENTS.filter((e) => (!e.days || e.days.includes(G.day)) && !(e.id === 'rain' && venueLock('race')) && !(e.id === 'pbfever' && venueLock('pb')));
  G.event = (G.week === 1 && G.day === 0) ? null : (rnd() < 0.55 ? pick(pool).id : null);
  G.stamina = Math.max(1, maxStamina() + (G.event === 'insomnia' ? 1 : 0) - (G.event === 'tired' ? 1 : 0) + (has('monday') && G.day === 0 ? 2 : 0) + (has('weekend') && G.day >= 5 ? 1 : 0));
  if (G.onsen) { G.onsen = false; G.onsenMorning = true; G.stamina += 2; G.fortuneLuck = 0.15; }   // 온천 다녀온 아침
  if (G.day === 0) {            // 새 주
    G.lotto.lines = []; G.lotto.known = []; syncLottoPool();
    if (has('insider')) addLottoKnown(2);
    G.pension.tickets = []; G.pension.known = null;
  }
  restock(true);
  boardSwap();
  restockBooks(G.day === 0 || !!first);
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
function spend(n) { G.money -= n; G.stats.spent += n; G.taxBase -= n; }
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
  if (G.fever > 0) add(FEVER.mult, `피버 ×${FEVER.mult}`);
  if (has('doubleup') && stake > 0 && base <= stake * 2 && rnd() < 0.3) add(2, '더블 업 ×2');
  if (has('cat') && rnd() < 0.2) add(2, '마네키네코 ×2');
  if (has('calendar') && G.day === 4) add(2, '13일의 금요일 ×2');
  if (G.buffs.doublechance) { add(2, '더블 찬스 ×2'); delete G.buffs.doublechance; }
  const amount = Math.floor(base * m);
  G.money += amount; G.stats.wins++; G.stats.won += amount; G.taxBase += amount;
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
function bonus(amount, note, notes) { amount = Math.floor(amount); if (amount <= 0) return 0; G.money += amount; G.stats.won += amount; G.taxBase += amount; notes.push(`${note} +${amount.toLocaleString('ko-KR')}원`); return amount; }
function lossRefund(stake, game) {
  const notes = []; let back = 0;
  if (G.buffs.refund) { back = stake; notes.push('환불 영수증: 전액 환불'); delete G.buffs.refund; }
  else {
    if (game === 's' && has('receipt')) { back += Math.floor(stake * 0.4); notes.push('영수증 뭉치 40% 환불'); }
    if ((game === 'p' || game === 'h') && has('insurance')) { back += Math.floor(stake * 0.2); notes.push('낙첨 보험 20% 환불'); }
  }
  G.money += back; G.taxBase += back;
  return { back, notes };
}
// 바로 결과가 나는 판(긁기 · 파워볼 · 경마)이 끝난 뒤
function afterPlay(win, game, amount) {
  G.stats.plays++; G.playsToday++; G.lastGame = game;
  if (amount && game in G.reg && amount >= vLimit(game)) missionHit('maxbet');
  if (game in G.reg) G.reg[game]++;
  if (G.fever > 0) G.fever--;
  if (!win) G.second = Math.min(SECOND.max, G.second + 1);
  bingoCall();
  if (win) { G.pity = 0; G.streak++; if (G.fever === 0 && G.streak % FEVER.need === 0) { G.fever = FEVER.plays; G.feverStart = true; } } else { G.pity++; G.streak = 0; }
  missionHit(win ? 'win' : 'lose'); if (game === 's') missionHit('scratch'); kindHit(game);
}
function afterBuy(game) { G.stats.plays++; G.playsToday++; G.lastGame = game; if (game in G.reg) G.reg[game]++; if (game === 'l') missionHit('lotto'); kindHit(game); bingoCall(); }
// ── 오늘의 도전 ──
function rollMission() {
  const pool = MISSIONS.filter((m) => (m.week || 1) <= G.week && (!m.days || m.days.includes(G.day)));
  const m = pick(pool);
  G.mission = { id: m.id, text: m.text, need: m.need, on: m.on, got: 0, done: false, reward: round100(baseLimit() * MISSION_REWARD) };
}
function missionHit(on, n) {
  const m = G.mission; if (!m || m.done || m.on !== on) return;
  m.got = Math.min(m.need, m.got + (n || 1));
  if (m.got >= m.need) { m.done = true; G.money += m.reward; G.missionJust = true; }
}
function kindHit(game) { if (!G.kindsToday.includes(game)) { G.kindsToday.push(game); missionHit('kinds'); } }
// ── 긁는 동전 ──
const coinNow = () => COINS.filter((c) => G.scratch.coins.includes(c.id)).pop();
function buyCoin(id) { const c = COINS.find((x) => x.id === id); if (!c || G.scratch.coins.includes(id) || G.money < c.price) return false; G.money -= c.price; G.scratch.coins.push(id); save(); return true; }

// ── 주인공 ──
function setHero(g) { G.hero = g === 'f' ? 'f' : 'm'; G.phase = 'intro'; save(); }

// ── 도입부 ──
// 첫 복권: 천 원을 내고 반드시 INTRO_WIN이 당첨된다(유물 · 배율을 타지 않는다)
function introTicket() {
  const t = boardTickets()[0];
  G.money += INTRO_WIN - t.price; G.stats.plays++; G.stats.wins++; G.stats.won += INTRO_WIN; G.stats.spent += t.price; if (INTRO_WIN > G.stats.best) G.stats.best = INTRO_WIN;
  G.scratch.stamps++;
  const g = scratchGrid(t.price, INTRO_WIN / t.price, scratchMults(t));
  G.phase = 'start'; save();
  return { game: 's', tier: Object.assign({ base: t.price }, t), price: t.price, notes: [], win: true, cells: g.cells, prize: INTRO_WIN, payout: INTRO_WIN, back: 0 };
}
function introSkip() { if (G.phase !== 'intro') return; G.money += INTRO_WIN - boardTickets()[0].price; G.scratch.stamps++; G.stats.plays++; G.stats.wins++; G.stats.won += INTRO_WIN; G.phase = 'start'; save(); }

// ── 긁는 복권 ──
const LADDER = [1, 2, 5, 10, 20, 30, 50, 100, 200];
const scratchMults = (t) => [...new Set([...SCRATCH_DECOY, ...(t.table ? t.table.map((x) => x[0]) : t.book.prizes.map((x) => x[0]))])].sort((a, b) => a - b);
const scratchRolls = () => rolls() + (has('xray') ? 1 : 0);
function newBook(t) { return { left: t.book.prizes.map((x) => x[1]), blank: t.book.n - t.book.prizes.reduce((a, x) => a + x[1], 0) }; }
const bookCount = (b) => b.blank + b.left.reduce((a, n) => a + n, 0);
// ── 판갈이: 주차마다 복권방 진열이 통째로 바뀐다 ──
const boardNo = (w) => Math.floor(((w || G.week) - 1) / BOARD_SPAN) + 1;      // 몇 번째 판인가(1부터)
const boardStart = (n) => (n - 1) * BOARD_SPAN + 1;                           // 그 판이 시작한 주차
const boardIdx = () => Math.min(boardNo(), BOARDS.length) - 1;
const boardName = () => BOARDS[boardIdx()].name + (boardNo() > BOARDS.length ? ` ${boardNo() - BOARDS.length + 1}호점` : '');
const boardNew = () => G.week > 1 && boardStart(boardNo()) === G.week;        // 이번 주에 판이 바뀌었나
const boardNextWeek = () => boardStart(boardNo() + 1);
function boardTickets() {
  const n = boardNo(), bi = boardIdx(), unit = 1000 * weekK(boardStart(n));
  return TICKET_SLOTS.map((sl, i) => { const [name, ico, hue] = BOARDS[bi].tickets[i]; return Object.assign({}, sl, { id: `b${n}_${i}`, name, ico, icoB: BOARDS[bi].b, hue, slot: sl.price, price: sl.price * unit }); });
}
function boardSwap() {
  const S = G.scratch; if (S.board === boardNo()) return;
  S.carry = Math.min(STAMP_CARRY.max, Math.floor(S.stamps / STAMP_CARRY.per)); S.stamps = S.carry;
  S.board = boardNo(); S.books = {}; S.pot = Math.max(S.pot, JACKPOT.base * K());
}
function restockBooks(all) { for (const t of boardTickets()) if (t.book && (all || !G.scratch.books[t.id] || bookCount(G.scratch.books[t.id]) === 0)) G.scratch.books[t.id] = newBook(t); }
function scratchTiers() {
  return boardTickets().map((t) => Object.assign({}, t, { base: t.price, price: round100(t.price * (G.event === 'sale' ? 0.8 : 1)), lock: Math.max(0, t.need - G.scratch.stamps), left: t.book ? bookCount(G.scratch.books[t.id]) : null }));
}
// 한 번 뽑을 때 등급별 확률(배수가 낮은 것부터). 운 · 행운의 동전 반영, 「좋은 쪽」 추첨은 넣기 전
function scratchBase(t) {
  const mul = luck('s', t.price) * (has('coin') ? 1.4 : 1) * (1 + (coinNow().luck || 0));
  if (t.table) {
    let probs = t.table.map((x) => x[1] * mul); const sum = probs.reduce((a, b) => a + b, 0);
    if (sum > 0.9) probs = probs.map((p) => p * 0.9 / sum);
    return t.table.map((x, i) => ({ mult: x[0], p: probs[i] }));
  }
  const b = G.scratch.books[t.id], w = b.left.map((n) => n * mul), W = b.blank + w.reduce((a, x) => a + x, 0);
  return t.book.prizes.map((x, i) => ({ mult: x[0], p: W > 0 ? w[i] / W : 0, left: b.left[i], of: x[1], bi: i })).sort((a, b2) => a.mult - b2.mult);
}
// 화면에 보이는 지금 확률(「좋은 쪽」 추첨 포함)
function scratchOdds(tierIdx) {
  const t = boardTickets()[tierIdx], rows = scratchBase(t), n = scratchRolls();
  const lose = Math.max(0, 1 - rows.reduce((a, r) => a + r.p, 0)); let acc = lose, prev = Math.pow(lose, n);
  for (const r of rows) { acc += r.p; const c = Math.pow(Math.min(1, acc), n); r.pn = c - prev; prev = c; }
  return { win: 1 - Math.pow(lose, n), rows, left: t.book ? bookCount(G.scratch.books[t.id]) : null, of: t.book ? t.book.n : null };
}
// 한 장의 기대 환수율(대략, 승률 측정용) — 황금 복권 · 보너스 칸 · 잭팟 · 동전 환불까지 넣는다
function scratchEV(tierIdx) {
  const o = scratchOdds(tierIdx), t = scratchTiers()[tierIdx], coin = coinNow();
  let ev = o.rows.reduce((a, r) => a + r.pn * r.mult, 0) * (has('scratcher') ? 2 : 1) * (has('goldfoil') ? 1.25 : 1);
  ev *= (G.scratch.nextGold ? GOLD.mult : 1) * (1 + BONUS.x2.p) * (G.fever > 0 ? FEVER.mult : 1);
  const lose = 1 - o.win;
  ev += lose * (BONUS.free.p + (1 - BONUS.free.p) * Math.max(has('receipt') ? 0.4 : 0, coin.refund || 0));
  ev += jackpotChance(t) * G.scratch.pot / t.base;
  return ev;
}
// 칸 값: 숫자 = 금액, 'J' = 잭팟 무늬, 'x2' · 'free' · 'stamp' = 보너스 칸
function scratchGrid(base, winMult, mults, bonus) {
  const cells = [], count = {};
  const others = mults.filter((m) => m !== winMult);
  if (winMult) for (let k = 0; k < 3; k++) cells.push(winMult);
  let guard = 0;
  while (cells.length < 9 && guard++ < 500) {
    const m = others[wpick(others.map((_, i) => 3 / (1 + i * 0.6)))];
    if ((count[m] || 0) >= 2) continue;
    count[m] = (count[m] || 0) + 1; cells.push(m);
  }
  if (bonus) { const k = 3 * (winMult ? 1 : 0) + ri(9 - 3 * (winMult ? 1 : 0)); count[cells[k]]--; cells[k] = bonus; }
  return { cells: shuffle(cells).map((m) => (typeof m === 'number' ? m * base : m)), pairs: Object.values(count).filter((c) => c === 2).length };
}
const jackpotChance = (t) => Math.min(JACKPOT.max, JACKPOT.chance * (t ? t.slot : 1) * luck('s', 0));
function scratchBuy(tierIdx) {
  const t = scratchTiers()[tierIdx];
  if (!t || t.lock || G.stamina < 1 || G.money < t.price || (t.book && t.left <= 0)) return null;
  const rows = scratchBase(t), n = scratchRolls(), S = G.scratch, coin = coinNow();
  spend(t.price); G.stamina--;
  let pickRow = null;
  for (let i = 0; i < n; i++) { let r = rnd(), got = null; for (const row of rows) { r -= row.p; if (r < 0) { got = row; break; } } if (got && (!pickRow || got.mult > pickRow.mult)) pickRow = got; }
  const jack = rnd() < jackpotChance(t);
  const res = { game: 's', tier: t, price: t.price, notes: [], win: !!pickRow || jack, scanned: false, back: 0, payout: 0, unlocked: null, gold: !!S.nextGold, bonus: null, jackpotHit: jack };
  if (!res.win && G.buffs.scanner) {
    delete G.buffs.scanner; G.money += t.price; G.stats.spent -= t.price; G.taxBase += t.price; G.stamina++;
    res.scanned = true; res.notes.push('복권 스캐너: 꽝이라 사지 않았다'); save(); return res;
  }
  S.nextGold = false;
  if (t.book) { const b = S.books[t.id]; if (pickRow) b.left[pickRow.bi] = Math.max(0, b.left[pickRow.bi] - 1); else b.blank = Math.max(0, b.blank - 1); }
  let mult = pickRow ? pickRow.mult : 0;
  if (mult && has('goldfoil') && rnd() < 0.3) { const up = LADDER.find((x) => x > mult); if (up) { mult = up; res.notes.push('금박 스티커: 한 등급 위'); } }
  // 보너스 칸
  if (!jack) { if (mult && rnd() < BONUS.x2.p) res.bonus = 'x2'; else if (!mult && rnd() < BONUS.free.p) res.bonus = 'free'; else if (rnd() < BONUS.stamp.p) res.bonus = 'stamp'; }
  const g = scratchGrid(t.base, jack ? 'J' : (mult || null), [...new Set([...scratchMults(t), mult || 1])].sort((a, b) => a - b), res.bonus); res.cells = g.cells;
  // 잭팟 무늬가 둘만 나오는 판(아깝다)
  if (!jack && rnd() < JACKPOT.tease) { const idx = shuffle(g.cells.map((_, i) => i).filter((i) => typeof g.cells[i] === 'number' && g.cells[i] !== mult * t.base)).slice(0, 2); if (idx.length === 2) idx.forEach((i) => { g.cells[i] = 'J'; }); }
  if (jack) {
    res.prize = 'J'; const pot = S.pot; S.pot = JACKPOT.base * K();
    res.payout = bonus(pot, '누적 잭팟', res.notes); G.stats.wins++; if (pot > G.stats.best) G.stats.best = pot;
    G.sStreak++;
  } else if (mult) {
    let base = mult * t.base;
    res.prize = base;
    if (res.gold) { base *= GOLD.mult; res.notes.push(`황금 복권 ×${GOLD.mult}`); }
    if (res.bonus === 'x2') { base *= 2; res.notes.push('보너스 칸 ×2'); }
    if (has('scratcher')) { base *= 2; res.notes.push('황금 긁개 ×2'); }
    if (has('scombo') && G.sStreak > 0) { const k = Math.min(5, G.sStreak + 1); base *= k; res.notes.push(`긁기 콤보 ×${k}`); }
    const w = winPay(base, 's', t.price); res.payout = w.amount; res.notes.push(...w.notes); res.jackpot = w.jackpot;
    G.sStreak++;
  } else {
    G.sStreak = 0;
    S.pot += Math.round(t.price * JACKPOT.feed);
    if (res.bonus === 'free') { G.money += t.price; G.taxBase += t.price; G.stamina++; res.back = t.price; res.notes.push('보너스 칸: 한 장 더'); }
    else {
      const r = lossRefund(t.price, 's'); res.back = r.back; res.notes.push(...r.notes);
      if (coin.refund && !r.back) { const b = Math.floor(t.price * coin.refund); G.money += b; G.taxBase += b; res.back += b; res.notes.push(`${coin.name} ${Math.round(coin.refund * 100)}% 환불`); }
    }
    if (has('pairs') && g.pairs >= 4) res.back += bonus(t.price * 3, '쌍쌍바', res.notes);
    if (res.gold) res.notes.push('황금 복권이었는데…');
  }
  G.scratch.stamps += 1 + (res.bonus === 'stamp' ? 2 : 0); if (res.bonus === 'stamp') res.notes.push('보너스 칸: 도장 +2');
  const opened = boardTickets().filter((x) => x.need > 0 && x.need <= G.scratch.stamps && x.need > G.scratch.stamps - 1 - (res.bonus === 'stamp' ? 2 : 0)).pop(); if (opened) res.unlocked = opened.name;
  S.nextGold = rnd() < GOLD.chance * (coin.gold || 1);
  afterPlay(res.win, 's'); dblSet(res.payout); save();
  return res;
}
// 밤마다 다른 손님이 판에서 사 간다. 1등이 나가면 소식으로 남긴다
function booksNight() {
  const news = [];
  for (const t of boardTickets()) {
    if (!t.book) continue;
    const b = G.scratch.books[t.id], top = b.left[0];
    for (let k = Math.min(bookCount(b), Math.round(t.book.n * BOOK_NIGHT_SALE)); k > 0; k--) {
      let r = ri(bookCount(b));
      if (r < b.blank) { b.blank--; continue; }
      r -= b.blank; for (let i = 0; i < b.left.length; i++) { if (r < b.left[i]) { b.left[i]--; break; } r -= b.left[i]; }
    }
    if (G.scratch.stamps >= t.need) {
      if (top > 0 && b.left[0] === 0) news.push(`${t.name}: 1등을 다른 손님이 가져갔다`);
      else if (b.left[0] > 0 && bookCount(b) <= t.book.n * 0.35) news.push(`${t.name}: ${bookCount(b)}장 남았는데 1등이 아직 있다`);
    }
  }
  return news;
}

// ── 로또 ──
const lottoMaxLines = () => LOTTO_LINES_BY_LV[regLevel('l') - 1] + (has('syndicate') ? 3 : 0);
const lottoOpen = () => G.day <= 5;
const lottoDrawCount = () => 6 + (has('bonusball') ? 1 : 0);
function lottoBuy(nums, cost) {
  if (!lottoOpen() || G.stamina < 1 || cost < 100 || G.money < cost || cost > vLimit('l') || G.lotto.lines.length >= lottoMaxLines() || nums.length !== 6) return false;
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
const pensionMax = () => (regLevel('n') >= 3 ? PENSION_TICKETS : 1);
function pensionBuy(digits, cost) {
  if (venueLock('pension') || !pensionOpen() || G.stamina < 1 || cost < 100 || G.money < cost || cost > vLimit('n') || G.pension.tickets.length >= pensionMax()) return false;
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
// 등급이 올라야 열리는 내기: 언더/오버는 2등급, 숫자는 3등급
const pbBetLock = (bet) => { const lv = regLevel('p'); if (bet === 'odd' || bet === 'even') return 0; if (bet === 'under' || bet === 'over') return lv >= 2 ? 0 : 2; return lv >= 3 ? 0 : 3; };
function pbPlay(bet, amount) {
  if (venueLock('pb') || pbBetLock(bet) || G.stamina < 1 || amount < 100 || G.money < amount || amount > vLimit('p')) return null;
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
  afterPlay(win, 'p', amount); dblSet(res.payout); save();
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
  if (venueLock('race') || !raceOpen() || G.stamina < 1 || amount < 100 || G.money < amount || amount > vLimit('h')) return null;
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
  afterPlay(res.win, 'h', amount); dblSet(res.payout);
  G.race = makeRace(); save();
  return res;
}

// ── 알바 ──
const workCost = () => (has('wallet') ? 1 : 2);
const workMax = () => (has('parttimer') ? 2 : 1);
const workWage = () => Math.round((WORK_WAGE + WORK_WAGE_STEP * (G.week - 1)) * (has('wallet') ? 2 : 1) * (G.event === 'overtime' ? 2 : 1) * (1 + roomStat('wage') / 100) / 100) * 100;
const canWork = () => G.works < workMax() && G.stamina >= workCost();
function work() { if (!canWork()) return 0; const w = workWage(); G.stamina -= workCost(); G.works++; G.money += w; missionHit('work'); save(); return w; }

// ── 사채 ──
const loanCap = () => baseLimit() * LOAN_CAP_MULT;
const loanLeft = () => (venueLock('loan') ? 0 : Math.max(0, loanCap() - G.loan.borrowed));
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
const marketCap = () => vLimit('m') * MARKET_CAP_MULT;
const assetLock = (id) => (regLevel('m') >= ASSET_LV[id] ? 0 : ASSET_LV[id]);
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
  if (venueLock('market') || assetLock(id) || G.market.pos[id] || G.stamina < 1 || amount < 100 || G.money < amount || amount > marketCap()) return false;
  spend(amount); G.stamina--; delete G.buffs.limitbreak;
  G.market.pos[id] = { dir, cost: amount, value: Math.floor(amount * (1 - MARKET_FEE)) };
  G.playsToday++; G.reg.m++; save(); return true;
}
function marketClose(id) {
  const p = G.market.pos[id]; if (!p) return 0;
  delete G.market.pos[id]; G.money += p.value; G.taxBase += p.value;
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
  const it = ROOM.find((r) => r.id === id); if (!it || venueLock('room') || it.tier > G.house || G.room.includes(id) || G.money < it.price) return false;
  G.money -= it.price; G.room.push(id);
  if (it.stat.stamina) G.stamina += it.stat.stamina;
  save(); return true;
}

function buyHouse() {
  const nx = HOUSES[G.house + 1]; if (!nx || venueLock('room') || G.money < nx.price) return false;
  G.money -= nx.price; G.house++; save(); return true;
}

function buyFashion(id) {
  const it = FASHION.find((f) => f.id === id); if (!it || venueLock('room') || G.fashion.includes(id) || G.money < it.price) return false;
  G.money -= it.price; G.fashion.push(id); save(); return true;
}
const carIndex = () => CARS.findIndex((c) => c.id === G.car);
function buyCar(id) {
  const i = CARS.findIndex((c) => c.id === id), it = CARS[i]; if (!it || venueLock('room') || i <= carIndex() || G.money < it.price) return false;
  const before = maxStamina();
  G.money -= it.price; G.car = id; G.stamina = Math.max(0, G.stamina + maxStamina() - before); save(); return true;
}

// ── 세금 ──
const taxDays = () => (G.week >= 4 ? [2, 5] : G.week >= 2 ? [2] : []);
const taxRate = () => (G.week <= 5 ? TAX_RATE[G.week - 1] : TAX_RATE_MAX) * (has('ledger') ? 0.5 : 1) * (1 - Math.min(0.5, charm() * 0.015));
function payTax() {
  const base = Math.max(0, G.taxBase), rate = taxRate(), due = Math.floor(base * rate / 100) * 100, paid = Math.min(G.money, due);
  G.money -= paid; G.taxBase = 0;
  return { kind: 'tax', base, rate, due, paid };
}

// ── 문방구 뽑기판 ──
const punchPrice = () => 1000 * K();
function punchNew() {
  const cells = []; for (const p of PUNCH.prizes) for (let i = 0; i < p.n; i++) cells.push(p.id);
  while (cells.length < PUNCH.cells) cells.push('');
  G.punch = { week: G.week, cells: shuffle(cells), open: Array(PUNCH.cells).fill(0), today: 0 };   // open: 0 닫힘 · 1 내가 · 2 남이
}
// 남은 칸 수와 상품별 남은 수
function punchLeft() {
  const P = G.punch, left = {}; let closed = 0;
  P.cells.forEach((id, i) => { if (!P.open[i]) { closed++; if (id) left[id] = (left[id] || 0) + 1; } });
  return { closed, left };
}
const punchLock = () => venueLock('punch') || (G.punch.today >= PUNCH.daily ? '오늘은 다 뜯었다' : punchLeft().closed === 0 ? '다 뜯긴 판' : G.money < punchPrice() ? '돈 부족' : '');
function punchPull(i) {
  const P = G.punch; if (punchLock() || P.open[i]) return null;
  const price = punchPrice(); spend(price); P.today++; P.open[i] = 1;
  const pr = PUNCH.prizes.find((x) => x.id === P.cells[i]) || null;
  const res = { game: 'k', price, prize: pr, payout: 0, notes: [], win: !!pr };
  if (pr && pr.mult) { const w = winPay(pr.mult * price, 'k', price); res.payout = w.amount; res.notes.push(...w.notes); }
  if (pr && pr.stamina) G.stamina += pr.stamina;
  if (pr && pr.stamp) G.scratch.stamps += pr.stamp;
  afterPlay(res.win, 'k'); dblSet(res.payout); save();
  return res;
}
// 밤마다 동네 애들이 몇 칸 뜯어 간다
function punchNight() {
  const P = G.punch; if (!P || venueLock('punch')) return [];
  const had = punchLeft().left.p1 || 0;
  const closed = shuffle(P.cells.map((_, i) => i).filter((i) => !P.open[i])).slice(0, PUNCH.night);
  for (const i of closed) P.open[i] = 2;
  const now = punchLeft();
  if (had && !now.left.p1) return ['뽑기판: 1등을 동네 애가 뽑아 갔다'];
  if (now.left.p1 && now.closed <= 20) return [`뽑기판: ${now.closed}칸 남았는데 1등이 아직 있다`];
  return [];
}
// ── 따블 승부 ── 방금 딴 돈을 반반에 건다
function dblSet(payout) { G.dbl = payout > 0 && !venueLock('double') ? { amount: payout, n: 0 } : null; }
function dblPlay() {
  const d = G.dbl; if (!d || d.n >= DOUBLE.max || G.money < d.amount) return null;
  const win = rnd() < DOUBLE.p, stake = d.amount; d.n++;
  if (win) { G.money += stake; G.taxBase += stake; G.stats.won += stake; d.amount = stake * 2; if (d.amount > G.stats.best) G.stats.best = d.amount; }
  else { G.money -= stake; G.taxBase -= stake; G.dbl = null; }
  save(); return { win, stake, total: win ? stake * 2 : 0, n: d.n, more: win && d.n < DOUBLE.max };
}
// ── 패자부활 추첨 ── 일요일 밤, 응모권 한 장씩
function secondDraw() {
  const n = G.second; if (!n) return null;
  const unit = baseLimit(), wins = [];
  for (let i = 0; i < n; i++) { let r = rnd(); for (const t of SECOND.tiers) { r -= t.p; if (r < 0) { wins.push({ i, name: t.name, amount: round100(t.mult * unit) }); break; } } }
  const total = wins.reduce((a, w) => a + w.amount, 0);
  G.money += total; G.taxBase += total; G.stats.won += total; G.second = 0;
  return { kind: 'second', n, wins, total };
}
// ── 야바위 아저씨 ──
const yabawiBets = () => YABAWI.bets.map((k) => round100(baseLimit() * k));
const yabawiHint = () => Math.min(YABAWI.hintMax, YABAWI.hintBase + charm() * YABAWI.hintPer);
function yabawiStart(amount) {
  const y = G.yabawi; if (!y || y.done || y.round || G.money < amount || !yabawiBets().includes(amount)) return null;
  spend(amount); y.round = { amount, ball: ri(3), pick: null, shown: null }; save(); return y.round;
}
// 컵을 고른다. 아저씨가 빈 컵 하나를 열어 주면 shown에 그 번호가 온다(그 뒤 yabawiFinal로 확정)
function yabawiPick(i) {
  const r = G.yabawi && G.yabawi.round; if (!r || r.pick != null) return null;
  r.pick = i;
  if (rnd() < yabawiHint()) r.shown = pick([0, 1, 2].filter((k) => k !== i && k !== r.ball));
  save(); return { shown: r.shown };
}
function yabawiFinal(i) {
  const y = G.yabawi, r = y && y.round; if (!r || r.pick == null || i === r.shown) return null;
  const win = i === r.ball, res = { game: 'y', win, ball: r.ball, pick: i, amount: r.amount, payout: 0, notes: [] };
  if (win) { const w = winPay(Math.round(r.amount * YABAWI.pay), 'y', r.amount); res.payout = w.amount; res.notes.push(...w.notes); }
  y.done = true; y.round = null; afterPlay(win, 'y'); dblSet(res.payout); save();
  return res;
}
// ── 주간 빙고 ──
const BINGO_LINES = (() => { const n = BINGO.size, L = []; for (let r = 0; r < n; r++) { L.push(Array.from({ length: n }, (_, c) => r * n + c)); L.push(Array.from({ length: n }, (_, c) => c * n + r)); } L.push(Array.from({ length: n }, (_, k) => k * n + k)); L.push(Array.from({ length: n }, (_, k) => k * n + n - 1 - k)); return L; })();
function bingoNew() { const n = BINGO.size * BINGO.size; G.bingo = { week: G.week, card: shuffle(Array.from({ length: n }, (_, i) => i + 1)), hit: Array(n).fill(0), lines: 0, full: false, last: 0 }; }
const bingoLines = () => BINGO_LINES.filter((l) => l.every((i) => G.bingo.hit[i]));
// 한 판마다 행운 번호 하나
function bingoCall() {
  const B = G.bingo; if (!B || venueLock('bingo') || B.full) return;
  const num = 1 + ri(B.card.length), k = B.card.indexOf(num); B.last = num;
  if (B.hit[k]) { G.bingoJust = { num, dup: true }; return; }
  B.hit[k] = 1;
  const lines = bingoLines().length, add = lines - B.lines; let pay = add * round100(baseLimit() * BINGO.line); B.lines = lines;
  if (B.hit.every(Boolean)) { B.full = true; pay += round100(baseLimit() * BINGO.full); }
  if (pay) { G.money += pay; G.taxBase += pay; G.stats.won += pay; }
  G.bingoJust = { num, add, pay, lines, full: B.full };
}

// ── 운세 뽑기 ──
const omikujiCost = () => 500 * K();
function omikujiDraw() {
  const cost = omikujiCost(); if (venueLock('omikuji') || G.omikujiDone || G.money < cost) return null;
  G.money -= cost; G.omikujiDone = true; missionHit('omikuji');
  const o = OMIKUJI[wpick(OMIKUJI.map((x) => x.w))], res = { id: o.id, name: o.name, text: o.text, extra: '' };
  if (o.id === 'great') G.onsen = true;
  else if (o.id === 'good') {
    if (G.cheats.length < cheatSlots() && rnd() < 0.6) { const c = pick(CHEATS); G.cheats.push(c.id); META.seenCheats[c.id] = 2; saveMeta(); res.extra = `치트 「${c.name}」을 얻었다`; }
    else { const m = cost * 4; G.money += m; res.extra = `쪽지 뒤에 ${m.toLocaleString('ko-KR')}원이 붙어 있었다`; }
  } else if (o.id === 'mid') G.fortuneLuck = 0.1;
  else if (o.id === 'bad') G.fortuneLuck = -0.05;
  else if (o.id === 'worst') { const lost = Math.floor(Math.min(G.money * 0.05, baseLimit() / 2) / 100) * 100; G.money -= lost; res.extra = lost ? `${lost.toLocaleString('ko-KR')}원을 흘렸다` : '다행히 흘릴 돈도 없었다'; }
  save(); return res;
}

// ── 암시장 ──
function rollRelics(n, weights, exclude) {
  const w = weights || { c: RARITY.c.w, r: RARITY.r.w, l: RARITY.l.w };
  const out = [];
  const pool = RELICS.filter((r) => !G.relics.includes(r.id) && !(exclude || []).includes(r.id) && relicUsable(r));
  while (out.length < n && pool.length) {
    const i = wpick(pool.map((r) => w[r.rar] || 0.0001));
    out.push(pool[i].id); pool.splice(i, 1);
  }
  return out;
}
const shopDiscount = () => (has('coupon') ? 0.75 : 1) * (G.event === 'blackfriday' ? 0.7 : 1) * (1 - Math.min(0.3, charm() / 100));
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
  if (taxDays().includes(G.day)) { const t = payTax(); if (t.base > 0 && t.rate > 0) rep.steps.push(t); }
  if (G.day === 6) {
    let sold = 0; for (const id of Object.keys(G.market.pos)) sold += marketClose(id);
    const sec = secondDraw(); if (sec) rep.steps.push(sec);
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
      G.scratch.news = [];
      startDay(); morningIncome();
    } else {
      G.phase = 'over';
      if (G.week - 1 > META.bestWeek) META.bestWeek = G.week - 1;
    }
    if (G.money > META.bestMoney) META.bestMoney = G.money;
    saveMeta(); save(); return rep;
  }
  G.scratch.news = booksNight().concat(punchNight());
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
