#!/usr/bin/env node
// 럭키 위크 — 승률 측정(규칙만 돌리는 자동 플레이). 사용: node tools/sim.js [판수=2000]
// 봇: 기대값이 가장 높은 복권에 건다. 기대값이 음수면 목표를 못 채울 때만 건다. 유물은 돈의 절반 이하면 산다.
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['data.js', 'core.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n') + '\n;globalThis.__api = { newRun, endDay, takeReward, get G() { return G; }, has, target, limit, baseLimit, scratchTiers, scratchOdds, scratchBuy, relicSlots, cheatSlots, canWork, borrow, loanLeft, buyRoom, ROOM, weekTarget, marketOpen, marketHints, marketCap, ASSETS, stuck, pbInfo, pbPlay, raceOpen, raceWinP, racePlay, lottoOpen, lottoBuy, lottoMaxLines, pensionOpen, pensionBuy, pensionMatchP, work, workCost, workWage, relicPrice, cheatPrice, buyRelic, buyCheat, useCheat, cheatBlock, relicDef, SCRATCH_TABLE, PB_SIDE: ["odd","even","under","over"], FINAL_WEEK, HORSE_TAKEOUT, LOTTO_PRIZE, lottoBaseOdds, PENSION_TICKETS };';
vm.runInThisContext(src);
const A = globalThis.__api;
const N = Number(process.argv[2] || 2000);
const stake = (ev) => { const G = A.G; return Math.floor(Math.min(A.limit(), ev > 0 ? Math.max(G.money * Math.min(0.5, ev * 1.2), Math.min(G.money, A.baseLimit() / 4)) : G.money * 0.34) / 100) * 100; };
function options() {
  const G = A.G, out = [];
  // 파워볼
  let best = null; for (const b of [...A.PB_SIDE, '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']) { const i = A.pbInfo(b), r = i.p * i.mult + (A.has('insurance') ? (1 - i.p) * 0.2 : 0); if (!best || r > best.r) best = { r, b }; }
  out.push({ g: 'p', r: best.r, cap: A.limit(), play: (amt) => A.pbPlay(best.b, amt) });
  // 긁는 복권
  const tiers = A.scratchTiers(), o = A.scratchOdds(tiers[tiers.length - 1].price); let rtp = 0; A.SCRATCH_TABLE.forEach(([m], i) => (rtp += m * o.each[i] * (m >= 100 ? 0.5 : 1)));
  rtp = rtp * (A.has('scratcher') ? 2 : 1) * (A.has('goldfoil') ? 1.25 : 1) + (A.has('receipt') ? (1 - o.win) * 0.4 : 0);
  for (let ti = tiers.length - 1; ti >= 0; ti--) if (tiers[ti].price <= G.money) { out.push({ g: 's', r: rtp * tiers[ti].base / tiers[ti].price, cap: tiers[ti].price, fixed: true, play: () => A.scratchBuy(ti) }); break; }
  // 경마
  if (A.raceOpen()) {
    let bh = null; G.race.horses.forEach((h, i) => { const p = A.has('tipster') || true ? A.raceWinP(i) : 0; const known = A.has('tipster'); const pe = known ? p : Math.min(0.95, A.HORSE_TAKEOUT / h.odds * (A.has('jockey') ? 1.4 : 1)); let r = pe * h.odds * (A.has('longshot') && h.odds >= 8 ? 1.5 : 1) * (A.has('stopwatch') ? 1.7 : 1) + (A.has('photo') ? pe * 0.8 : 0) + (A.has('insurance') ? (1 - pe) * 0.2 : 0); if (!bh || r > bh.r) bh = { r, i }; });
    out.push({ g: 'h', r: bh.r, cap: A.limit(), play: (amt) => A.racePlay(bh.i, amt) });
  }
  // 로또: 미리 안 번호가 있거나 공이 줄었을 때
  if (A.lottoOpen() && G.lotto.lines.length < A.lottoMaxLines()) {
    const k = G.lotto.known.length; let r = 0; for (const m of [3, 4, 5, 6]) r += A.lottoBaseOdds(m) * A.LOTTO_PRIZE[m];
    r *= (A.has('magnet') ? 2.2 : 1) * (k === 1 ? 4.5 : k >= 2 ? 18 : 1);
    out.push({ g: 'l', r, cap: A.limit(), play: (amt) => { const s = new Set(G.lotto.known); while (s.size < 6) s.add(1 + Math.floor(Math.random() * G.lotto.pool)); return A.lottoBuy([...s], amt); } });
  }
  // 연금
  if (A.pensionOpen() && G.pension.tickets.length < A.PENSION_TICKETS) {
    const p = A.pensionMatchP(), p1 = G.pension.known != null ? 1 : p; const r = p1 * (1 - p) * 1 + p1 * p * (1 - p) * 10 + p1 * p * p * (1 - p) * 2 * 14 + p1 * p * p * p * 20 * 14;
    out.push({ g: 'n', r, cap: A.limit(), play: (amt) => A.pensionBuy(G.pension.tickets[0] ? G.pension.tickets[0].d : [1, 2, 3, G.pension.known != null ? G.pension.known : 4], amt) });
  }
  return out.sort((a, b) => b.r - a.r);
}
function day() {
  const G = A.G;
  // 암시장: 유물부터
  G.shop.relics.forEach((id, i) => { if (id && G.relics.length < A.relicSlots() && A.relicPrice(id) <= G.money * 0.5 && (G.week > 1 || G.money - A.relicPrice(id) + (6 - G.day) * A.workWage() >= A.target())) A.buyRelic(i); });
  G.shop.cheats.forEach((id, i) => { if (id && G.cheats.length < A.cheatSlots() && A.cheatPrice(id) <= G.money * 0.12) A.buyCheat(i); });
  for (let i = G.cheats.length - 1; i >= 0; i--) if (!A.cheatBlock(G.cheats[i])) A.useCheat(i);
  // 알바: 일당이 한도 대비 쓸 만할 때
  for (const it of A.ROOM) if (!G.room.includes(it.id) && it.price <= G.money * 0.2 && G.money - it.price >= A.target() * (G.day / 8)) A.buyRoom(it.id);
  // 거래소: 찌라시 · 신문이 있을 때만
  const hints = A.marketHints();
  for (const a of A.ASSETS) { const hh = hints[a.id]; if (hh && !G.market.pos[a.id] && G.stamina > 1 && G.day < 6) { const amt = Math.floor(Math.min(A.marketCap(), G.money * 0.3) / 100) * 100; if (amt >= 100 && (hh === 'top' || a.vol >= 0.07)) A.marketOpen(a.id, hh === 'down' ? -1 : 1, amt); } }
  while (A.canWork() && A.workWage() >= A.baseLimit() * 0.3 * A.workCost()) A.work();
  let guard = 0;
  while (G.stamina > 0 && guard++ < 30) {
    const need = A.target() - G.money, o = options()[0];
    if (!o) break;
    const future = (6 - G.day) * A.workWage() / (G.event === 'overtime' ? 2 : 1);
    if (o.r <= 1 && need - future <= 0) break;             // 알바만으로 채울 수 있고 손해 보는 판뿐이면 쉰다
    if (o.r <= 1 && need > 0 && G.day < 5 && A.canWork()) { A.work(); continue; }
    const amt = o.fixed ? o.cap : Math.max(100, Math.min(o.cap, stake(o.r - 1)));
    if (amt > G.money || amt < 100) { if (A.canWork()) { A.work(); continue; } if (o.r > 1.1 && A.loanLeft() > 0 && G.loan.borrowed === 0) { A.borrow(A.baseLimit() * 2); continue; } break; }
    if (!o.play(amt)) break;
  }
}
const reached = Array(12).fill(0), relicWins = {}, relicRuns = {}; let wins = 0;
for (let n = 0; n < N; n++) {
  A.newRun(); A.takeReward(0);
  let alive = true, guard = 0;
  while (alive && guard++ < 200) {
    const G = A.G; day(); A.endDay();
    if (A.G.phase === 'over') { alive = false; break; }
    if (A.G.phase === 'won') { wins++; reached[A.FINAL_WEEK]++; break; }
    if (A.G.phase === 'reward') { reached[A.G.week - 1]++; A.takeReward(A.G.relics.length < A.relicSlots() ? 0 : -1); }
    A.G.phase = 'hub';
  }
  for (const id of A.G.relics) { relicRuns[id] = (relicRuns[id] || 0) + 1; if (A.G.phase === 'won') relicWins[id] = (relicWins[id] || 0) + 1; }
}
console.log(`판수 ${N}`);
for (let w = 1; w <= A.FINAL_WEEK; w++) console.log(`${w}주 통과 ${(reached[w] / N * 100).toFixed(1)}%`);
console.log(`완납 ${(wins / N * 100).toFixed(1)}%`);
const rows = Object.keys(relicRuns).map((id) => [id, relicRuns[id], (relicWins[id] || 0) / relicRuns[id]]).filter((r) => r[1] >= N * 0.02).sort((a, b) => b[2] - a[2]);
console.log('유물별 완납률(들고 끝난 판 기준): ' + rows.slice(0, 8).map((r) => `${r[0]} ${(r[2] * 100).toFixed(0)}%`).join(', ') + ' … ' + rows.slice(-5).map((r) => `${r[0]} ${(r[2] * 100).toFixed(0)}%`).join(', '));
