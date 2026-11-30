// 럭키 위크 — 규칙. 화면을 모른다(상태 G를 바꾸고 결과를 돌려준다). node에서도 돈다(tools/sim.js).
'use strict';

const SAVE_V = 9;
const SAVE_KEY = 'luckyweek.save.v9', META_KEY = 'luckyweek.meta.v1';
let G = null;
let META = { runs: 0, wins: 0, bestWeek: 0, bestMoney: 0, biggestWin: 0, seenRelics: {}, seenCheats: {}, tips: {}, bgm: {}, tutorialDone: false, heatMax: 0, fish: 0, fishTotal: 0, skills: {}, ach: {}, cnt: {}, clearW: {}, tix: {}, items: {}, story: {}, figs: {}, cards: {}, opt: { vol: 0.6, music: 0.5, fast: false, sfxFiles: true } };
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
function save() { try { if (G) { achCheck(); store.setItem(SAVE_KEY, JSON.stringify(G)); } } catch (e) {} }
function hasSave() { try { const g = JSON.parse(store.getItem(SAVE_KEY)); return !!(g && g.v === SAVE_V && g.phase !== 'over' && g.phase !== 'done'); } catch (e) { return false; } }
// 불러온 판 손보기: 없어진 도구 · 버프 · 매대 물건을 거르고, 긁다 만 「칸 수 제한」 복권의 당첨금은 도로 가져간다(안 긁고 새로 고쳐 다 받는 길을 막는다)
function fixRun() {
  G.live = null; G.cheats = (G.cheats || []).filter((id) => CHEATS.some((c) => c.id === id));
  for (const id of Object.keys(G.buffs || {})) if (!CHEATS.some((c) => c.id === id) || CHEATS.find((c) => c.id === id).use === 'live') delete G.buffs[id];
  if (G.scShelf && G.scShelf.items) G.scShelf.items = G.scShelf.items.filter((x) => x.kind === 'relic' || CHEATS.some((c) => c.id === x.id));
  if (G.scratch && G.scratch.pend) { const p = Math.min(G.scratch.pend, Math.max(0, G.money)); G.money -= p; G.stats.won -= p; G.taxBase -= p; G.scratch.pend = 0; }
  if (G.mission && G.mission.on === 'clean') { G.mission.on = 'bonusball'; G.mission.text = (MISSIONS.find((m) => m.id === G.mission.id) || G.mission).text; }
}
function loadRun() { try { const g = JSON.parse(store.getItem(SAVE_KEY)); if (g && g.v === SAVE_V) { G = g; fixRun(); return true; } } catch (e) {} return false; }
// ── 장 체크포인트 ── 장의 첫 주를 시작할 때 판을 통째로 적어 두고, 그 장에서 파산하면 목숨 하나를 써서 거기로 돌아간다
const CP_KEY = 'luckyweek.cp.v9';
const cpStart = (w) => w === 1 || !!chapterAt(w - 1);
function cpRead() { try { return JSON.parse(store.getItem(CP_KEY)); } catch (e) { return null; } }
function cpSave() {
  if (!G || G.endless || !cpStart(G.week) || G.cpWeek === G.week) return false;
  G.cpWeek = G.week; if (G.cpLives == null) G.cpLives = CP.lives;
  try { store.setItem(CP_KEY, JSON.stringify({ week: G.week, lives: G.cpLives, snap: JSON.stringify(G) })); } catch (e) {}
  save(); return true;
}
function cpRestore() {
  const c = cpRead(); if (!c || !(c.lives > 0)) return false;
  c.lives--; G = JSON.parse(c.snap); fixRun(); G.cpLives = c.lives; G.phase = 'weekintro'; OWN = { sig: null, map: {} };
  try { store.setItem(CP_KEY, JSON.stringify(c)); } catch (e) {}
  cnt('retries'); saveMeta(); save(); return true;
}
function clearRun() { try { store.removeItem(SAVE_KEY); } catch (e) {} }

// ── 조회 ──
const relicDef = (id) => RELICS.find((r) => r.id === id);
const cheatDef = (id) => CHEATS.find((c) => c.id === id);
const assetDef = (id) => ASSETS.find((a) => a.id === id);
const has = (id) => G.relics.includes(id);
// 유물 각성: 그 유물을 들었고, 걸린 업적을 땄다
const awake = (id) => G.relics.includes(id) && !!AWAKE[id] && !!META.ach[AWAKE[id][0]];
// 이번 주의 계약
const con = (id) => !!G && G.contract === id;
const setCount = (tag) => (SETS.tags.includes(tag) ? G.relics.filter((id) => relicDef(id).tag === tag).length : 0);   // 그 갈래 유물을 몇 개 들었나
// 앞 두 자리만 남긴 깔끔한 수(값 · 목표가 14,400원 같은 꼴이 되지 않게)
const nice = (x) => { if (!(x > 0)) return 0; const p = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
const weekK = (w) => (w <= K_TABLE.length ? K_TABLE[w - 1] : nice(K_TABLE[K_TABLE.length - 1] * Math.pow(FLOW.kGrow, w - K_TABLE.length)));
// 달력: 한 계절 = 13주(5 + 4 + 4주짜리 달 셋). 1주차 = 3월 첫 주. 달의 마지막 주가 「대목 주」(목표가 크고 그 주만의 규칙이 붙는다)
// 한 판(FINAL_WEEK주)이 1년이다. 게임 주차를 한 해의 52주에 비례로 놓는다(계절 · 달 · 달력 행사)
const yearWeek = (w) => Math.min(52, Math.ceil(((((w || G.week) - 1) % FINAL_WEEK) + 1) * 52 / FINAL_WEEK));
const seasonOf = (w) => Math.floor((yearWeek(w) - 1) / 13);
const monthOf = (w) => ((Math.floor((yearWeek(w) - 1) * 12 / 52) + 2) % 12) + 1;   // 3월에 시작한다
// 대목 주: 둘째 장부터 장마다 가운데 주(8 · 13 · 18 · 22주). 무한 모드에서는 네 주마다
const isBoss = (w) => {
  w = w || G.week; if (w <= K_TABLE.length) return false;
  if (w > FINAL_WEEK) return (w - FINAL_WEEK) % 4 === 2;
  const i = CHAPTERS.findIndex((c) => w <= c.w); if (i <= 0) return false;
  const a = CHAPTERS[i - 1].w + 1, b = CHAPTERS[i].w; return w === a + Math.floor((b - a) / 2);
};
// 대목 주의 규칙: 그 주에 처음 물을 때 정하고 판에 적어 둔다(직전 대목과 같은 것은 피한다)
function bossRule(w) {
  w = w || G.week; if (!isBoss(w)) return null;
  G.boss = G.boss || {};
  if (!G.boss[w]) { const prev = Object.keys(G.boss).map(Number).filter((x) => x < w).sort((a, b) => b - a)[0], good = rnd() < BOSS_GOOD; G.boss[w] = pick(BOSS_RULES.filter((r) => !!r.good === good && r.id !== (prev && G.boss[prev]))).id; }
  return BOSS_RULES.find((r) => r.id === G.boss[w]);
}
const bossIs = (id) => { const r = G && isBoss() ? bossRule() : null; return !!r && r.id === id; };
const nextBoss = () => { for (let w = G.week; w < G.week + 6; w++) if (isBoss(w)) return w; return 0; };
// 달력 행사: 이번 주에 걸린 것
const calNow = (w) => { w = w || G.week; const hi = yearWeek(w), lo = (w - 1) % FINAL_WEEK === 0 ? 0 : yearWeek(w - 1); return CALENDAR.find((c) => c.w > lo && c.w <= hi) || null; };   // 이 주가 덮는 한 해의 주 가운데 첫 행사
const calIs = (id) => { const c = G ? calNow() : null; return !!c && c.id === id; };
const chapterAt = (w) => CHAPTERS.find((c) => c.w === w) || null;
const chapterNow = (w) => CHAPTERS.find((c) => (w || G.week) <= c.w) || CHAPTERS[CHAPTERS.length - 1];   // 지금 치르는 장
const K = () => weekK(G.week);
// ── 네 갈래(노동 · 복권 · 도박 · 투자)의 숙련 ── 판 안에서만 오른다. G.cat[갈래] = 그 갈래에서 논 횟수
const GAME_CAT = (() => { const m = {}; for (const c in CATS) for (const g of CATS[c].games) m[g] = c; return m; })();
const catXp = (c) => (G.cat && G.cat[c]) || 0;
const catLv = (c) => CAT_XP.filter((n) => catXp(c) >= n).length;                 // 1~6
const catNext = (c) => { const lv = catLv(c); return lv >= CAT_XP.length ? 0 : Math.ceil((CAT_XP[lv] - catXp(c)) * (CAT_RATE[c] || 1) - 1e-6); };   // 다음 단계까지 남은 횟수
function catGain(c, n) { if (!c) return; G.cat = G.cat || {}; const before = catLv(c); G.cat[c] = Math.round((catXp(c) + (n || 1 / (CAT_RATE[c] || 1))) * 1e6) / 1e6;   // n을 주면 그만큼(자격증 등), 안 주면 한 판 몫
  if (catLv(c) > before) (G.catUp = G.catUp || []).push(c); }
// 갈래 스탯: 성실(일당 +%) · 안목(임대료 · 배당 · 거래 이익 +%). 행운 · 배짱은 원래 스탯에 갈래 숙련이 그 갈래에서만 더해진다
const licWage = () => (G.lic || []).reduce((a, id) => a + LICENSES.find((x) => x.id === id).wage, 0);
const gritStat = () => licWage() + ownStat('wage') + CAT_STEP.work * (catLv('work') - 1) + 10 * skill('w_dilig') + (catLv('work') >= 6 ? 50 : 0);
const eyeStat = () => CAT_STEP.invest * (catLv('invest') - 1) + 10 * skill('i_seed') + ownStat('eye');
const lottoLuck = () => (con('abstain') ? 0.15 : 0) + 1 + CAT_STEP.lotto * (catLv('lotto') - 1) + 0.02 * skill('l_sense') + ownStat('lottoLuck') / 100;      // 복권에서만 곱해지는 확률
const gambleLimit = () => 1 + CAT_STEP.gamble * (catLv('gamble') - 1) + 0.1 * skill('g_nerve') + ownStat('limitG') / 100;   // 도박에서만 곱해지는 한도
// 가진 것(가구 · 옷 · 차 · 집)이 올려 주는 스탯 합
// 가진 것이 바뀔 때만 다시 더한다(행운 · 한도 계산이 판마다 여러 번 부른다)
let OWN = { sig: null, map: {} };
function ownStat(k) {
  const sig = G.room.join() + '|' + G.fashion.join() + '|' + G.car + '|' + G.house + '|' + (G.figs || []).join();
  if (OWN.sig !== sig) {
    const m = {}, add = (st) => { if (st) for (const x in st) m[x] = (m[x] || 0) + st[x]; };
    for (const id of G.room) add(ROOM.find((r) => r.id === id).stat);
    for (const id of G.fashion) add(FASHION.find((r) => r.id === id).stat);
    if (G.car) add(CARS.find((c) => c.id === G.car).stat);
    add(HOUSES[G.house].stat);
    for (const st of FASHION_SETS) { const n = setOwned(st.id); if (n >= 2) add(st.two); if (n >= 3) add(st.three); }
    for (const id of G.figs || []) add(figDef(id).stat);
    for (const fs of FIG_SERIES) if (figFull(fs.id)) add(fs.full);
    OWN = { sig, map: m };
  }
  return OWN.map[k] || 0;
}
// 그 옷 세트를 몇 개 가졌나
const setOwned = (id) => G.fashion.filter((f) => (FASHION.find((x) => x.id === f) || {}).set === id).length;
const roomStat = ownStat;
const charm = () => ownStat('charm');
const outfitLevel = () => G.fashion.reduce((a, id) => Math.max(a, (FASHION.find((f) => f.id === id).lv) || 0), 0);
const relicSlots = () => RELIC_SLOTS + roomStat('relicSlot') + (skill('butler') ? 1 : 0);
const cheatSlots = () => CHEAT_SLOTS + roomStat('cheatSlot');
// 목표: 처음 몇 주는 표(TARGETS), 그 뒤는 판 크기 × FLOW.tRate(주마다 FLOW.tRateGrow씩 더 무거워진다). 대목 주는 FLOW.bossMult배, 장 결산 주는 FLOW.chapMult배(모아 둔 돈을 털어 간다)
const baseTarget = (w) => (w <= TARGETS.length ? TARGETS[w - 1] : nice(weekK(w) * FLOW.tRate * (1 + FLOW.tRateGrow * (w - TARGETS.length)) * (chapterAt(w) ? FLOW.chapMult : isBoss(w) ? FLOW.bossMult : 1)));
const weekTarget = () => Math.round(baseTarget(G.week) * (has('ledger') ? 0.85 : 1) * (has('greedpot') ? 1.25 : 1) * (con('prepay') ? 1.2 : 1) * (1 + HEAT.target * (G.heat || 0)) * (G.tMult || 1) / 100) * 100 + (G.tAdd || 0);   // tMult · tAdd = 전화 거래로 바뀐 몫
// 살림 값: cost가 있는 물건은 그 주차의 평소 목표(대목 · 결산 배수 없이) × cost
const lifeUnit = (w) => (w <= TARGETS.length ? TARGETS[w - 1] : weekK(w) * FLOW.tRate * (1 + FLOW.tRateGrow * (w - TARGETS.length)));
for (const list of [HOUSES, ROOM, FASHION, CARS]) for (const it of list) if (it.cost) it.price = nice(lifeUnit(it.wk) * it.cost);
const weekUnit = () => lifeUnit(G.week) / 100;   // 그 주 평소 목표의 1% — 뽑기방(쿠지 · 카드)의 값 단위
// 한 방 상한: 한 번에 받는 당첨금은 그 주 목표의 FLOW.winCap배까지(장마다). 큰 판은 뒤 장에서 열린다
const winCap = () => { const i = CHAPTERS.findIndex((c) => G.week <= c.w), a = FLOW.winCap || [3]; return round100(baseTarget(G.week) * a[Math.min(i < 0 ? a.length - 1 : i, a.length - 1)]); };
function capPay(amount, notes) {
  const cap = winCap(); if (amount <= cap) return amount;
  notes.push(`한 방 상한 ${cap.toLocaleString('ko-KR')}원`); cnt('capHit');
  if (G.capWeek !== G.week) { G.capWeek = G.week; const f = gainFish(1); if (f) notes.push(`못 받은 몫은 복이의 실적으로 — 멸치 +${f}`); }   // 주에 한 번
  return cap;
}
const bankDue = () => (G.bank && G.bank.debt > 0 && chapterAt(G.week) && !G.endless ? G.bank.debt : 0);   // 장 결산 주에는 은행 빚을 다 갚아야 한다
const target = () => weekTarget() + G.loan.owed + bankDue();          // 사채 원리금(과 장 결산 주의 은행 빚)이 얹힌 이번 주 낼 돈
// 한도 배수: VIP · 유리 지갑 · 배짱(과 가게별 extra)을 곱한 뒤 감쇠한다(2배까지는 그대로, 넘는 몫은 25%)
const limitMult = (extra) => damp((has('vip') ? 2 : 1) * (has('glasswallet') ? 2 : 1) * (1 + ownStat('guts') / 100) * (extra || 1), DAMP.limit);
const baseLimit = () => Math.round(BASE_LIMIT * K() * limitMult() / 100) * 100;
const limit = () => baseLimit() * (G.buffs.limitbreak ? 3 : 1);
// 단골 등급(1~4): 그 가게에서 논 횟수. g = 'p' 'h' 'l' 'n' 'm'
const regLevel = (g) => Math.min(REG_NEED.length, REG_NEED.filter((n) => (G.reg[g] || 0) >= n).length + (GAME_CAT[g] === 'gamble' && catLv('gamble') >= 6 ? 1 : 0));
const regNext = (g) => { const lv = regLevel(g); return lv >= REG_NEED.length ? 0 : REG_NEED[lv] - (G.reg[g] || 0); };
// 그 가게에서 한 번에 걸 수 있는 돈
const vLimit = (g) => Math.max(500, Math.round(BASE_LIMIT * K() * limitMult(GAME_CAT[g] === 'gamble' ? gambleLimit() * (con('whale') ? 2 : 1) : 1) * REG_FACTOR[regLevel(g) - 1] * (CAT_STAKE[GAME_CAT[g]] || 1) / 100) * 100) * (G.buffs.limitbreak ? 3 : 1);
const priceScale = () => Math.pow(K(), 0.8);
const maxStamina = () => BASE_STAMINA + (has('energy') ? 1 : 0) + roomStat('stamina') + (skill('groom') ? 1 : 0) + (calIs('vacation') ? 1 : 0) - (bossIs('flu') ? 1 : 0) - (has('bloodpact') ? 1 : 0) - (con('night') ? 1 : 0) + (con('owl') ? 2 : 0);
const eventDef = () => EVENTS.find((e) => e.id === G.event) || null;
// 1장: 집과 복권방뿐이다(거리는 street주차에 열린다)
const lottoOnly = () => G.week < (UNLOCK_WEEK.street || 1);
// 단계 개방: 열렸으면 '', 아니면 잠긴 이유
function venueLock(id) {
  if (id === 'market') return G.room.includes('monitors') ? '' : (G.week < UNLOCK_WEEK.room ? `${UNLOCK_WEEK.room}주차에 내 방이 열린다` : '내 방에서 컴퓨터를 사면 열린다');
  if (con('abstain') && ['pb', 'race', 'slot', 'toto', 'bj', 'yabawi'].includes(id)) return '금욕 서약 중';
  if (con('frugal') && id === 'shop') return '절약 서약 중';
  if (id === 'shop' && skill('backdoor')) return '';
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
const cheatsBlocked = () => G.event === 'crackdown' || bossIs('crack');
const cheerOn = () => G.week === 1 || (!!G.skip && G.skip === G.week);
const cheerLuck = () => CHEER.luck + CHEER.skill * skill('beginner');
// 당첨 확률 배수. game: 's' 'p' 'h' 'l' 'n', amount: 건 돈(모르면 0)
function luck(game, amount) {
  let m = 1 + roomStat('luck') / 100 + 0.01 * skill('knead');
  if (cheerOn()) m *= 1 + cheerLuck();   // 복이의 응원: 첫 주만
  if (has('clover')) m *= awake('clover') ? 1.12 : 1.08;
  if (bossIs('jinx')) m *= 0.9;
  if (has('devildice')) m *= 1.25;
  if (game && setCount(game) >= SETS.luckAt) m *= 1 + SETS.luck;
  if (GAME_CAT[game] === 'lotto') m *= lottoLuck();
  if (GAME_CAT[game] === 'gamble' && skill('g_tilt') && (G.gLose || 0) >= 3) m *= 1.2;
  if (G.buffs.fortune) m *= 1.2;
  if (has('mirror')) m *= 1 + 0.04 * Math.min(G.pity, 10);
  if (G.event === 'lucky') m *= 1.1;
  if (G.fortuneLuck) m *= 1 + G.fortuneLuck;
  if (G.food && G.food.luckN > 0 && game) m *= 1 + FOOD_LUCK;   // 먹거리: 다음 몇 판
  if (G.fever > 0 && GAME_CAT[game] === 'lotto') m *= 1 + FEVER.luck;   // 피버는 복권의 것
  if (has('underdog') && G.money + ((G.bank && G.bank.deposit) || 0) + Object.keys(G.market.pos).reduce((a, id) => a + G.market.pos[id].value, 0) < weekTarget() * 0.1) m *= 1.3;
  if (has('smallbet') && amount > 0 && amount <= baseLimit() / 4) m *= 1.15;
  if (has('samegame') && game && G.lastGame === game) m *= 1.12;
  if (has('addict') && G.playsToday >= 3) m *= 1.2;
  return m;
}
const luckPct = () => Math.round((luck() - 1) * 100);
const rolls = () => 1 + (has('dice') ? 1 : 0);
// 당첨 확률: 행운과 「한 번 더 뽑기」를 넣은 뒤, 맨 확률(base, 안 주면 p) 대비 오른 몫을 감쇠한다
function boost(p, game, amount, extraRolls, base) {
  const raw = 1 - Math.pow(1 - Math.min(0.95, p * luck(game, amount)), rolls() + (extraRolls || 0)), b = base > 0 ? base : p;
  if (!(b > 0)) return 0;
  return Math.min(Math.max(DAMP.prob.max, b), b * damp(raw / b, DAMP.prob));
}
const round100 = (n) => Math.max(100, Math.round(n / 100) * 100);

// ── 영구 성장(멸치 · 고양이 스킬 · 업적) ── META에 남아 다음 판으로 간다
const skill = (id) => (META.skills && META.skills[id]) || 0;
const skillDef = (id) => SKILLS.find((x) => x.id === id);
const skillCost = (id) => { const d = skillDef(id), lv = skill(id); return lv >= d.cost.length ? 0 : d.cost[lv]; };   // 0 = 다 찍음
const skillNeed = (id) => (skillDef(id).need || []).filter((n) => !skill(n));   // 아직 안 배운 선행 스킬
const skillDepth = (id) => { const n = skillDef(id).need || []; return n.length ? 1 + Math.max(...n.map((x) => (skillDef(x).branch === skillDef(id).branch ? skillDepth(x) : -1))) : 0; };
function buySkill(id) { const c = skillCost(id); if (!c || META.fish < c || (!skill(id) && skillNeed(id).length)) return false; META.fish -= c; META.skills[id] = skill(id) + 1; saveMeta(); return true; }
const skillSpent = () => SKILLS.reduce((n, d) => n + d.cost.slice(0, skill(d.id)).reduce((x, y) => x + y, 0), 0);   // 스킬에 쓴 멸치
function resetSkills() { const n = skillSpent(); if (!n) return 0; META.fish += n; META.skills = {}; saveMeta(); return n; }   // 배운 것을 다 잊고 쓴 멸치를 그대로 돌려받는다
// 빚 등급: 주인공을 고르기 전에 정한다(열린 등급까지)
function setHeat(n) { if (!G || G.stats.plays || G.week !== 1) return; G.heat = Math.max(0, Math.min(META.heatMax || 0, HEAT.max, n | 0)); save(); }
const heatFish = (n) => Math.round(n * (1 + HEAT.fish * ((G && G.heat) || 0)));
function gainFish(n) { n = Math.round(n * (1 + 0.2 * skill('sniff'))); if (n <= 0) return 0; META.fish += n; META.fishTotal += n; if (G) G.fishRun = (G.fishRun || 0) + n; saveMeta(); return n; }
const cnt = (k, n) => { META.cnt[k] = (META.cnt[k] || 0) + (n == null ? 1 : n); };
// 업적: 조건이 찬 것을 따고 멸치를 준다. 방금 딴 것은 G.achJust에 쌓아 화면이 알린다
function achCheck() {
  let got = 0;
  for (const a of ACH) { if (META.ach[a.id]) continue; let ok = false; try { ok = !!a.ok(); } catch (e) {} if (!ok) continue; META.ach[a.id] = 1; META.fish += a.fish; META.fishTotal += a.fish; if (G) { G.fishRun = (G.fishRun || 0) + a.fish; (G.achJust = G.achJust || []).push(a.id); } got++; }
  if (got) saveMeta();
}
// 판이 끝날 때(파산 · 그만두기) 한 번: 그 판 최고 배수 덤 + 파산 위로
function runEndFish(over) {
  if (!G || G.fishEnd) return 0; G.fishEnd = true;
  const x = G.stats.bestX || 0;
  return gainFish((over ? FISH.over : 0) + (x >= 100 ? FISH.x100 : x >= 30 ? FISH.x30 : x >= 10 ? FISH.x10 : 0));
}
// 지름길: 건너뛰어 시작할 수 있는 주차들(그 앞 주를 SHORTCUT.need번 넘겨 봤어야 한다)
function shortcutWeeks() { const out = []; if (!skill('shortcut')) return out; for (let w = 2; w <= SHORTCUT.max; w++) { if ((META.clearW[w - 1] || 0) >= SHORTCUT.need) out.push(w); else break; } return out; }
// 주인공을 고른 뒤 부른다. w주차 아침으로 건너뛴다(도입부 없음). 밑천 = 직전 주 목표 × SHORTCUT.money, 유물 = 건너뛴 주 수만큼
function useShortcut(w) {
  if (!shortcutWeeks().includes(w) || G.week !== 1 || G.stats.plays) return false;
  G.skip = w; G.week = w; G.day = 0; G.reward = null;
  G.money = round100(baseTarget(w - 1) * SHORTCUT.money) + 3000 * skill('purse');
  for (const id of rollRelics(Math.min(w - 1, relicSlots()), { c: 50, r: 40, l: 10 })) gainRelic(id);
  G.tut.on = false;
  startDay(true); G.phase = 'weekintro'; save(); return true;
}

// ── 판 시작 ──
function newRun() {
  try { store.removeItem(CP_KEY); } catch (e) {}
  G = {
    v: SAVE_V, week: 1, day: 0, money: START_MONEY, stamina: BASE_STAMINA, relics: [], cheats: START_CHEATS.slice(), buffs: {}, room: [], house: 0,
    tut: { on: !META.tutorialDone, step: 0, shop: false },
    hero: 'm', fashion: [], car: null, reg: { p: 0, h: 0, l: 0, n: 0, m: 0, z: 0, t: 0, b: 0 }, toto: null, bj: null, estate: [], scrip: SCRIP.start, cat: { work: skill('w_exp') ? CAT_XP[1] : 0, lotto: 0, gamble: 0, invest: 0 }, catUp: [], saving: 0, taxBase: 0, fortuneLuck: 0, omikujiDone: false, onsen: false, onsenMorning: false,
    scratch: { stamps: 0, books: {}, news: [], pot: JACKPOT.base, nextGold: false, coins: ['c10'], board: 1, carry: 0 },
    fever: 0, feverStart: false, mission: null, missionJust: false, kindsToday: [],
    kuji: null, figs: [], cards: null, dbl: null, second: 0, yabawi: null, bingo: null, bingoJust: null,
    pity: 0, streak: 0, sStreak: 0, snow: 0, jackpotDay: false, firstWinUsed: false, works: 0, playsToday: 0, lastGame: null,
    event: null, pbStreak: 0, endless: false, morningPension: 0, morningDividend: 0,
    loan: { owed: 0, borrowed: 0 },
    shop: { relics: [], cheats: [], rerolls: 0 },
    lotto: { pool: LOTTO_BASE_POOL, lines: [], known: [] },
    pension: { tickets: [], known: null, daily: 0 },
    market: { a: {}, pos: {} },
    race: null, phase: 'start', reward: null,
    lives: skill('nine'), fishRun: 0, fishEnd: false, achJust: [], beckonWeek: 0, skip: 0, heat: 0,
    stats: { plays: 0, wins: 0, won: 0, spent: 0, best: 0, days: 0, relics: 0, loans: 0, fevers: 0, bestX: 0 },
  };
  for (const a of ASSETS) { G.market.a[a.id] = { price: a.start, hist: [a.start], next: 0 }; }
  for (let d = 0; d < 6; d++) for (const a of ASSETS) { const m = G.market.a[a.id]; m.price = Math.max(1, m.price * (1 + rollReturn(a))); m.hist.push(m.price); }
  for (const a of ASSETS) G.market.a[a.id].next = rollReturn(a);
  G.money += 3000 * skill('purse'); G.scratch.stamps += 3 * skill('regular');
  if (skill('i_pc')) G.room.push('monitors');
  META.runs++; saveMeta();
  startDay(true);
  // 주워 온 물건: 1단계는 일반 유물 하나, 2단계는 도입부 뒤에 셋 중 고른다
  if (skill('found') >= 2) G.reward = { kind: 'start', options: rollRelics(3, { c: 100, r: 0, l: 0 }) };
  else if (skill('found') === 1) gainRelic(rollRelics(1, { c: 100, r: 0, l: 0 })[0]);
  G.phase = 'pick';
  save();
}

function lottoPoolNow() { return LOTTO_BASE_POOL - (has('ballthief') ? 4 : 0) - (has('rigged') ? 6 : 0); }
function syncLottoPool() { if (!G.lotto.lines.length) { G.lotto.pool = lottoPoolNow(); G.lotto.known = G.lotto.known.filter((n) => n <= G.lotto.pool); } }
function addLottoKnown(n) {
  let added = 0;
  for (let i = 0; i < n && G.lotto.known.length < LOTTO_KNOWN_MAX; i++) {
    const free = []; for (let x = 1; x <= G.lotto.pool; x++) if (!G.lotto.known.includes(x)) free.push(x);
    G.lotto.known.push(pick(free)); added++;
  }
  G.lotto.known.sort((a, b) => a - b);
  return added;
}

function startDay(first) {
  for (const k in REG_NAMES) if (!(k in G.reg)) G.reg[k] = 0;   // 옛 저장에 없는 가게
  if (!first) G.stats.days++;
  delete G.buffs.fortune; G.live = null;
  G.firstWinUsed = false; G.works = 0; G.playsToday = 0; G.paydayUsed = false; G.jackpotDay = false; G.lastGame = null;
  G.omikujiDone = false; G.fortuneLuck = 0; G.onsenMorning = false;
  G.food = { n: 0, luckN: 0, payQ: [] };
  G.dbl = null; G.bingoJust = null;
  if (!G.kuji || G.kuji.week !== G.week) kujiNew(); else G.kuji.today = 0;
  if (!G.bingo || G.bingo.week !== G.week) bingoNew();
  G.yabawi = !venueLock('yabawi') && marketDay() ? { done: false, round: null } : null;   // 야바위 아저씨는 장날에 온다
  G.dayJobDone = false; wanderNew(); delete G.buffs.allin;
  if (G.hang) { G.hangNow = G.hang; G.hang = 0; } else G.hangNow = 0;
  G.kindsToday = []; rollMission(); if (!G.scratch.nextGold) G.scratch.nextGold = rnd() < GOLD.chance * (coinNow().gold || 1) * (bossIs('feast') || calIs('summer') ? 3 : 1) * (catLv('lotto') >= 5 ? 2 : 1) * (skill('l_gold') ? 1.5 : 1) * (1 + ownStat('gold') / 100);
  const pool = EVENTS.filter((e) => (!e.days || e.days.includes(G.day)) && !(e.id === 'rain' && venueLock('race')) && !(e.id === 'pbfever' && venueLock('pb')) && !(e.id === 'blackfriday' && venueLock('shop')) && !(e.id === 'crackdown' && venueLock('shop') && !cvsOpen()));
  G.event = G.week === 1 ? WEEK1_EVENTS[G.day] : (rnd() < 0.55 ? pick(pool).id : null);
  G.stamina = Math.max(1, maxStamina() + (G.event === 'insomnia' ? 1 : 0) - (G.event === 'tired' ? 1 : 0) + (has('monday') && G.day === 0 ? 2 : 0) + (has('weekend') && G.day >= 5 ? 1 : 0) + (skill('loaf') && G.day >= 5 ? 1 : 0));
  if (G.onsen) { G.onsen = false; G.onsenMorning = true; G.stamina += 2; G.fortuneLuck = 0.15; }   // 온천 다녀온 아침
  if (G.day === 0) {            // 새 주
    G.lotto.lines = []; G.lotto.known = []; syncLottoPool();
    if (has('insider')) addLottoKnown(2);
    if (skill('radar')) addLottoKnown(1);
    totoNew(); questNew(); rivalNew(); contractNew(); G.weekWon0 = G.stats.won;
    // 달력 행사의 월요일 선물(용돈 · 떡값 · 세뱃돈 · 연말정산)
    const cal = calNow(); G.calGift = 0;
    if (cal && cal.gift) G.calGift = round100(baseLimit() * cal.gift);
    if (cal && cal.id === 'taxback') { G.calGift = Math.floor((G.taxYear || 0) * 0.3 / 100) * 100; G.taxYear = 0; }
    G.money += G.calGift;
    G.potGift = has('greedpot') ? round100(baseTarget(G.week) * 0.15) : 0; G.money += G.potGift;
    G.pension.tickets = []; G.pension.known = null;
  }
  // 토요일 아침의 전화(그 장의 빚쟁이가 제안 셋)
  G.call = null;
  if (G.day === 5 && G.week >= CALL.from && rnd() < CALL.chance) G.call = { offers: shuffle(CALL_OFFERS.filter((o) => !o.need || o.need())).slice(0, 3).map((o) => o.id), done: false };
  if (G.overtime) { G.stamina = Math.max(1, G.stamina - 2); G.overtime = false; }
  if (G.hangNow) G.stamina = Math.max(1, G.stamina - G.hangNow);   // 밤샘 각성제의 다음 날
  marketTipNew(); scShelfNew();
  restock(true); cvsRestock();
  boardSwap();
  restockBooks(G.day === 0 || !!first);
  G.race = raceOpen() ? makeRace() : null;
}
// 아침 입금(연금 · 배당)
// 연금은 PENSION_DAYS번의 아침 동안만 들어온다(list = [{ a: 하루 금액, d: 남은 아침 }])
function pensionTick() {
  const P = G.pension; if (P.daily > 0 && !P.list) P.list = [{ a: P.daily, d: PENSION_DAYS }];   // 옛 저장
  if (!P.list) return;
  P.list = P.list.filter((x) => x.d > 0); P.daily = P.list.reduce((a, x) => a + x.a, 0); for (const x of P.list) x.d--;
}
function morningIncome() {
  pensionTick();
  G.morningPension = G.pension.daily > 0 ? G.pension.daily : 0;
  G.morningDividend = 0;
  if (has('dividend')) { let v = 0; for (const id in G.market.pos) v += G.market.pos[id].value; G.morningDividend = Math.floor(v * 0.03 * (1 + eyeStat() / 100)); }
  G.morningRent = estateIncome() + (G.rollNext || 0) + (ownStat('interest') ? Math.min(baseLimit(), Math.floor(Math.max(0, G.money) * ownStat('interest') / 1000 / 100) * 100) : 0); G.rollNext = 0;
  G.money += G.morningPension + G.morningDividend + G.morningRent;
}

// ── 돈 ──
function spend(n) { G.money -= n; G.stats.spent += n; G.taxBase -= n; }
// 당첨금 배율을 모아 준다. game = 종류, stake = 건 돈
// pre = 그 가게 안에서 유물이 붙인 배수(황금 긁개 · 긁기 콤보 · 연승 팔찌 · 주판알 · 대박 마권). 여기 모인 배수 전체를 감쇠한다
function winPay(base, game, stake, pre) {
  let m = pre || 1; const notes = [];
  const add = (k, t) => { m *= k; notes.push(t); };
  if (bossIs('slump')) add(0.8, '불경기 −20%');
  if (GAME_CAT[game] === 'lotto' && ownStat('payoutS')) m *= 1 + ownStat('payoutS') / 100;
  if (has('bloodpact')) add(1.4, '피의 계약서 +40%');
  if (GAME_CAT[game] === 'gamble') {
    if (catLv('gamble') >= 5) add(1.1, '도박 숙련 +10%');
    if (ownStat('payoutG')) m *= 1 + ownStat('payoutG') / 100;
    if (skill('m_payday') && G.works > 0 && !G.paydayUsed) add(1.3, '월급날 한 방 +30%');
  }
  if (game && setCount(game) >= SETS.payAt) add(1 + SETS.pay, `세트 +${Math.round(SETS.pay * 100)}%`);
  if (game === 's' && calIs('xmas')) add(1.25, '크리스마스 한정 +25%');
  if (game === 's' && con('bulk')) add(0.65, '박리다매 −35%');
  if (game === 's' && con('jackpot')) add(0.8, '잭팟 계약 −20%');
  if (has('horseshoe') && !G.firstWinUsed) add(awake('horseshoe') ? 2 : 1.5, awake('horseshoe') ? '말편자 +100%' : '말편자 +50%');
  G.firstWinUsed = true;
  if (roomStat('payout')) m *= 1 + roomStat('payout') / 100;
  if (has('fever') && G.streak > 0) add(1 + Math.min(0.5, 0.1 * G.streak), `연승 열차 +${Math.min(50, 10 * G.streak)}%`);
  if (has('snowball') && G.snow > 0) add(1 + 0.15 * Math.min(4, G.snow), `눈덩이 +${15 * Math.min(4, G.snow)}%`);
  if (has('collector')) { const k = awake('collector') ? 6 : 4; add(1 + k / 100 * G.relics.length, `수집가 +${k * G.relics.length}%`); }
  if (has('richer') && G.money >= weekTarget()) add(awake('richer') ? 1.45 : 1.3, awake('richer') ? '부익부 +45%' : '부익부 +30%');
  if (has('debtlever') && G.loan.owed >= weekTarget() * 0.2) add(1.3, '빚투 +30%');
  if (has('allin') && stake > 0 && stake >= baseLimit()) add(1.25, '올인 본능 +25%');
  if (has('variety') && game && G.lastGame && G.lastGame !== game) add(1.15, '팔방미인 +15%');
  if (G.food && G.food.payQ && G.food.payQ.length) { const k = G.food.payQ.shift(); add(k, `든든한 한 끼 ×${k}`); }   // 먹거리: 다음 당첨 한 번
  if (G.buffs.allin) add(2, '올인 부적 ×2');
  if (G.jackpotDay) add(2, '잭팟 사이렌 ×2');
  if (G.fever > 0 && GAME_CAT[game] === 'lotto') add(FEVER.mult, `피버 ×${FEVER.mult}`);
  if (has('doubleup') && stake > 0 && base <= stake * 2 && rnd() < 0.3) add(2, '더블 업 ×2');
  if (has('cat') && rnd() < (awake('cat') ? 0.3 : 0.2)) add(2, '마네키네코 ×2');
  if (has('calendar') && G.day === 4) add(2, '13일의 금요일 ×2');
  if (G.buffs.doublechance) { add(2, '더블 찬스 ×2'); delete G.buffs.doublechance; }
  const md = damp(m, DAMP.pay); if (md < m - 0.005) notes.push(`배수 감쇠 ×${m.toFixed(2)} → ×${md.toFixed(2)}`); m = md;
  const amount = capPay(Math.floor(base * m), notes);
  G.money += amount; G.stats.wins++; G.stats.won += amount; G.taxBase += amount;
  cnt('wins'); if (game) cnt('win_' + game);
  if (GAME_CAT[game] === 'gamble' && skill('m_roll')) G.rollNext = (G.rollNext || 0) + Math.floor(amount * 0.05);
  if (stake > 0 && amount / stake > (G.stats.bestX || 0)) G.stats.bestX = amount / stake;
  const jackpot = stake > 0 && base >= stake * 10;
  if (jackpot) {
    if (has('snowball') && G.snow < 4) { G.snow++; notes.push('눈덩이가 커졌다'); }
    if (has('siren') && !G.jackpotDay) { G.jackpotDay = true; notes.push('잭팟 사이렌이 울린다'); }
  }
  if (amount > G.stats.best) G.stats.best = amount;
  if (amount > META.biggestWin) { META.biggestWin = amount; saveMeta(); }
  return { amount, notes, mult: m, jackpot };
}
// 덤(배율을 타지 않는 정액 보너스)
function bonus(amount, note, notes) { amount = Math.floor(amount); if (amount <= 0) return 0; amount = capPay(amount, notes); G.money += amount; G.stats.won += amount; G.taxBase += amount; notes.push(`${note} +${amount.toLocaleString('ko-KR')}원`); return amount; }
function lossRefund(stake, game) {
  const notes = []; let back = 0;
  if (con('whale')) return { back: 0, notes: ['큰손: 환불 없음'] };
  if (G.buffs.allin) return { back: 0, notes: ['올인 부적: 환불 없음'] };
  if (G.buffs.refund) { back = stake; notes.push('환불 영수증: 전액 환불'); delete G.buffs.refund; }
  else if (skill('beckon') && G.beckonWeek !== G.week) { back = stake; G.beckonWeek = G.week; notes.push('복 부르는 손: 이번 주 첫 꽝 환불'); }
  else {
    if (game === 's' && has('receipt')) { const k = awake('receipt') ? 0.6 : 0.4; back += Math.floor(stake * k); notes.push(`영수증 뭉치 ${k * 100}% 환불`); }
    if ((game === 'p' || game === 'h') && has('insurance')) { back += Math.floor(stake * 0.2); notes.push('낙첨 보험 20% 환불'); }
  }
  { const x = ownStat(GAME_CAT[game] === 'lotto' ? 'refundS' : GAME_CAT[game] === 'gamble' ? 'refundG' : '-'); if (x && back < stake) { const b = Math.min(stake - back, Math.floor(stake * x / 100)); if (b > 0) { back += b; notes.push(`옷 ${x}% 환불`); } } }
  if (GAME_CAT[game] === 'gamble' && G.consol && back < stake) { const b = Math.floor((stake - back) * 0.5); back += b; G.consol = false; notes.push('낙첨 위로: 절반 환불'); }
  G.money += back; G.taxBase += back;
  return { back, notes };
}
// 바로 결과가 나는 판(긁기 · 파워볼 · 경마)이 끝난 뒤
function afterPlay(win, game, amount) {
  G.stats.plays++; G.playsToday++; G.lastGame = game; cnt('plays');
  catGain(GAME_CAT[game]);
  if (GAME_CAT[game] === 'gamble') { G.gLose = win ? 0 : (G.gLose || 0) + 1; G.paydayUsed = true; }
  if (GAME_CAT[game] === 'lotto' && !win && skill('m_consol')) { G.lotLose = (G.lotLose || 0) + 1; if (G.lotLose >= 3) { G.lotLose = 0; G.consol = true; } }
  if (amount && game in G.reg && amount >= vLimit(game)) missionHit('maxbet');
  if (game in G.reg) G.reg[game]++;
  if (G.food && G.food.luckN > 0) G.food.luckN--;
  const isLotto = GAME_CAT[game] === 'lotto', inFever = G.fever > 0; if (inFever && isLotto) G.fever--;   // 피버는 복권에서만 줄고, 복권에서만 켜진다
  if (!win) G.second = Math.min(SECOND.max, G.second + 1);
  if (!win && has('devildice')) { const x = Math.min(Math.max(0, G.money), round100(baseLimit() * 0.15)); G.money -= x; G.stats.spent += x; }
  bingoCall();
  if (isLotto) { if (!win) G.fvRun = 0; else if (!inFever) G.fvRun = (G.fvRun || 0) + 1; }   // 피버를 켜는 연속 당첨은 따로 센다(피버 중의 당첨은 세지 않는다)
  if (win) { G.pity = 0; G.streak++; if (isLotto && !inFever && G.fever === 0 && G.fvRun >= FEVER.need) { G.fvRun = 0; G.fever = FEVER.plays + (skill('catnip') ? 1 : 0) + ownStat('fever'); G.feverStart = true; G.stats.fevers = (G.stats.fevers || 0) + 1; } } else { G.pity++; G.streak = 0; }
  missionHit(win ? 'win' : 'lose'); if (game === 's') missionHit('scratch'); kindHit(game);
}
function afterBuy(game) { G.stats.plays++; G.playsToday++; G.lastGame = game; catGain(GAME_CAT[game]); if (GAME_CAT[game] === 'gamble') G.paydayUsed = true; if (game in G.reg) G.reg[game]++; if (game === 'l') missionHit('lotto'); kindHit(game); bingoCall(); }
// ── 오늘의 도전 ──
function rollMission() {
  const pool = MISSIONS.filter((m) => (m.week || 1) <= G.week && (!m.days || m.days.includes(G.day)) && !(m.on === 'omikuji' && venueLock('omikuji')) && !(m.id === 'kinds3' && G.week < 2));
  const m = G.week === 1 ? MISSIONS.find((x) => x.id === WEEK1_MISSIONS[G.day]) : pick(pool);   // 1주차는 정해진 차례
  G.mission = { id: m.id, text: m.text, need: m.need, on: m.on, got: 0, done: false, reward: round100(baseLimit() * MISSION_REWARD * (skill('mouser') ? 2 : 1) * (1 + ownStat('mission') / 100)) };
}
// ── 주간 의뢰 · 라이벌 ──
// 사례 = 그 주 목표의 QUEST.reward(옷 · 피규어 덤은 +50%까지)
function questNew() {
  const prev = G.quest ? G.quest.id : null, q = pick(QUESTS.filter((x) => (x.week || 1) <= G.week && x.id !== prev));
  G.quest = { id: q.id, who: q.who, text: q.text, on: q.on, need: q.need, got: 0, done: false, reward: round100(baseTarget(G.week) * QUEST.reward * (1 + Math.min(50, ownStat('quest')) / 100)), gift: null };
}
function questHit(on, n) {
  const q = G.quest; if (!q || q.done || q.on !== on) return;
  q.got = Math.min(q.need, q.got + (n || 1)); if (q.got < q.need) return;
  q.done = true; G.money += q.reward; G.questJust = true; cnt('quests'); gainScrip(SCRIP.quest);
  G.hearts = G.hearts || {}; G.hearts[q.who] = (G.hearts[q.who] || 0) + 1;
  if (G.hearts[q.who] % QUEST.giftEvery === 0 && G.cheats.length < cheatSlots()) { const c = pick(CHEATS_N); G.cheats.push(c.id); META.seenCheats[c.id] = 1; q.gift = c.name; }
}
function rivalNew() {
  if (G.week < RIVAL.from) { G.rival = null; return; }
  const total = round100(baseTarget(G.week) * (RIVAL.lo + rnd() * (RIVAL.hi - RIVAL.lo))), w = Array.from({ length: 7 }, () => 0.3 + rnd());
  const sum = w.reduce((a, b) => a + b, 0);
  G.rival = { name: RIVALS[seasonOf()], total, days: w.map((x) => Math.round(total * x / sum / 100) * 100) };
}
const weekWon = () => Math.max(0, G.stats.won - (G.weekWon0 || 0));          // 이번 주에 내가 딴 돈
const rivalSoFar = () => (G.rival ? G.rival.days.slice(0, G.day).reduce((a, b) => a + b, 0) : 0);   // 어젯밤까지 상대가 딴 돈
function rivalEnd() {
  const R = G.rival; if (!R) return null;
  const me = weekWon(), win = me > R.total, st = { kind: 'rival', name: R.name, rival: R.total, me, win, prize: 0, fish: 0 };
  if (win) { st.prize = round100(baseTarget(G.week) * RIVAL.prize); G.money += st.prize; cnt('rivalWins'); st.fish = gainFish(RIVAL.fish); st.scrip = gainScrip(SCRIP.rival); }
  G.rival = null; return st;
}
function missionHit(on, n) {
  questHit(on, n);
  const m = G.mission; if (!m || m.done || m.on !== on) return;
  m.got = Math.min(m.need, m.got + (n || 1));
  if (m.got >= m.need) { m.done = true; G.money += m.reward; G.missionJust = true; gainScrip(SCRIP.mission); }
}
function kindHit(game) { if (!G.kindsToday.includes(game)) { G.kindsToday.push(game); missionHit('kinds'); if (G.kindsToday.length === 3) questHit('kinds3'); } }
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
  G.phase = 'intro2'; save();   // 당첨 뒤 컷신(고양이를 만나고 방으로)
  return { game: 's', tier: Object.assign({ base: t.price }, t), price: t.price, notes: [], win: true, cells: g.cells, prize: INTRO_WIN, payout: INTRO_WIN, back: 0 };
}
function introSkip() { if (G.phase !== 'intro') return; G.money += INTRO_WIN - boardTickets()[0].price; G.scratch.stamps++; G.stats.plays++; G.stats.wins++; G.stats.won += INTRO_WIN; G.phase = G.reward ? 'start' : 'weekintro'; save(); }
// 당첨 뒤 컷신이 끝나면 내 방에서 첫 주를 시작한다(첫 주는 유물 없이 — 암시장은 UNLOCK_WEEK.shop 주차에 열린다)
function introDone() { if (G.phase !== 'intro2') return; G.phase = G.reward ? 'start' : 'weekintro'; save(); }

// ── 긁는 복권 ──
const LADDER = [1, 2, 5, 10, 20, 30, 50, 100, 200];
const scratchMults = (t) => (t.tw === 'wear' ? t.table.map((x) => x[0]) : [...new Set([...SCRATCH_DECOY, ...(t.table ? t.table.map((x) => x[0]) : t.book.prizes.map((x) => x[0]))])].sort((a, b) => a - b));   // 닳은 동전은 금액을 여섯 가지만 쓴다(색 하나에 둘씩)
const scratchRolls = () => rolls() + (has('xray') ? 1 : 0);
function newBook(t) { return { left: t.book.prizes.map((x) => x[1]), blank: t.book.n - t.book.prizes.reduce((a, x) => a + x[1], 0) }; }
const bookCount = (b) => b.blank + b.left.reduce((a, n) => a + n, 0);
// ── 판갈이: 주차마다 복권방 진열이 통째로 바뀐다 ──
const boardNo = (w) => { w = w || G.week; const e = BOARD_EARLY * BOARD_SPAN; return w <= e ? Math.floor((w - 1) / BOARD_SPAN) + 1 : BOARD_EARLY + Math.floor((w - e - 1) / BOARD_SPAN_LATE) + 1; };      // 몇 번째 판인가(1부터)
const boardStart = (n) => (n <= BOARD_EARLY ? (n - 1) * BOARD_SPAN + 1 : BOARD_EARLY * BOARD_SPAN + (n - BOARD_EARLY - 1) * BOARD_SPAN_LATE + 1);                           // 그 판이 시작한 주차
const boardIdx = () => (boardNo() - 1) % BOARDS.length;   // 다섯 곳을 돌아가며(두 바퀴째부터 「2호점」)
const boardName = () => BOARDS[boardIdx()].name + (boardNo() > BOARDS.length ? ` ${Math.floor((boardNo() - 1) / BOARDS.length) + 1}호점` : '');
const boardNew = () => G.week > 1 && boardStart(boardNo()) === G.week;        // 이번 주에 판이 바뀌었나
const boardNextWeek = () => boardStart(boardNo() + 1);
function boardTickets() {
  const n = boardNo(), bi = boardIdx(), unit = 1000 * weekK(boardStart(n));
  return TICKET_SLOTS.map((sl, i) => { const w = sl.tw ? TWISTS[sl.tw] : null, [name, ico, hue] = w ? [w.name, w.ico, w.hue] : BOARDS[bi].tickets[i]; return Object.assign({}, sl, { id: w ? `tw_${sl.tw}` : `b${n}_${i}`, name, ico, icoB: w ? 'scratch-sym' : BOARDS[bi].b, hue, slot: sl.price, si: i, price: sl.price * unit }); });
}
function boardSwap() {
  const S = G.scratch; if (S.board === boardNo()) return;
  S.carry = Math.min(STAMP_CARRY.max, Math.floor(S.stamps / STAMP_CARRY.per)); S.stamps = S.carry;
  S.board = boardNo(); S.books = {}; S.pot = Math.max(S.pot, JACKPOT.base * K());
}
const bookDry = (b) => b.left.every((n) => n === 0);   // 당첨이 하나도 안 남은 묶음
// 묶음을 새로 들인다: all이면 전부, 아니면 다 팔렸거나 당첨이 다 나간 것만
function restockBooks(all) { for (const t of boardTickets()) if (t.book) { const b = G.scratch.books[t.id]; if (all || !b || bookCount(b) === 0 || bookDry(b)) G.scratch.books[t.id] = newBook(t); } }
function scratchTiers() {
  return boardTickets().map((t) => Object.assign({}, t, { base: t.price, price: round100(t.price * Math.min(G.event === 'sale' ? 0.8 : 1, con('bulk') ? 0.7 : 1) * (G.buffs.halfcoupon ? 0.5 : 1)), lock: Math.max(0, t.need - G.scratch.stamps), left: t.book ? bookCount(G.scratch.books[t.id]) : null }));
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
  let win = 1 - Math.pow(lose, n);
  // 운 감쇠: 기대 당첨금(배수 합)이 맨 값의 knee배를 넘으면 넘는 몫은 slope만 남긴다(등급 비율은 그대로 두고 전체를 깎는다)
  const b = t.book ? G.scratch.books[t.id] : null, cnt0 = b ? bookCount(b) : 0;
  const raw = t.table ? t.table.reduce((a, x) => a + x[0] * x[1], 0) : (cnt0 ? t.book.prizes.reduce((a, x, i) => a + x[0] * b.left[i], 0) / cnt0 : 0);
  const now = rows.reduce((a, r) => a + r.pn * r.mult, 0), over = raw > 0 ? now / raw : 1, eff = over <= SCRATCH_CAP.knee ? over : SCRATCH_CAP.knee + (over - SCRATCH_CAP.knee) * SCRATCH_CAP.slope;
  let k = over > 0 ? eff / over : 1; if (win * k > SCRATCH_CAP.max) k = SCRATCH_CAP.max / win;
  const capped = k < 0.999, cap = eff;
  if (capped) { for (const r of rows) r.pn *= k; win *= k; }
  return { win, capped, cap, rows, left: t.book ? bookCount(G.scratch.books[t.id]) : null, of: t.book ? t.book.n : null };
}
// 한 장의 기대 환수율 = 돌아올 돈 ÷ 낸 돈(대략). 황금 복권 · 보너스 칸 · 피버 · 계약 · 잭팟 · 꽝 환불까지 넣는다
function scratchEV(tierIdx) {
  const o = scratchOdds(tierIdx), t = scratchTiers()[tierIdx], coin = coinNow();
  if (t.kind === 'bag') return bagEV() * damp((has('scratcher') ? (awake('scratcher') ? 2.5 : 2) : 1) * (G.fever > 0 ? FEVER.mult : 1), DAMP.pay) * (G.scratch.nextGold ? GOLD.mult : 1) * t.base / t.price + (1 - bagWinP()) * (Math.max(has('receipt') ? 0.4 : 0, coin.refund || 0) + (has('bombsquad') ? 0.1 : 0));
  const nb = t.kind === 'pick3';   // 세 칸 긁기에는 보너스 칸이 없다
  let ev = o.rows.reduce((a, r) => a + r.pn * r.mult, 0) * (has('goldfoil') ? 1.25 : 1) * (G.scratch.nextGold ? GOLD.mult : 1) * (1 + (nb ? 0 : BONUS.x2.p));
  if (t.tw === 'wear') ev *= WEAR_CATCH; if (t.tw === 'chain') ev *= 1 + CHAIN.per * CHAIN_AVG;   // 놓치는 몫 · 줄줄이 덤(어림)
  if (!nb) ev += BONUS.coin.p * BONUS.coin.back;
  ev *= damp((has('scratcher') ? (awake('scratcher') ? 2.5 : 2) : 1) * (G.fever > 0 ? FEVER.mult : 1) * (con('bulk') ? 0.65 : 1) * (con('jackpot') ? 0.8 : 1), DAMP.pay);   // 유물 · 피버 · 계약 배수는 winPay에서 감쇠된다
  ev *= t.base / t.price;   // 할인받아 샀으면 그만큼 남는다
  const lose = 1 - o.win, freeP = nb ? 0 : BONUS.free.p;
  ev += lose * (freeP + (1 - freeP) * (Math.max(has('receipt') ? 0.4 : 0, coin.refund || 0) + (has('bombsquad') ? 0.1 : 0)));
  ev += jackpotChance(t) * G.scratch.pot / t.price;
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
// 종류별 칸 배치. winMult = 당첨 배수(없으면 null, 잭팟이면 'J'). 돌려주는 것: cells(아홉 칸의 값) · pairs · 종류별 덤(lucky · nums · hit / line / seq · rest)
const SLINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function scratchLayout(kind, base, winMult, mults, bonus) {
  if (kind === 'match' || !kind) return scratchGrid(base, winMult, mults, bonus);
  const others = mults.filter((m) => m !== winMult), amt = (m) => (typeof m === 'number' ? m * base : m);
  const rndOther = () => others[wpick(others.map((_, i) => 3 / (1 + i * 0.6)))];
  if (kind === 'pick3') {   // 긁는 순서대로 seq가 나오고, 안 긁은 칸은 끝난 뒤 rest로 채운다
    let seq;
    if (winMult) seq = [winMult, winMult, winMult];
    else { const a = rndOther(); let b = rndOther(), c = rndOther(), g = 0; while (b === a && g++ < 50) b = rndOther(); while ((c === a || c === b) && g++ < 100) c = rndOther(); seq = rnd() < 0.5 ? [a, a, b] : [a, b, c]; }
    const rest = Array.from({ length: 6 }, rndOther);
    return { cells: seq.concat(rest).map(amt), seq: seq.map(amt), rest: rest.map(amt), pairs: 0 };
  }
  if (kind === 'line') {
    const cells = Array(9).fill(null), count = {};
    let line = null;
    if (winMult) { line = pick(SLINES); for (const i of line) cells[i] = winMult; }
    else if (rnd() < 0.35) { const a = rndOther(); let pos = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3), g = 0; while (SLINES.some((L) => L.every((i) => pos.includes(i))) && g++ < 50) pos = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3); for (const i of pos) cells[i] = a; count[a] = 3; }   // 셋이 있지만 한 줄이 아니다(아깝다)
    let g = 0;
    for (let i = 0; i < 9; i++) { if (cells[i] != null) continue; let m = rndOther(); while ((count[m] || 0) >= 2 && g++ < 500) m = rndOther(); count[m] = (count[m] || 0) + 1; cells[i] = m; }
    if (bonus) { const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !line || !line.includes(i)); cells[pick(free)] = bonus; }
    return { cells: cells.map(amt), line, pairs: Object.values(count).filter((c) => c === 2).length };
  }
  // lucky: 번호 아홉 개 가운데 행운 번호와 같은 칸이 당첨. 잭팟은 다른 종류와 같이 잭팟 무늬 셋
  const lucky = 1 + ri(30), cells = [], nums = [];
  const pool = shuffle(Array.from({ length: 30 }, (_, i) => i + 1).filter((n) => n !== lucky));
  const near = [lucky - 1, lucky + 1].filter((n) => n >= 1 && n <= 30);
  for (let i = 0; i < 9; i++) { nums.push(pool[i]); cells.push(rndOther()); }
  if (rnd() < 0.6) nums[ri(9)] = pick(near);                       // 한 끗 차이 번호
  let hit = -1;
  if (winMult === 'J') { for (const i of shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3)) cells[i] = 'J'; }
  else if (winMult) { hit = ri(9); nums[hit] = lucky; cells[hit] = winMult; }
  if (bonus) { const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => i !== hit && cells[i] !== 'J'); cells[pick(free)] = bonus; }
  return { cells: cells.map(amt), nums, lucky, hit, pairs: 0 };
}
// 천장의 높이(연달아 꽝 몇 번이면 보장인가). 0 = 천장이 아직 없다
function pityNeed() {
  const lv = skill('ceiling'), cut = ownStat('pity') + (has('mirror') ? PITY.mirror : 0);
  if (!lv && !cut) return 0;
  return Math.max(PITY.min, (lv ? PITY.skill[lv - 1] : PITY.base) - cut);
}
const jackpotChance = (t) => Math.min(JACKPOT.max, JACKPOT.chance * (t ? t.slot : 1) * luck('s', 0) * (bossIs('feast') ? 2 : 1) * (catLv('lotto') >= 6 ? 1.5 : 1) * (1 + ownStat('jackpot') / 100) * (con('jackpot') ? 3 : 1));
function scratchBuy(tierIdx) {
  const t = scratchTiers()[tierIdx];
  if (!t || t.lock || G.stamina < 1 || G.money < t.price || (t.book && t.left <= 0)) return null;
  const rows = scratchOdds(tierIdx).rows, S = G.scratch, coin = coinNow();   // 화면에 보이는 그 확률(pn)로 뽑는다
  spend(t.price); G.stamina--;
  const freebie = skill('l_free') && G.freeWeek !== G.week; if (freebie) { G.freeWeek = G.week; G.money += t.price; G.stats.spent -= t.price; G.taxBase += t.price; }
  cnt('scratch'); const tx = META.tix[t.id] || (META.tix[t.id] = { n: 0, best: 0 }); tx.n++;
  let pickRow = null;
  const bagD = t.kind === 'bag' ? bagDraw() : null;   // 복주머니: 확률표 대신 주머니에서 뽑은 아홉 개가 결과다
  if (bagD) pickRow = bagD.mult ? { mult: bagD.mult } : null; else { let r = rnd(); for (const row of rows) { r -= row.pn; if (r < 0) { pickRow = row; break; } } }
  let fake = '';   // 가짜 당첨 복권: 둘째로 큰 당첨으로 바꾼다(다섯 번에 한 번은 들통나 꽝)
  if (G.buffs.fakewin && !bagD) { delete G.buffs.fakewin; const live = rows.filter((x) => x.p > 0); if (rnd() < 0.2) { pickRow = null; fake = '가짜 당첨 복권이 들통났다'; } else if (live.length) { pickRow = live[Math.max(0, live.length - 2)]; fake = '가짜 당첨 복권'; } }
  const jack = !bagD && rnd() < jackpotChance(t);
  // 천장: 꽝이 천장 높이만큼 이어졌으면 이번 장은 가장 작은 당첨을 준다
  let pity = false; G.sPityBefore = G.sPity || 0;
  if (!pickRow && !jack && !bagD && pityNeed() && (G.sPity || 0) >= pityNeed()) { const low = rows.filter((r) => r.p > 0).sort((a, b) => a.mult - b.mult)[0]; if (low) { pickRow = low; pity = true; } }
  const res = { game: 's', tier: t, price: t.price, notes: [], win: !!pickRow || jack, scanned: false, back: 0, payout: 0, unlocked: null, gold: !!S.nextGold, bonus: null, jackpotHit: jack };
  if (freebie) res.notes.push('덤 한 장: 이번 주 첫 복권은 공짜');
  if (fake) res.notes.push(fake);
  if (!res.win && G.buffs.scanner) {
    delete G.buffs.scanner; G.money += t.price; G.stats.spent -= t.price; G.taxBase += t.price; G.stamina++;
    res.scanned = true; res.notes.push('복권 스캐너: 꽝이라 사지 않았다'); save(); return res;
  }
  S.nextGold = false;
  if (G.buffs.halfcoupon) { delete G.buffs.halfcoupon; res.notes.push('반값 쿠폰'); }
  if (t.book) { const b = S.books[t.id]; if (pickRow) b.left[pickRow.bi] = Math.max(0, b.left[pickRow.bi] - 1); else b.blank = Math.max(0, b.blank - 1); if (bookDry(b)) { S.books[t.id] = newBook(t); res.rebook = true; } }   // 당첨이 다 나가면 바로 새 묶음
  if (pity) { res.pity = true; res.notes.push('천장: 본전 보장'); }
  const nearOn = !bagD && (G.sNear || 0) >= nearNeed(); if (nearOn) { G.sNear = 0; missionHit('near'); }   // 아깝다 게이지가 찼다: 이번 장은 당첨이면 2배, 꽝이면 돌려받는다
  let mult = pickRow ? pickRow.mult : 0;
  const ladder = t.tw === 'wear' ? scratchMults(t) : LADDER;   // 닳은 동전은 제 여섯 금액 안에서만 오른다
  if (mult && G.buffs.marker && !bagD) { delete G.buffs.marker; const up = ladder.find((x) => x > mult); if (up) { mult = up; res.notes.push('매직펜: 한 등급 위'); } }
  if (mult && has('goldfoil') && !bagD && rnd() < 0.3) { const up = ladder.find((x) => x > mult); if (up) { mult = up; res.notes.push('금박 스티커: 한 등급 위'); } }
  // 보너스 칸
  const kind = t.kind || 'match'; res.kind = kind;
  if (nearOn && !jack) { res.bonus = mult ? 'x2' : 'free'; res.notes.push('아깝다 게이지: ' + (mult ? '당첨금 2배' : '한 장 더')); }
  else if (!jack && kind !== 'pick3' && !bagD) { if (mult && rnd() < BONUS.x2.p) res.bonus = 'x2'; else if (!mult && rnd() < BONUS.free.p) res.bonus = 'free'; else if (rnd() < BONUS.coin.p) res.bonus = 'coin'; else if (rnd() < BONUS.stamp.p) res.bonus = 'stamp'; }
  if (res.bonus && !nearOn) missionHit('bonusball');
  const g = bagD ? { cells: bagD.cells.map((v) => (v ? v * t.base : 'X')), pairs: 0 } : scratchLayout(kind, t.base, jack ? 'J' : (mult || null), [...new Set([...scratchMults(t), mult || 1])].sort((a, b) => a - b), res.bonus); res.cells = g.cells;
  Object.assign(res, { nums: g.nums, lucky: g.lucky, hit: g.hit, line: g.line, seq: g.seq, rest: g.rest });
  // 잭팟 무늬가 둘만 나오는 판(아깝다)
  if (!jack && kind !== 'pick3' && !bagD && rnd() < JACKPOT.tease) { const idx = shuffle(g.cells.map((_, i) => i).filter((i) => typeof g.cells[i] === 'number' && g.cells[i] !== mult * t.base && i !== g.hit && !(g.line && g.line.includes(i)))).slice(0, 2); if (idx.length === 2) idx.forEach((i) => { g.cells[i] = 'J'; }); }
  // 벌점 무늬: 당첨에 쓰이지 않는 금액 칸을 바꿔 심는다
  { const tr = trapOf(t); if (tr && kind !== 'pick3') { const winV = mult ? mult * t.base : null; const idx = shuffle(g.cells.map((_, i) => i).filter((i) => typeof g.cells[i] === 'number' && i !== g.hit && !(g.line && g.line.includes(i)) && !(kind === 'match' && g.cells[i] === winV))).slice(0, tr[1]); idx.forEach((i) => { g.cells[i] = 'T'; }); if (idx.length) { res.trap = tr[0]; res.trapN = idx.length; res.dark = []; } } }   // 벌점 무늬는 보통 색 공 속에 숨는다(검은 공 없음 — 열기 전에는 어느 공인지 모른다)
  // 별난 복권: 얹은 규칙에 필요한 것을 심는다
  res.tw = t.tw || null;
  if (t.tw === 'wear') res.maxOpen = WEAR_OPEN;
  if (t.tw === 'hint') {   // 짝 공 셋: 당첨 칸 셋(잭팟이면 잭팟 무늬 셋), 꽝이면 같은 금액 둘 + 다른 칸 하나
    const C = g.cells, all = C.map((_, i) => i), nums = all.filter((i) => typeof C[i] === 'number'); let set;
    if (jack) set = all.filter((i) => C[i] === 'J'); else if (mult) set = all.filter((i) => C[i] === mult * t.base).slice(0, 3);
    else { const c = {}; nums.forEach((i) => { (c[C[i]] = c[C[i]] || []).push(i); }); const pr = shuffle(Object.values(c).filter((a) => a.length >= 2))[0]; set = pr ? pr.slice(0, 2) : []; set = set.concat(shuffle(nums.filter((i) => !set.includes(i) && (!pr || C[i] !== C[pr[0]]))).slice(0, 3 - set.length)); }
    res.maxOpen = HINT_OPEN; res.hintSet = set; res.hintRows = [0, 1, 2].map((r) => set.filter((i) => Math.floor(i / 3) === r).length); res.hintCols = [0, 1, 2].map((c) => set.filter((i) => i % 3 === c).length);
  }
  if (t.tw === 'card') { const nums = g.cells.map((_, i) => i).filter((i) => typeof g.cells[i] === 'number'); res.star = nums.length ? pick(nums) : -1; }
  if (jack) {
    res.prize = 'J'; const pot = S.pot; S.pot = JACKPOT.base * K();
    res.payout = bonus(pot, '누적 잭팟', res.notes); G.stats.wins++; cnt('jackpot'); cnt('wins'); gainScrip(SCRIP.jackpot); res.notes.push(`암표 +${SCRIP.jackpot}`); if (pot > tx.best) tx.best = pot; if (pot / t.price > (G.stats.bestX || 0)) G.stats.bestX = pot / t.price; if (pot > G.stats.best) G.stats.best = pot;
    G.sStreak++; G.sPity = 0;
  } else if (mult) {
    let base = mult * t.base;
    res.prize = base;
    if (res.gold) { base *= GOLD.mult; res.notes.push(`황금 복권 ×${GOLD.mult}`); }
    if (res.bonus === 'x2') { base *= 2; res.notes.push('보너스 칸 ×2'); }
    let pre = 1;
    if (has('scratcher')) { const k = awake('scratcher') ? 2.5 : 2; pre *= k; res.notes.push(`황금 긁개 ×${k}`); }
    if (has('scombo') && G.sStreak > 0) { const k = Math.min(3, 1 + 0.5 * G.sStreak); pre *= k; res.notes.push(`긁기 콤보 ×${k}`); }
    const w = winPay(base, 's', t.price, pre); res.payout = w.amount; res.notes.push(...w.notes); res.jackpot = w.jackpot;
    if (res.gold) cnt('gold'); if (w.amount > tx.best) tx.best = w.amount;
    G.sStreak++; G.sPity = 0;
  } else {
    G.sStreak = 0; G.sPity = (G.sPity || 0) + 1; if (res.bonus !== 'free') G.sNear = Math.min(nearNeed(), (G.sNear || 0) + 1);
    S.pot += Math.round(t.price * JACKPOT.feed);
    if (res.bonus === 'free') { G.money += t.price; G.taxBase += t.price; G.stamina++; res.back = t.price; res.notes.push('보너스 칸: 한 장 더'); }
    else {
      const r = lossRefund(t.price, 's'); res.back = r.back; res.notes.push(...r.notes);
      if (coin.refund && !r.back) { const b = Math.floor(t.price * coin.refund); G.money += b; G.taxBase += b; res.back += b; res.notes.push(`${coin.name} ${Math.round(coin.refund * 100)}% 환불`); }
      if (has('bombsquad')) { const b = Math.floor(t.price * 0.1); G.money += b; G.taxBase += b; res.back += b; res.notes.push('폭탄 처리반 10% 환불'); }
    }
    if (has('pairs') && g.pairs >= 4) res.back += bonus(t.price * 3, '쌍쌍바', res.notes);
    if (res.gold) res.notes.push('황금 복권이었는데…');
  }
  if (res.maxOpen && res.payout > 0 && !res.jackpotHit) S.pend = res.payout;   // 긁기 전에는 「맡겨 둔 돈」: scDone이 풀고, 안 긁고 떠나면 fixRun이 가져간다
  G.scratch.stamps += 1 + ownStat('stamp') + (res.bonus === 'stamp' ? 2 : 0); if (res.bonus === 'stamp') res.notes.push('보너스 칸: 도장 +2');
  const opened = boardTickets().filter((x) => x.need > 0 && x.need <= G.scratch.stamps && x.need > G.scratch.stamps - 1 - (res.bonus === 'stamp' ? 2 : 0)).pop(); if (opened) res.unlocked = opened.name;
  S.nextGold = rnd() < GOLD.chance * (coin.gold || 1);
  afterPlay(res.win, 's'); dblSet(res.payout, 's'); save();
  return res;
}
// 복권방 「오늘의 도구」: 긁기 도구 하나(하루 하나)
const SC_CHEATS = CHEATS.filter((c) => c.sc);
// 매대: 긁기 도구 tools개 + 긁기 유물 relics개. 날마다 바뀐다
function scShelfNew() {
  const items = shuffle(SC_CHEATS.slice()).slice(0, SC_SHELF.tools).map((c) => ({ id: c.id, kind: 'cheat', sold: false }));
  // 유물 칸은 한 주에 한 번만 바뀐다(팔리면 그 주는 빈 칸)
  const old = G.scShelf && G.scShelf.week === G.week ? (G.scShelf.items || []).filter((x) => x.kind === 'relic') : null;
  if (old) items.push(...old); else shuffle(RELICS.filter((r) => r.tag === 's' && r.rar !== 'l' && !has(r.id))).slice(0, SC_SHELF.relics).forEach((r) => items.push({ id: r.id, kind: 'relic', sold: false }));
  for (const it of items) { if (it.kind === 'cheat') META.seenCheats[it.id] = META.seenCheats[it.id] || 1; else META.seenRelics[it.id] = META.seenRelics[it.id] || 1; }
  G.scShelf = { items, week: G.week };
}
const scShelfItems = () => { if (!G.scShelf || !G.scShelf.items) scShelfNew(); return G.scShelf.items; };   // 옛 저장(한 칸짜리)은 새로 깐다
const scShelfPrice = (i) => { const it = scShelfItems()[i]; return it.kind === 'relic' ? relicPrice(it.id) : round100(cheatDef(it.id).price * (spUnit() / 1000) * SC_SHELF.markup * shopDiscount() * (has('thumb') ? 0.75 : 1)); };   // 도구 값은 그 판 복권 값을 따라간다(복권 한 장쯤)
const scShelfLock = (i) => { const it = scShelfItems()[i]; return !it || it.sold ? '팔렸다' : it.kind === 'relic' ? (has(it.id) ? '이미 있다' : G.relics.length >= relicSlots() ? '유물 칸 가득' : G.money < scShelfPrice(i) ? '돈 부족' : '') : G.cheats.length >= cheatSlots() ? '치트 칸 가득' : G.money < scShelfPrice(i) ? '돈 부족' : ''; };
function scShelfBuy(i) { if (scShelfLock(i)) return null; const it = scShelfItems()[i]; spend(scShelfPrice(i)); it.sold = true; if (it.kind === 'relic') gainRelic(it.id); else { G.cheats.push(it.id); META.seenCheats[it.id] = 2; saveMeta(); } save(); return it.id; }
const scShelfLeft = () => scShelfItems().filter((x) => !x.sold).length;
// ── 긁는 중 ── 벌점 무늬 · 긁는 도중에 쓰는 도구. 돈은 살 때 이미 정산돼 있고(res), 여기서는 바뀐 만큼만 더하고 뺀다
const trapOf = () => null;   // 벌점 무늬는 뺐다(작가 2026-11-30 「템포가 늘어진다」). TRAPS · TRAP_BOARDS와 아래 벌점 코드는 남아 있지만 쓰지 않는다
const spUnit = () => 1000 * weekK(boardStart(boardNo()));
const nearNeed = () => Math.max(2, NEAR.need - (has('collector2') ? 1 : 0));
const spPeeks = () => 0;   // 「톡톡」(엿보기)은 없앴다: 살짝 긁어도 열린다
// 벌점 무늬가 드러났다. 돌려주는 값: { id, free | warn | fine, voided }
function scTrapHit(res) {
  const d = TRAPS[res.trap], r = { id: res.trap, fine: 0, voided: 0 }; res.trapHits = (res.trapHits || 0) + 1; res.lastTrap = null;
  if (has('climber') && !res.trapFree) { res.trapFree = true; res.trapHits--; r.free = true; res.notes.push('등산 갈고리: 벌점이 그냥 지나갔다'); save(); return r; }
  if (d.warn && res.trapHits <= d.warn) { r.warn = true; save(); return r; }
  const half = has('bombsquad') ? 0.5 : 1;
  if (d.void && res.payout > 0 && !res.jackpotHit) { r.voided = Math.floor(res.payout * half); res.payout -= r.voided; G.money -= r.voided; G.stats.won -= r.voided; G.taxBase -= r.voided; if (res.payout <= 0) res.win = false; }
  let fine = d.fine ? round100(res.price * d.fine) : 0;
  if (d.pct) fine = Math.min(round100(res.price * d.max), Math.max(round100(res.price * d.min), round100(Math.max(0, G.money) * d.pct)));
  fine = Math.min(Math.floor(fine * half), Math.max(0, G.money)); G.money -= fine; G.stats.spent += fine;
  r.fine = fine; res.fines = (res.fines || 0) + fine + r.voided; res.lastTrap = { fine, voided: r.voided };
  res.notes.push(`${d.name} −${(fine + r.voided).toLocaleString('ko-KR')}원`); cnt('traps'); save(); return r;
}
// 지금 열린 칸으로 선 당첨(맨 금액). cells = 화면의 아홉 칸, open = 열린 칸 번호. 안 연 칸은 치지 않는다
function scPrize(res, cells, open) {
  const num = (v) => typeof v === 'number';
  if (res.kind === 'pick3') { const o = open.map((i) => cells[i]); return o.length >= 3 && num(o[0]) && o.every((v) => v === o[0]) ? o[0] : 0; }
  const on = (i) => open.includes(i);
  if (res.kind === 'lucky') return Math.max(0, ...cells.map((v, i) => (on(i) && num(v) && res.nums[i] === res.lucky ? v : 0)));
  if (res.kind === 'line') return Math.max(0, ...SLINES.map((L) => (L.every(on) && num(cells[L[0]]) && cells[L[0]] === cells[L[1]] && cells[L[1]] === cells[L[2]] ? cells[L[0]] : 0)));
  const c = {}; cells.forEach((v, i) => { if (on(i) && num(v)) c[v] = (c[v] || 0) + 1; });
  return Math.max(0, ...Object.keys(c).filter((v) => c[v] >= 3).map(Number));
}
// 칸이 바뀐 뒤: 당첨이 새로 섰거나 커졌으면 그만큼 더 준다. cap = 맨 금액 상한. 돌려주는 값 = 더 받은 돈
function scReprice(res, cells, open, why) {
  if (res.jackpotHit) return 0;
  const cap = Math.max(spUnit(), res.kind === 'bag' ? res.tier.base : 0) * TOOL_CAP * (has('twins') ? 2 : 1);   // 도구로 만든 당첨의 상한(그 판에서 가장 싼 복권 값의 TOOL_CAP배)
  let prize = Math.min(scPrize(res, cells, open), Math.max(cap, typeof res.prize === 'number' ? res.prize : 0));
  const old = typeof res.prize === 'number' && res.payout > 0 ? res.prize : 0; if (prize <= old) return 0;
  let add = 0;
  if (old > 0) { add = Math.floor(res.payout * (prize / old - 1)); G.money += add; G.stats.won += add; G.taxBase += add; }
  else {
    let base = prize * (res.boost || 1); if (res.gold) base *= GOLD.mult;
    let pre = 1; if (has('scratcher')) pre *= awake('scratcher') ? 2.5 : 2;
    if (has('climber') && !res.missed) { pre *= 1.5; res.notes.push('등산 갈고리 ×1.5'); }
    const w = winPay(base, 's', res.price, pre); add = w.amount; res.notes.push(...w.notes);
    if (res.back && res.bonus !== 'free') { const b = Math.min(res.back, Math.max(0, G.money)); G.money -= b; G.taxBase -= b; res.back -= b; }   // 꽝 환불은 도로 낸다
    res.win = true; res.flipped = true; if (!res.missed) { G.sPity = 0; G.sStreak++; missionHit('flip'); missionHit('win'); }   // 놓친 당첨을 되살린 것은 새 당첨으로 세지 않는다
    if (has('luckypen')) { gainScrip(1); res.notes.push('행운의 펜: 암표 +1'); }
  }
  res.prize = prize; res.payout += add; if (why) res.notes.push(why); else if (add) res.notes.push('도구로 선 당첨'); save(); return add;
}
const scFill = (res) => { const m = scratchMults(res.tier), w = m.map((_, i) => 3 / (1 + i * 0.6)); return m[wpick(w)] * res.tier.base; };   // 새로 뽑는 금액(낮은 쪽이 잘 나온다)
// 딱풀: 열린 칸 k에 붙일 금액(없으면 0). 한 줄 복권은 그 칸을 지나는 줄의 짝, 그 밖에는 가장 큰 짝(없으면 가장 큰 금액)
function scGlueBest(res, C, open, k) {
  const num = (v) => typeof v === 'number', isOpen = (i) => open.includes(i), o = open.filter((i) => i !== k && num(C[i])); let best = 0;
  if (res.kind === 'line') for (const L of SLINES) if (L.includes(k)) { const [a, b] = L.filter((i) => i !== k); if (isOpen(a) && isOpen(b) && num(C[a]) && C[a] === C[b]) best = Math.max(best, C[a]); }
  if (!best) { const c = {}; o.forEach((i) => { c[C[i]] = (c[C[i]] || 0) + 1; }); best = Math.max(0, ...Object.keys(c).filter((v) => c[v] >= 2).map(Number)) || Math.max(0, ...o.map((i) => C[i])); }
  return best;
}
// 꽝을 뒤집을 때 도구를 쓸 칸을 대신 고른다: 딱풀을 붙였을 때 당첨이 가장 커지는 열린 칸(-1 = 없다)
function scAutoPick(res, C, open) {
  const num = (v) => typeof v === 'number'; let bk = -1, bp = -1;
  for (const k of open) { if (!num(C[k])) continue; let p; if (res.kind === 'lucky') p = C[k]; else { const v = scGlueBest(res, C, open, k); if (!v || v === C[k]) continue; const D = C.slice(); D[k] = v; p = scPrize(res, D, open); } if (p > bp) { bp = p; bk = k; } }
  return bk < 0 ? { k: -1, prize: 0 } : { k: bk, prize: bp };
}
// 긁는 중 도구. B = { cells, open, nums } (화면의 지금 칸). k = 고른 칸. 돌려주는 값: { ok, msg, add, changed, peek } 또는 { no: 까닭 }
function scTool(res, id, B, k) {
  const num = (v) => typeof v === 'number', C = B.cells, isOpen = (i) => B.open.includes(i);
  const r = { ok: true, add: 0, changed: [] };
  if (id === 'glue') {
    if (res.jackpotHit) return { no: '잭팟 복권에는 못 쓴다' };
    if (k == null || !isOpen(k) || C[k] === 'J') return { no: '열린 칸을 고른다' };
    if (res.kind === 'lucky') { if (!num(C[k])) return { no: '금액 칸을 고른다' }; res.nums[k] = res.lucky; }
    else {
      const best = scGlueBest(res, C, B.open, k);
      if (!best || best === C[k]) return { no: '바꿀 금액이 없다' };
      C[k] = best;
    }
    r.changed.push(k); r.add = scReprice(res, C, B.open, '딱풀'); r.msg = r.add ? '딱풀: 당첨이 됐다!' : '딱풀로 붙였다';
  } else if (id === 'tape') {
    if (res.jackpotHit) return { no: '잭팟 복권에는 못 쓴다' };
    if (k == null || !isOpen(k) || !num(C[k])) return { no: '열린 금액 칸을 고른다' };
    if (res.kind === 'lucky') { const pool = [-2, -1, 0, 1, 2].map((d) => res.lucky + d).filter((n) => n >= 1 && n <= 30 && n !== res.nums[k]); res.nums[k] = pick(pool); }
    else { let v = scFill(res), g = 0; while (v === C[k] && g++ < 30) v = scFill(res); C[k] = v; }
    r.changed.push(k); r.add = scReprice(res, C, B.open, '수정테이프'); r.msg = r.add ? '수정테이프: 당첨이 됐다!' : '수정테이프로 다시 뽑았다';
  } else if (id === 'magnifier') {
    if (res.kind === 'pick3') return { no: '세 칸 긁기에는 못 쓴다' };
    if (res.looked) return { no: '이미 들여다봤다' }; if (B.done) return { no: '다 긁은 뒤에는 볼 것이 없다' };
    res.looked = true; r.tell = res.jackpotHit ? 'jack' : res.win ? 'win' : 'lose'; r.msg = res.jackpotHit ? '돋보기: 잭팟이 숨어 있다!!' : res.win ? '돋보기: 이 장에 당첨이 있다!' : '돋보기: 이 장은 꽝이다';
  } else if (id === 'eraser') {
    const t = res.lastTrap; if (!t) return { no: '지울 벌점 무늬가 없다' };
    G.money += t.fine + t.voided; G.stats.spent -= t.fine; if (t.voided) { res.payout += t.voided; G.stats.won += t.voided; G.taxBase += t.voided; res.win = true; }
    res.fines -= t.fine + t.voided; res.lastTrap = null; { const i = res.notes.map((n) => n.startsWith(TRAPS[res.trap].name + ' −')).lastIndexOf(true); if (i >= 0) res.notes.splice(i, 1); } res.notes.push('지우개: 벌점 지움'); res.trapHits = Math.max(0, res.trapHits - 1); r.undo = t; r.add = t.fine + t.voided; r.msg = '지우개: 벌점을 지웠다';
  } else if (id === 'tweezers') {
    const tr = C.map((_, i) => i).filter((i) => C[i] === 'T' && !isOpen(i)); if (!tr.length) return { no: '뽑을 벌점 무늬가 없다' };
    const i = pick(tr); C[i] = scFill(res); r.changed.push(i); r.add = scReprice(res, C, B.open, '핀셋'); r.msg = '핀셋: 벌점 무늬 하나를 뽑아냈다';
  } else if (id === 'sticker') {
    if (res.boost) return { no: '이미 붙였다' }; res.boost = 1.3;
    if (res.payout > 0 && !res.jackpotHit) { r.add = Math.floor(res.payout * 0.3); res.payout += r.add; G.money += r.add; G.stats.won += r.add; G.taxBase += r.add; }
    res.notes.push('금딱지 +30%'); r.msg = r.add ? '금딱지: 당첨금 +30%' : '금딱지를 붙였다';
  } else if (id === 'insure') {
    if (res.insured) return { no: '이미 들었다' }; if (B.open.length >= 5) return { no: '다섯 칸을 열기 전에만' };
    res.insured = true; r.msg = '보험 쪽지: 꽝이면 값을 돌려받는다';
  } else return { no: '긁는 중에는 못 쓴다' };
  const ci = G.cheats.indexOf(id); if (ci >= 0 && !(has('recycle') && rnd() < 0.3)) G.cheats.splice(ci, 1);
  cnt('cheats'); missionHit('livecheat'); save(); return r;
}
// 다 긁었다(또는 여기까지): 열린 칸으로 당첨을 다시 센다 · 보험 · 과제. B = { cells, open }
function scDone(res, B) {
  const r = { back: 0, lost: 0 }; G.scratch.pend = 0;
  if (B && !res.jackpotHit) {
    scReprice(res, B.cells, B.open, '');                                   // 도구로 바뀐 칸이 열리면서 선 당첨
    const p = scPrize(res, B.cells, B.open), old = typeof res.prize === 'number' && res.payout > 0 ? res.prize : 0;
    if (old > 0 && p < old) { const lost = p > 0 ? Math.floor(res.payout * (1 - p / old)) : res.payout; res.payout -= lost; G.money -= lost; G.stats.won -= lost; G.taxBase -= lost; r.lost = lost; res.missed = true; if (p > 0) res.prize = p; else { res.win = false; res.prize = 0; } res.notes.push('안 연 칸에 당첨이 있었다'); }
  }
  if (B && res.darkWin && !res.missed && !res.flipped && res.win && res.payout > 0 && !res.jackpotHit && !res.darkPaid) { const b = Math.floor(res.payout * DARK_WIN.bonus); res.darkPaid = true; res.payout += b; G.money += b; G.stats.won += b; G.taxBase += b; r.dark = b; res.notes.push(`검은 공 당첨 +${Math.round(DARK_WIN.bonus * 100)}%`); }
  if (res.tw === 'chain' && B && B.links > 0 && res.win && res.payout > 0 && !res.jackpotHit && !res.chainPaid) { const n = Math.min(CHAIN.max, B.links), b = Math.floor(res.payout * CHAIN.per * n); res.chainPaid = true; res.payout += b; G.money += b; G.stats.won += b; G.taxBase += b; r.chain = b; res.notes.push(`줄줄이 ${n}번 +${Math.round(CHAIN.per * n * 100)}%`); }
  if (res.tw === 'card' && res.star >= 0 && !res.cardDone && (!B || B.open.includes(res.star))) { res.cardDone = true; r.card = typeof (B ? B.cells : res.cells)[res.star] === 'number' ? symCardStamp(res, B && B.cells) : null; }
  if (res.bonus === 'coin' && !res.coinPaid) { const b = Math.floor(res.price * BONUS.coin.back); res.coinPaid = true; G.money += b; G.taxBase += b; r.coin = b; res.notes.push('덤 공: 용돈'); }
  if (res.insured && !res.win && res.bonus !== 'free') { const b = Math.max(0, res.price - res.back); G.money += b; G.taxBase += b; res.back += b; r.back = b; res.notes.push('보험 쪽지: 값을 돌려받았다'); }
  if (res.trap && !res.fines && !res.trapHits && !res.missed) missionHit('clean');
  save(); return r;
}
// ── 별난 복권의 규칙 ──
// 한 겹 더: 당첨금을 걸고 한 번 더 긁는다. 돌려주는 값 { up, add }
function scLayer(res) {
  if (!res.win || res.payout <= 0 || res.jackpotHit || res.layered) return null;
  res.layered = true; const up = rnd() < LAYER.p, add = up ? res.payout : -Math.floor(res.payout / 2);
  res.payout += add; G.money += add; G.stats.won += add; G.taxBase += add; res.notes.push(up ? '한 겹 더: ×2' : '한 겹 더: 절반'); save(); return { up, add };
}
// 무늬 수첩: 날마다 새 수첩(가운데는 공짜 칸, 둘레 여덟 칸에 무늬 여덟 가지). 별 공의 무늬가 찍힌다
function symCard() {
  const S = G.scratch, key = 'w' + G.week;   // 주마다 새 수첩
  if (!S.card || S.card.key !== key) { const o = shuffle([0, 1, 2, 3, 4, 5, 6, 7]); S.card = { key, grid: [o[0], o[1], o[2], o[3], -1, o[4], o[5], o[6], o[7]], hit: [0, 0, 0, 0, 1, 0, 0, 0, 0], lines: 0, full: false }; }
  return S.card;
}
const symIdx = (res, v) => Math.min(7, Math.max(0, scratchMults(res.tier).map((x) => x * res.tier.base).indexOf(v)));
function symCardStamp(res, cells) {
  const c = symCard(), idx = symIdx(res, cells ? cells[res.star] : res.cells[res.star]), p = c.grid.indexOf(idx), r = { idx, dup: !!c.hit[p], add: 0, pay: 0, full: false };
  if (r.dup || c.full) return r;
  c.hit[p] = 1; c.last = p; const lines = SLINES.filter((L) => L.every((i) => c.hit[i])).length; r.add = lines - c.lines; c.lines = lines;
  r.pay = r.add * round100(res.tier.base * SYMCARD.line); if (c.hit.every(Boolean)) { c.full = true; r.full = true; r.pay += round100(res.tier.base * SYMCARD.full); }
  if (r.pay) { G.money += r.pay; G.taxBase += r.pay; res.notes.push(r.full ? '무늬 수첩을 다 채웠다' : `무늬 수첩 ${r.add}줄`); }
  return r;
}
// 복주머니: 주머니(공의 배수 목록)에서 아홉 개를 뽑는다. 같은 공 셋이면 그 배수로 당첨(가장 큰 것)
function bagNow() { const S = G.scratch; if (!S.bag || S.bagBoard !== boardNo()) { S.bag = BAG.start.slice(); S.bagUps = 0; S.bagBoard = boardNo(); S.bagOffer = null; } return S.bag; }
const bagBest = (cells) => { const c = {}; cells.forEach((v) => { if (v) c[v] = (c[v] || 0) + 1; }); return Math.max(0, ...Object.keys(c).filter((v) => c[v] >= 3).map(Number)); };
function bagDraw() { const cells = shuffle(bagNow().slice()).slice(0, 9); return { cells, mult: bagBest(cells) }; }
let BAG_EV = { key: '', ev: 0, win: 0 };
function bagStat() {
  const bag = bagNow(), key = bag.join(); if (BAG_EV.key === key) return BAG_EV;
  let sum = 0, win = 0; const N = 4000, a = bag.slice();
  for (let n = 0; n < N; n++) { for (let i = 0; i < 9; i++) { const j = i + Math.floor(Math.random() * (a.length - i)); [a[i], a[j]] = [a[j], a[i]]; } const m = bagBest(a.slice(0, 9)); sum += m; if (m) win++; }
  return (BAG_EV = { key, ev: sum / N, win: win / N });
}
const bagEV = () => bagStat().ev, bagWinP = () => bagStat().win;
const bagTicket = () => scratchTiers().find((t) => t.kind === 'bag');
const bagUpCost = () => round100(bagTicket().base * BAG.cost * Math.pow(BAG.grow, G.scratch.bagUps || 0));
const bagUpOk = (id) => { const b = bagNow(), pos = b.filter((v) => v > 0), lo = Math.min(...pos), hi = Math.max(...pos), T = BAG.tiers; return id === 'cut' ? b.includes(0) && b.length > BAG.min : id === 'up' ? T.indexOf(lo) < T.length - 1 && lo < hi : id === 'twin' ? T.some((v) => v <= 3 && b.filter((x) => x === v).length === 2) : id === 'top' ? T.indexOf(hi) < T.length - 1 : id === 'trim' ? b.length > BAG.min && pos.length > 9 : false; };
function bagOffer() { const S = G.scratch; bagNow(); if (!S.bagOffer) S.bagOffer = shuffle(Object.keys(BAG_UPS).filter(bagUpOk)).slice(0, 3); return S.bagOffer; }
const bagUpLock = () => (bagNow() && (G.scratch.bagUps || 0) >= BAG.max ? '이 가게에서는 더 못 한다' : G.money < bagUpCost() ? '돈 부족' : !bagOffer().length ? '손볼 데가 없다' : '');
function bagApply(b, id) {
  const T = BAG.tiers, pos = b.filter((v) => v > 0), lo = Math.min(...pos), hi = Math.max(...pos);
  if (id === 'cut') b.splice(b.indexOf(0), 1); else if (id === 'up') b[b.indexOf(lo)] = T[T.indexOf(lo) + 1]; else if (id === 'twin') b.push(Math.min(...T.filter((v) => v <= 3 && b.filter((x) => x === v).length === 2))); else if (id === 'top') b[b.indexOf(hi)] = T[T.indexOf(hi) + 1]; else if (id === 'trim') b.splice(b.indexOf(lo), 1);
  b.sort((x, y) => (x === 0) - (y === 0) || x - y); return b;
}
// 손질하면 주머니가 어떻게 되나(미리보기): { n, win, ev }
function bagPeek(id) { const S = G.scratch, keep = S.bag; S.bag = bagApply(keep.slice(), id); const st = bagStat(), out = { n: S.bag.length, win: st.win, ev: st.ev }; S.bag = keep; return out; }
const bagTop = () => { const b = bagNow(); return Math.max(0, ...BAG.tiers.filter((v) => b.filter((x) => x === v).length >= 3)); };   // 지금 주머니로 설 수 있는 가장 큰 당첨
function bagUp(id) {
  if (bagUpLock() || !bagOffer().includes(id) || !bagUpOk(id)) return false;
  const S = G.scratch, b = bagNow(), T = BAG.tiers, pos = b.filter((v) => v > 0), lo = Math.min(...pos), hi = Math.max(...pos);
  spend(bagUpCost()); bagApply(b, id); S.bagUps = (S.bagUps || 0) + 1; S.bagOffer = null; save(); return true;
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
    if (bookDry(b) && bookCount(b) > 0) { G.scratch.books[t.id] = newBook(t); if (G.scratch.stamps >= t.need) news.push(`${t.name}: 당첨이 다 나가서 새 묶음이 들어왔다`); continue; }
    if (G.scratch.stamps >= t.need) {
      if (top > 0 && b.left[0] === 0) news.push(`${t.name}: 1등을 다른 손님이 가져갔다`);
      else if (b.left[0] > 0 && bookCount(b) <= t.book.n * 0.35) news.push(`${t.name}: ${bookCount(b)}장 남았는데 1등이 아직 있다`);
    }
  }
  return news;
}

// ── 로또 ──
const lottoMaxLines = () => LOTTO_LINES_BY_LV[regLevel('l') - 1] + (has('syndicate') ? (awake('syndicate') ? 5 : 3) : 0) + (catLv('lotto') >= 3 ? 1 : 0) + ownStat('lottoLine');
const lottoOpen = () => G.day <= 5;
const lottoDrawCount = () => 6 + (has('bonusball') ? 1 : 0);
function lottoBuy(nums, cost) {
  if (!lottoOpen() || cost < 100 || G.money < cost || cost > vLimit('l') || G.lotto.lines.length >= lottoMaxLines() || nums.length !== 6) return false;
  spend(cost); delete G.buffs.limitbreak;   // 로또는 걸어 두는 것: 체력이 들지 않는다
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
  if (total > 0 && calIs('rollover')) { total *= 3; best.notes.push('연말 이월 ×3'); }
  if (total > 0 && calIs('seollal')) { total *= 2; best.notes.push('설날 특별 추첨 ×2'); }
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
  if (venueLock('pension') || !pensionOpen() || cost < 100 || G.money < cost || cost > vLimit('n') || G.pension.tickets.length >= pensionMax()) return false;
  spend(cost); delete G.buffs.limitbreak;
  G.pension.tickets.push({ d: digits.slice(), cost }); afterBuy('n'); save(); return true;
}
const pensionMatchP = () => Math.min(0.4, 0.1 * damp(luck('n', 0), DAMP.prob) + (has('wornmachine') ? 0.1 : 0));   // 자리마다 맞을 확률(행운은 감쇠, 닳은 추첨기 +10%p, 40%까지)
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
  if (best.daily > 0) { best.daily = Math.min(best.daily, Math.floor(winCap() / 7 / 100) * 100); (G.pension.list = G.pension.list || []).push({ a: best.daily, d: PENSION_DAYS }); G.pension.daily += best.daily; G.stats.wins++; }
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
  const plain = (isNum ? PB_PAY.num : PB_PAY.side) + (G.event === 'pbfever' ? 0.2 : 0), n0 = Array.from({ length: 10 }, (_, i) => i).filter((i) => pbMatch(bet, i)).length / 10;   // 유물 없는 배당 · 맨 확률
  return { p: boost(a / t, 'p', amount || 0, 0, n0), mult: Math.round(mult * 100) / 100, plain, pre: mult / plain };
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
    const base = Math.floor(amount * info.plain); let pre = info.pre;   // 연승 팔찌 · 주판알은 감쇠되는 배수 쪽으로
    if (has('sumodd') && sum % 2) { pre *= 1.3; res.notes.push('주판알: 합이 홀 +30%'); }
    const p = winPay(base, 'p', amount, pre); res.payout = p.amount; res.notes.push(...p.notes); res.jackpot = p.jackpot; G.pbStreak++;
  } else {
    if (has('fourtaboo') && res.pb === 4) { G.money += amount; res.back = amount; res.notes.push('죽을 사: 건 돈 환급'); }
    else { const r = lossRefund(amount, 'p'); res.back = r.back; res.notes.push(...r.notes); }
    G.pbStreak = 0;
  }
  if (has('sevencharm') && res.pb === 7) res.payout += bonus(amount, '칠성 부적', res.notes);
  if (has('allsame') && (odds === 5 || odds === 0)) res.payout += bonus(amount * 8, '홀짝 통일', res.notes);
  afterPlay(win, 'p', amount); dblSet(res.payout, 'p'); save();
  return res;
}

// ── 경마 ──
const raceOpen = () => G.day >= 4 || calIs('derby');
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
  return G.race.horses.map((h, i) => h.str * condFactor(h.cond) * (i === mine ? (has('jockey') ? (awake('jockey') ? 1.8 : 1.5) : 1) * (G.buffs.syringe ? 3 : 1) : 1));
}
// 맨 확률 = 말의 힘 · 컨디션 · 도핑 주사까지(매수한 기수와 행운은 감쇠되는 쪽)
function raceWinP(i, amount) { const w = raceWeights(i), w0 = G.race.horses.map((h, k) => h.str * condFactor(h.cond) * (k === i && G.buffs.syringe ? 3 : 1)), sum = (a) => a.reduce((x, y) => x + y, 0); return boost(w[i] / sum(w), 'h', amount || 0, 0, w0[i] / sum(w0)); }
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
  if (res.place === 2 && has('stopwatch')) res.notes.push('고장 난 스톱워치: 2착 — 배당의 절반');
  if (res.win) {
    const base = amount * h.odds * (res.place === 2 ? 0.5 : 1); let pre = 1;
    if (has('longshot') && h.odds >= 8) { pre *= 1.5; res.notes.push('대박 마권 +50%'); }
    const p = winPay(Math.floor(base), 'h', amount, pre); res.payout = p.amount; res.notes.push(...p.notes); res.jackpot = p.jackpot;
  } else if (res.place === 2 && has('photo')) { G.money += amount; res.back = amount; res.notes.push('사진 판독: 2착, 건 돈 환급'); }
  else if (has('lane1') && order[0] === 0) { G.money += amount; res.back = amount; res.notes.push('1번 레인: 건 돈 환급'); }
  else { const r = lossRefund(amount, 'h'); res.back = r.back; res.notes.push(...r.notes); }
  afterPlay(res.win, 'h', amount); dblSet(res.payout, 'h');
  G.race = makeRace(); save();
  return res;
}

// ── 알바 ──
// ── 노동 ── 일자리는 노동 숙련으로 열린다(JOBS). 일당 = 편의점 일당(workWage) × 일자리 배수
const jobsOpen = () => JOBS.filter((j) => catLv('work') >= j.lv);
const jobCost = (j) => Math.max(1, j.cost - (has('wallet') ? 1 : 0) - ownStat('workCost') - (skill('w_fit') ? 1 : 0));
const jobWage = (j) => Math.round(workWage() * j.wage / 100) * 100;
const workCost = () => jobCost(JOBS[0]);
const workMax = () => (has('parttimer') ? 2 : 1) + (catLv('work') >= 5 ? 1 : 0) + (skill('w_two') ? 1 : 0) + ownStat('workMax') + (con('night') ? 1 : 0);
const wageBase = (w) => { const b = WORK_WAGE + 1000 * skill('w_pay'); return w <= 5 ? b + WORK_WAGE_STEP * (w - 1) : (b + WORK_WAGE_STEP * 4) * Math.pow(weekK(w) / weekK(5), 0.85); };   // 6주부터는 판 크기를 따라 오른다
const workWage = () => Math.round(wageBase(G.week) * (con('owl') ? 0.5 : 1) * (bossIs('bonus') || calIs('chuseok') ? 2 : 1) * (has('wallet') ? (awake('wallet') ? 3 : 2) : 1) * (G.event === 'overtime' ? 2 : 1) * (1 + gritStat() / 100) / 100) * 100;
const canWorkJob = (j) => G.works < workMax() && G.stamina >= jobCost(j);
const canWork = () => jobsOpen().some(canWorkJob);
// 지금 체력으로 할 수 있는 일 가운데 일당이 가장 큰 것
const bestJob = () => jobsOpen().filter(canWorkJob).sort((a, b) => b.wage - a.wage)[0] || null;
// 일을 마친 뒤의 공통 처리(체력 · 횟수 · 숙련 · 도전)
function jobDone(j) { G.stamina -= jobCost(j); G.works++; cnt('works'); catGain('work'); missionHit('work'); G.workExtra = null; if (skill('coupon')) raffleGain(1); }
// 일한다. id를 안 주면 bestJob. 돌려주는 값 = 받은 일당(0 = 못 함). 점심값 복권 · 풍차 적금은 G.workExtra에 적어 화면이 알린다
function work(id) {
  const j = id ? JOBS.find((x) => x.id === id) : bestJob(); if (!j || catLv('work') < j.lv || !canWorkJob(j)) return 0;
  const w = jobWage(j); jobDone(j); G.money += w; if (j === JOBS[0]) cvsWorked();
  if (skill('m_saving')) { G.saving = (G.saving || 0) + Math.floor(w * 0.3); }
  if (skill('m_lunch')) {   // 가장 싼 긁는 복권 한 장을 덤으로(결과만)
    const t = scratchTiers()[0], rows = scratchOdds(0).rows; let r = rnd(), hit = null; for (const row of rows) { r -= row.pn; if (r < 0) { hit = row; break; } }
    const pay = hit ? Math.floor(hit.mult * t.base) : 0; if (pay) { G.money += pay; G.stats.won += pay; G.taxBase += pay; cnt('wins'); }
    G.workExtra = { lunch: pay, name: t.name };
  }
  save(); return w;
}
function cvsWorked() { const was = cvsOpen(); G.cvsWorks = (G.cvsWorks || 0) + 1; if (!was && cvsOpen()) G.cvsJust = true; }   // cvsJust = 방금 매대가 열렸다(화면이 알리고 지운다)
// ── 자격증 ── 돈을 내고 따면 이번 판 내내 성실이 오른다
const licPrice = (id) => { const l = LICENSES.find((x) => x.id === id); return nice(lifeUnit(l.wk) * l.cost); };
const licLock = (id) => { const l = LICENSES.find((x) => x.id === id); return (G.lic || []).includes(id) ? '땄다' : G.week < l.wk ? `${l.wk}주차부터` : G.money < licPrice(id) ? '돈 부족' : ''; };
function buyLicense(id) { if (licLock(id)) return false; spend(licPrice(id)); (G.lic = G.lic || []).push(id); catGain('work', 1); cnt('lic'); save(); return true; }
// ── 편의점의 물건 ── 치트 가운데 지금 쓸 데가 있는 것만 놓는다
const cvsOpen = () => !!skill('cvspal') || (G.cvsWorks || 0) >= CVS.need;   // 편의점 알바를 need번 하면 사장님이 물건을 내준다
const cvsPrice = (id) => round100(cheatPrice(id) * CVS.markup);
const cvsLeft = () => Math.max(0, CVS.buy - ((G.cvs && G.cvs.bought) || 0));   // 오늘 매대에서 더 살 수 있는 개수
const cheatUseful = (id) => (id === 'syringe' ? !venueLock('race') : id === 'remote' || id === 'limitbreak' ? !venueLock('pb') : id === 'digitnote' ? !venueLock('pension') : true);
function cvsRestock() { const ids = CVS.items.slice(); G.cvs = { shelf: ids.slice(), offer: shuffle(ids).slice(0, CVS.offer), bought: 0 }; for (const id of ids) META.seenCheats[id] = META.seenCheats[id] || 1; }
// 편의점 알바를 하고 일당 대신 물건(offer[k])을 받는다. 돌려주는 값 = 받은 치트 id(null = 못 함)
function workForItem(k) {
  const j = JOBS[0], id = G.cvs && G.cvs.offer[k]; if (!id || !cvsOpen() || !canWorkJob(j) || G.cheats.length >= cheatSlots()) return null;
  jobDone(j); cvsWorked(); G.cheats.push(id); G.cvs.offer[k] = null; META.seenCheats[id] = 2; saveMeta(); save(); return id;
}
// 편의점 매대에서 산다
function cvsBuy(k) {
  const id = G.cvs && G.cvs.shelf[k]; if (!id || !cvsOpen() || !cvsLeft() || con('frugal') || G.cheats.length >= cheatSlots()) return false;
  const p = cvsPrice(id); if (G.money < p) return false;
  G.money -= p; G.cvs.shelf[k] = null; G.cvs.bought = (G.cvs.bought || 0) + 1; G.cheats.push(id); META.seenCheats[id] = 2; if (skill('coupon')) raffleGain(1); saveMeta(); save(); return true;
}

// ── 슬롯머신 ── 한 판에 SLOT.spins번. 번마다 따로 추첨한다
// ── 장날 ── 수요일마다(ALLEY.from주차부터) 시장 골목이 선다. 벚꽃 야시장 주에는 매일
const marketDay = () => G.week >= ALLEY.from && (G.day === ALLEY.day || calIs('blossom'));
const wanderPrice = () => round100(weekUnit() * ALLEY.price);
function wanderNew() { G.wander = marketDay() ? { items: shuffle(CHEATS_SP).slice(0, ALLEY.show).map((c) => c.id), bought: false } : null; if (G.wander) for (const id of G.wander.items) META.seenCheats[id] = META.seenCheats[id] || 1; }
const wanderLock = () => (!marketDay() || !G.wander ? '장날이 아니다' : G.wander.bought ? '하나만 판다' : G.cheats.length >= cheatSlots() ? '치트 칸 가득' : G.money < wanderPrice() ? '돈 부족' : '');
function wanderBuy(k) { const id = G.wander && G.wander.items[k]; if (!id || wanderLock()) return null; spend(wanderPrice()); G.wander.bought = true; G.cheats.push(id); META.seenCheats[id] = 2; saveMeta(); save(); return id; }
// 일일 알바: 남은 체력을 다 써서 목돈을 받는다(장날에 한 번)
const dayJobPay = () => round100(workWage() * (skill('w_day') ? ALLEY.dayJob : ALLEY.dayJobBase));
const dayJobLock = () => (!marketDay() ? '장날이 아니다' : G.dayJobDone ? '오늘은 했다' : G.stamina < ALLEY.dayJobMin ? `체력 ${ALLEY.dayJobMin} 이상 남아야 한다` : '');
function dayJob() { if (dayJobLock()) return 0; const pay = dayJobPay(); G.stamina = 0; G.dayJobDone = true; G.money += pay; cnt('works'); catGain('work', 2); missionHit('work'); if (skill('coupon')) raffleGain(1); save(); return pay; }
// ── 시장 골목: 먹거리 · 경품 추첨 ──
const food = () => { if (!G.food || !G.food.payQ) G.food = { n: (G.food && G.food.n) || 0, luckN: 0, payQ: [] }; return G.food; };
const foodDef = (id) => FOODS.find((f) => f.id === id);
const foodPrice = (id) => round100(foodDef(id).price * K() * (marketDay() ? 1 : ALLEY.delivery));   // 평소에는 배달 값, 장날 좌판에서는 정가
const mealsMax = () => ALLEY.meals;
const foodLock = (id) => venueLock('food') || (!marketDay() && !skill('delivery') ? '장날에만 판다' : '') || (food().n >= mealsMax() ? '배가 부르다' : G.money < foodPrice(id) ? '돈 부족' : '');
// 사 먹는다. k = 고른 것(달고나 모양 · 떡볶이 맵기). 돌려주는 값: { ok, fish, triple, bonus, digits, lost, gain: [글…] }
function eat(id, k) {
  const f = foodDef(id); if (!f || foodLock(id) || (f.opts && !f.opts[k])) return null;
  const F = food(), price = foodPrice(id), res = { id, price, ok: true, gain: [] };
  spend(price); F.n++; cnt('meals');
  const add = (o, mul) => {   // mul = 2면 효과 두 배(확률 판 수 · 도장은 두 배, 당첨금 배수는 한 번 더)
    if (o.luckN) { F.luckN += o.luckN * mul; res.gain.push(`다음 ${o.luckN * mul}판 확률 +${Math.round(FOOD_LUCK * 100)}%`); }
    if (o.pay) { for (let k = 0; k < mul; k++) F.payQ.push(o.pay); res.gain.push(`다음 당첨 ×${o.pay}` + (mul > 1 ? ` (${mul}번)` : '')); }
    if (o.stamp) { G.scratch.stamps += o.stamp * mul; res.gain.push(`도장 +${o.stamp * mul}`); }
  };
  if (f.fill) {
    res.fish = [0, 1, 2].map(() => wpick(f.fill.map((x) => x.w)));
    res.triple = res.fish.every((x) => x === res.fish[0]);
    for (const i of res.fish) add(f.fill[i], res.triple ? 2 : 1);
  } else if (f.opts) {
    const o = f.opts[k]; res.opt = k; res.ok = rnd() < o.p;
    if (res.ok) add(o, 1);
    else if (f.failStamina) { res.lost = Math.min(G.stamina, f.failStamina); G.stamina -= res.lost; }
  } else if (f.bonus) {
    res.bonus = rnd() < f.bonus; G.stamina += res.bonus ? 2 : 1;
    const d = ri(10); res.digits = res.bonus ? [d, d, d] : [d, d, (d + 1 + ri(9)) % 10];
    res.gain.push(`체력 +${res.bonus ? 2 : 1}`);
  }
  res.ticket = raffleGain(1);
  save(); return res;
}
// 경품 응모권 — 시장 골목이 열려 있을 때만 쌓인다
function raffleGain(n) { if (venueLock('raffle')) return 0; G.raffle = (G.raffle || 0) + n; return n; }
const raffleSpins = () => Math.floor((G.raffle || 0) / ALLEY.raffle);   // 지금 돌릴 수 있는 횟수
const raffleOdds = () => { const w = RAFFLE.map((b) => (b.id === 'white' ? b.w / luck() : b.w)), t = w.reduce((a, b) => a + b, 0); return RAFFLE.map((b, i) => ({ ball: b, p: w[i] / t })); };
const raffleCash = (b) => round100(b.cash * 1000 * K());
function raffleDraw() {
  if (venueLock('raffle') || !marketDay() || !raffleSpins()) return null;   // 추첨은 장날에만
  G.raffle -= ALLEY.raffle; cnt('raffle');
  const b = RAFFLE[wpick(raffleOdds().map((o) => o.p))], res = { ball: b.id, name: b.name, prize: b.prize, text: b.text || '', cash: 0 };
  let cash = 0;
  if (b.cheat) {
    if (G.cheats.length < cheatSlots()) { const c = pick(CHEATS_N.filter((x) => cheatUseful(x.id))); G.cheats.push(c.id); META.seenCheats[c.id] = 2; saveMeta(); res.cheat = c.id; res.text = `치트 「${c.name}」`; }
    else cash = raffleCash(b);
  } else if (b.cash) cash = raffleCash(b);
  if (cash) { G.money += cash; G.stats.won += cash; G.taxBase += cash; res.cash = cash; }
  if (b.stamina) G.stamina += b.stamina;
  if (b.scrip) res.scrip = gainScrip(b.scrip);
  if (b.id === 'gold') cnt('raffleGold');
  save(); return res;
}

// ── 번화가: 슬롯머신 ──
const slotOdds = () => SLOT.table.map(([mult, p], i) => ({ mult, p: boost(p, 'z', 0), sym: SLOT.sym[i], name: SLOT.names[i] }));
const slotEV = () => slotOdds().reduce((a, o) => a + o.mult * o.p, 0);
function slotPlay(amount) {
  const per = Math.floor(Math.min(amount, vLimit('z'), G.money) / SLOT.spins / 100) * 100;
  if (venueLock('slot') || G.stamina < 1 || per < 100) return null;
  amount = per * SLOT.spins;
  spend(amount); G.stamina--; delete G.buffs.limitbreak;
  const odds = slotOdds(), res = { game: 'z', amount, per, spins: [], payout: 0, back: 0, notes: [], win: false };
  for (let i = 0; i < SLOT.spins; i++) {
    let r = rnd(), hit = null; for (const o of odds) { r -= o.p; if (r < 0) { hit = o; break; } }
    let reels, pay = 0;
    if (hit) { reels = [hit.sym, hit.sym, hit.sym]; const w = winPay(hit.mult * per, 'z', per); pay = w.amount; for (const n of w.notes) if (!res.notes.includes(n)) res.notes.push(n); }
    else if (rnd() < SLOT.near) { const a = pick(SLOT.sym), b = pick(SLOT.sym.filter((x) => x !== a)); reels = [a, a, b]; }   // 아깝다: 둘만 맞음
    else { reels = shuffle(SLOT.sym).slice(0, 3); }
    res.spins.push({ reels, mult: hit ? hit.mult : 0, pay }); res.payout += pay;
  }
  res.win = res.payout > 0;
  if (!res.win) { const r = lossRefund(amount, 'z'); res.back = r.back; res.notes.push(...r.notes); }
  afterPlay(res.win, 'z', amount); dblSet(res.payout, 'z'); save();
  return res;
}

// ── 블랙잭 ── 덱은 끝이 없다(매번 새로 뽑는다). 판은 G.bj에 적어 두어 도중에 꺼도 이어진다
const bjCard = () => ({ r: 1 + ri(13), s: ri(4) });
const bjVal = (cards) => { let t = 0, a = 0; for (const c of cards) { t += c.r === 1 ? 11 : Math.min(10, c.r); if (c.r === 1) a++; } while (t > 21 && a) { t -= 10; a--; } return t; };
const bjSaveP = () => Math.min(BJ.max, Math.max(0, (luck('b', 0) - 1) * BJ.luck));
function bjDraw(hand) { let c = bjCard(); if (bjVal(hand.concat(c)) > 21 && rnd() < bjSaveP()) c = bjCard(); return c; }   // 행운: 터질 카드는 한 번 다시 뽑는다
function bjStart(amount) {
  if (venueLock('bj') || G.bj || G.stamina < 1 || amount < 100 || G.money < amount || amount > vLimit('b')) return null;
  spend(amount); G.stamina--; delete G.buffs.limitbreak;
  G.bj = { amount, p: [bjCard(), bjCard()], d: [bjCard(), bjCard()], doubled: false };
  if (bjVal(G.bj.p) === 21) return bjEnd();
  save(); return { state: G.bj };
}
function bjHit() { const b = G.bj; if (!b) return null; b.p.push(bjDraw(b.p)); if (bjVal(b.p) >= 21) return bjEnd(); save(); return { state: b }; }
function bjDouble() { const b = G.bj; if (!b || b.p.length !== 2 || G.money < b.amount) return null; spend(b.amount); b.amount *= 2; b.doubled = true; b.p.push(bjDraw(b.p)); return bjEnd(); }
function bjEnd() {
  const b = G.bj; if (!b) return null;
  const pv = bjVal(b.p), natural = pv === 21 && b.p.length === 2 && !b.doubled;
  if (pv <= 21 && !natural) while (bjVal(b.d) < 17) b.d.push(bjCard());
  const dv = bjVal(b.d), dNat = dv === 21 && b.d.length === 2;
  const out = pv > 21 ? 'bust' : natural && !dNat ? 'blackjack' : dv > 21 || pv > dv ? 'win' : pv === dv ? 'push' : 'lose';
  const res = { game: 'b', amount: b.amount, pv, dv, out, payout: 0, back: 0, notes: [], win: out === 'win' || out === 'blackjack' };
  if (res.win) { const w = winPay(Math.floor(b.amount * (out === 'blackjack' ? BJ.pay : BJ.win)), 'b', b.amount); res.payout = w.amount; res.notes.push(...w.notes); }
  else if (out === 'push') { G.money += b.amount; G.stats.spent -= b.amount; G.taxBase += b.amount; res.back = b.amount; }
  else { const r = lossRefund(b.amount, 'b'); res.back = r.back; res.notes.push(...r.notes); }
  G.bj = null;
  if (out === 'push') { G.stats.plays++; G.playsToday++; G.reg.b++; bingoCall(); } else afterPlay(res.win, 'b', b.amount);
  dblSet(res.payout, 'b'); save();
  return { state: b, res };
}

// ── 스포츠 토토 ── 월요일에 대진이 나오고 TOTO.day요일 밤에 결과가 난다
const totoOpen = () => G.day <= TOTO.day;
const totoMax = () => Math.min(TOTO.maxSlips + (regLevel('t') >= 3 ? 1 : 0), 3);
function totoNew() {
  const teams = shuffle(TOTO.teams), form = (s) => Array.from({ length: 5 }, () => { const r = rnd(); return r < s ? 'W' : r < s + 0.25 ? 'D' : 'L'; }).join('');
  const games = [];
  for (let i = 0; i < TOTO.games; i++) {
    const sa = 0.2 + rnd() * 0.5, sb = 0.2 + rnd() * 0.5, pd = 0.2 + rnd() * 0.1, pa = (1 - pd) * (sa + 0.06) / (sa + sb + 0.06), p = [pa, pd, 1 - pd - pa];   // 홈이 조금 유리
    games.push({ a: teams[i * 2], b: teams[i * 2 + 1], p, odds: p.map((x) => Math.max(1.1, Math.round(TOTO.margin / x * 100) / 100)), fa: form(sa), fb: form(sb) });
  }
  G.toto = { week: G.week, games, slips: [] };
}
const totoSlipOdds = (picks) => Math.round(picks.reduce((a, k, i) => (k == null ? a : a * G.toto.games[i].odds[k]), 1) * 100) / 100;
function totoBuy(picks, amount) {
  const T = G.toto; if (!T || venueLock('toto') || !totoOpen() || T.slips.length >= totoMax() || G.stamina < 1 || amount < 100 || G.money < amount || amount > vLimit('t')) return null;
  picks = T.games.map((_, i) => (picks[i] == null ? null : picks[i])); if (picks.every((k) => k == null)) return null;
  spend(amount); G.stamina--; delete G.buffs.limitbreak;
  const slip = { picks, amount, odds: totoSlipOdds(picks) }; T.slips.push(slip);
  afterBuy('t'); save(); return slip;
}
function totoDraw() {
  const T = G.toto; if (!T || !T.slips.length) return null;
  const lk = Math.sqrt(luck('t', 0)), goals = () => (rnd() < 0.3 ? 0 : rnd() < 0.5 ? 1 : rnd() < 0.7 ? 2 : 3);
  // 내가 찍은 결과는 행운만큼 조금 더 잘 나온다
  const games = T.games.map((g, i) => { const w = g.p.map((x, k) => x * (T.slips.some((s) => s.picks[i] === k) ? lk : 1)), r = wpick(w); let x = goals(), y = goals(); if (r === 0 && x <= y) x = y + 1; if (r === 2 && y <= x) y = x + 1; if (r === 1) y = x; return { a: g.a, b: g.b, r, score: [x, y] }; });
  const step = { kind: 'toto', games, slips: [], total: 0 };
  for (const s of T.slips) {
    const hit = s.picks.every((k, i) => k == null || games[i].r === k), row = { picks: s.picks, amount: s.amount, odds: s.odds, hit, payout: 0, notes: [] };
    if (hit) { const w = winPay(Math.floor(s.amount * s.odds), 't', s.amount); row.payout = w.amount; row.notes = w.notes; step.total += w.amount; }
    step.slips.push(row);
  }
  T.slips = []; T.done = true;
  return step;
}

// ── 은행 ── 마이너스 통장 · 신용 · 예금
const bank = () => (G.bank = G.bank || { debt: 0, deposit: 0, credit: 1 });
const bankLimit = () => round100(baseTarget(G.week) * BANK.limit[bank().credit - 1]);
const bankRoom = () => Math.max(0, bankLimit() - bank().debt);                     // 더 빌릴 수 있는 돈
const bankSaveCap = () => round100(baseTarget(G.week) * BANK.saveCap);
const bankSaveRate = () => BANK.save * (1 + eyeStat() / 100);
function bankBorrow(amount) { amount = Math.floor(Math.min(amount, bankRoom()) / 100) * 100; if (venueLock('bank') || amount <= 0) return 0; bank().debt += amount; G.money += amount; if (!G.bankXp) { G.bankXp = true; catGain('invest'); } save(); return amount; }
function bankRepay(amount) { amount = Math.floor(Math.min(amount, bank().debt, G.money)); if (amount <= 0) return 0; bank().debt -= amount; G.money -= amount; save(); return amount; }
function bankDeposit(amount) { amount = Math.floor(Math.min(amount, G.money, bankSaveCap() - bank().deposit) / 100) * 100; if (venueLock('bank') || amount <= 0) return 0; bank().deposit += amount; G.money -= amount; if (!G.bankXp) { G.bankXp = true; catGain('invest'); } save(); return amount; }
function bankWithdraw(amount) { amount = Math.floor(Math.min(amount, bank().deposit)); if (amount <= 0) return 0; bank().deposit -= amount; G.money += amount; save(); return amount; }
// 주를 넘길 때: 이자가 붙고 신용이 바뀐다. bad = 그 주에 사채를 썼거나 유예를 받았다
function bankWeek(bad, paidAll) {
  const B = bank(), st = { kind: 'bank', interest: 0, save: 0, credit: B.credit, up: 0 };
  if (paidAll) B.debt = 0;                                   // 장 결산 주에 목표와 함께 갚았다
  if (B.debt > 0) { st.interest = Math.ceil(B.debt * BANK.rate / 100) * 100; B.debt += st.interest; }
  if (B.deposit > 0) { st.save = Math.floor(B.deposit * bankSaveRate() / 100) * 100; B.deposit += st.save; }
  const c0 = B.credit; B.credit = Math.max(1, Math.min(BANK.limit.length, B.credit + (bad ? -1 : 1))); st.up = B.credit - c0; st.credit = B.credit;
  G.bankXp = false;
  return st;
}

// ── 부동산 · 사업 ──
const estateOwn = (id) => (G.estate || []).includes(id);
const estateUnit = () => BASE_LIMIT * K();
const estatePrice = (id) => round100(estateUnit() * ESTATE.find((e) => e.id === id).price * (catLv('invest') >= 3 ? 0.9 : 1) * (skill('i_deal') ? 0.85 : 1) * (1 - ownStat('estateCut') / 100));
function buyEstate(id) {
  const e = ESTATE.find((x) => x.id === id), p = e ? estatePrice(id) : 0; if (!e || venueLock('estate') || estateOwn(id) || G.money < p) return false;
  G.money -= p; (G.estate = G.estate || []).push(id); META.items[id] = 1; catGain('invest', 5); save(); return true;
}
const estateIncome = () => Math.round((con('owl') ? 0.5 : 1) * ESTATE.reduce((a, e) => a + (!estateOwn(e.id) ? 0 : (e.wage ? workWage() : 0) + (e.income ? round100(estateUnit() * e.income) : 0)), 0) * (1 + eyeStat() / 100) * (catLv('invest') >= 6 ? 1.25 : 1) / 100) * 100;
// 몰아 긁기(자동 긁기 기계): 같은 복권을 남은 체력 · 돈 · 장수만큼 사서 한꺼번에 긁는다
function scratchBatch(tierIdx) {
  if (!estateOwn('machine') || scratchTiers()[tierIdx].tw) return null;   // 별난 복권은 손으로 긁는다
  const out = { tickets: [], spent: 0, payout: 0, back: 0, wins: 0, notes: [], jackpot: false, unlocked: null };
  for (let i = 0; i < BATCH_MAX; i++) {
    const r = scratchBuy(tierIdx); if (!r) break;
    if (r.scanned) { out.notes.push('스캐너: 꽝 한 장은 사지 않았다'); continue; }
    out.tickets.push({ win: r.win, payout: r.payout, back: r.back, gold: r.gold, jackpot: r.jackpotHit, prize: r.prize });
    out.spent += r.price; out.payout += r.payout; out.back += r.back; if (r.win) out.wins++; if (r.jackpotHit) out.jackpot = true; if (r.unlocked) out.unlocked = r.unlocked;
    for (const n of r.notes) if (!out.notes.includes(n)) out.notes.push(n);
  }
  return out.tickets.length ? out : null;
}

// ── 사채 ──
const loanCap = () => baseLimit() * LOAN_CAP_MULT;
const loanLeft = () => (venueLock('loan') ? 0 : Math.max(0, loanCap() - G.loan.borrowed));
const loanRate = () => (has('nointerest') ? 0 : LOAN_INTEREST);
function borrow(amount) {
  amount = Math.floor(Math.min(amount, loanLeft()) / 100) * 100; if (amount <= 0) return 0;
  G.stats.loans = (G.stats.loans || 0) + 1;
  G.loan.borrowed += amount; G.loan.owed += Math.round(amount * (1 + loanRate()) / 100) * 100; G.money += amount; save(); return amount;
}

// ── 거래소 ──
function rollReturn(a) {
  if (a.pump) { const pump = a.pump * ((G && G.relics.includes('whale')) ? 3 : 1); const r = rnd(); if (r < pump) return 0.8 + rnd() * 1.2; if (r < pump + a.dump) return -(0.45 + rnd() * 0.3); }
  return Math.max(-0.6, a.drift + a.vol * gauss());
}
const marketCap = () => Math.max(vLimit('m') * MARKET_CAP_MULT, Math.floor(Math.max(0, G.money) * INVEST_SHARE / 100) * 100) * (catLv('invest') >= 5 ? 1.5 : 1);   // 포지션 하나의 한도: 기본 한도 쪽과 가진 돈의 몫 가운데 큰 쪽
const assetLock = (id) => (regLevel('m') >= ASSET_LV[id] ? 0 : ASSET_LV[id]);
// 포지션이 오늘 밤 받을 등락률(유물 포함). dir: 1 롱, -1 숏
function posReturn(dir, raw) {
  let r = raw * dir;
  if (has('pumpcrew') && dir > 0) r += 0.015;
  if (has('stoploss') && r < 0) r *= 0.7;   // 손절 로봇: 손실 −30%
  if (has('leverage')) r *= 2;
  if (has('shortseller') && dir < 0 && r > 0) r *= 1.5;
  if (r > 0) r *= 1 + eyeStat() / 100;   // 안목: 이익이 날 때만
  return Math.max(-0.3, Math.min(0.3, r));   // 상한가 · 하한가: 하루에 ±30%까지
}
// 증권가 찌라시: 날마다 종목 하나(MARKET_TIP.real 확률로 참). G.market.tip = { id, dir, real }
function marketTipNew() { const open = ASSETS.filter((x) => !assetLock(x.id)), a = pick(open.length ? open : ASSETS), real = rnd() < MARKET_TIP.real, up = G.market.a[a.id].next >= 0; G.market.tip = { id: a.id, dir: (up === real) ? 1 : -1, real }; }
const marketTip = () => (venueLock('market') ? null : G.market.tip || null);
function marketHints() {      // { id: 'up' | 'down' | 'top' } — 유물이 있을 때만
  const out = {};
  if (has('newspaper')) for (const a of ASSETS) out[a.id] = G.market.a[a.id].next >= 0 ? 'up' : 'down';
  if (has('tipsheet')) { let top = null; for (const a of ASSETS) if (!top || G.market.a[a.id].next > G.market.a[top].next) top = a.id; if (G.market.a[top].next > 0) out[top] = 'top'; }
  return out;
}
function marketOpen(id, dir, amount) {
  if (venueLock('market') || assetLock(id) || G.market.pos[id] || amount < 100 || G.money < amount || amount > marketCap()) return false;
  spend(amount); delete G.buffs.limitbreak;   // 거래소는 돈을 묶는 곳: 체력이 들지 않는다
  G.market.pos[id] = { dir, cost: amount, value: Math.floor(amount * (1 - (catLv('invest') >= 4 ? 0 : MARKET_FEE))) };
  G.playsToday++; G.reg.m++; catGain('invest'); save(); return true;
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
const lifeLock = (it) => (it && it.wk && G.week < it.wk ? `${it.wk}주차부터` : '');   // 살림 물건의 주차 잠금
function buyRoom(id) {
  const it = ROOM.find((r) => r.id === id); if (!it || venueLock('room') || it.tier > G.house || lifeLock(it) || G.room.includes(id) || G.money < it.price) return false;
  G.money -= it.price; G.room.push(id); META.items[id] = 1;
  if (it.stat.stamina) G.stamina += it.stat.stamina;
  save(); return true;
}

function buyHouse() {
  const nx = HOUSES[G.house + 1]; if (!nx || venueLock('room') || lifeLock(nx) || G.money < nx.price) return false;
  G.money -= nx.price; G.house++; META.items[nx.id] = 1; save(); return true;
}

function buyFashion(id) {
  const it = FASHION.find((f) => f.id === id); if (!it || venueLock('room') || lifeLock(it) || G.fashion.includes(id) || G.money < it.price) return false;
  G.money -= it.price; G.fashion.push(id); META.items[id] = 1; save(); return true;
}
const carIndex = () => CARS.findIndex((c) => c.id === G.car);
function buyCar(id) {
  const i = CARS.findIndex((c) => c.id === id), it = CARS[i]; if (!it || venueLock('room') || lifeLock(it) || i <= carIndex() || G.money < it.price) return false;
  const before = maxStamina();
  G.money -= it.price; G.car = id; META.items[id] = 1; G.stamina = Math.max(0, G.stamina + maxStamina() - before); save(); return true;
}

// ── 세금 ──
const taxDays = () => (G.week >= 4 ? [2, 5] : G.week >= 2 ? [2] : []);
const taxRate = () => (G.week <= 5 ? TAX_RATE[G.week - 1] : TAX_RATE_MAX) * (bossIs('audit') ? 2 : 1) * (has('glasswallet') ? 2 : 1) * (1 - Math.min(0.6, ownStat('taxCut') / 100)) * (has('ledger') ? 0.5 : 1) * (1 - Math.min(0.5, charm() * 0.015));
function payTax() {
  const base = Math.max(0, G.taxBase), rate = taxRate(), due = Math.floor(base * rate / 100) * 100, paid = Math.min(G.money, due);
  G.money -= paid; G.taxBase = 0; G.taxYear = (G.taxYear || 0) + paid;
  return { kind: 'tax', base, rate, due, paid };
}

// ── 문방구 뽑기판 ──
// ── 뽑기방: 쿠지판 ── 한 주에 판 여럿. G.kuji = { week, series(이번 주 피규어 시리즈), today(오늘 뜯은 칸), boards: { id: { cells, open } } }, open: 0 닫힘 · 1 내가 · 2 남이
const kuji = () => { if (!G.kuji) kujiNew(); return G.kuji; };   // 옛 저장에는 없다
const kujiDef = (bid) => KUJI.boards.find((b) => b.id === bid);
const kujiBase = (bid) => round100(kujiDef(bid).price * KUJI.unit * weekUnit());
const kujiPrice = (bid) => ((G.kujiFree || 0) > 0 ? 0 : round100(kujiBase(bid) * (1 + KUJI.over * Math.max(0, kuji().today - kujiDaily() + 1))));   // 무료권이 있으면 0, 하루 정가 칸을 넘기면 한 칸마다 비싸진다
const kujiDaily = () => KUJI.daily + (catLv('lotto') >= 4 ? 1 : 0) + ownStat('punch');
const figSeriesOpen = () => FIG_SERIES.filter((x) => !x.need || !venueLock(x.need));
function kujiNew() {
  const ser = figSeriesOpen(), boards = {};
  for (const b of KUJI.boards) { if (b.need && venueLock(b.need)) continue;
    const cells = []; for (const p of b.prizes) for (let i = 0; i < p.n; i++) cells.push(p.id);
    while (cells.length < b.cells) cells.push('');
    boards[b.id] = { cells: shuffle(cells), open: Array(b.cells).fill(0) }; }
  G.kuji = { week: G.week, series: ser[(G.week - 1) % ser.length].id, today: 0, boards };
}
// 남은 칸 수와 상품별 남은 수
function kujiLeft(bid) {
  const B = G.kuji.boards[bid], left = {}; let closed = 0; if (!B) return { closed: 0, left };
  B.cells.forEach((id, i) => { if (!B.open[i]) { closed++; if (id) left[id] = (left[id] || 0) + 1; } });
  return { closed, left };
}
const kujiLock = (bid) => venueLock('punch') || (!G.kuji.boards[bid] ? '이번 주에는 안 걸렸다' : kujiLeft(bid).closed === 0 ? '다 뜯긴 판' : G.money < kujiPrice(bid) ? '돈 부족' : '');
// 상품 하나를 준다. res.got = 받은 것의 글, res.payout = 받은 현금
function kujiAward(pr, price, res) {
  if (pr.mult) { const w = winPay(pr.mult * price, 'k', price); res.payout += w.amount; res.notes.push(...w.notes); res.got.push('+' + w.amount.toLocaleString('ko-KR') + '원'); }
  if (pr.stamina) { G.stamina += pr.stamina; res.got.push(`체력 +${pr.stamina}`); }
  if (pr.stamp) { G.scratch.stamps += pr.stamp; res.got.push(`도장 +${pr.stamp}`); }
  if (pr.scrip) { gainScrip(pr.scrip); res.got.push(`암표 +${pr.scrip}`); }
  if (pr.fig) { const pool = FIGURES.filter((f) => f.s === G.kuji.series && f.rar === pr.fig), f = pick(pool), g = gainFig(f.id); res.fig = f.id; res.got.push(`피규어 「${f.name}」` + (g.dup ? ` — 이미 있어서 카드 ${g.dup.length}장으로 바꿔 받았다` : '')); if (g.dup) res.cards = (res.cards || []).concat(g.dup); }
  if (pr.pack) { const o = packCards(pr.pack, pick(CARD_SERIES).id); res.cards = (res.cards || []).concat(o); res.got.push(`카드 ${o.length}장`); }
  if (pr.cheat) { if (G.cheats.length < cheatSlots()) { const c = pick(CHEATS_N.filter((x) => cheatUseful(x.id))); G.cheats.push(c.id); META.seenCheats[c.id] = 2; res.got.push(`치트 「${c.name}」`); } else { gainScrip(1); res.got.push('치트 칸이 가득 — 암표 +1'); } }
  if (pr.relic) { const id = G.relics.length < relicSlots() ? rollRelics(1, { c: 60, r: 35, l: 5 })[0] : null; if (id) { gainRelic(id); res.relic = id; res.got.push(`유물 「${relicDef(id).name}」`); } else { gainScrip(4); res.got.push('유물 칸이 가득 — 암표 +4'); } }
}
function kujiPull(bid, i) {
  const B = G.kuji.boards[bid], b = kujiDef(bid); if (kujiLock(bid) || B.open[i]) return null;
  const price = kujiPrice(bid), base = kujiBase(bid); if (price) { spend(price); G.kuji.today++; } else G.kujiFree--;   // 무료권으로 뜯은 칸은 오늘 칸 수에 안 든다
  B.open[i] = 1; cnt('kuji');
  const pr = b.prizes.find((x) => x.id === B.cells[i]) || null;
  const res = { game: 'k', board: bid, price, prize: pr, payout: 0, notes: [], got: [], win: !!pr };
  if (pr) kujiAward(pr, base, res);
  else if (skill('l_card')) { const c = packCards('one', null); res.cards = c; res.got.push(`카드 「${cardDef(c[0]).name}」`); }   // 꽝 칸에서도 카드 한 장
  if (kujiLeft(bid).closed === 0) { res.last = true; res.lastGot = []; const keep = res.got; res.got = res.lastGot; kujiAward(b.last, base, res); res.got = keep; cnt('lastone'); }
  afterPlay(res.win, 'k'); dblSet(res.payout, 'k'); saveMeta(); save();
  return res;
}
// 밤마다 다른 손님이 판마다 몇 칸 뜯어 간다(마지막 KUJI.keep칸은 남긴다)
function kujiNight() {
  if (!G.kuji || venueLock('punch')) return [];
  const out = [];
  for (const b of KUJI.boards) { const B = G.kuji.boards[b.id]; if (!B) continue;
    const top = b.prizes[0], had = kujiLeft(b.id).left[top.id] || 0;
    const closed = shuffle(B.cells.map((_, i) => i).filter((i) => !B.open[i])), n = Math.max(0, Math.min(KUJI.night, closed.length - KUJI.keep));
    for (const i of closed.slice(0, n)) B.open[i] = 2;
    const now = kujiLeft(b.id);
    if (had && !now.left[top.id]) out.push(`뽑기방 ${b.name}: ${top.name}을 다른 손님이 뽑아 갔다`);
    else if (now.left[top.id] && now.closed <= b.cells * 0.4) out.push(`뽑기방 ${b.name}: ${now.closed}칸 남았는데 ${top.name}이 아직 있다`);
    else if (now.closed && now.closed <= KUJI.keep) out.push(`뽑기방 ${b.name}: ${now.closed}칸 남았다. 다 뜯으면 라스트원 상`);
  }
  return out;
}
// ── 뽑기방: 피규어 ── 이번 판에 가진 것은 G.figs, 본 적 있는 것은 META.figs
const figDef = (id) => FIGURES.find((f) => f.id === id);
const figFull = (sid) => FIGURES.filter((f) => f.s === sid).every((f) => (G.figs || []).includes(f.id));
function gainFig(id) {
  const f = figDef(id); G.figs = G.figs || []; META.figs = META.figs || {}; META.figs[id] = (META.figs[id] || 0) + 1; cnt('figs');
  if (G.figs.includes(id)) return { dup: packCards('std', pick(CARD_SERIES).id) };   // 겹치면 카드 기본 팩 하나
  G.figs.push(id); return {};
}
// ── 뽑기방: 카드 ── G.cards = { own: { id: 장수 }, idx: { id: 시세 }, prev: 어제 시세, stock: { 팩: 남은 재고 }, boxWeek, rumor: { id, dir, real, known }, singles: [id | null], wants: [{ id, days }] }
const cardDef = (id) => CARDS.find((c) => c.id === id);
function cardsState() {
  if (!G.cards) { const idx = {}; for (const c of CARDS) idx[c.id] = 1; G.cards = { own: {}, idx, prev: Object.assign({}, idx), stock: {}, boxWeek: 0, rumor: null, singles: [], wants: [] }; cardsRestock(); }
  return G.cards;
}
const cardValue = (id) => Math.max(10, Math.round(CARD_VAL[cardDef(id).rar] * weekUnit() * cardsState().idx[id] / 10) * 10);   // 지금 시세
const cardSellPrice = (id) => Math.max(10, Math.floor(cardValue(id) * CARD_MKT.sell / 10) * 10);
const cardBuyPrice = (id) => Math.ceil(cardValue(id) * CARD_MKT.buy / 10) * 10;
const cardWantPrice = (id) => Math.floor(cardValue(id) * CARD_MKT.want / 10) * 10;
const cardOwn = (id) => cardsState().own[id] || 0;
const cardMove = (id) => { const C = cardsState(); return C.idx[id] / (C.prev[id] || 1) - 1; };   // 어제보다 얼마나 움직였나
const cardsWorth = () => Object.keys(cardsState().own).reduce((a, id) => a + cardSellPrice(id) * cardOwn(id), 0);
const packDefC = (pid) => CARD_PACKS.find((x) => x.id === pid);
const cardPackPrice = (pid) => round100(packDefC(pid).price * weekUnit());
const cardPackLeft = (pid) => (packDefC(pid).weekly ? (cardsState().boxWeek === G.week ? 0 : 1) : (cardsState().stock[pid] || 0));
// 하루치 진열: 팩 재고 · 소문 · 낱장 · 구함
function cardsRestock() {
  const C = G.cards; for (const pk of CARD_PACKS) if (!pk.weekly) C.stock[pk.id] = pk.stock;
  const rare = CARDS.filter((c) => c.rar !== 'C'), rc = rare[wpick(rare.map((c) => ({ R: 6, S: 3, U: 1 })[c.rar]))];
  C.rumor = { id: rc.id, dir: rnd() < 0.65 ? 1 : -1, real: rnd() < CARD_MKT.rumorTrue, known: null };
  C.singles = [rc.id].concat(shuffle(rare.filter((c) => c.id !== rc.id)).slice(0, CARD_MKT.single - 1).map((c) => c.id));
  C.wants = (C.wants || []).map((w) => ({ id: w.id, days: w.days - 1 })).filter((w) => w.days > 0);
  if (C.wants.length < 2 && rnd() < 0.6) { const c = CARDS[wpick(CARDS.map((x) => ({ C: 4, R: 4, S: 2, U: 0.5 })[x.rar]))]; if (!C.wants.some((w) => w.id === c.id)) C.wants.push({ id: c.id, days: CARD_MKT.wantDays }); }
}
// 밤: 시세가 움직인다(소문이 참이면 그대로, 헛소문이면 반대로 조금)
function cardsNight() {
  if (!G.cards || venueLock('punch')) return [];
  const C = G.cards, M = CARD_MKT, out = [], lerp = (a) => a[0] + rnd() * (a[1] - a[0]);
  C.prev = Object.assign({}, C.idx);
  for (const c of CARDS) C.idx[c.id] *= Math.exp(M.drift + M.pull * (1 - C.idx[c.id]) + M.vol[c.rar] * gauss());
  const r = C.rumor;
  if (r) { const up = r.dir > 0; C.idx[r.id] = C.prev[r.id] * (r.real ? lerp(up ? M.up : M.down) : (up ? 0.85 : 1.15));
    out.push(`뽑기방 시세: 「${cardDef(r.id).name}」 ` + (r.real ? (up ? '급등' : '급락') : '— 소문은 헛소문이었다')); }
  for (const c of CARDS) C.idx[c.id] = Math.max(M.min, Math.min(M.max, C.idx[c.id]));
  cardsRestock();
  return out;
}
// 일요일 밤: 한 주의 시즌이 끝난다. 남은 카드는 가게가 시세의 CARD_MKT.clear배에 정리하고, 시세와 재고가 처음으로 돌아간다. 돌려주는 값 = 받은 돈
function cardsSeasonEnd() {
  if (!G.cards) return 0;
  const C = G.cards; let total = 0;
  for (const id of Object.keys(C.own)) total += Math.floor(cardValue(id) * CARD_MKT.clear / 10) * 10 * C.own[id];
  C.own = {}; for (const c of CARDS) { C.idx[c.id] = 1; C.prev[c.id] = 1; } C.wants = []; cardsRestock();
  if (total > 0) cardGain(total);
  return total;
}
// 팩 하나를 뜯어 나온 카드 id들(가진 카드에 더한다)
function packCards(pid, sid) {
  const pk = packDefC(pid) || {}, C = cardsState(), out = [];
  const draw = (slot, s) => { const w = CARD_SLOT[slot], rars = Object.keys(w), rar = rars[wpick(rars.map((k) => w[k]))]; return pick(CARDS.filter((c) => c.s === s && c.rar === rar)).id; };
  if (pid === 'one') out.push(draw('mix', pick(CARD_SERIES).id));
  else for (let k = 0; k < pk.cards; k++) out.push(pk.mix ? draw('mix', pick(CARD_SERIES).id) : draw(k < pk.cards - pk.rare ? 'common' : 'rare', sid));
  for (const id of out) { C.own[id] = (C.own[id] || 0) + 1; META.cards = META.cards || {}; META.cards[id] = (META.cards[id] || 0) + 1; if (cardDef(id).rar === 'U') cnt('cardU'); }
  if (pid !== 'one') cnt('packs');
  return out;
}
const cardPackLock = (pid) => venueLock('punch') || (cardPackLeft(pid) <= 0 ? (packDefC(pid).weekly ? '이번 주는 팔렸다' : '오늘은 다 팔렸다') : G.money < cardPackPrice(pid) ? '돈 부족' : '');
// 팩을 산다. 돌려주는 값: { price, cards: [id…] } (박스는 기본 팩 packs개, 슈퍼 레어 이상이 없으면 마지막 장을 바꿔 준다)
function packBuy(pid, sid) {
  const pk = packDefC(pid), C = cardsState(); if (cardPackLock(pid)) return null;
  const price = cardPackPrice(pid); spend(price);
  if (pk.weekly) C.boxWeek = G.week; else C.stock[pid]--;
  let cards = [];
  if (pk.packs) { for (let k = 0; k < pk.packs; k++) cards = cards.concat(packCards('std', sid));
    if (!cards.some((id) => 'SU'.includes(cardDef(id).rar))) { const last = cards[cards.length - 1], s = pick(CARDS.filter((c) => c.s === sid && c.rar === 'S')).id; C.own[last]--; if (!C.own[last]) delete C.own[last]; C.own[s] = (C.own[s] || 0) + 1; META.cards[s] = (META.cards[s] || 0) + 1; cards[cards.length - 1] = s; } }
  else cards = packCards(pid, sid);
  if (skill('coupon')) raffleGain(1); saveMeta(); save();
  return { price, cards };
}
function cardTake(id, n) { const C = cardsState(); C.own[id] -= n; if (C.own[id] <= 0) delete C.own[id]; }
function cardGain(amount) { G.money += amount; G.taxBase += amount; G.stats.won += amount; }
// 가게에 판다(n장). 팔수록 그 카드 시세가 눌린다
function cardSell(id, n) {
  n = Math.min(n || 1, cardOwn(id)); if (n <= 0 || venueLock('punch')) return 0;
  let total = 0; for (let k = 0; k < n; k++) { total += cardSellPrice(id); G.cards.idx[id] = Math.max(CARD_MKT.min, G.cards.idx[id] * (1 - CARD_MKT.press)); }
  cardTake(id, n); cardGain(total); cnt('cardSold', n); save(); return total;
}
// 진열된 낱장을 산다
function cardBuySingle(k) {
  const C = cardsState(), id = C.singles[k]; if (!id || venueLock('punch')) return null;
  const p = cardBuyPrice(id); if (G.money < p) return null;
  spend(p); C.singles[k] = null; C.own[id] = (C.own[id] || 0) + 1; C.idx[id] = Math.min(CARD_MKT.max, C.idx[id] * (1 + CARD_MKT.press)); save(); return id;
}
// 「구함」에 넘긴다
function cardWantSell(k) {
  const C = cardsState(), w = C.wants[k]; if (!w || !cardOwn(w.id)) return 0;
  const p = cardWantPrice(w.id); cardTake(w.id, 1); C.wants.splice(k, 1); cardGain(p); cnt('cardSold'); save(); return p;
}
const commonCount = () => CARDS.filter((c) => c.rar === 'C').reduce((a, c) => a + cardOwn(c.id), 0);
// 일반 카드 KUJI.cardSwap장을 내고 쿠지 무료 한 칸을 받는다(많이 가진 것부터 낸다)
function cardsToKuji() {
  if (commonCount() < KUJI.cardSwap) return false;
  for (let k = 0; k < KUJI.cardSwap; k++) { const c = CARDS.filter((x) => x.rar === 'C' && cardOwn(x.id) > 0).sort((a, b) => cardOwn(b.id) - cardOwn(a.id))[0]; cardTake(c.id, 1); }
  G.kujiFree = (G.kujiFree || 0) + 1; save(); return true;
}
const cardSetReady = (sid) => CARDS.filter((c) => c.s === sid).every((c) => cardOwn(c.id) > 0);
const cardSetPrice = (sid) => Math.floor(CARDS.filter((c) => c.s === sid).reduce((a, c) => a + cardValue(c.id), 0) * CARD_MKT.setMult / 100) * 100;
// 한 시리즈 열 장을 한 묶음으로 넘긴다(값의 setMult배 + 암표)
function cardSetSell(sid) {
  if (!cardSetReady(sid)) return 0;
  const p = cardSetPrice(sid); for (const c of CARDS.filter((x) => x.s === sid)) cardTake(c.id, 1);
  cardGain(p); gainScrip(CARD_MKT.setScrip); cnt('cardSet');
  const fs = CARD_SERIES.find((x) => x.id === sid).fig, miss = FIGURES.filter((f) => f.s === fs && f.rar !== 's' && !(G.figs || []).includes(f.id)); G.setFig = miss.length ? pick(miss).id : null; if (G.setFig) gainFig(G.setFig);   // 풀셋 덤: 짝 시리즈의 피규어 하나
  saveMeta(); save(); return p;
}
// 커뮤니티 눈팅: 체력을 써서 오늘 소문이 참인지 안다
function cardResearch() {
  const C = cardsState(); if (!C.rumor || C.rumor.known != null || G.stamina < CARD_MKT.research) return null;
  G.stamina -= CARD_MKT.research; C.rumor.known = C.rumor.real; save(); return C.rumor.real;
}
// ── 따블 승부 ── 방금 딴 돈을 반반에 건다
function dblSet(payout, game) { G.dbl = payout > 0 && GAME_CAT[game] === 'gamble' && payout * 2 <= winCap() && !venueLock('double') ? { amount: payout, n: 0 } : null; }   // 따블은 도박의 것   // 두 배가 한 방 상한을 넘으면 걸 수 없다
const dblP = () => Math.min(DOUBLE.cap, DOUBLE.p + (skill('g_dbl') ? 0.05 : 0) + ownStat('dbl') / 100);   // 이길 확률(상한 DOUBLE.cap)
const dblMax = () => DOUBLE.max + (catLv('gamble') >= 3 ? 1 : 0) + ownStat('dblMax');
function dblPlay() {
  const d = G.dbl; if (!d || d.n >= dblMax() || G.money < d.amount) return null;
  const win = rnd() < dblP(), stake = d.amount; d.n++;
  if (win) { G.money += stake; G.taxBase += stake; G.stats.won += stake; d.amount = stake * 2; if (d.amount > G.stats.best) G.stats.best = d.amount; if (d.n >= 3) cnt('dbl3'); }
  else { G.money -= stake; G.taxBase -= stake; G.dbl = null; }
  const more = win && d.n < dblMax() && d.amount * 2 <= winCap(); if (win && !more) G.dbl = null;
  save(); return { win, stake, total: win ? stake * 2 : 0, n: d.n, more };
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
const yabawiHint = () => Math.min(YABAWI.hintMax, YABAWI.hintBase + charm() * YABAWI.hintPer + (catLv('gamble') >= 4 ? 0.1 : 0));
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
  y.done = true; y.round = null; afterPlay(win, 'y'); dblSet(res.payout, 'y'); save();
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
  if (add > 0) cnt('bingoLines', add); if (B.full) cnt('bingoFull');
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
    if (G.cheats.length < cheatSlots() && rnd() < 0.6) { const c = pick(CHEATS_N); G.cheats.push(c.id); META.seenCheats[c.id] = 2; saveMeta(); res.extra = `치트 「${c.name}」을 얻었다`; }
    else { const m = cost * 4; G.money += m; res.extra = `쪽지 뒤에 ${m.toLocaleString('ko-KR')}원이 붙어 있었다`; }
  } else if (o.id === 'mid') G.fortuneLuck = 0.1;
  else if (o.id === 'bad') G.fortuneLuck = -0.05;
  else if (o.id === 'worst') { const lost = Math.floor(Math.min(G.money * 0.05, baseLimit() / 2) / 100) * 100; G.money -= lost; res.extra = lost ? `${lost.toLocaleString('ko-KR')}원을 흘렸다` : '다행히 흘릴 돈도 없었다'; }
  save(); return res;
}

// ── 암시장 ──
function rollRelics(n, weights, exclude) {
  const w = weights || { c: RARITY.c.w, r: RARITY.r.w, l: RARITY.l.w, x: G.week >= 3 ? RARITY.x.w : 0 };
  const out = [];
  const pool = RELICS.filter((r) => !G.relics.includes(r.id) && !(exclude || []).includes(r.id) && relicUsable(r));
  while (out.length < n && pool.length) {
    const i = wpick(pool.map((r) => w[r.rar] || 0.0001));
    out.push(pool[i].id); pool.splice(i, 1);
  }
  return out;
}
const shopDiscount = () => (has('coupon') ? 0.75 : 1) * (skill('haggle') ? 0.9 : 1) * (G.event === 'blackfriday' ? 0.7 : 1) * (bossIs('pricey') ? 1.5 : 1) * (calIs('rainy') ? 0.8 : calIs('blackfri') ? 0.6 : 1) * (1 - Math.min(0.3, charm() / 100));
const relicPrice = (id) => round100(RARITY[relicDef(id).rar].price * priceScale() * shopDiscount());
const cheatPrice = (id) => round100(cheatDef(id).price * K() * shopDiscount());   // 치트는 효과가 판 크기를 따라 커지니 값도 그대로 따른다
const relicSell = (id) => SCRIP.sell[relicDef(id).rar] || 1;   // 암표
const rerollPrice = () => ((has('coupon') && G.shop.rerolls === 0) ? 0 : SCRIP.reroll + G.shop.rerolls - (has('coupon') ? 1 : 0));   // 암표
// ── 암시장: 팩 ── 하루 SHOP_PACKS개가 놓인다. 사면 그 자리에서 뜯고(G.shop.open), 나온 것 가운데 고른다
const packDef = (id) => PACKS.find((p) => p.id === id);
const packPrice = (id) => Math.max(1, Math.round(packDef(id).price * shopDiscount()));   // 암표
// 암표를 번다(화면이 알릴 수 있게 G.scripJust에 쌓는다)
function gainScrip(n) { n = Math.floor(n); if (n <= 0) return 0; G.scrip = (G.scrip || 0) + n; G.scripJust = (G.scripJust || 0) + n; return n; }
function restock(newDay) {
  if (newDay) G.shop.rerolls = 0;
  const one = (type) => { const l = PACKS.filter((p) => !type || p.type === type); return l[wpick(l.map((p) => p.w))].id; };
  G.shop.packs = shuffle(['relic', 'cheat', 'cert'].map(one).concat(Array.from({ length: Math.max(0, SHOP_PACKS - 3) }, () => one()))).map((id) => ({ id, sold: false }));
  G.shop.relics = []; G.shop.cheats = [];
}
// 팩을 사서 뜯는다. 돌려주는 값 = { type, name, options, left }(못 사면 null)
function packOpen(i) {
  const st = G.shop.packs && G.shop.packs[i]; if (!st || st.sold || G.shop.open || venueLock('shop')) return null;
  const d = packDef(st.id), p = packPrice(st.id); if ((G.scrip || 0) < p) return null;
  G.scrip -= p; st.sold = true;
  let options;
  if (d.type === 'relic') { options = rollRelics(d.show, { c: PACK_RARITY.c, r: PACK_RARITY.r, l: PACK_RARITY.l, x: G.week >= 3 ? PACK_RARITY.x : 0 }); for (const id of options) META.seenRelics[id] = META.seenRelics[id] || 1; }
  else if (d.type === 'cheat') { options = shuffle(CHEATS_N.filter((c) => cheatUseful(c.id))).slice(0, d.show).map((c) => c.id); for (const id of options) META.seenCheats[id] = META.seenCheats[id] || 1; }
  else options = shuffle(CERTS).slice(0, d.show).map((c) => c.id);
  G.shop.open = { type: d.type, name: d.name, options, left: d.pick }; saveMeta(); save();
  return G.shop.open;
}
// 뜯은 팩에서 k번째를 고른다. 유물 칸이 찼으면 replace(버릴 유물 id)가 있어야 한다
function packTake(k, replace) {
  const o = G.shop.open; if (!o || o.left <= 0 || o.options[k] == null) return false;
  const id = o.options[k];
  if (o.type === 'relic') { if (has(id)) return false; if (G.relics.length >= relicSlots()) { if (!replace || !dropRelic(replace)) return false; } gainRelic(id); }
  else if (o.type === 'cheat') { if (G.cheats.length >= cheatSlots()) return false; G.cheats.push(id); META.seenCheats[id] = 2; }
  else { const c = CERTS.find((x) => x.id === id); catGain(c.cat, c.xp); }
  o.options[k] = null; o.left--; if (o.left <= 0) G.shop.open = null;
  saveMeta(); save(); return true;
}
function packSkip() { if (G.shop.open) { G.shop.open = null; save(); } }
function shopReroll() { const c = rerollPrice(); if ((G.scrip || 0) < c) return false; G.scrip -= c; G.shop.rerolls++; restock(false); save(); return true; }
function gainRelic(id) {
  if (G.relics.includes(id)) return;
  G.relics.push(id); META.seenRelics[id] = 2; cnt('relics'); G.stats.relics = (G.stats.relics || 0) + 1; saveMeta();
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
function sellRelic(id) { if (id === 'greedpot' && G.potGift > 0) return 0;   // 이번 주 돈을 받았으면 못 판다
  const p = relicSell(id); if (!dropRelic(id)) return 0; G.scrip = (G.scrip || 0) + p; save(); return p; }
function cheatBlock(id) {
  const c = cheatDef(id);
  if (cheatsBlocked()) return '단속 중';
  if (c.use === 'live') return '복권을 긁는 중에 누른다';
  if (c.use === 'arm' && G.buffs[id]) return '이미 대기 중';
  if (id === 'fortune' && G.buffs.fortune) return '이미 적용 중';
  if (id === 'allin' && G.buffs.allin) return '이미 적용 중';
  if (id === 'fence' && (G.fence || G.relics.length >= relicSlots())) return G.fence ? '이번 주에 이미 썼다' : '유물 칸이 없다';
  if (id === 'note' && (!lottoOpen() || G.lotto.known.length >= 4)) return lottoOpen() ? '더 알 수 없음' : '추첨 끝남';
  if (id === 'digitnote' && (!pensionOpen() || G.pension.known != null)) return pensionOpen() ? '이미 알아냄' : '추첨 끝남';
  return '';
}
function useCheat(i) {
  const id = G.cheats[i]; if (!id || cheatBlock(id)) return null;
  const kept = has('recycle') && rnd() < 0.3;
  if (!kept) G.cheats.splice(i, 1);
  cnt('cheats');
  let msg = '';
  if (id === 'drink') { G.stamina += 2; msg = '체력 +2'; }
  else if (id === 'note') { addLottoKnown(1); msg = '이번 주 당첨 번호: ' + G.lotto.known.join(', '); }
  else if (id === 'digitnote') { G.pension.known = ri(10); msg = '이번 주 연금복권 끝자리: ' + G.pension.known; }
  else if (id === 'fortune') { G.buffs.fortune = true; msg = '오늘 당첨 확률 +20%'; }
  else if (id === 'scissors') { G.sNear = nearNeed(); msg = '아깝다 게이지가 가득 찼다'; }
  else if (id === 'debtnote') { const m = round100(weekTarget() * 0.3); G.money += m; G.tNextAdd = (G.tNextAdd || 0) + round100(m * 1.4); msg = `${m.toLocaleString('ko-KR')}원을 받았다. 다음 주 목표가 늘었다.`; }
  else if (id === 'allin') { G.buffs.allin = true; msg = '오늘 당첨금 2배 · 꽝 환불 없음'; }
  else if (id === 'awake') { G.stamina += 4; G.hang = 3; msg = '체력 +4. 내일은 힘들 것이다.'; }
  else if (id === 'fence') { const r = rollRelics(1, { c: 0, r: 100, l: 0, x: 0 })[0]; if (r) { gainRelic(r); G.fence = r; msg = `「${relicDef(r).name}」을 이번 주 동안 쓴다`; } else msg = '쓸 만한 장물이 없었다'; }
  else { G.buffs[id] = true; msg = cheatDef(id).name + ' 대기'; }
  if (kept) msg += ' · 재활용: 사라지지 않았다';
  save(); return { id, msg };
}

// ── 하루 마치기 ──
// 밤 사이 일어난 일을 차례대로 돌려준다. 상태는 이미 다음 날 아침(또는 결산 뒤)으로 넘어가 있다.
function endDay() {
  const rep = { day: G.day, week: G.week, steps: [] };
  if (G.money < 100) cnt('brokeNight');
  if (has('piggy') && G.money > 0) { const it = Math.floor(Math.min(G.money * 0.05, baseLimit() / 4)); if (it > 0) { G.money += it; rep.steps.push({ kind: 'interest', amount: it }); } }
  const hadPos = Object.keys(G.market.pos).length > 0, rows = marketNight();
  if (hadPos) rep.steps.push({ kind: 'market', rows });
  if (G.day === 3) { const d = pensionDraw(); if (d) rep.steps.push({ kind: 'pension', draw: d }); }
  if (G.day === 5) { const d = lottoDraw(); if (d) rep.steps.push({ kind: 'lotto', draw: d }); }
  if (G.day === TOTO.day) { const d = totoDraw(); if (d) rep.steps.push(d); }
  if (taxDays().includes(G.day)) { const t = payTax(); if (t.base > 0 && t.rate > 0) rep.steps.push(t); }
  if (G.day === 6) {
    if (G.fence) { if (G.relics.includes(G.fence)) G.relics.splice(G.relics.indexOf(G.fence), 1); G.fence = null; }   // 장물은 한 주짜리
    const cardClear = cardsSeasonEnd(); if (cardClear) rep.steps.push({ kind: 'saving', amount: cardClear, label: '뽑기방 시즌 정리 — 남은 카드를 가게가 사 갔다' });
    let sold = 0; for (const id of Object.keys(G.market.pos)) sold += marketClose(id);
    const sec = secondDraw(); if (sec) rep.steps.push(sec);
    const rv = rivalEnd(); if (rv) rep.steps.push(rv);
    if (con('frugal') && G.money > 0) { const amt = Math.floor(Math.min(Math.max(0, G.money - ((G.bank && G.bank.debt) || 0)) * 0.1, baseTarget(G.week) * 0.08) / 100) * 100; if (amt > 0) { G.money += amt; rep.steps.push({ kind: 'saving', amount: amt, label: '절약 서약의 덤' }); } }
    if (G.saving > 0) { const amt = Math.floor(G.saving * 1.5 / 100) * 100; G.money += amt; G.saving = 0; rep.steps.push({ kind: 'saving', amount: amt }); }
    // 돈이 모자라면 예금에서 알아서 빠져나간다
    let fromSave = 0; if (G.bank && G.bank.deposit > 0 && G.money < target()) { fromSave = Math.min(G.bank.deposit, target() - G.money); G.bank.deposit -= fromSave; G.money += fromSave; }
    const t = target(), ok = G.money >= t, due = bankDue(), usedLoan = G.loan.borrowed > 0;
    const st = { kind: 'settle', week: G.week, target: t, loan: G.loan.owed, bankDue: due, fromSave, sold, money: G.money, ok, bailout: false, saver: 0, nine: 0, fish: 0 };
    if (ok) { G.money -= t; if (has('saver')) { st.saver = Math.floor(Math.min(G.money * 0.1, baseLimit() * 2)); G.money += st.saver; } }
    else if (has('bailout')) { st.bailout = true; G.relics.splice(G.relics.indexOf('bailout'), 1); G.money = 0; }
    else if (G.lives > 0) { G.lives--; st.nine = t - G.money; G.money = 0; cnt('nine'); }   // 아홉 목숨: 모자란 돈은 다음 주 목표에 얹힌다
    rep.steps.push(st);
    if (ok || st.bailout || st.nine) {
      if (G.week > META.bestWeek) META.bestWeek = G.week;
      const cleared = G.week;
      G.week++; G.day = 0; G.loan = { owed: st.nine || 0, borrowed: 0 };
      G.tMult = 1; G.tAdd = G.tNextAdd || 0; G.tNextAdd = 0;
      if (!venueLock('bank')) { const bs = bankWeek(usedLoan || st.bailout || !!st.nine, ok && due > 0); if (bs.interest || bs.save || bs.up) rep.steps.push(bs); }
      cnt('weeks'); META.clearW[cleared] = (META.clearW[cleared] || 0) + 1; st.fish = gainFish(heatFish(FISH.week(cleared)));
      st.scrip = gainScrip(SCRIP.week + (chapterAt(cleared) ? SCRIP.chapter : isBoss(cleared) ? SCRIP.boss : 0));
      const ch = G.endless ? null : chapterAt(cleared);
      if (ch) { G.phase = 'won'; G.chapter = cleared; if (ch === CHAPTERS[0]) { META.wins++; if (!G.skip && (G.heat || 0) >= (META.heatMax || 0)) META.heatMax = Math.min(HEAT.max, (G.heat || 0) + 1); } st.fish += gainFish(heatFish(ch.fish)); }   // 장 결산
      else G.phase = 'reward';
      G.reward = { kind: 'week', options: rollRelics(3, { c: 30, r: 50, l: 20 }), cash: round100(baseLimit()) };
      G.scratch.news = [];
      startDay(); morningIncome();
    } else {
      G.phase = 'over'; cnt('overs'); st.fish = runEndFish(true);
      if (G.week - 1 > META.bestWeek) META.bestWeek = G.week - 1;
    }
    if (G.money > META.bestMoney) META.bestMoney = G.money;
    saveMeta(); save(); return rep;
  }
  G.scratch.news = booksNight().concat(kujiNight(), cardsNight());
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
// 이번 주의 계약: 월요일에 둘이 나오고, 하나를 고르거나 넘긴다
function contractNew() {
  G.contract = null; G.contractOffer = null;
  if (G.week < CONTRACT.from) return;
  const ok = (c) => !c.need || (c.need === 'gamble' ? ['pb', 'race', 'slot', 'toto', 'bj'].some((v) => G.week >= (UNLOCK_WEEK[v] || 1)) : c.need === 'tax' ? taxDays().length > 0 : G.week >= UNLOCK_WEEK.shop || cvsOpen());
  G.contractOffer = shuffle(CONTRACTS.filter(ok)).slice(0, 2).map((c) => c.id);
}
function contractTake(id) {
  if (!G.contractOffer || !G.contractOffer.includes(id)) return false;
  G.contract = id; G.contractOffer = null;
  if (id === 'prepay') G.money += round100(baseTarget(G.week) * 0.15);
  if (id === 'owl') G.stamina += 2; if (id === 'night') G.stamina = Math.max(1, G.stamina - 1);
  save(); return true;
}
function contractSkip() { G.contractOffer = null; save(); }
// 전화의 제안을 받는다. 돌려주는 글은 화면이 보여 준다
function callTake(id) {
  const c = G.call; if (!c || c.done || !c.offers.includes(id)) return null;
  const L = baseLimit(), t0 = weekTarget(); let msg = '';
  if (id === 'advance') { G.money += L * 5; G.tNextAdd = (G.tNextAdd || 0) + L * 7; msg = `${(L * 5).toLocaleString('ko-KR')}원을 받았다. 다음 주 목표가 늘었다.`; }
  else if (id === 'defer') { G.tMult = (G.tMult || 1) * 0.85; const cut = t0 - weekTarget(); G.tNextAdd = (G.tNextAdd || 0) + round100(cut * 1.6); msg = `이번 주 목표가 ${cut.toLocaleString('ko-KR')}원 줄었다. 다음 주에 더 얹힌다.`; }
  else if (id === 'pawn') { const r = pick(G.relics); dropRelic(r); G.tMult = (G.tMult || 1) * 0.85; msg = `「${relicDef(r).name}」을 맡겼다. 이번 주 목표 −15%.`; }
  else if (id === 'coin') { const win = rnd() < 0.5; G.tMult = (G.tMult || 1) * (win ? 0.75 : 1.25); msg = win ? '앞면! 이번 주 목표 −25%.' : '뒷면… 이번 주 목표 +25%.'; }
  else if (id === 'overtime') { G.stamina += 3; G.overtime = true; msg = '오늘 체력 +3. 내일은 힘들 것이다.'; }
  else if (id === 'tipoff') { G.money -= L * 2; addLottoKnown(2); msg = '이번 주 당첨 번호: ' + G.lotto.known.join(', '); }
  c.done = true; save(); return { id, msg };
}
function callSkip() { if (G.call) { G.call.done = true; save(); } }
// 지금 할 수 있는 일이 하나도 없는가(돈이 없어 살 수 없고 알바도 못 함)
function stuck() { return G.money < 100 && !canWork() && !Object.keys(G.market.pos).length; }

if (typeof module !== 'undefined') module.exports = {};
