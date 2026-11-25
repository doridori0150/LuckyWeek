#!/usr/bin/env node
// 럭키 위크 — 승률 측정(규칙만 돌리는 자동 플레이). 사용: node tools/sim.js [판수=2000]
// 봇: 기대값이 가장 높은 복권에 건다. 기대값이 음수면 목표를 못 채울 때만 건다. 유물은 돈의 절반 이하면 산다.
const fs = require('fs'), path = require('path'), vm = require('vm');
// --targets=4만,12만,… : 처음 몇 주의 목표를 바꿔 끼워서 잰다(js/flow.js는 건드리지 않는다). 예: --targets=40000,120000,300000,700000,1500000
const TARG = (process.argv.find((x) => x.startsWith('--targets=')) || '').slice(10);
const ARG = (k) => (process.argv.find((x) => x.startsWith(`--${k}=`)) || '').slice(k.length + 3);   // --tRate= · --tGrow= · --kGrow= · --bossMult= · --chapMult= 도 같은 식으로 바꿔 끼운다
const OVER = [['tRate', 'tRate'], ['tGrow', 'tRateGrow'], ['kGrow', 'kGrow'], ['bossMult', 'bossMult'], ['chapMult', 'chapMult']].filter(([k]) => ARG(k)).map(([k, f]) => `FLOW.${f} = ${Number(ARG(k))};`).join('');
const src = ['flow.js', 'data.js', 'core.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8') + (f === 'flow.js' ? `\n;${TARG ? `FLOW.targets = [${TARG}];` : ''}${OVER}` : '')).join('\n') + '\n;globalThis.__meta = () => META; globalThis.__api = { scShelfItems, scShelfLock, scShelfPrice, scShelfBuy, LICENSES, licLock, buyLicense, cvsPrice, raffleDraw, eat, foodLock, foodPrice, newRun, endDay, takeReward, get G() { return G; }, has, target, limit, baseLimit, scratchTiers, scratchOdds, scratchEV, scratchBuy, introSkip, setHero, vLimit, pbBetLock, assetLock, pensionMax, buyFashion, buyCar, FASHION, CARS, carIndex, omikujiDraw, omikujiCost, relicSlots, cheatSlots, canWork, venueLock, buyHouse, HOUSES, borrow, loanLeft, buyRoom, ROOM, weekTarget, marketOpen, marketHints, marketCap, ASSETS, stuck, pbInfo, pbPlay, raceOpen, raceWinP, racePlay, lottoOpen, lottoBuy, lottoMaxLines, pensionOpen, pensionBuy, pensionMatchP, work, workCost, workWage, relicPrice, cheatPrice, buyRelic, buyCheat, useCheat, cheatBlock, relicDef, PB_SIDE: ["odd","even","under","over"], FINAL_WEEK, CHAPTERS, packDef, packPrice, packOpen, packTake, packSkip, workForItem, cvsBuy, cvsOpen, ESTATE, buyEstate, estatePrice, estateOwn, baseTarget, weekK, isBoss, HORSE_TAKEOUT, LOTTO_PRIZE, lottoBaseOdds, PENSION_TICKETS };';
vm.runInThisContext(src);
const A = globalThis.__api;
// --skilled: 복이 스킬을 절반쯤 찍은 판(영구 성장이 얼마나 받쳐 주는지 본다)
if (process.argv.includes('--skilled')) Object.assign(globalThis.__meta().skills, { purse: 3, cvspal: 1, delivery: 1, found: 1, beginner: 2, knead: 3, ceiling: 1, regular: 1, coupon: 1, w_dilig: 2, w_pay: 1, w_fit: 1, w_day: 1, l_sense: 2, l_card: 1, l_free: 1 });
const N = Number(process.argv.find((a, i) => i >= 2 && /^\d+$/.test(a)) || 2000);
// --ledger: 주차별로 어디서 돈이 들어오고 나갔는지(그 주에 살아 있던 판의 평균)
const LEDGER = process.argv.includes('--ledger'), led = {}, ledN = {};
// --why: 1주차에 떨어진 판 몇 개의 하루하루를 찍는다
const ratio = {}, income = {}, rv = { n: 0, win: 0 }, qs = { n: 0, done: 0 };   // income = 그 주에 번 돈 ÷ 판 크기(주차별)   // 결산 때 가진 돈 ÷ 목표(주차별)
const WHY = process.argv.includes('--why'); let trail = [], whyLeft = 6;
const book = (k, v) => { if (!LEDGER || !v) return; const w = A.G.week; (led[w] = led[w] || {})[k] = (led[w][k] || 0) + v; };
// 한 동작의 돈 변화를 갈래별로 적는다(도전 · 빙고 상금은 따로)
function track(k, fn) { if (WHY) { const m = A.G.money, r0 = fn(); trail.push(`${k}${A.G.money - m >= 0 ? '+' : ''}${A.G.money - m}`); return r0; } const G = A.G, m0 = G.money, mi = G.mission && G.mission.done; const r = fn(); let d = A.G.money - m0; if (G.mission && G.mission.done && !mi) { book('도전', G.mission.reward); d -= G.mission.reward; } if (G.bingoJust && G.bingoJust.pay) { book('빙고', G.bingoJust.pay); d -= G.bingoJust.pay; } G.bingoJust = null; if (r && r.jackpotHit) { book('잭팟', r.payout); d -= r.payout; } book(k, d); return r; }
const stake = (ev) => { const G = A.G; return Math.floor(Math.min(A.limit() * 9, ev > 0 ? Math.max(G.money * Math.min(0.5, ev * 1.2), Math.min(G.money, A.baseLimit() / 4)) : G.money * 0.34) / 100) * 100; };
function options() {
  const G = A.G, out = [];
  // 파워볼
  let best = null; for (const b of [...A.PB_SIDE, '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']) { if (A.pbBetLock(b)) continue; const i = A.pbInfo(b), r = i.p * i.mult + (A.has('insurance') ? (1 - i.p) * 0.2 : 0); if (!best || r > best.r) best = { r, b }; }
  if (!A.venueLock('pb')) out.push({ g: 'p', r: best.r, cap: A.vLimit('p'), play: (amt) => A.pbPlay(best.b, amt) });
  // 긁는 복권: 열린 등급 중 환수율이 가장 좋은 것
  { let bt = null; const tiers = A.scratchTiers(), cheap = tiers[0].price, late = G.day >= 4 && A.target() - G.money > (6 - G.day) * A.workWage();
    // 한 장에 가진 돈의 12%까지만(막판에 모자라면 34%까지)
    tiers.forEach((t, ti) => { if (t.lock || t.price > G.money || (t.book && t.left <= 0) || t.price > Math.max(cheap, G.money * (late ? 0.34 : 0.12))) return; const r = A.scratchEV(ti) * t.base / t.price; if (!bt || r > bt.r) bt = { r, ti, price: t.price }; });
    if (bt) out.push({ g: 's', r: bt.r, cap: bt.price, fixed: true, play: () => A.scratchBuy(bt.ti) }); }
  // 경마
  if (A.raceOpen() && !A.venueLock('race')) {
    let bh = null; G.race.horses.forEach((h, i) => { const p = A.has('tipster') || true ? A.raceWinP(i) : 0; const known = A.has('tipster'); const pe = known ? p : Math.min(0.95, A.HORSE_TAKEOUT / h.odds * (A.has('jockey') ? 1.4 : 1)); let r = pe * h.odds * (A.has('longshot') && h.odds >= 8 ? 1.5 : 1) * (A.has('stopwatch') ? 1.7 : 1) + (A.has('photo') ? pe * 0.8 : 0) + (A.has('insurance') ? (1 - pe) * 0.2 : 0); if (!bh || r > bh.r) bh = { r, i }; });
    out.push({ g: 'h', r: bh.r, cap: A.vLimit('h'), play: (amt) => A.racePlay(bh.i, amt) });
  }
  // 로또: 미리 안 번호가 있거나 공이 줄었을 때
  if (A.lottoOpen() && G.lotto.lines.length < A.lottoMaxLines()) {
    const k = G.lotto.known.length; let r = 0; for (const m of [3, 4, 5, 6]) r += A.lottoBaseOdds(m) * A.LOTTO_PRIZE[m];
    r *= (A.has('magnet') ? 2.2 : 1) * (k === 1 ? 4.5 : k >= 2 ? 18 : 1);
    out.push({ g: 'l', r, cap: A.vLimit('l'), play: (amt) => { const s = new Set(G.lotto.known); while (s.size < 6) s.add(1 + Math.floor(Math.random() * G.lotto.pool)); return A.lottoBuy([...s], amt); } });
  }
  // 연금
  if (!A.venueLock('pension') && A.pensionOpen() && G.pension.tickets.length < A.pensionMax()) {
    const p = A.pensionMatchP(), p1 = G.pension.known != null ? 1 : p; const r = p1 * (1 - p) * 1 + p1 * p * (1 - p) * 10 + p1 * p * p * (1 - p) * 2 * 14 + p1 * p * p * p * 20 * 14;
    out.push({ g: 'n', r, cap: A.vLimit('n'), play: (amt) => A.pensionBuy(G.pension.tickets[0] ? G.pension.tickets[0].d : [1, 2, 3, G.pension.known != null ? G.pension.known : 4], amt) });
  }
  return out.sort((a, b) => b.r - a.r);
}
// 알바: 치트 칸이 비었으면 편의점에서 일당 대신 물건을 받는다(초반 두 주)
const doWork = () => (A.cvsOpen() && A.G.week <= 2 && A.G.cheats.length < A.cheatSlots() && A.G.cvs && A.G.cvs.offer[0] && A.workForItem(0)) || A.work();
function day() {
  const G = A.G;
  if (process.argv.includes('--workonly')) { while (A.canWork()) A.work(); return; }   // 노동만 해서 넘길 수 있는지 보는 봇
  // 암시장: 유물부터
  // 암시장: 팩(암표로 산다). 유물 칸이 비었으면 유물 팩부터, 그다음 자격증, 남으면 치트
  if (!A.venueLock('shop')) for (const want of ['relic', 'cert', 'cheat']) (G.shop.packs || []).forEach((st, i) => {
    if (st.sold) return; const d = A.packDef(st.id), p = A.packPrice(st.id); if (d.type !== want || (G.scrip || 0) < p) return;
    if (want === 'relic' && G.relics.length >= A.relicSlots()) return;
    if (want === 'cheat' && (G.cheats.length >= A.cheatSlots() || (G.relics.length < A.relicSlots() && G.scrip - p < 6))) return;   // 유물 살 암표는 남긴다
    if (want === 'cert' && G.relics.length < A.relicSlots() && G.scrip - p < 6) return;
    const o = A.packOpen(i); if (!o) return;
    if (o.type === 'relic') { const rank = { l: 3, r: 2, x: 2, c: 1 }; let best = -1, bi = 0; o.options.forEach((id, k) => { const v = rank[A.relicDef(id).rar] || 0; if (v > best) { best = v; bi = k; } }); A.packTake(bi); }
    else for (let k = 0; k < o.options.length && A.G.shop.open; k++) A.packTake(k);
    A.packSkip();
  });
  for (let i = G.cheats.length - 1; i >= 0; i--) if (!A.cheatBlock(G.cheats[i])) A.useCheat(i);
  // 부동산: 사고도 이번 주 목표의 1.5배가 남으면 산다(--noestate로 끌 수 있다)
  if (!process.argv.includes('--noestate') && !A.venueLock('estate')) for (const e of A.ESTATE) if (!e.batch && !A.estateOwn(e.id) && G.money - A.estatePrice(e.id) >= A.target() * 1.5) A.buyEstate(e.id);
  // 알바: 일당이 한도 대비 쓸 만할 때
  const safe = (price) => G.money - price + (6 - G.day) * A.workWage() >= A.target();
  if (A.HOUSES[G.house + 1] && A.HOUSES[G.house + 1].price <= G.money * 0.15 && safe(A.HOUSES[G.house + 1].price)) A.buyHouse();
  for (const it of A.FASHION) if (!G.fashion.includes(it.id) && it.price <= G.money * 0.12 && safe(it.price)) A.buyFashion(it.id);
  for (let ci = A.carIndex() + 1; ci < A.CARS.length; ci++) if (A.CARS[ci].price <= G.money * 0.15 && safe(A.CARS[ci].price)) { A.buyCar(A.CARS[ci].id); break; }
  A.scShelfItems().forEach((it, i) => { if (it.kind === 'relic' && !A.scShelfLock(i) && A.scShelfPrice(i) <= G.money * 0.25) A.scShelfBuy(i); });   // 복권방 매대의 긁기 유물
  for (const l of A.LICENSES) if (!A.licLock(l.id) && A.G.week <= 12) A.buyLicense(l.id);   // 자격증은 살 수 있으면 딴다(초 · 중반)
  if (!G.omikujiDone && A.omikujiCost() <= G.money * 0.03) A.omikujiDraw();
  for (const it of A.ROOM) if (!G.room.includes(it.id) && it.price <= G.money * 0.2 && safe(it.price)) A.buyRoom(it.id);
  // 거래소: 찌라시 · 신문이 있을 때만
  const hints = A.marketHints();
  for (const a of A.ASSETS) { const hh = hints[a.id]; if (hh && !A.assetLock(a.id) && !A.venueLock('market') && !G.market.pos[a.id] && G.stamina > 1 && G.day < 6) { const amt = Math.floor(Math.min(A.marketCap(), G.money * 0.3) / 100) * 100; if (amt >= 100 && (hh === 'top' || a.vol >= 0.07)) A.marketOpen(a.id, hh === 'down' ? -1 : 1, amt); } }
  // 시장 골목: 값이 가진 돈의 3% 이하면 붕어빵을 사 먹고, 응모권은 생기는 대로 돌린다(--noalley로 끌 수 있다)
  if (!process.argv.includes('--noalley')) { while (!A.foodLock('bung') && A.foodPrice('bung') <= G.money * 0.03) A.eat('bung'); while (A.raffleDraw()); }
  // 편의점 매대: 값이 가진 돈의 12% 이하면 산다
  if (A.cvsOpen() && G.cvs) G.cvs.shelf.forEach((id, k) => { if (id && G.cheats.length < A.cheatSlots() && A.cvsPrice(id) <= G.money * (G.week === 1 ? 0.06 : 0.12)) A.cvsBuy(k); });
  while (A.canWork() && (G.week === 1 || A.workWage() >= A.baseLimit() * 0.3 * A.workCost())) track('알바', () => doWork());
  let guard = 0;
  while (G.stamina > 0 && guard++ < 30) {
    const need = A.target() - G.money, o = options()[0];
    if (!o) { if (A.canWork()) { track('알바', () => doWork()); continue; } break; }
    const future = (6 - G.day) * A.workWage() / (G.event === 'overtime' ? 2 : 1);
    if (o.r <= 1 && need - future <= 0) break;             // 알바만으로 채울 수 있고 손해 보는 판뿐이면 쉰다
    if (o.r <= 1 && need > 0 && G.day < 5 && A.canWork()) { track('알바', () => doWork()); continue; }
    const amt = o.fixed ? o.cap : Math.max(100, Math.min(o.cap, stake(o.r - 1)));
    if (amt > G.money || amt < 100) { if (A.canWork()) { track('알바', () => doWork()); continue; } if (o.r > 1.1 && A.loanLeft() > 0 && G.loan.borrowed === 0) { A.borrow(A.baseLimit() * 2); continue; } break; }
    if (!track({ s: '긁는 복권', p: '파워볼', h: '경마', l: '로또(산 값)', n: '연금(산 값)' }[o.g], () => o.play(amt))) break;
  }
  if (!process.argv.includes('--noalley')) while (A.raffleDraw());
}
const reached = Array(A.FINAL_WEEK + 2).fill(0), relicWins = {}, relicRuns = {}; let wins = 0;
for (let n = 0; n < N; n++) {
  A.newRun(); A.setHero('m'); A.introSkip();
  let alive = true, guard = 0, mStart = A.G.money;
  while (alive && guard++ < A.FINAL_WEEK * 7 + 20) {
    const G = A.G, wk = G.week, m0 = G.money; day(); const spentDay = G.money; if (LEDGER && G.day === 0) ledN[wk] = (ledN[wk] || 0) + 1;
    if (WHY) trail.push(`| ${wk}주 ${G.day}일 끝 ${G.money} 유물[${G.relics}] 방[${G.room}] 옷[${G.fashion}] |`);
    const rp = A.endDay();
    if (WHY && A.G.phase === 'over' && wk === 1 && whyLeft-- > 0) console.log(trail.join(' '));
    if (WHY && (A.G.phase !== 'hub' && A.G.phase !== 'morning')) trail = [];
    for (const st of rp.steps) if (st.kind === 'rival') { rv.n++; if (st.win) rv.win++; (rv.r = rv.r || []).push(st.me / A.baseTarget(wk)); }
    for (const st of rp.steps) if (st.kind === 'settle') { (ratio[wk] = ratio[wk] || []).push(st.money / st.target); (income[wk] = income[wk] || []).push((st.money - mStart) / A.weekK(wk)); mStart = A.G.money; }
    if (LEDGER) { const w2 = A.G.week; A.G.week = wk; let known = 0; for (const st of rp.steps) { if (st.kind === 'second') { book('패자부활', st.total); known += st.total; } if (st.kind === 'tax') { book('세금', -st.paid); known -= st.paid; } if (st.kind === 'settle' && st.ok) known -= st.target; } book('밤(추첨 · 이자 · 아침 수입)', A.G.money - spentDay - known); A.G.week = w2; }
    if (A.G.phase === 'over') { alive = false; break; }
    if (A.G.phase === 'won') { if (A.G.week - 1 >= A.FINAL_WEEK) { reached[A.FINAL_WEEK]++; wins++; break; } A.G.phase = 'reward'; }   // 장 결산은 이어 간다
    if (A.G.phase === 'reward') { reached[A.G.week - 1]++; A.takeReward(A.G.relics.length < A.relicSlots() ? 0 : -1); }
    A.G.phase = 'hub';
  }
  for (const id of A.G.relics) { relicRuns[id] = (relicRuns[id] || 0) + 1; if (A.G.phase === 'won') relicWins[id] = (relicWins[id] || 0) + 1; }
}
console.log(`판수 ${N}`);
const SHOW = (w) => w <= 6 || (process.argv.includes('--all') && w <= 14) || A.isBoss(w) || A.CHAPTERS.some((c) => c.w === w);   // --all: 14주까지 주마다
for (let w = 1; w <= A.FINAL_WEEK; w++) if (SHOW(w)) console.log(`${w}주 통과 ${(reached[w] / N * 100).toFixed(1)}%${w > 1 && reached[w - 1] ? ` (그 주만 ${(reached[w] / reached[w - 1] * 100).toFixed(0)}%)` : ''} · 목표 ${A.baseTarget(w).toLocaleString()} · 판 크기 ${A.weekK(w)}${A.CHAPTERS.some((c) => c.w === w) ? ' ← ' + A.CHAPTERS.find((c) => c.w === w).name : ''}`);
console.log(`1년 결산 ${(wins / N * 100).toFixed(1)}%`);
const rows = Object.keys(relicRuns).map((id) => [id, relicRuns[id], (relicWins[id] || 0) / relicRuns[id]]).filter((r) => r[1] >= N * 0.02).sort((a, b) => b[2] - a[2]);
console.log('유물별 완납률(들고 끝난 판 기준): ' + rows.slice(0, 8).map((r) => `${r[0]} ${(r[2] * 100).toFixed(0)}%`).join(', ') + ' … ' + rows.slice(-5).map((r) => `${r[0]} ${(r[2] * 100).toFixed(0)}%`).join(', '));
if (LEDGER) for (const w of Object.keys(led)) { if (w > 8) continue; const n = ledN[w] || 1; console.log(`── ${w}주차(판 ${n}) 평균: ` + Object.entries(led[w]).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / n).toLocaleString()}`).join(' · ')); }
console.log('결산 때 가진 돈 ÷ 목표(10% · 25% · 중간 · 75% · 90%): ' + Object.keys(ratio).filter((w) => w <= 6 || A.isBoss(+w)).map((w) => { const a = ratio[w].sort((x, y) => x - y), q = (p) => a[Math.floor((a.length - 1) * p)].toFixed(2); return `${w}주 ${q(0.1)} · ${q(0.25)} · ${q(0.5)} · ${q(0.75)} · ${q(0.9)}`; }).join(' | '));

if (process.argv.includes('--income')) console.log('한 주에 번 돈 ÷ 판 크기(25% · 중간 · 75%): ' + Object.keys(income).filter((w) => w <= 6 || w % 4 === 0).map((w) => { const a = income[w].sort((x, y) => x - y), q = (p) => Math.round(a[Math.floor((a.length - 1) * p)] / 1000); return `${w}주 ${q(0.25)}천 · ${q(0.5)}천 · ${q(0.75)}천`; }).join(' | '));

if (rv.n) { const a = rv.r.sort((x, y) => x - y), q = (p) => a[Math.floor((a.length - 1) * p)].toFixed(2); console.log(`라이벌을 이긴 주 ${(rv.win / rv.n * 100).toFixed(0)}% (${rv.n}주) · 한 주에 딴 돈 ÷ 목표(10 · 25 · 50 · 75 · 90%): ${q(0.1)} · ${q(0.25)} · ${q(0.5)} · ${q(0.75)} · ${q(0.9)}`); }
