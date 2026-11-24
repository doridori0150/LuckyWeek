// 럭키 위크 — 데이터 표(숫자 · 이름 · 설명). 규칙 코드는 core.js.
'use strict';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const K_TABLE = [1, 2, 3, 5, 10];             // 주차별 판 크기(목표 · 한도 · 가격이 이 배수를 따른다)
const FINAL_WEEK = 5;                          // 5주를 넘기면 완납(승리). 그 뒤는 무한 모드
const TARGETS = [25000, 50000, 130000, 350000, 1500000];   // 주차별 목표(6주부터는 2배씩)
const BASE_LIMIT = 2000;                       // 1회 구매 한도
const START_MONEY = 10000;
const INTRO_WIN = 20000;                       // 도입부의 첫 복권 당첨금(건너뛰어도 받는다)
const BASE_STAMINA = 5;
const RELIC_SLOTS = 6;                         // 내 방 가구로 8칸까지
const CHEAT_SLOTS = 3;                         // 내 방 가구로 4칸까지

const RARITY = {
  c: { ko: '일반', w: 60, price: 4000 },
  r: { ko: '희귀', w: 32, price: 8000 },
  l: { ko: '전설', w: 8, price: 16000 },
};

// tag: g 공통 · s 긁는 복권 · l 로또 · p 파워볼 · h 경마 · n 연금복권
const TAGS = { g: '공통', s: '긁는 복권', l: '로또', p: '파워볼', h: '경마', n: '연금복권', m: '거래소' };

const RELICS = [
  // 공통
  { id: 'clover', b: 'relic-a', name: '네잎클로버', rar: 'c', tag: 'g', desc: '모든 당첨 확률이 <b>8%</b> 오른다.' },
  { id: 'piggy', b: 'relic-a', name: '돼지 저금통', rar: 'c', tag: 'g', desc: '하루를 마칠 때 잔고의 <b>5%</b>를 이자로 받는다. (한도의 1/4까지)' },
  { id: 'energy', b: 'relic-a', name: '에너지 드링크 상자', rar: 'r', tag: 'g', desc: '하루 체력 <b>+1</b>.' },
  { id: 'vip', b: 'relic-a', name: 'VIP 카드', rar: 'r', tag: 'g', desc: '1회 구매 한도가 <b>2배</b>가 된다.' },
  { id: 'mirror', b: 'relic-a', name: '깨진 거울', rar: 'c', tag: 'g', desc: '꽝이 이어질 때마다 당첨 확률 <b>+4%</b>씩 쌓인다. (최대 +40%, 당첨되면 처음부터)' },
  { id: 'horseshoe', b: 'relic-a', name: '말편자', rar: 'c', tag: 'g', desc: '하루의 첫 당첨금이 <b>+50%</b>.' },
  { id: 'cat', b: 'relic-a', name: '마네키네코', rar: 'r', tag: 'g', desc: '당첨될 때마다 <b>20%</b> 확률로 당첨금 2배.' },
  { id: 'wallet', b: 'relic-a', name: '두툼한 지갑', rar: 'c', tag: 'g', desc: '알바 수입 <b>2배</b>, 알바에 드는 체력 <b>-1</b>.' },
  { id: 'calendar', b: 'relic-a', name: '13일의 금요일', rar: 'r', tag: 'g', desc: '<b>금요일</b>에는 모든 당첨금이 2배.' },
  { id: 'dice', b: 'relic-a', name: '조작 주사위', rar: 'l', tag: 'g', desc: '모든 추첨을 <b>두 번</b> 해서 나에게 좋은 쪽을 쓴다.' },
  { id: 'ledger', b: 'relic-a', name: '이중 장부', rar: 'r', tag: 'g', desc: '주간 목표 금액 <b>-15%</b>, 세금 <b>절반</b>.' },
  { id: 'coupon', b: 'relic-a', name: '단골 쿠폰', rar: 'c', tag: 'g', desc: '암시장 가격 <b>-25%</b>. 하루 첫 물건 교체는 공짜.' },
  { id: 'bailout', b: 'relic-a', name: '사채 연장서', rar: 'r', tag: 'g', desc: '목표를 못 채워도 <b>한 번</b> 살아남는다. 쓰면 사라지고 잔고는 0원이 된다.' },
  // 긁는 복권
  { id: 'coin', b: 'relic-b', name: '행운의 동전', rar: 'c', tag: 's', desc: '긁는 복권 당첨 확률 <b>+40%</b>.' },
  { id: 'xray', b: 'relic-b', name: '투시 안경', rar: 'r', tag: 's', desc: '긁는 복권을 살 때 <b>2장 중 좋은 쪽</b>을 받는다.' },
  { id: 'receipt', b: 'relic-b', name: '영수증 뭉치', rar: 'c', tag: 's', desc: '꽝인 긁는 복권 값의 <b>40%</b>를 돌려받는다.' },
  { id: 'goldfoil', b: 'relic-b', name: '금박 스티커', rar: 'r', tag: 's', desc: '긁는 복권이 당첨되면 <b>30%</b> 확률로 한 등급 위 당첨금.' },
  { id: 'scratcher', b: 'relic-b', name: '황금 긁개', rar: 'l', tag: 's', desc: '긁는 복권 당첨금 <b>2배</b>.' },
  // 로또
  { id: 'ballthief', b: 'relic-b', name: '빼돌린 공', rar: 'c', tag: 'l', desc: '로또 공이 <b>6개</b> 줄어든다. (다음 주 추첨부터, 이번 주에 아직 안 샀으면 바로)' },
  { id: 'rigged', b: 'relic-b', name: '손본 추첨기', rar: 'r', tag: 'l', desc: '로또 공이 <b>10개</b> 줄어든다. (다음 주 추첨부터, 이번 주에 아직 안 샀으면 바로)' },
  { id: 'magnet', b: 'relic-b', name: '자석 공', rar: 'r', tag: 'l', desc: '내가 고른 번호의 공이 뽑힐 가능성 <b>2배</b>.' },
  { id: 'bonusball', b: 'relic-b', name: '보너스 볼', rar: 'c', tag: 'l', desc: '로또 추첨 공이 <b>7개</b>가 된다.' },
  { id: 'insider', b: 'relic-b', name: '내부자', rar: 'l', tag: 'l', desc: '매주 로또 당첨 번호 <b>2개</b>를 미리 알려 준다.' },
  { id: 'syndicate', b: 'relic-b', name: '로또 계모임', rar: 'c', tag: 'l', desc: '한 주에 살 수 있는 로또가 <b>+3줄</b>.' },
  // 파워볼
  { id: 'oddball', b: 'relic-c', name: '찌그러진 공', rar: 'c', tag: 'p', desc: '파워볼이 <b>홀수</b>로 나올 가능성 1.5배.' },
  { id: 'heavyball', b: 'relic-c', name: '납 넣은 공', rar: 'c', tag: 'p', desc: '파워볼이 <b>언더(0~4)</b>로 나올 가능성 1.5배.' },
  { id: 'lucky7', b: 'relic-c', name: '럭키 세븐', rar: 'r', tag: 'p', desc: '파워볼이 <b>7</b>로 나올 가능성 1.6배.' },
  { id: 'streak', b: 'relic-c', name: '연승 팔찌', rar: 'r', tag: 'p', desc: '파워볼을 연달아 맞힐 때마다 배당 <b>+0.3</b>. (최대 +1.5, 빗나가면 처음부터)' },
  { id: 'insurance', b: 'relic-c', name: '낙첨 보험', rar: 'c', tag: 'p', desc: '파워볼 · 경마가 빗나가면 건 돈의 <b>20%</b>를 돌려받는다.' },
  // 경마
  { id: 'tipster', b: 'relic-c', name: '마방 정보원', rar: 'c', tag: 'h', desc: '경주마의 <b>컨디션</b>이 보인다.' },
  { id: 'jockey', b: 'relic-c', name: '매수한 기수', rar: 'r', tag: 'h', desc: '내가 건 말이 이길 가능성 <b>1.5배</b>.' },
  { id: 'photo', b: 'relic-c', name: '사진 판독', rar: 'c', tag: 'h', desc: '내가 건 말이 <b>2착</b>이면 건 돈을 돌려받는다.' },
  { id: 'longshot', b: 'relic-c', name: '대박 마권', rar: 'r', tag: 'h', desc: '배당 <b>8배 이상</b>인 말을 맞히면 당첨금 +50%.' },
  { id: 'stopwatch', b: 'relic-c', name: '고장 난 스톱워치', rar: 'l', tag: 'h', desc: '내가 건 말이 <b>2착</b>이어도 적중으로 친다.' },
  // 연금복권
  { id: 'wornmachine', b: 'relic-c', name: '닳은 추첨기', rar: 'r', tag: 'n', desc: '연금복권의 자리마다 내 첫 번째 복권과 같은 숫자가 나올 확률 <b>+15%p</b>.' },
  { id: 'earlybird', b: 'relic-c', name: '조기 수령', rar: 'c', tag: 'n', desc: '연금으로 매일 받는 돈 <b>+50%</b>.' },
  // 거래소
  { id: 'tipsheet', b: 'relic-d', name: '찌라시', rar: 'c', tag: 'm', desc: '거래소에서 <b>내일 가장 많이 오를 종목</b>이 보인다.' },
  { id: 'stoploss', b: 'relic-d', name: '손절 로봇', rar: 'c', tag: 'm', desc: '포지션의 하루 손실은 <b>-5%</b>까지만.' },
  { id: 'dividend', b: 'relic-d', name: '배당 수도꼭지', rar: 'c', tag: 'm', desc: '매일 아침 가진 포지션 평가액의 <b>3%</b>를 현금으로 받는다.' },
  { id: 'pumpcrew', b: 'relic-d', name: '작전 세력', rar: 'r', tag: 'm', desc: '내가 <b>롱</b> 잡은 종목은 매일 <b>+4%p</b> 더 오른다.' },
  { id: 'shortseller', b: 'relic-d', name: '공매도 곰', rar: 'r', tag: 'm', desc: '<b>숏</b> 포지션으로 번 돈이 <b>1.5배</b>.' },
  { id: 'whale', b: 'relic-d', name: '고래 지갑', rar: 'r', tag: 'm', desc: '무트코인이 <b>떡상</b>할 확률 3배.' },
  { id: 'leverage', b: 'relic-d', name: '레버리지 로켓', rar: 'r', tag: 'm', desc: '포지션의 하루 등락이 <b>2배</b>. 오를 때도, 내릴 때도.' },
  { id: 'newspaper', b: 'relic-d', name: '내일 신문', rar: 'l', tag: 'm', desc: '거래소 <b>모든 종목</b>이 내일 오를지 내릴지 보인다.' },
  // 콤보 · 배율
  { id: 'fever', b: 'relic-d', name: '연승 열차', rar: 'r', tag: 'g', desc: '연달아 당첨될 때마다 당첨금 <b>+10%</b>씩. (최대 +100%, 꽝이면 처음부터)' },
  { id: 'siren', b: 'relic-d', name: '잭팟 사이렌', rar: 'r', tag: 'g', desc: '건 돈의 <b>10배 이상</b>이 터지면 그날 남은 당첨금이 전부 2배.' },
  { id: 'snowball', b: 'relic-d', name: '눈덩이', rar: 'l', tag: 'g', desc: '건 돈의 <b>10배 이상</b>이 터질 때마다 이번 판 내내 당첨금 <b>+15%</b>.' },
  { id: 'doubleup', b: 'relic-d', name: '더블 업', rar: 'c', tag: 'g', desc: '건 돈의 2배 이하인 당첨금은 <b>30%</b> 확률로 2배.' },
  { id: 'allin', b: 'relic-e', name: '올인 본능', rar: 'r', tag: 'g', desc: '<b>한도를 꽉 채워</b> 걸면 당첨금 +25%.' },
  { id: 'smallbet', b: 'relic-e', name: '소액 다건', rar: 'c', tag: 'g', desc: '한도의 <b>1/4 이하</b>로 걸면 당첨 확률 +15%.' },
  { id: 'collector', b: 'relic-e', name: '수집가', rar: 'r', tag: 'g', desc: '가진 유물 하나마다 당첨금 <b>+4%</b>.' },
  { id: 'richer', b: 'relic-e', name: '부익부', rar: 'r', tag: 'g', desc: '잔고가 <b>이번 주 목표를 넘으면</b> 당첨금 +30%.' },
  { id: 'underdog', b: 'relic-e', name: '빈털터리의 촉', rar: 'c', tag: 'g', desc: '잔고가 목표의 <b>10%에 못 미치면</b> 당첨 확률 +30%.' },
  // 숫자 발동
  { id: 'sevencharm', b: 'relic-e', name: '칠성 부적', rar: 'c', tag: 'g', desc: '추첨에 <b>7</b>이 나올 때마다 건 돈만큼 덤. (파워볼 7 · 로또 끝수 7 · 연금 7)' },
  { id: 'fourtaboo', b: 'relic-e', name: '죽을 사', rar: 'c', tag: 'p', desc: '파워볼이 <b>4</b>면 빗나가도 건 돈을 전부 돌려받는다.' },
  { id: 'allsame', b: 'relic-e', name: '홀짝 통일', rar: 'r', tag: 'p', desc: '파워볼 흰 공 5개가 <b>전부 홀</b>이거나 <b>전부 짝</b>이면 건 돈의 8배를 덤으로.' },
  { id: 'sumodd', b: 'relic-e', name: '주판알', rar: 'c', tag: 'p', desc: '파워볼 흰 공의 <b>합이 홀수</b>면 당첨금 +30%.' },
  { id: 'consecutive', b: 'relic-e', name: '연번', rar: 'r', tag: 'l', desc: '로또 당첨 번호에 <b>이어진 번호</b>가 있으면 로또 당첨금 2배.' },
  { id: 'birthday', b: 'relic-e', name: '생일 번호', rar: 'c', tag: 'l', desc: '로또 당첨 번호에 <b>1~12</b>가 3개 이상이면 한도의 2배를 받는다. (로또를 산 주만)' },
  { id: 'pairs', b: 'relic-e', name: '쌍쌍바', rar: 'c', tag: 's', desc: '꽝 복권에 같은 금액 <b>쌍이 4개</b>면 복권 값의 3배를 받는다.' },
  { id: 'scombo', b: 'relic-f', name: '긁기 콤보', rar: 'r', tag: 's', desc: '긁는 복권이 연달아 당첨되면 당첨금 <b>×2, ×3 …</b> (최대 ×5)' },
  { id: 'lane1', b: 'relic-f', name: '1번 레인', rar: 'c', tag: 'h', desc: '<b>1번 말</b>이 1착이면 다른 말에 걸었어도 건 돈을 돌려받는다.' },
  // 살림
  { id: 'saver', b: 'relic-f', name: '저축왕', rar: 'c', tag: 'g', desc: '목표를 내고 남은 돈의 <b>10%</b>를 덤으로 받는다. (한도의 2배까지)' },
  { id: 'parttimer', b: 'relic-f', name: '알바왕', rar: 'c', tag: 'g', desc: '알바를 하루 <b>두 번</b> 할 수 있다.' },
  { id: 'monday', b: 'relic-f', name: '월요병 약', rar: 'c', tag: 'g', desc: '<b>월요일</b> 체력 +2.' },
  { id: 'weekend', b: 'relic-f', name: '주말 특근', rar: 'c', tag: 'g', desc: '<b>토 · 일</b> 체력 +1.' },
  { id: 'recycle', b: 'relic-f', name: '재활용', rar: 'r', tag: 'g', desc: '치트를 쓸 때 <b>30%</b> 확률로 사라지지 않는다.' },
  { id: 'nointerest', b: 'relic-f', name: '무이자 카드', rar: 'c', tag: 'g', desc: '사채 <b>이자가 없다</b>.' },
  { id: 'debtlever', b: 'relic-f', name: '빚투', rar: 'r', tag: 'g', desc: '<b>빚이 있는 동안</b> 당첨금 +30%.' },
  { id: 'samegame', b: 'relic-f', name: '한 우물', rar: 'c', tag: 'g', desc: '직전과 <b>같은 종류</b>를 하면 당첨 확률 +12%.' },
  { id: 'variety', b: 'relic-f', name: '팔방미인', rar: 'c', tag: 'g', desc: '직전과 <b>다른 종류</b>를 하면 당첨금 +15%.' },
  { id: 'addict', b: 'relic-f', name: '복권 중독', rar: 'c', tag: 'g', desc: '하루 <b>4번째 판</b>부터 당첨 확률 +20%.' },
];

// use: now = 누르면 바로, arm = 대기했다가 조건이 되면 쓰임
const CHEATS = [
  { id: 'scanner', name: '복권 스캐너', price: 1500, use: 'arm', desc: '다음 긁는 복권이 <b>꽝이면</b> 사지 않은 것으로 한다. (돈 · 체력 되돌림)' },
  { id: 'note', name: '당첨 번호 쪽지', price: 3000, use: 'now', desc: '이번 주 로또 당첨 번호 <b>1개</b>를 알아낸다.' },
  { id: 'syringe', name: '도핑 주사', price: 2500, use: 'arm', desc: '다음 경주에서 내가 건 말이 이길 가능성 <b>3배</b>.' },
  { id: 'remote', name: '추첨기 리모컨', price: 2000, use: 'arm', desc: '다음 파워볼이 빗나가면 <b>한 번 다시</b> 추첨한다.' },
  { id: 'drink', name: '에너지 드링크', price: 1500, use: 'now', desc: '오늘 체력 <b>+2</b>.' },
  { id: 'doublechance', name: '더블 찬스', price: 3000, use: 'arm', desc: '다음 당첨금 <b>2배</b>.' },
  { id: 'refund', name: '환불 영수증', price: 2000, use: 'arm', desc: '다음에 잃는 판돈을 <b>전부</b> 돌려받는다.' },
  { id: 'limitbreak', name: '한도 해제', price: 2500, use: 'arm', desc: '다음 한 번은 구매 한도 <b>3배</b>. (긁는 복권 제외)' },
  { id: 'fortune', name: '오늘의 운세', price: 2500, use: 'now', desc: '오늘 하루 모든 당첨 확률 <b>+20%</b>.' },
  { id: 'digitnote', name: '끝자리 쪽지', price: 3000, use: 'now', desc: '이번 주 연금복권의 <b>끝자리 숫자</b>를 알아낸다.' },
];

// 오늘의 소식(하루에 하나, 없는 날도 있다)
const EVENTS = [
  { id: 'sale', name: '복권방 세일', good: true, desc: '오늘 긁는 복권 20% 할인.' },
  { id: 'lucky', name: '길일', good: true, desc: '오늘 모든 당첨 확률 +10%.' },
  { id: 'rain', name: '비 오는 경마장', good: true, desc: '오늘 경마 배당 +20%.', days: [4, 5, 6] },
  { id: 'pbfever', name: '파워볼 피버', good: true, desc: '오늘 파워볼 배당 +0.2.' },
  { id: 'overtime', name: '야근 수당', good: true, desc: '오늘 알바 수입 2배.' },
  { id: 'blackfriday', name: '암시장 떨이', good: true, desc: '오늘 암시장 30% 할인.' },
  { id: 'insomnia', name: '잠이 안 온 밤', good: true, desc: '오늘 체력 +1.' },
  { id: 'crackdown', name: '단속 뜬 날', good: false, desc: '오늘은 치트를 쓸 수 없다.' },
  { id: 'tired', name: '몸살', good: false, desc: '오늘 체력 -1.' },
];

// 긁는 복권 — 값이 오를수록 도장(산 장수)을 모아야 열린다.
//   table = [배수, 확률] 로 뽑는 복권(싼 것, 잘 맞는다).
//   book  = 한 판 n장에 당첨이 정해진 수만큼 들어 있는 복권: prizes [배수, 장수]. 남은 당첨이 공개되고, 밤마다 다른 손님이 사 가고, 월요일에 새 판이 온다.
// 긁는 복권 진열 — 목록은 늘 다섯 장. 값 = price × 1,000 × 그 판이 시작한 주차의 배수(K). need = 그 판에서 모은 도장
const TICKET_SLOTS = [
  { price: 1, need: 0, table: [[1, 0.30], [2, 0.08], [5, 0.02], [10, 0.006], [30, 0.0015], [100, 0.0003]] },
  { price: 2, need: 0, table: [[1, 0.26], [2, 0.09], [5, 0.022], [10, 0.007], [30, 0.002], [100, 0.0004]] },
  { price: 3, need: 6, book: { n: 60, prizes: [[15, 1], [5, 2], [2, 6], [1, 11]] } },
  { price: 5, need: 14, book: { n: 60, prizes: [[25, 1], [5, 2], [2, 4], [1, 9]] } },
  { price: 10, need: 24, book: { n: 60, prizes: [[30, 1], [5, 1], [2, 4], [1, 8]] } },
];
// 판 — BOARD_SPAN주마다 복권방이 통째로 바뀐다(판갈이: 1 · 3 · 5주차 …). b = 그림 묶음, tickets = [이름, 그림, 색]
const BOARD_SPAN = 2;
const BOARDS = [
  { name: '동네 복권방', b: 'play', tickets: [['동전 한 닢', 't_coin', 'copper'], ['세잎클로버', 't_clover', 'green'], ['황금 돼지', 't_pig', 'amber'], ['왕관', 't_crown', 'plum'], ['블랙 다이아', 't_black', 'ink']] },
  { name: '시장통 복권방', b: 'tickets-a', tickets: [['은화 두 닢', 'b2_0', 'ink'], ['네잎클로버', 'b2_1', 'green'], ['복돼지 잔치', 'b2_2', 'copper'], ['임금님 왕관', 'b2_3', 'amber'], ['검은 진주', 'b2_4', 'plum']] },
  { name: '역 앞 명당', b: 'tickets-a', tickets: [['금화 주머니', 'b3_0', 'amber'], ['클로버 밭', 'b3_1', 'green'], ['돼지꿈', 'b3_2', 'copper'], ['왕관 수집가', 'b3_3', 'plum'], ['다이아 광산', 'b3_4', 'ink']] },
  { name: '강남 1등 명당', b: 'tickets-b', tickets: [['금괴 한 줄', 'b4_0', 'amber'], ['황금 클로버', 'b4_1', 'green'], ['황금 돼지 저택', 'b4_2', 'copper'], ['회장님 금고', 'b4_3', 'plum'], ['블루 다이아', 'b4_4', 'ink']] },
  { name: 'VIP 라운지', b: 'tickets-b', tickets: [['플래티넘 코인', 'b5_0', 'ink'], ['다이아 클로버', 'b5_1', 'green'], ['돼지 금고', 'b5_2', 'copper'], ['로열 크라운', 'b5_3', 'plum'], ['블랙 다이아몬드', 'b5_4', 'ink']] },
];
const STAMP_CARRY = { per: 4, max: 4 };   // 판이 바뀔 때 지난 도장 4개마다 1개를 들고 간다
// 누적 잭팟 — 꽝이 날 때마다 복권 값의 feed만큼 통에 쌓이고, 잭팟 무늬 셋이 나오면 통째로 가져간다
// chance = 가장 싼 복권 한 장의 확률. 비싼 복권은 값 배수(1 · 2 · 3 · 5 · 10)만큼 잘 나온다
const JACKPOT = { base: 5000, feed: 0.1, chance: 0.003, max: 0.05, tease: 0.1 };
// 황금 복권 — 가끔 다음 복권이 금테로 나온다(어느 등급에 쓸지는 고를 수 있다). 당첨금 3배
const GOLD = { chance: 0.05, mult: 3 };
// 보너스 칸 — 아홉 칸 중 하나에 숨는다
const BONUS = { x2: { label: '×2', p: 0.1, text: '당첨금 2배' }, free: { label: '한 장 더', p: 0.06, text: '복권 값 · 체력 돌려받음' }, stamp: { label: '도장+2', p: 0.05, text: '도장 2개 더' } };
// 긁는 동전 — 산 것 중 가장 좋은 것을 쓴다. r = 긁는 폭
const COINS = [
  { id: 'c10', name: '10원 동전', price: 0, r: 9, desc: '굴러다니던 동전' },
  { id: 'c100', name: '100원 동전', price: 3000, r: 12, refund: 0.1, desc: '넓게 긁힌다 · 꽝이면 10% 환불' },
  { id: 'c500', name: '500원 동전', price: 12000, r: 15, refund: 0.2, desc: '더 넓게 긁힌다 · 꽝이면 20% 환불' },
  { id: 'yeop', name: '행운의 엽전', price: 40000, r: 15, refund: 0.2, luck: 0.1, desc: '꽝이면 20% 환불 · 긁는 복권 당첨 확률 +10%' },
  { id: 'gold', name: '황금 동전', price: 150000, r: 18, refund: 0.2, luck: 0.1, gold: 2, desc: '위 효과 전부 · 황금 복권이 2배 자주 나온다' },
];
// 피버 타임 — need번 연달아 당첨되면 다음 plays판 동안 당첨금 ×mult, 당첨 확률 +luck
const FEVER = { need: 3, plays: 3, mult: 1.5, luck: 0.1 };
const MISSION_REWARD = 0.5;   // 상금 = 그 주 한도 × 이 값
// 오늘의 도전 — 하루에 하나. on = 세는 것, week = 나오기 시작하는 주차
const MISSIONS = [
  { id: 'scr3', text: '긁는 복권 3장 사기', need: 3, on: 'scratch' },
  { id: 'lose3', text: '꽝 3번 보기', need: 3, on: 'lose' },
  { id: 'win2', text: '당첨 2번', need: 2, on: 'win' },
  { id: 'work', text: '알바 하기', need: 1, on: 'work' },
  { id: 'omikuji', text: '운세 뽑기', need: 1, on: 'omikuji' },
  { id: 'lotto', text: '로또 한 줄 사기', need: 1, on: 'lotto', days: [0, 1, 2, 3, 4, 5] },
  { id: 'kinds3', text: '서로 다른 가게 3곳에서 놀기', need: 3, on: 'kinds', week: 2 },
  { id: 'maxbet', text: '가게 한도를 꽉 채워 걸기', need: 1, on: 'maxbet', week: 2 },
];
// 문방구 뽑기판 — 주마다 새 판. cells칸에 상품이 정해진 수만큼 숨어 있고, 남은 상품이 다 보인다. 한 칸 값 = 1,000 × K
const PUNCH = { cols: 10, cells: 50, daily: 3, night: 5, prizes: [
  { id: 'p1', name: '1등', mult: 15, n: 1 }, { id: 'p2', name: '2등', mult: 5, n: 2 }, { id: 'p3', name: '3등', mult: 2, n: 5 }, { id: 'p4', name: '본전', mult: 1, n: 8 },
  { id: 'drink', name: '박카스', stamina: 1, n: 3, text: '체력 +1' }, { id: 'stamp', name: '도장', stamp: 2, n: 2, text: '복권방 도장 +2' } ] };
// 따블 승부 — 당첨 직후 「받는다 / 두 배에 건다」. 반반, max번까지
const DOUBLE = { p: 0.5, max: 3 };
// 패자부활 추첨 — 꽝 한 번 = 응모권 한 장. 일요일 밤 결산 직전에 한 장씩 추첨한다. 당첨금 = mult × 그 주 한도
const SECOND = { max: 40, tiers: [{ name: '1등', p: 0.002, mult: 10 }, { name: '2등', p: 0.01, mult: 2 }, { name: '3등', p: 0.06, mult: 0.5 }] };
// 야바위 아저씨 — 가끔 거리에 나온다. 컵 셋 가운데 하나. 매력이 높으면 빈 컵 하나를 슬쩍 열어 준다(그때는 바꾸는 쪽이 유리하다)
const YABAWI = { chance: 0.35, pay: 2.2, bets: [0.5, 1, 2], hintBase: 0.1, hintPer: 0.02, hintMax: 0.6 };
// 주간 빙고 — 한 판 할 때마다 행운 번호(1~25) 하나가 나온다. 줄마다 한도 × line, 다 채우면 한도 × full
const BINGO = { size: 5, line: 0.5, full: 10 };
const BOOK_NIGHT_SALE = 0.15;                  // 밤마다 다른 손님이 사 가는 몫(한 판 장수 대비)
const SCRATCH_DECOY = [1, 2, 5, 10, 20, 50, 100];   // 꽝 칸에 섞여 보이는 금액 배수

const LOTTO_BASE_POOL = 45;
const LOTTO_PRIZE = { 2: 2, 3: 5, 4: 50, 5: 1000, 6: 100000 };   // 줄 값의 배수
const LOTTO_LINES = 5;

const PENSION_TICKETS = 2;
// 끝에서부터 맞은 자리 수 → 보상
const PENSION_PRIZE = { 1: { mult: 2 }, 2: { mult: 10 }, 3: { daily: 2 }, 4: { daily: 20 } };

const PB_PAY = { side: 2, num: 9 };

const HORSE_NAMES = ['번개돌이', '월급루팡', '칼퇴근', '로또한방', '치킨런', '한강뷰', '존버왕', '떡상', '풀매수', '야근싫어', '인생역전', '금수저', '흑진주', '백설기', '대박이', '불금질주', '통장잔고', '막차', '새벽배송', '김밥천국'];
const HORSE_TAKEOUT = 0.95;

const WORK_WAGE = 3000, WORK_WAGE_STEP = 1000;   // 일당 = 3,000 + 주차마다 1,000

// 사채: 한 주에 한도의 5배까지, 빌린 돈 × (1 + 이자)가 그 주 목표에 얹힌다
const LOAN_CAP_MULT = 5, LOAN_INTEREST = 0.3;

// 거래소 — 포지션 값은 밤마다 움직인다(등락률은 레버리지가 이미 들어간 값). 포지션 하나는 한도의 3배까지
const MARKET_CAP_MULT = 3, MARKET_FEE = 0.01;
const ASSETS = [
  { id: 'a_index', name: '한강 200 선물', kind: '지수', drift: 0.006, vol: 0.06, start: 2650 },
  { id: 'a_gold', name: '금', kind: '원자재', drift: 0.003, vol: 0.03, start: 412000 },
  { id: 'a_oil', name: '원유 선물', kind: '원자재', drift: 0, vol: 0.10, start: 98400 },
  { id: 'a_fx', name: '달러/원 마진', kind: 'FX', drift: 0, vol: 0.07, start: 1380 },
  { id: 'a_coin', name: '무트코인', kind: '밈 코인', drift: -0.02, vol: 0.2, pump: 0.04, dump: 0.06, start: 73 },
];

// 단계 개방 — 주차가 오르면 열리는 곳. 거래소는 주차가 아니라 「중고 컴퓨터」를 사면 열린다(가구의 opens)
const UNLOCK_WEEK = { scratch: 1, lotto: 1, job: 1, shop: 1, room: 1, omikuji: 1, pb: 2, pension: 2, loan: 2, punch: 2, double: 2, race: 3, yabawi: 3, bingo: 3 };
const VENUES = {
  punch: { name: '문방구 뽑기판', new: '50칸 종이판. 남은 상품이 다 보인다. 하루 3칸, 체력 안 듦.', tip: ['칸 하나를 뜯으면 그 자리에서 상품이 나온다. <b>남은 상품</b>이 오른쪽에 다 보인다.', '밤마다 동네 애들이 몇 칸씩 뜯어 간다. 칸이 줄었는데 1등이 남았으면 노릴 때다.', '하루에 <b>3칸</b>까지. 체력은 들지 않는다. 월요일에 새 판이 걸린다.'] },
  double: { name: '따블 승부', new: '당첨 직후 반반에 두 배를 건다. 3번까지 이어 갈 수 있다.' },
  yabawi: { name: '야바위 아저씨', new: '가끔 거리에 나온다. 컵 셋 중 하나. 매력이 높으면 힌트를 흘린다.' },
  bingo: { name: '주간 빙고', new: '한 판 할 때마다 행운 번호가 나온다. 줄이 서면 바로 상금.' },
  scratch: { name: '긁는 복권', tip: ['복권을 사서 은박을 <b>드래그로 긁는다</b>. 같은 금액이 <b>3개</b> 나오면 그 돈을 받는다.', '살 때마다 <b>도장</b>이 찍힌다. 도장이 모이면 더 비싼 복권이 열린다.', '도장으로 여는 복권은 <b>한 묶음에 남은 당첨</b>이 보인다. 큰 당첨이 남았는데 장수가 줄었으면 노릴 때다.', '두 주마다 <b>복권방이 통째로 바뀐다</b>(판갈이). 값도 당첨금도 커지고, 도장은 새 가게에서 다시 모은다.', '꽝이 날 때마다 <b>누적 잭팟</b>이 쌓인다. 가끔 <b>보너스 칸</b>이 숨어 있고, <b>황금 복권</b>이 나오면 당첨금이 3배다.'] },
  lotto: { name: '로또', tip: ['번호 <b>6개</b>를 골라 한 줄을 산다. <b>토요일 밤</b>에 추첨한다.', '3개부터 당첨이다. 한 주에 살 수 있는 줄 수가 정해져 있다.'] },
  job: { name: '편의점 알바', tip: [] },
  omikuji: { name: '운세 뽑기', tip: [] },
  shop: { name: '암시장', tip: ['<b>유물</b>은 사 두면 계속 효과가 간다. <b>치트</b>는 한 번 쓰면 사라진다.', '물건은 매일 바뀐다. 가진 유물은 아랫줄에서 눌러 보고 팔 수 있다.'] },
  pb: { name: '파워볼', new: '빨간 공 숫자를 맞히는 즉석 추첨. 홀짝은 절반 확률에 1.95배.', tip: ['<b>홀/짝</b>, <b>언더/오버</b>, <b>숫자 하나</b> 중에 걸고 바로 추첨한다.', '단추마다 배당과 <b>지금 확률</b>이 보인다. 거는 돈은 1회 한도까지.'] },
  pension: { name: '연금복권', new: '목요일 밤 추첨. 끝 세 자리를 맞히면 매일 돈이 들어온다.', tip: ['번호 <b>네 자리</b>를 정해 산다. <b>목요일 밤</b>에 추첨한다.', '<b>끝자리부터</b> 이어서 맞은 자리 수로 당첨. 세 자리부터는 매일 받는 연금이다.'] },
  room: { name: '내 방', new: '가구를 들이면 행운 · 체력 · 유물 칸이 는다.', tip: ['지금은 고시원 한 칸. 가구마다 <b>능력치</b>가 붙고 이번 판이 끝날 때까지 간다.', '<b>이사</b>를 가면 방이 넓어지고 더 좋은 가구가 열린다. 반지하부터는 <b>컴퓨터를 고칠</b> 수 있고, 고치면 거래소가 열린다.'] },
  loan: { name: '사채 사무실', new: '돈이 떨어지면 빌릴 수 있다. 이자가 붙어 그 주 목표에 얹힌다.', tip: [] },
  race: { name: '경마장', new: '금 · 토 · 일에 연다. 1착 말을 맞히면 배당만큼 받는다.', tip: ['말 하나를 골라 <b>1착</b>에 건다. 배당이 높을수록 이길 가능성은 낮다.', '배당에는 말의 <b>오늘 컨디션</b>이 들어 있지 않다. 그걸 아는 유물이 있다.'] },
  market: { name: '거래소', new: '선물 · FX · 코인. 포지션을 잡으면 밤마다 값이 움직인다.', tip: ['종목을 골라 <b>롱</b>(오르면 번다)이나 <b>숏</b>(내리면 번다)을 잡는다.', '값은 <b>밤마다</b> 움직인다. 정리는 언제든 공짜, 일요일 밤에는 자동으로 정리된다.'] },
};
// 길잡이(첫 판 첫 주) — target은 거리 카드 id
const TUT_STEPS = [
  { target: 'scratch', text: '먼저 <b>긁는 복권</b>을 한 장 사서 긁어 보자.' },
  { target: 'shop', text: '<b>암시장</b>에 들러 보자. 유물이 확률을 내 쪽으로 기울인다.' },
  { target: 'job', text: '<b>편의점 알바</b>는 잃을 일이 없는 돈이다. 첫 주는 알바만 꾸준히 해도 넘긴다.' },
  { target: 'lotto', text: '<b>로또</b>는 토요일 밤에 추첨한다. 한 줄 사 두자.' },
  { target: 'end', text: '체력을 다 쓰면 <b>하루 마치기</b>. 일요일 밤에 목표 금액을 낸다.' },
];
// 도입부 — 한 장씩 넘긴다. art = [묶음, 아이콘]
const INTRO = [
  { art: ['room', 'monitors'], broken: true, text: '고시원 한 칸. 백수 3년 차.<br>컴퓨터가 켜지지 않는다.' },
  { art: ['ui', 'debt'], text: '수리비 3만 원. 통장에는 만 원.<br>이번 주 일요일까지 갚을 돈은 2만 5천 원.' },
  { art: ['venue', 'scratch'], text: '전봇대에 붙은 전단지가 눈에 들어온다.<br><b>「즉석복권 — 긁으면 바로!」</b>' },
  { art: ['play', 't_coin'], text: '속는 셈 치고, 천 원짜리 한 장.' },
];
// 집 — 이사를 가면 다음 단계 가구를 들일 수 있다
const HOUSES = [
  { id: 'room0', name: '고시원', price: 0, stat: {}, desc: '한 칸짜리 방' },
  { id: 'room1', name: '반지하', price: 30000, stat: { charm: 2 }, desc: '매력 +2 · 가구 2단계' },
  { id: 'room2', name: '원룸', price: 80000, stat: { charm: 5, luck: 2 }, desc: '매력 +5 · 행운 +2% · 가구 3단계' },
  { id: 'room3', name: '아파트', price: 200000, stat: { charm: 10, luck: 4 }, desc: '매력 +10 · 행운 +4% · 가구 4단계' },
  { id: 'room4', name: '펜트하우스', price: 600000, stat: { charm: 20, luck: 8, guts: 20 }, desc: '매력 +20 · 행운 +8% · 배짱 +20' },
];
// 주인공 스탯 — 가구 · 옷 · 차 · 집 · 유물이 올린다
const STATS = [
  ['stamina', '체력', '하루에 할 수 있는 판 수. 복권 한 번에 1, 알바에 2.'],
  ['luck', '행운', '모든 당첨 확률에 곱해진다.'],
  ['guts', '배짱', '한 번에 걸 수 있는 돈(한도)이 그만큼 늘어난다.'],
  ['charm', '매력', '암시장 값을 깎고(1당 1%, 30%까지) 세금을 줄인다(1당 1.5%, 절반까지).'],
];
// 옷장 — kind: acc 장신구 · outfit 옷 한 벌(가장 좋은 옷이 주인공 모습을 바꾼다, lv = 모습 단계)
const FASHION = [
  { id: 'cap', name: '야구 모자', price: 3000, stat: { charm: 2 }, desc: '매력 +2', kind: 'acc' },
  { id: 'sneakers', name: '흰 운동화', price: 6000, stat: { charm: 3 }, desc: '매력 +3', kind: 'acc' },
  { id: 'casual', name: '캐주얼 한 벌', price: 15000, stat: { charm: 5 }, desc: '매력 +5 · 차림이 바뀐다', kind: 'outfit', lv: 1 },
  { id: 'bag', name: '가죽 가방', price: 15000, stat: { charm: 5 }, desc: '매력 +5', kind: 'acc' },
  { id: 'sunglasses', name: '선글라스', price: 20000, stat: { guts: 10 }, desc: '배짱 +10', kind: 'acc' },
  { id: 'watch', name: '손목시계', price: 25000, stat: { guts: 10 }, desc: '배짱 +10', kind: 'acc' },
  { id: 'perfume', name: '향수', price: 30000, stat: { charm: 6 }, desc: '매력 +6', kind: 'acc' },
  { id: 'shoes', name: '구두', price: 40000, stat: { charm: 6 }, desc: '매력 +6', kind: 'acc' },
  { id: 'suit', name: '정장 한 벌', price: 60000, stat: { charm: 10, guts: 10 }, desc: '매력 +10 · 배짱 +10 · 차림이 바뀐다', kind: 'outfit', lv: 2 },
  { id: 'necklace', name: '금목걸이', price: 80000, stat: { guts: 20 }, desc: '배짱 +20', kind: 'acc' },
  { id: 'ring', name: '보석 반지', price: 150000, stat: { luck: 6 }, desc: '행운 +6%', kind: 'acc' },
  { id: 'luxury', name: '명품 한 벌', price: 250000, stat: { charm: 15, payout: 5 }, desc: '매력 +15 · 당첨금 +5% · 차림이 바뀐다', kind: 'outfit', lv: 3 },
  { id: 'luxwatch', name: '명품 시계', price: 300000, stat: { guts: 30 }, desc: '배짱 +30', kind: 'acc' },
];
const OUTFITS = ['jersey', 'casual', 'suit', 'luxury'];
// 차 — 한 대만 탄다(더 좋은 차를 사면 바뀐다). stat은 그 차의 값 전부
const CARS = [
  { id: 'bike', name: '낡은 자전거', price: 8000, stat: { wage: 30 }, desc: '알바 일당 +30%' },
  { id: 'scooter', name: '배달 스쿠터', price: 30000, stat: { wage: 30, stamina: 1 }, desc: '알바 일당 +30% · 체력 +1' },
  { id: 'minicar', name: '중고 경차', price: 80000, stat: { stamina: 1, guts: 15 }, desc: '체력 +1 · 배짱 +15' },
  { id: 'sedan', name: '세단', price: 180000, stat: { stamina: 1, guts: 25, charm: 5 }, desc: '체력 +1 · 배짱 +25 · 매력 +5' },
  { id: 'sports', name: '스포츠카', price: 400000, stat: { stamina: 2, guts: 40, charm: 10 }, desc: '체력 +2 · 배짱 +40 · 매력 +10' },
  { id: 'supercar', name: '슈퍼카', price: 1000000, stat: { stamina: 2, guts: 60, charm: 20, luck: 5 }, desc: '체력 +2 · 배짱 +60 · 매력 +20 · 행운 +5%' },
];
// 단골 등급 — 그 가게에서 논 횟수로 오른다. 등급마다 걸 수 있는 돈이 한도의 25 · 50 · 75 · 100%
const REG_NEED = [0, 4, 10, 20], REG_FACTOR = [0.25, 0.5, 0.75, 1];
const REG_NAMES = { p: '파워볼', h: '경마장', l: '로또', n: '연금복권', m: '거래소' };
const LOTTO_LINES_BY_LV = [2, 3, 4, 5];
const ASSET_LV = { a_index: 1, a_gold: 1, a_fx: 2, a_oil: 3, a_coin: 4 };
// 세금 — 지난번 낸 뒤로 도박 · 거래소에서 번 순이익에 매긴다. 2주차부터 수요일 밤, 4주차부터는 토요일 밤에도
const TAX_RATE = [0, 0.05, 0.10, 0.15, 0.20], TAX_RATE_MAX = 0.25;
// 운세 뽑기 — 하루 한 번. w = 나올 비중
const OMIKUJI = [
  { id: 'great', name: '대길', w: 8, text: '「온천 여행권 당첨」 내일은 온천에서 시작한다. 체력 +2, 행운 +15%.' },
  { id: 'good', name: '길', w: 22, text: '「뜻밖의 손이 돕는다」 쪽지 뒤에 뭔가 붙어 있다.' },
  { id: 'mid', name: '중길', w: 25, text: '「오늘은 되는 날」 오늘 하루 행운 +10%.' },
  { id: 'flat', name: '평', w: 25, text: '「오늘은 집에 있는 것이 길하다」 이미 나왔는데.' },
  { id: 'bad', name: '흉', w: 15, text: '「숫자 4를 멀리하라」 오늘 하루 행운 -5%. 기분 탓이다. 아마도.' },
  { id: 'worst', name: '대흉', w: 5, text: '「주머니를 살피라」 …주머니에 구멍이 나 있었다.' },
];

// 효과음 — 자리 이름: { files: [assets/sfx/ 안의 파일…], gain: 크기(기본 0.8), gap: 연달아 날 때 최소 간격(ms) }. 적지 않은 자리는 합성 소리로 난다.
// 자리: click back deny buy coin scratch reveal tick ball win bigwin lose night morning stamp gallop horn
// 소리는 사용자가 공방 사운드 탭에서 듣고 고른다(2026-11-24 「내가 고를테니」) — 고른 것만 tools/import-sfx.sh 목록과 여기에 적는다.
const SFX_FILES = {};
// 배경음 — assets/bgm/ 안의 파일 이름. 비어 있으면 그 자리는 소리 없이 간다
const BGM_TRACKS = { title: ['three-red-hearts.ogg'], day: ['jesters-distraction.ogg'], night: ['sanctuary.ogg'], won: ['go.ogg'], over: ['out-of-time.ogg'] };   // 여러 곡을 적으면 요일마다 돌아간다
// 들어 있는 곡 전부(설정의 「배경음 고르기」에서 자리마다 바꿔 들을 수 있다). { file, name }
const BGM_LIBRARY = [
  { file: 'jesters-distraction.ogg', name: "Jester's Distraction" },
  { file: 'three-red-hearts.ogg', name: 'Three Red Hearts' }, { file: 'penguin-town.ogg', name: 'Penguin Town' }, { file: 'rabbit-town.ogg', name: 'Rabbit Town' },
  { file: 'candy.ogg', name: 'Candy' }, { file: 'puzzle-pieces.ogg', name: 'Puzzle Pieces' }, { file: 'sanctuary.ogg', name: 'Sanctuary' },
  { file: 'go.ogg', name: 'Go' }, { file: 'out-of-time.ogg', name: 'Out of Time' },
];   // Abstraction FREE Music Loop Bundle, CC0 — assets/bgm/LICENSE.md
const BGM_SLOTS = [['title', '타이틀'], ['day', '낮(거리 · 복권)'], ['night', '밤(추첨 · 결산)'], ['won', '완납'], ['over', '파산']];

// 내 방 — 돈으로 사는 가구. 능력치가 붙고 판이 끝날 때까지 간다. stat: luck(%) · stamina · wage(%) · relicSlot · cheatSlot · limit(%) · payout(%). tier = 필요한 집 단계, opens = 사면 열리는 곳
const ROOM = [
  { id: 'plant', name: '네잎클로버 화분', price: 5000, stat: { luck: 3 }, desc: '행운 +3%', tier: 0, pos: [96, 74] },
  { id: 'coffee', name: '믹스커피', price: 8000, stat: { wage: 50 }, desc: '알바 일당 +50%', tier: 0, pos: [188, 132] },
  { id: 'mattress', name: '푹신한 침대', price: 20000, stat: { stamina: 1 }, desc: '하루 체력 +1', tier: 1, pos: [110, 122] },
  { id: 'monitors', name: '컴퓨터 수리', price: 30000, stat: { guts: 10 }, desc: '거래소 개방 · 배짱 +10', opens: 'market', tier: 1, pos: [182, 66] },
  { id: 'moneytree', name: '금전수', price: 25000, stat: { luck: 5 }, desc: '행운 +5%', tier: 1, pos: [46, 70] },
  { id: 'safe', name: '중고 금고', price: 40000, stat: { relicSlot: 1 }, desc: '유물 칸 +1', tier: 2, pos: [4, 122] },
  { id: 'chair', name: '안마 의자', price: 60000, stat: { stamina: 1 }, desc: '하루 체력 +1', tier: 2, pos: [244, 122] },
  { id: 'painting', name: '호랑이 그림', price: 80000, stat: { luck: 7 }, desc: '행운 +7%', tier: 2, pos: [28, 10] },
  { id: 'drawer', name: '비밀 서랍장', price: 100000, stat: { cheatSlot: 1 }, desc: '치트 칸 +1', tier: 3, pos: [64, 122] },
  { id: 'toad', name: '금두꺼비', price: 150000, stat: { payout: 10 }, desc: '모든 당첨금 +10%', tier: 3, pos: [118, 70] },
  { id: 'aquarium', name: '아로와나 어항', price: 200000, stat: { luck: 10 }, desc: '행운 +10%', tier: 3, pos: [250, 70] },
  { id: 'chandelier', name: '샹들리에', price: 300000, stat: { relicSlot: 1 }, desc: '유물 칸 +1', tier: 3, pos: [130, 0] },
];

const HOWTO = [
  ['목표', '통장에 만 원, 첫 복권 당첨금 2만 원으로 시작합니다. <b>일요일 밤</b>마다 사채업자가 찾아와 그 주 목표 금액을 걷어 갑니다. 못 내면 끝입니다. <b>5주</b>를 버티면 빚을 다 갚습니다.'],
  ['하루', '하루 체력은 <b>5</b>. 복권 한 번에 체력 1, 알바는 체력 2가 듭니다. 체력을 다 쓰면 <b>하루 마치기</b>를 누르세요. 건 돈에는 <b>1회 한도</b>가 있고, 주차가 오를수록 한도와 목표가 함께 커집니다.'],
  ['추첨 요일', '<b>목요일 밤</b>에 연금복권, <b>토요일 밤</b>에 로또를 추첨합니다. 경마장은 <b>금 · 토 · 일</b>에만 엽니다.'],
  ['돈이 떨어지면', '<b>사채 사무실</b>에서 빌릴 수 있습니다. 빌린 돈에 이자가 붙어 그 주 목표에 얹힙니다. 손쓸 수 없으면 하루 마치기에서 <b>주말까지 넘기기</b>를 고르세요.'],
  ['차례로 열린다', '1주차는 <b>긁는 복권 · 로또 · 내 방</b>만 엽니다. 2주차에 <b>파워볼 · 연금복권 · 사채</b>, 3주차에 <b>경마장</b>이 열립니다. <b>거래소</b>는 반지하로 이사해 컴퓨터를 고치면 열립니다.'],
  ['뽑기판 · 야바위', '<b>문방구 뽑기판</b>은 50칸짜리 종이판입니다. 남은 상품이 다 보이니, 칸이 줄었는데 1등이 남았으면 노릴 때입니다(하루 3칸, 체력 안 듦). <b>야바위 아저씨</b>는 가끔 거리에 나옵니다. 매력이 높으면 빈 컵 하나를 열어 주는데, 그때는 바꾸는 쪽이 유리합니다.'],
  ['따블 · 빙고 · 패자부활', '당첨 직후 <b>따블 승부</b>로 반반에 두 배를 걸 수 있습니다(3번까지). 한 판 할 때마다 <b>행운 번호</b>가 나와 주간 빙고판에 찍히고, 줄이 서면 바로 상금입니다. 꽝은 <b>패자부활 응모권</b>이 되어 일요일 밤 결산 직전에 추첨합니다.'],
  ['운빨 장치', '<b>리치</b>(같은 금액 둘), <b>보너스 칸</b>(×2 · 한 장 더 · 도장), <b>황금 복권</b>(당첨금 3배), <b>누적 잭팟</b>(꽝이 쌓이다 한 번에), <b>피버 타임</b>(3연속 당첨 뒤 3판), <b>오늘의 도전</b>이 있습니다.'],
  ['긁는 복권', '복권방에는 늘 다섯 장이 걸립니다. 싼 두 장은 잘 맞고, 살 때마다 찍히는 도장이 모이면 <b>비싼 석 장</b>이 차례로 열립니다. 비싼 복권은 <b>한 묶음에 남은 당첨</b>이 공개되니, 큰 당첨이 남고 장수가 줄었을 때 노리세요.'],
  ['판갈이', '<b>두 주마다</b>(1 · 3 · 5주차 …) 복권방이 통째로 바뀝니다. 값과 당첨금이 함께 커지고, 도장은 새 가게에서 다시 모읍니다(지난 도장 4개마다 1개는 들고 갑니다).'],
  ['스탯 · 단골 · 세금', '주인공 스탯은 <b>체력 · 행운 · 배짱 · 매력</b>. 가구 · 옷 · 차 · 집이 올립니다. 가게마다 <b>단골 등급</b>이 있어 자주 갈수록 한 번에 걸 수 있는 돈이 커집니다. 2주차부터 <b>수요일 밤</b>(4주차부터는 토요일 밤에도) 번 돈에 <b>세금</b>이 붙습니다.'],
  ['거래소 · 내 방', '<b>거래소</b> 포지션은 밤마다 값이 움직이고 일요일 밤에 자동으로 정리됩니다. <b>내 방</b> 가구는 능력치(행운 · 체력 · 유물 칸)가 붙고 판이 끝날 때까지 갑니다. 이사를 가면 더 좋은 가구가 열립니다.'],
  ['확률 조작', '진짜 확률로는 못 이깁니다. <b>암시장</b>에서 유물(계속 가는 효과)과 치트(한 번 쓰는 물건)를 사서 확률을 내 쪽으로 기울이세요. 화면의 확률은 조작이 반영된 <b>지금 확률</b>입니다.'],
];
