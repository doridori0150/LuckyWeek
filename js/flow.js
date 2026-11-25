// 럭키 위크 — 플레이 흐름 · 개방 표. 편집기(python3 tools/serve.py → /tools/flow/)가 이 파일을 통째로 다시 쓴다.
// 손으로 고쳐도 되지만 「const FLOW = { … };」 꼴과 JSON 문법(열쇠에 큰따옴표)을 지킬 것.
const FLOW = {
 "finalWeek": 24,
 "chapters": [5, 10, 15, 20, 24],
 "kTable": [1, 2, 3, 5, 10],
 "targets": [40000, 120000, 300000, 700000, 1600000],
 "kGrow": 1.2,
 "tRate": 55000,
 "tRateGrow": 1.3,
 "bossMult": 1.5,
 "chapMult": 2.5,
 "winCap": [3, 4, 5, 5, 5],
 "boardSpan": 2,
 "boardSpanLate": 4,
 "startMoney": 10000,
 "introWin": 20000,
 "relicPrice": {"c": 6000, "r": 12000, "l": 24000},
 "ticketNeed": [0, 0, 6, 14, 24],
 "unlock": {"scratch": 1, "lotto": 1, "job": 1, "room": 1, "street": 6, "omikuji": 7, "shop": 6, "pb": 6, "pension": 7, "loan": 6, "punch": 6, "double": 8, "race": 7, "yabawi": 7, "bingo": 3, "downtown": 8, "slot": 8, "toto": 8, "bj": 10, "estate": 12, "bank": 8, "food": 1, "raffle": 1},
 "memo": {}
};
