// 럭키 위크 — 플레이 흐름 · 개방 표. 편집기(python3 tools/serve.py → /tools/flow/)가 이 파일을 통째로 다시 쓴다.
// 손으로 고쳐도 되지만 「const FLOW = { … };」 꼴과 JSON 문법(열쇠에 큰따옴표)을 지킬 것.
const FLOW = {
 "finalWeek": 52,
 "chapters": [5, 13, 26, 39, 52],
 "kTable": [1, 2, 3, 5, 10],
 "targets": [25000, 40000, 130000, 350000, 1500000],
 "kGrow": 1.2,
 "tRate": 300000,
 "tRateGrow": 0.03,
 "bossMult": 2.2,
 "chapMult": 3.5,
 "boardSpan": 2,
 "boardSpanLate": 4,
 "startMoney": 10000,
 "introWin": 20000,
 "relicPrice": {"c": 6000, "r": 12000, "l": 24000},
 "ticketNeed": [0, 0, 6, 14, 24],
 "unlock": {"scratch": 1, "lotto": 1, "job": 1, "room": 1, "omikuji": 1, "shop": 2, "pb": 2, "pension": 2, "loan": 2, "punch": 2, "double": 2, "race": 3, "yabawi": 3, "bingo": 3, "downtown": 6, "slot": 6, "toto": 10, "bj": 14, "estate": 19},
 "memo": {}
};
