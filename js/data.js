// 럭키 위크 — 데이터 표(숫자 · 이름 · 설명). 규칙 코드는 core.js.
'use strict';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const K_TABLE = [1, 4, 15, 60, 250];          // 주차별 판 크기(목표 · 한도 · 가격이 이 배수를 따른다)
const FINAL_WEEK = 5;                          // 5주를 넘기면 완납(승리). 그 뒤는 무한 모드
const TARGETS = [20000, 65000, 280000, 1500000, 8000000];   // 주차별 목표(6주부터는 4배씩)
const BASE_LIMIT = 2000;                       // 1회 구매 한도
const START_MONEY = 10000;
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
  { id: 'ledger', b: 'relic-a', name: '이중 장부', rar: 'r', tag: 'g', desc: '주간 목표 금액 <b>-15%</b>.' },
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

// 긁는 복권 — 등급은 주차가 오를 때마다 하나씩 열린다. 값 = 1,000원 × 그 주차 판 크기
const TICKETS = [
  { id: 't_coin', name: '동전 한 닢', hue: 'copper' },
  { id: 't_clover', name: '세잎클로버', hue: 'green' },
  { id: 't_pig', name: '황금 돼지', hue: 'amber' },
  { id: 't_crown', name: '왕관', hue: 'plum' },
  { id: 't_black', name: '블랙 다이아', hue: 'ink' },
];
// [배수, 확률] — 기본 환수율 약 82%, 당첨 확률 약 32%
const SCRATCH_TABLE = [[1, 0.18], [2, 0.09], [5, 0.035], [10, 0.012], [30, 0.0025], [100, 0.0005], [1000, 0.00004]];

const LOTTO_BASE_POOL = 45;
const LOTTO_PRIZE = { 3: 5, 4: 50, 5: 1000, 6: 100000 };   // 줄 값의 배수
const LOTTO_LINES = 5;

const PENSION_TICKETS = 2;
// 끝에서부터 맞은 자리 수 → 보상
const PENSION_PRIZE = { 1: { mult: 1 }, 2: { mult: 10 }, 3: { daily: 2 }, 4: { daily: 20 } };

const PB_PAY = { side: 1.95, num: 8 };

const HORSE_NAMES = ['번개돌이', '월급루팡', '칼퇴근', '로또한방', '치킨런', '한강뷰', '존버왕', '떡상', '풀매수', '야근싫어', '인생역전', '금수저', '흑진주', '백설기', '대박이', '불금질주', '통장잔고', '막차', '새벽배송', '김밥천국'];
const HORSE_TAKEOUT = 0.85;

const WORK_WAGE = 3000;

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

// 내 방 — 돈으로 사는 가구. 능력치가 붙고 판이 끝날 때까지 간다. stat: luck(%) · stamina · wage(%) · relicSlot · cheatSlot · limit(%) · payout(%)
const ROOM = [
  { id: 'plant', name: '네잎클로버 화분', price: 6000, stat: { luck: 3 }, desc: '행운 +3%', pos: [4, 70] },
  { id: 'coffee', name: '믹스커피', price: 12000, stat: { wage: 50 }, desc: '알바 일당 +50%', pos: [186, 126] },
  { id: 'mattress', name: '푹신한 침대', price: 40000, stat: { stamina: 1 }, desc: '하루 체력 +1', pos: [126, 122] },
  { id: 'moneytree', name: '금전수', price: 80000, stat: { luck: 5 }, desc: '행운 +5%', pos: [60, 70] },
  { id: 'safe', name: '중고 금고', price: 150000, stat: { relicSlot: 1 }, desc: '유물 칸 +1', pos: [4, 122] },
  { id: 'chair', name: '안마 의자', price: 300000, stat: { stamina: 1 }, desc: '하루 체력 +1', pos: [244, 122] },
  { id: 'monitors', name: '모니터 세 대', price: 450000, stat: { limit: 25 }, desc: '1회 한도 +25%', pos: [182, 66] },
  { id: 'painting', name: '호랑이 그림', price: 700000, stat: { luck: 7 }, desc: '행운 +7%', pos: [28, 10] },
  { id: 'drawer', name: '비밀 서랍장', price: 900000, stat: { cheatSlot: 1 }, desc: '치트 칸 +1', pos: [64, 122] },
  { id: 'toad', name: '금두꺼비', price: 1500000, stat: { payout: 10 }, desc: '모든 당첨금 +10%', pos: [118, 70] },
  { id: 'aquarium', name: '아로와나 어항', price: 3000000, stat: { luck: 10 }, desc: '행운 +10%', pos: [250, 70] },
  { id: 'chandelier', name: '샹들리에', price: 5000000, stat: { relicSlot: 1 }, desc: '유물 칸 +1', pos: [130, 0] },
];

const HOWTO = [
  ['목표', '만 원으로 시작합니다. <b>일요일 밤</b>마다 사채업자가 찾아와 그 주 목표 금액을 걷어 갑니다. 못 내면 끝입니다. <b>5주</b>를 버티면 빚을 다 갚습니다.'],
  ['하루', '하루 체력은 <b>5</b>. 복권 한 번에 체력 1, 알바는 체력 2가 듭니다. 체력을 다 쓰면 <b>하루 마치기</b>를 누르세요. 건 돈에는 <b>1회 한도</b>가 있고, 주차가 오를수록 한도와 목표가 함께 커집니다.'],
  ['추첨 요일', '<b>목요일 밤</b>에 연금복권, <b>토요일 밤</b>에 로또를 추첨합니다. 경마장은 <b>금 · 토 · 일</b>에만 엽니다.'],
  ['돈이 떨어지면', '<b>사채 사무실</b>에서 빌릴 수 있습니다. 빌린 돈에 이자가 붙어 그 주 목표에 얹힙니다. 손쓸 수 없으면 하루 마치기에서 <b>주말까지 넘기기</b>를 고르세요.'],
  ['거래소 · 내 방', '<b>거래소</b> 포지션은 밤마다 값이 움직이고 일요일 밤에 자동으로 정리됩니다. <b>내 방</b> 가구는 능력치(행운 · 체력 · 유물 칸)가 붙고 판이 끝날 때까지 갑니다.'],
  ['확률 조작', '진짜 확률로는 못 이깁니다. <b>암시장</b>에서 유물(계속 가는 효과)과 치트(한 번 쓰는 물건)를 사서 확률을 내 쪽으로 기울이세요. 화면의 확률은 조작이 반영된 <b>지금 확률</b>입니다.'],
];
