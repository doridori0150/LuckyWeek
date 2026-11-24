// 럭키 위크 — 데이터 표(숫자 · 이름 · 설명). 규칙 코드는 core.js.
// 주차 개방 · 목표 · 판 크기처럼 흐름을 정하는 숫자는 js/flow.js(FLOW)에 있고 편집기(tools/flow)가 고친다.
'use strict';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const K_TABLE = FLOW.kTable;        // 처음 몇 주의 판 크기(목표 · 한도 · 가격이 이 배수를 따른다). 그 뒤는 주마다 FLOW.kGrow배
const FINAL_WEEK = FLOW.finalWeek;            // 1년(52주)을 넘기면 끝. 그 뒤는 무한 모드
// 장 결산 — 이 주를 넘기면 한 장이 끝난다(멸치 덤, 끝낼지 이어 갈지 고른다). who = 그 장에서 일요일마다 돈을 받아 가는 사람
const CHAPTERS = [
  { name: '사채 완납', who: '사채업자', text: '사채업자의 장부에서 이름이 지워졌다.', next: '이제 고시원을 벗어날 차례다. 집주인이 보증금을 부른다.', fish: 5 },
  { name: '봄 결산', who: '집주인', text: '석 달을 버텼다. 통장에 처음으로 목돈이 찍혔다.', next: '복권방 주인이 가게를 내놓는다고 한다. 권리금이 만만치 않다.', fish: 10 },
  { name: '여름 결산', who: '복권방 주인', text: '반년. 이제 동네에서 모르는 사람이 없다.', next: '건물주가 건물을 통째로 팔겠다고 한다.', fish: 20 },
  { name: '가을 결산', who: '건물주', text: '아홉 달. 계약서에 도장을 찍었다.', next: '남은 건 잔금이다. 겨울이 온다.', fish: 30 },
  { name: '1년 결산', who: '은행', text: '1년. 만 원으로 시작해 건물주가 됐다.', next: '', fish: 50 },
].map((c, i) => Object.assign(c, { w: FLOW.chapters[i] })).filter((c) => c.w);
const SEASONS = ['봄', '여름', '가을', '겨울'];
const TARGETS = FLOW.targets;   // 처음 몇 주의 목표. 그 뒤는 판 크기 × FLOW.tRate, 대목 주 FLOW.bossMult배 · 장 결산 주 FLOW.chapMult배
const BASE_LIMIT = 2000;                       // 1회 구매 한도
const START_MONEY = FLOW.startMoney;
const INTRO_WIN = FLOW.introWin;                      // 도입부의 첫 복권 당첨금(건너뛰어도 받는다)
const BASE_STAMINA = 5;
const RELIC_SLOTS = 6;                         // 내 방 가구로 8칸까지
const CHEAT_SLOTS = 3;                         // 내 방 가구로 4칸까지

const RARITY = {
  c: { ko: '일반', w: 60, price: FLOW.relicPrice.c },
  r: { ko: '희귀', w: 32, price: FLOW.relicPrice.r },
  l: { ko: '전설', w: 8, price: FLOW.relicPrice.l },
  x: { ko: '저주', w: 9, price: FLOW.relicPrice.r },   // 저주 유물: 세지만 대가가 있다. 암시장에만 나온다(3주차부터)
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
  // 저주 유물(rar x)
  { id: 'bloodpact', b: 'relic-curse', name: '피의 계약서', rar: 'x', tag: 'g', desc: '모든 당첨금 <b>+60%</b>.<br>대가: 하루 체력 <b>−1</b>.' },
  { id: 'devildice', b: 'relic-curse', name: '악마의 주사위', rar: 'x', tag: 'g', desc: '모든 당첨 확률 <b>+25%</b>.<br>대가: 꽝이 날 때마다 1회 한도의 <b>5%</b>를 더 잃는다.' },
  { id: 'greedpot', b: 'relic-curse', name: '탐욕의 항아리', rar: 'x', tag: 'g', desc: '월요일마다 그 주 목표의 <b>15%</b>를 받는다.<br>대가: 주간 목표 <b>+25%</b>.' },
  { id: 'glasswallet', b: 'relic-curse', name: '유리 지갑', rar: 'x', tag: 'g', desc: '1회 한도 <b>2배</b>.<br>대가: 세금 <b>2배</b>.' },
];
// 세트 — 같은 갈래(긁는 복권 · 로또 · 파워볼 · 경마 · 연금복권) 유물을 모으면 그 가게에서 덤이 붙는다. 공통 · 거래소 유물은 세트가 없다
const SETS = { tags: ['s', 'l', 'p', 'h', 'n'], luckAt: 3, luck: 0.1, payAt: 5, pay: 0.25 };
// 빚 등급(다회차) — 사채 완납을 해낼 때마다 한 단계씩 열린다. 등급마다 목표가 무거워지고 멸치를 더 받는다
const HEAT = { max: 5, target: 0.15, fish: 0.25 };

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
// 긁는 복권의 종류(kind) — 칸마다 긁는 맛이 다르다. 확률 · 당첨금은 칸의 table/book이 정하고, 종류는 「어떻게 보여 주나」만 바꾼다
//   match 같은 금액 3개 · lucky 행운 번호와 같은 칸이 당첨 · pick3 아홉 칸 중 세 칸만 긁는다(셋이 같으면 당첨, 보너스 칸 없음) · line 같은 금액 3개가 한 줄
// [이름, 설명, 목록에 쓰는 짧은 이름]
const TICKET_KINDS = { match: ['같은 금액 3개', '같은 금액이 <b>3개</b> 나오면 그 돈을 받는다.', '3개 일치'], lucky: ['행운 번호', '<b>행운 번호</b>와 같은 번호가 나온 칸의 돈을 받는다.', '행운 번호'], pick3: ['세 칸 긁기', '아홉 칸 중 <b>세 칸만</b> 긁는다. 셋이 같으면 당첨. 빨리 끝난다.', '세 칸'], line: ['한 줄 빙고', '같은 금액 3개가 <b>한 줄</b>(가로 · 세로 · 대각선)로 서야 당첨.', '한 줄'] };
// 천장 — 긁는 복권이 need번 연달아 꽝이면 다음 장은 가장 작은 당첨(본전)을 보장한다(작가 2026-11-24)
const PITY = { need: 5 };
const TICKET_SLOTS = [
  { kind: 'match', price: 1, need: 0, table: [[1, 0.30], [2, 0.08], [5, 0.02], [10, 0.006], [30, 0.0015], [100, 0.0003]] },
  { kind: 'lucky', price: 2, need: 0, table: [[1, 0.26], [2, 0.09], [5, 0.022], [10, 0.007], [30, 0.002], [100, 0.0004]] },
  { kind: 'pick3', price: 3, need: 6, book: { n: 60, prizes: [[15, 1], [5, 2], [2, 6], [1, 11]] } },
  { kind: 'line', price: 5, need: 14, book: { n: 60, prizes: [[25, 1], [5, 2], [2, 4], [1, 9]] } },
  { kind: 'match', price: 10, need: 24, book: { n: 60, prizes: [[30, 1], [5, 1], [2, 4], [1, 8]] } },
];
TICKET_SLOTS.forEach((sl, i) => { if (FLOW.ticketNeed[i] != null) sl.need = FLOW.ticketNeed[i]; });
// 판 — BOARD_SPAN주마다 복권방이 통째로 바뀐다(판갈이: 1 · 3 · 5주차 …). b = 그림 묶음, tickets = [이름, 그림, 색]
const BOARD_SPAN = FLOW.boardSpan, BOARD_EARLY = 2, BOARD_SPAN_LATE = FLOW.boardSpanLate;   // 처음 두 판은 BOARD_SPAN주씩, 그 뒤는 BOARD_SPAN_LATE주씩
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

const WORK_WAGE = 1000, WORK_WAGE_STEP = 1000;   // 편의점 일당 = 1,000 + 주차마다 1,000(작가 2026-11-24: 3천 → 1천)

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
const UNLOCK_WEEK = FLOW.unlock;
const VENUES = {
  bank: { name: '은행', new: '마이너스 통장(주 이자 3%)과 예금(주 2%). 사채보다 싸고, 신용을 쌓으면 한도가 는다.', tip: ['<b>마이너스 통장</b>은 사채보다 이자가 훨씬 싸고, 빚을 <b>다음 주로 넘길 수 있다</b>. 다만 장 결산 주에는 다 갚아야 한다.', '<b>신용</b>은 사채나 유예 없이 주를 넘길 때마다 한 단계 오르고, 사채를 쓰면 내려간다. 신용이 높을수록 한도가 크다.', '<b>예금</b>은 주마다 이자가 붙고, 일요일 밤에 돈이 모자라면 알아서 빠져나간다.'] },
  estate: { name: '부동산', new: '가게와 건물을 사 두면 매일 아침 돈이 들어온다. 값도 임대료도 주차를 따라 오른다.', tip: ['여기서 산 것은 <b>판이 끝날 때까지</b> 간다. 값은 지금 주차의 판 크기를 따르니, <b>일찍 살수록 싸다</b>.', '임대료는 <b>매일 아침</b> 들어오고 주차가 오르면 같이 오른다. 일요일 목표에 보태 쓴다.'] },
  downtown: { name: '번화가', new: '사채를 다 갚으면 갈 수 있는 둘째 거리. 판이 큰 가게들이 달마다 문을 연다.' },
  slot: { name: '슬롯머신', new: '체력 1에 세 번 돌린다. 같은 무늬 셋이면 배당, 7이 셋이면 100배.', tip: ['건 돈을 <b>셋으로 나눠 세 번</b> 돌린다. 같은 무늬 <b>셋</b>이 서면 그 무늬의 배당을 받는다.', '무늬마다 <b>지금 확률</b>이 오른쪽에 보인다. 체리가 가장 잘 나오고 7이 가장 크다.'] },
  toto: { name: '스포츠 토토', new: '이번 주 세 경기의 승 · 무 · 패를 찍는다. 금요일 밤에 결과가 난다.', tip: ['경기마다 <b>승 · 무 · 패</b> 가운데 하나를 찍는다. 한 경기만 찍어도 되고, 여러 경기를 묶으면 <b>배당이 곱해진다</b>(다 맞아야 받는다).', '팀 이름 옆 <b>최근 다섯 경기</b>(승 ○ · 무 △ · 패 ×)가 실력의 단서다. <b>금요일 밤</b>에 결과가 난다.'] },
  bj: { name: '블랙잭', new: '딜러보다 21에 가까우면 1.9배. 처음 두 장이 21이면 2.2배.', tip: ['카드 합이 <b>21</b>에 가까운 쪽이 이긴다. 21을 넘으면 진다. 그림 카드는 10, A는 1이나 11.', '<b>히트</b>는 한 장 더, <b>스탠드</b>는 멈춤, <b>더블</b>은 판돈을 두 배로 걸고 딱 한 장만 받는다. 딜러는 17이 될 때까지 받는다.', '<b>행운</b>이 높으면 21을 넘길 카드를 한 번 다시 뽑아 준다.'] },
  punch: { name: '문방구 뽑기판', new: '50칸 종이판. 남은 상품이 다 보인다. 하루 3칸, 체력 안 듦.', tip: ['칸 하나를 뜯으면 그 자리에서 상품이 나온다. <b>남은 상품</b>이 오른쪽에 다 보인다.', '밤마다 동네 애들이 몇 칸씩 뜯어 간다. 칸이 줄었는데 1등이 남았으면 노릴 때다.', '하루에 <b>3칸</b>까지. 체력은 들지 않는다. 월요일에 새 판이 걸린다.'] },
  double: { name: '따블 승부', new: '당첨 직후 반반에 두 배를 건다. 3번까지 이어 갈 수 있다.' },
  yabawi: { name: '야바위 아저씨', new: '가끔 거리에 나온다. 컵 셋 중 하나. 매력이 높으면 힌트를 흘린다.' },
  bingo: { name: '주간 빙고', new: '한 판 할 때마다 행운 번호가 나온다. 줄이 서면 바로 상금.' },
  scratch: { name: '긁는 복권', tip: ['복권을 사서 은박을 <b>드래그로 긁는다</b>. 같은 금액이 <b>3개</b> 나오면 그 돈을 받는다.', '살 때마다 <b>도장</b>이 찍힌다. 도장이 모이면 더 비싼 복권이 열린다.', '도장으로 여는 복권은 <b>한 묶음에 남은 당첨</b>이 보인다. 큰 당첨이 남았는데 장수가 줄었으면 노릴 때다.', '두 주마다 <b>복권방이 통째로 바뀐다</b>(판갈이). 값도 당첨금도 커지고, 도장은 새 가게에서 다시 모은다.', '꽝이 날 때마다 <b>누적 잭팟</b>이 쌓인다. 가끔 <b>보너스 칸</b>이 숨어 있고, <b>황금 복권</b>이 나오면 당첨금이 3배다.'] },
  lotto: { name: '로또', tip: ['번호 <b>6개</b>를 골라 한 줄을 산다. <b>토요일 밤</b>에 추첨한다.', '3개부터 당첨이다. 한 주에 살 수 있는 줄 수가 정해져 있다.'] },
  job: { name: '편의점 알바', tip: [] },
  omikuji: { name: '운세 뽑기', tip: [] },
  shop: { name: '암시장', new: '암표로 팩을 사서 뜯는 곳. 유물 · 치트 · 자격증이 나온다.', tip: ['암시장은 돈이 아니라 <b>암표</b>를 받는다. 암표는 주를 넘길 때, 오늘의 도전 · 의뢰 · 라이벌 · 잭팟으로 번다.', '<b>팩</b>을 사면 그 자리에서 뜯고, 나온 것 가운데 고른다. <b>유물</b>은 계속 효과가 가고 <b>치트</b>는 한 번 쓰면 사라진다. <b>자격증</b>은 갈래 숙련을 올린다.', '물건은 매일 바뀐다. 가진 유물은 아랫줄에서 눌러 암표로 되팔 수 있다.'] },
  pb: { name: '파워볼', new: '빨간 공 숫자를 맞히는 즉석 추첨. 홀짝은 절반 확률에 1.95배.', tip: ['<b>홀/짝</b>, <b>언더/오버</b>, <b>숫자 하나</b> 중에 걸고 바로 추첨한다.', '단추마다 배당과 <b>지금 확률</b>이 보인다. 거는 돈은 1회 한도까지.'] },
  pension: { name: '연금복권', new: '목요일 밤 추첨. 끝 세 자리를 맞히면 매일 돈이 들어온다.', tip: ['번호 <b>네 자리</b>를 정해 산다. <b>목요일 밤</b>에 추첨한다.', '<b>끝자리부터</b> 이어서 맞은 자리 수로 당첨. 세 자리부터는 매일 받는 연금이다.'] },
  room: { name: '내 방', new: '가구를 들이면 행운 · 체력 · 유물 칸이 는다.', tip: ['지금은 고시원 한 칸. 가구마다 <b>능력치</b>가 붙고 이번 판이 끝날 때까지 간다.', '<b>이사</b>를 가면 방이 넓어지고 더 좋은 가구가 열린다. 반지하부터는 <b>컴퓨터를 고칠</b> 수 있고, 고치면 거래소가 열린다.'] },
  loan: { name: '사채 사무실', new: '돈이 떨어지면 빌릴 수 있다. 이자가 붙어 그 주 목표에 얹힌다.', tip: [] },
  race: { name: '경마장', new: '금 · 토 · 일에 연다. 1착 말을 맞히면 배당만큼 받는다.', tip: ['말 하나를 골라 <b>1착</b>에 건다. 배당이 높을수록 이길 가능성은 낮다.', '배당에는 말의 <b>오늘 컨디션</b>이 들어 있지 않다. 그걸 아는 유물이 있다.'] },
  market: { name: '거래소', new: '선물 · FX · 코인. 포지션을 잡으면 밤마다 값이 움직인다.', tip: ['종목을 골라 <b>롱</b>(오르면 번다)이나 <b>숏</b>(내리면 번다)을 잡는다.', '값은 <b>밤마다</b> 움직인다. 정리는 언제든 공짜, 일요일 밤에는 자동으로 정리된다.'] },
};
// 길잡이(첫 판 첫 주) — target은 거리 카드 id. 도우미 고양이 복이가 하는 말이다
const TUT_STEPS = [
  { target: 'scratch', text: '먼저 <b>긁는 복권</b>부터다냥. 한 장 사서 긁어 봐.' },
  { target: 'job', text: '<b>편의점 알바</b>는 잃을 일이 없는 돈이야. 목요일부터는 일당 대신 <b>물건</b>(치트)으로 받을 수도 있다냥.' },
  { target: 'lotto', text: '<b>로또</b>는 토요일 밤에 추첨해. 한 줄 사 둬라냥.' },
  { target: 'end', text: '체력을 다 쓰면 <b>하루 마치기</b>. 일요일 밤에 목표 금액을 낸다냥.' },
];
// 컷신 — 한 컷씩, 글은 한 줄씩 넘긴다. art = assets/cut/<art>/<art>.png(없으면 ico 아이콘으로 대신), fx = 컷이 뜰 때 연출(flicker · shake · flash)
// lines: 글자열이면 해설, { who: 'boki' | 'me', pose, t }면 대사(boki = 도우미 고양이 복이, pose = assets/mascot/boki/<pose>.png)
const CUTS = {
  // 첫 복권을 사기 전
  intro: [
    { art: 'room', ico: ['room', 'monitors'], fx: 'flicker', lines: ['고시원 한 칸. 백수 3년 차.', '…컴퓨터가 켜지지 않는다.'] },
    { art: 'bill', ico: ['ui', 'debt'], fx: 'shake', lines: ['수리비 3만 원. 통장에는 만 원.', '거기다 일요일까지 갚을 돈이 <b>4만 원</b>.'] },
    { art: 'flyer', ico: ['venue', 'scratch'], lines: ['라면이라도 사러 나온 길, 전봇대의 전단지가 눈에 들어온다.', '<b>「즉석복권 — 긁으면 바로!」</b>', '속는 셈 치고, 천 원짜리 한 장.'] },
  ],
  // 첫 복권이 당첨된 뒤 — 고양이를 만나고 방으로 돌아간다
  after: [
    { art: 'win', ico: ['play', 't_coin'], fx: 'flash', lines: ['<b>2만 원!</b>', '…이거다. 이걸로 빚도 갚고, 컴퓨터도 고친다.'] },
    { art: 'cat', ico: ['venue', 'scratch'], lines: [
      { who: 'boki', pose: 'idle', t: '방금 그거, 네 운인 줄 알지?' },
      { who: 'me', t: '(고양이가… 말을 한다.)' },
      { who: 'boki', pose: 'happy', t: '난 <b>복이</b>. 이 복권방 앞에서 사는 고양이다냥.' },
      { who: 'boki', pose: 'point', t: '운은 기다리는 게 아니야. <b>만드는 거</b>지. 방법은 내가 알려 줄게.' },
    ] },
    { art: 'home', ico: ['room', 'monitors'], lines: [
      { who: 'boki', pose: 'shock', t: '여기가 네 방? …좁다냥.' },
      { who: 'boki', pose: 'idle', t: '뭐, 시작은 다 이래. 첫 주는 <b>복권이랑 알바</b>로 버텨 봐.' },
      { who: 'boki', pose: 'point', t: '한 주를 넘기면 <b>암시장</b>을 알려 줄게. 진짜는 거기서부터다냥.' },
      '일요일 밤까지 4만 원. 이상한 고양이와 일주일이 시작됐다.',
    ] },
  ],
};
// 전화 컷신 — 판에서 전화가 처음 걸려 올 때 한 번. who = 그 장의 빚쟁이(사채업자 · 집주인 …)
const callCuts = (who) => [
  { art: 'phone', ico: ['ui', 'debt'], fx: 'shake', lines: ['토요일 아침. 책상 위에서 휴대폰이 운다.', '…모르는 번호다.'] },
  { art: 'caller', ico: ['ui', 'debt'], lines: [
    { who: 'call', name: who, t: '「나야. 일요일이 코앞인데, 준비는 돼 가나?」' },
    { who: 'me', t: `(…${who}다.)` },
    { who: 'call', name: who, t: '「겁먹지 마. 오늘은 <b>제안</b>을 하나 하려고 걸었으니까.」' },
  ] },
];
// 도우미 고양이 복이 — 방에서 누르면 지금 상황에 맞는 한마디(screens.js bokiLine이 고른다). 여기는 할 말이 없을 때 돌려 쓰는 줄
const BOKI = {
  name: '복이',
  idle: [
    '꽝이 쌓이면 <b>누적 잭팟</b>도 쌓인다냥. 남 좋은 일만은 아니야.',
    '도장을 모으면 비싼 복권이 열려. 비싼 건 <b>남은 당첨</b>이 보인다냥.',
    '<b>알바</b>는 잃을 일이 없는 돈이야. 돈이 바닥났을 땐 그게 제일이다냥.',
    '일할수록 <b>노동 숙련</b>이 올라서 더 좋은 일자리가 열린다냥.',
    '연달아 당첨되면 <b>피버</b>가 온다냥. 그때 몰아서 긁어.',
    '가구는 사 두면 판이 끝날 때까지 간다냥. 방부터 챙겨.',
    '하루 체력은 내일로 안 넘어가. 남기지 말고 쓰고 자라냥.',
  ],
};
// ── 네 갈래 ── 노동 · 복권 · 도박 · 투자. 가게마다 갈래가 있고, 그 갈래에서 놀수록 숙련(판 안에서만)이 오른다
// stat = 그 갈래의 스탯. games = 그 갈래로 세는 판(core.js의 game 글자, job · estate는 따로 센다)
const CATS = {
  work: { name: '노동', stat: 'grit', statName: '성실', games: [], what: '알바 한 번' },
  lotto: { name: '복권', stat: 'luck', statName: '행운', games: ['s', 'l', 'n', 'k'], what: '복권 한 장 · 뽑기 한 칸' },
  gamble: { name: '도박', stat: 'guts', statName: '배짱', games: ['p', 'h', 'z', 't', 'b', 'y'], what: '도박 한 판' },
  invest: { name: '투자', stat: 'eye', statName: '안목', games: ['m'], what: '거래소 포지션 · 부동산 구입(5)' },
};
const CAT_XP = [0, 4, 10, 20, 35, 55];   // 숙련 1~6단계에 필요한 횟수
// 숙련 한 단계마다 오르는 갈래 스탯: 성실 +15 · 복권 당첨 확률 +3% · 도박 한도 +10% · 안목 +10
const CAT_STEP = { work: 15, lotto: 0.03, gamble: 0.1, invest: 10 };
// 테크트리 — 갈래마다 숙련 1~6단계에서 열리는 것(글은 화면용, 효과는 core.js가 단계 수로 본다)
const TECH = {
  work: ['편의점 알바', '카페 알바(일당 1.6배)', '노가다(일당 3.2배 · 체력 3)', '대리운전(일당 2.4배 · 체력 1)', '투잡: 하루 알바 +1번', '반장: 일당 +50%'],
  lotto: ['긁는 복권 · 로또', '복권 당첨 확률 +3%(단계마다)', '로또 한 줄 더', '뽑기판 하루 한 칸 더', '황금 복권 2배 자주', '누적 잭팟 확률 +50%'],
  gamble: ['파워볼 · 야바위', '도박 한도 +10%(단계마다)', '따블 승부 한 번 더', '야바위 힌트 +10%', '도박 당첨금 +10%', '단골 등급이 하나씩 높게'],
  invest: ['거래소 · 부동산', '안목 +10(단계마다): 임대료 · 배당 · 거래 이익', '부동산 값 −10%', '거래소 수수료 없음', '거래소 포지션 한도 1.5배', '임대료 +25%'],
};
// 일자리 — lv = 노동 숙련 몇 단계에서 열리나, wage = 편의점 일당의 몇 배, cost = 체력
const JOBS = [
  { id: 'cvs', name: '편의점 알바', lv: 1, wage: 1, cost: 2, desc: '계산대를 지킨다' },
  { id: 'cafe', name: '카페 알바', lv: 2, wage: 1.6, cost: 2, desc: '커피를 내린다' },
  { id: 'site', name: '노가다', lv: 3, wage: 3.2, cost: 3, desc: '벽돌을 나른다. 많이 주지만 힘들다' },
  { id: 'driver', name: '대리운전', lv: 4, wage: 2.4, cost: 1, desc: '밤길을 달린다. 힘이 덜 든다' },
];

// 암시장 — 팩으로 판다(뜯어서 나온 것 가운데 고른다, 작가 2026-11-25). type: relic 유물 · cheat 치트 · cert 자격증
// show = 나오는 장수, pick = 고르는 장수, price = 값(암표 — 돈이 아니다), w = 진열될 가중치
const PACKS = [
  { id: 'relic', type: 'relic', name: '유물 팩', show: 3, pick: 1, price: 6, w: 60, desc: '유물 <b>3개</b> 중 하나를 고른다' },
  { id: 'relicL', type: 'relic', name: '큰 유물 팩', show: 5, pick: 1, price: 10, w: 25, desc: '유물 <b>5개</b> 중 하나를 고른다' },
  { id: 'cheat', type: 'cheat', name: '치트 팩', show: 3, pick: 1, price: 2, w: 60, desc: '치트 <b>3개</b> 중 하나를 고른다' },
  { id: 'cheatL', type: 'cheat', name: '큰 치트 팩', show: 4, pick: 2, price: 4, w: 25, desc: '치트 <b>4개</b> 중 둘을 고른다' },
  { id: 'cert', type: 'cert', name: '자격증 팩', show: 3, pick: 1, price: 3, w: 50, desc: '자격증 <b>3장</b> 중 하나 — 갈래 숙련이 바로 오른다' },
];
// 암표 — 암시장에서만 쓰는 재화(작가 2026-11-25: 유물을 돈으로 사면 돈이 불어나는 만큼 유물이 쏟아져 밸런스를 못 잡는다).
// 버는 곳: 주를 넘길 때(week, 대목 주 +boss, 장 결산 주 +chapter) · 오늘의 도전(mission) · 주간 의뢰(quest) · 라이벌(rival) · 누적 잭팟(jackpot). start = 들고 시작하는 장수
// sell = 유물을 되팔 때 받는 장수(등급별), reroll = 물건 바꾸기 값(바꿀 때마다 +1)
const SCRIP = { name: '암표', start: 0, week: 4, boss: 2, chapter: 6, mission: 1, quest: 3, rival: 2, jackpot: 2, sell: { c: 1, r: 2, l: 4, x: 2 }, reroll: 1 };
const PACK_RARITY = { c: 70, r: 25, l: 3, x: 6 };   // 팩에서 나오는 유물의 등급 가중치(고를 수 있어서 낱개보다 전설을 드물게 둔다)
const SHOP_PACKS = 4;   // 하루에 놓이는 팩 수(유물 · 치트 · 자격증이 하나씩은 꼭 있다)
// 자격증 — 고르면 그 갈래의 숙련이 xp만큼 오른다(판 안에서만)
const CERTS = [
  { id: 'c_barista', cat: 'work', name: '바리스타 자격증', xp: 3 }, { id: 'c_forklift', cat: 'work', name: '지게차 면허', xp: 5 },
  { id: 'c_seller', cat: 'lotto', name: '복권 판매인 교육', xp: 3 }, { id: 'c_stat', cat: 'lotto', name: '확률과 통계 수료증', xp: 5 },
  { id: 'c_dealer', cat: 'gamble', name: '딜러 수료증', xp: 3 }, { id: 'c_poker', cat: 'gamble', name: '포커 교본', xp: 5 },
  { id: 'c_fund', cat: 'invest', name: '투자 상담사', xp: 3 }, { id: 'c_realtor', cat: 'invest', name: '공인중개사', xp: 5 },
];
// 유물 각성 — 업적을 따면 그 유물이 영영 세진다(다음 판에도). [업적 id, 각성한 효과]
const AWAKE = {
  scratcher: ['scratch100', '긁는 복권 당첨금 ×2 → <b>×2.5</b>'],
  horseshoe: ['wins50', '첫 당첨 +50% → <b>+100%</b>'],
  wallet: ['works30', '알바 일당 2배 → <b>3배</b>'],
  collector: ['relics30', '유물 하나당 +4% → <b>+6%</b>'],
  clover: ['seen36', '당첨 확률 +8% → <b>+12%</b>'],
  receipt: ['lose10', '꽝 환불 40% → <b>60%</b>'],
  richer: ['big10', '당첨금 +30% → <b>+45%</b>'],
  cat: ['chatty', '×2가 터질 확률 20% → <b>30%</b>'],
  syndicate: ['lotto1', '로또 +3줄 → <b>+5줄</b>'],
  jockey: ['race20', '내 말이 이길 가능성 ×1.5 → <b>×1.8</b>'],
};
// 이번 주의 계약 — 월요일에 둘 중 하나를 고르거나 넘긴다(from주차부터). 좋은 것과 대가가 한 쌍
const CONTRACT = { from: 2 };
const CONTRACTS = [
  { id: 'bulk', name: '박리다매', good: '긁는 복권 값 −30%', bad: '복권 당첨금 −15%' },
  { id: 'whale', name: '큰손', good: '도박 한도 2배', bad: '꽝 환불이 전부 사라진다', need: 'gamble' },
  { id: 'night', name: '야근 계약', good: '하루 알바 +1번', bad: '하루 체력 −1' },
  { id: 'abstain', name: '금욕 서약', good: '복권 당첨 확률 +15%', bad: '이번 주 도박 가게에 못 간다', need: 'gamble' },
  { id: 'owl', name: '올빼미', good: '하루 체력 +2', bad: '세금 2배', need: 'tax' },
  { id: 'prepay', name: '선금', good: '지금 그 주 목표의 15%를 받는다', bad: '이번 주 목표 +20%' },
  { id: 'frugal', name: '절약 서약', good: '일요일 밤 가진 돈의 10%를 덤으로(목표의 20%까지)', bad: '이번 주 암시장 · 편의점 매대에 못 간다', need: 'shop' },
  { id: 'jackpot', name: '잭팟 계약', good: '누적 잭팟 확률 3배', bad: '복권 당첨금 −20%' },
];
// 편의점 — 알바 자리이자 작은 치트 가게. week주차 day요일(0 = 월)부터: 편의점 알바의 보수를 현금 대신 물건(offer 가운데 하나)으로 받을 수 있고, 매대(shelf)에서 하루 두 개를 판다
// 복이의 응원 — 첫 주에는 복이가 확률을 밀어 준다(컷신의 「방금 그거, 네 운인 줄 알지?」). 초심자의 행운 스킬이 여기에 더해진다
const CHEER = { luck: 0.1, skill: 0.08 };
const CVS = { week: 1, day: 3, shelf: 2, shelfLate: 1, offer: 2 };   // 암시장이 열린 뒤에는 매대가 shelfLate개로 준다

// ── 번화가의 가게들 ──
// 슬롯머신: 한 판 = spins번. table = [배당, 한 번 돌릴 때 확률] (sym과 같은 차례). near = 꽝일 때 둘만 맞는 그림이 나올 가능성
const SLOT = { spins: 3, table: [[2, 0.16], [5, 0.045], [10, 0.014], [25, 0.004], [100, 0.0007]], sym: ['cherry', 'lemon', 'bell', 'star', 'seven'], names: ['체리', '레몬', '종', '별', '7'], near: 0.3 };
// 스포츠 토토: 주마다 games경기, day요일 밤에 결과. margin = 배당에서 떼는 몫(배당 = margin ÷ 진짜 확률)
const TOTO = { games: 3, day: 4, margin: 0.88, maxSlips: 2, teams: ['한강 드래곤즈', '부산 갈매기', '대구 사자단', '인천 고래', '광주 호랑이', '수원 까치', '대전 불새', '울산 범고래', '제주 해녀단', '강릉 커피즈', '춘천 닭갈비즈', '전주 비빔밥스'] };
// 블랙잭: pay = 처음 두 장 21의 배당. luck = 터질 카드를 다시 뽑을 확률 = (행운 배수 − 1) × luck (max까지)
const BJ = { win: 1.9, pay: 2.2, luck: 2, max: 0.4 };   // win = 이겼을 때 배당(가게 몫 5%)

// 은행(번화가) — 사채와 달리 이자가 싸고 빚을 다음 주로 넘길 수 있다. 다만 장 결산 주에는 다 갚아야 한다(그 주 목표에 얹힌다)
//   limit[신용 단계 − 1] = 마이너스 통장 한도(그 주 목표의 몇 배), rate = 주 이자, save = 예금 주 이자, saveCap = 예금 한도(그 주 목표의 몇 배)
//   신용: 사채 · 유예 없이 주를 넘기면 +1, 그 주에 사채를 쓰거나 유예(아홉 목숨 · 연장서)를 받으면 −1
const BANK = { limit: [0.15, 0.25, 0.35, 0.5, 0.7], rate: 0.03, save: 0.02, saveCap: 2 };
// 부동산 · 사업(번화가) — 한번 사면 판이 끝날 때까지 간다. price · income = 그 주 판 크기 기준 1회 한도(BASE_LIMIT × 판 크기)의 몇 배
// income은 매일 아침 들어오고 주차가 오르면 같이 오른다. wage = 알바 일당만큼 더, batch = 긁는 복권 몰아 긁기가 열린다
const ESTATE = [
  { id: 'machine', name: '자동 긁기 기계', price: 8, batch: true, desc: '긁는 복권을 <b>남은 체력만큼 한꺼번에</b> 사서 긁는다', ico: ['ui', 'gear'] },
  { id: 'store', name: '편의점 인수', price: 5, wage: true, desc: '알바생이 대신 선다. 매일 아침 <b>알바 일당</b>만큼 들어온다', spr: ['venue', 'job'] },
  { id: 'shopfront', name: '상가 한 칸', price: 120, income: 2, desc: '매일 아침 임대료 <b>1회 한도 × 2</b>', spr: ['stalls', 'boutique'] },
  { id: 'building', name: '꼬마 빌딩', price: 400, income: 7, desc: '매일 아침 임대료 <b>1회 한도 × 7</b>', spr: ['stalls', 'realtor'] },
];
const BATCH_MAX = 10;   // 몰아 긁기 한 번에 긁는 장수의 끝

// 주간 의뢰 — 월요일마다 동네 사람 하나가 부탁을 한다. 일요일 밤 전에 해내면 사례(그 주 목표 × QUEST.reward)와 그 사람의 호감 ♥. 호감이 giftEvery번 찰 때마다 선물(치트 하나)
const QUESTS = [
  { id: 'q_scr', who: '복권방 주인', text: '긁는 복권 12장 긁기', on: 'scratch', need: 12 },
  { id: 'q_win', who: '복이', text: '당첨 10번', on: 'win', need: 10 },
  { id: 'q_work', who: '편의점 점장', text: '알바 4번 서기', on: 'work', need: 4 },
  { id: 'q_lotto', who: '로또방 할머니', text: '로또 2줄 사기', on: 'lotto', need: 2 },
  { id: 'q_lose', who: '야바위 아저씨', text: '꽝 12번 보기', on: 'lose', need: 12 },
  { id: 'q_omi', who: '운세 가게 무녀', text: '운세 4번 뽑기', on: 'omikuji', need: 4 },
  { id: 'q_max', who: '사채업자', text: '가게 한도를 꽉 채워 3번 걸기', on: 'maxbet', need: 3, week: 2 },
  { id: 'q_kinds', who: '동네 반장', text: '하루에 가게 3곳 돌기를 2번', on: 'kinds3', need: 2, week: 2 },
];
const QUEST = { reward: 0.08, giftEvery: 3 };   // 사례 = 그 주 목표의 8%
// 라이벌 — 주마다 「그 주에 딴 돈」을 겨룬다(계절마다 상대가 바뀐다). 일요일 밤에 이기면 상금(그 주 목표 × prize)과 멸치
// 상대가 한 주에 따는 돈 = 그 주 목표 × lo~hi
const RIVALS = ['동네 당첨왕 박 씨', '경마장 황 사장', '카지노 미스 최', '코인 왕 김 대리'];
const RIVAL = { from: 2, lo: 1.2, hi: 3.6, prize: 0.1, fish: 1 };   // 상금 = 그 주 목표의 10%

// 대목 주(달의 마지막 주)에 붙는 그 주만의 규칙. good = 호재. 다음 대목의 규칙은 미리 보인다
const BOSS_RULES = [
  { id: 'audit', name: '세무조사', desc: '이번 주 세금이 <b>2배</b>다.' },
  { id: 'crack', name: '집중 단속', desc: '이번 주는 <b>치트를 쓸 수 없다</b>.' },
  { id: 'slump', name: '불경기', desc: '모든 당첨금 <b>−20%</b>.' },
  { id: 'flu', name: '독감 유행', desc: '하루 체력 <b>−1</b>.' },
  { id: 'pricey', name: '물가 폭등', desc: '암시장 값 <b>+50%</b>.' },
  { id: 'jinx', name: '삼재', desc: '모든 당첨 확률 <b>−10%</b>.' },
  { id: 'feast', name: '명절 특수', good: true, desc: '누적 잭팟 확률 <b>2배</b>, 황금 복권이 <b>3배</b> 자주 나온다.' },
  { id: 'bonus', name: '상여금 주간', good: true, desc: '알바 일당 <b>2배</b>.' },
];
const BOSS_GOOD = 0.2;   // 대목 주가 호재일 가능성
// 달력 행사 — w = 1년 중 몇째 주(대목 주는 피한다). 그 주 내내 효과가 간다. gift = 월요일 아침에 받는 돈(1회 한도의 몇 배)
const CALENDAR = [
  { w: 7, id: 'blossom', name: '벚꽃 야시장', desc: '야바위 아저씨가 <b>매일</b> 나온다.' },
  { w: 11, id: 'family', name: '가정의 달', desc: '집에서 용돈이 왔다.', gift: 3 },
  { w: 16, id: 'rainy', name: '장마 떨이', desc: '이번 주 암시장 <b>20% 할인</b>.' },
  { w: 20, id: 'vacation', name: '여름 휴가', desc: '이번 주 하루 체력 <b>+1</b>.' },
  { w: 24, id: 'summer', name: '여름 특판 복권', desc: '황금 복권이 <b>3배</b> 자주 나온다.' },
  { w: 29, id: 'chuseok', name: '추석', desc: '떡값이 나왔다. 이번 주 알바 일당 <b>2배</b>.', gift: 4 },
  { w: 33, id: 'derby', name: '가을 대상 경주', desc: '이번 주는 경마장이 <b>매일</b> 연다.' },
  { w: 37, id: 'blackfri', name: '블랙프라이데이', desc: '이번 주 암시장 <b>40% 할인</b>.' },
  { w: 42, id: 'xmas', name: '크리스마스 한정 복권', desc: '긁는 복권 당첨금 <b>+25%</b>.' },
  { w: 43, id: 'rollover', name: '연말 이월 로또', desc: '이번 주 로또 당첨금 <b>3배</b>.' },
  { w: 46, id: 'taxback', name: '연말정산', desc: '올해 낸 세금의 <b>30%</b>를 돌려받는다.' },
  { w: 50, id: 'seollal', name: '설날', desc: '세뱃돈을 받았다. 이번 주 로또 당첨금 <b>2배</b>.', gift: 5 },
];
// 전화 — 토요일 아침, 그 장의 빚쟁이가 제안 셋을 내민다. 하나를 받거나 끊는다(core.js callTake)
const CALL = { chance: 0.6, from: 2 };   // 걸려 올 가능성 / 몇 주차부터
const CALL_OFFERS = [
  { id: 'advance', name: '선이자', desc: (L) => `지금 <b>${wonS(L * 5)}원</b>을 받는다. 다음 주 목표 <b>+${wonS(L * 7)}원</b>.` },
  { id: 'defer', name: '미루기', desc: () => '이번 주 목표 <b>−15%</b>. 깎은 돈의 <b>1.6배</b>가 다음 주 목표에 얹힌다.' },
  { id: 'pawn', name: '담보', desc: () => '유물 하나를 맡긴다(무작위로 사라진다). 이번 주 목표 <b>−30%</b>.', need: () => G.relics.length > 0 },
  { id: 'coin', name: '동전 던지기', desc: () => '앞면이면 이번 주 목표 <b>−25%</b>, 뒷면이면 <b>+25%</b>.' },
  { id: 'overtime', name: '잔업', desc: () => '오늘 체력 <b>+3</b>. 내일은 체력 <b>−2</b>.' },
  { id: 'tipoff', name: '귀띔', desc: (L) => `로또 당첨 번호 <b>2개</b>를 알려 준다. 수수료 <b>${wonS(L * 2)}원</b>.`, need: () => G.money >= baseLimit() * 2 },
];
// ── 영구 성장 ── 판이 끝나도 남는다(META). 멸치 = 주를 넘길 때 · 업적을 딸 때 받는 재화
const FISH = { week: (w) => 2 + Math.floor(w / 4), over: 1, x10: 2, x30: 5, x100: 10 };   // 넘긴 주마다 / 파산 위로 / 그 판 최고 배수 덤
// 고양이 스킬 — branch: tail 꼬리(밑천) · paw 발바닥(운) · whisker 수염(눈치). cost[단계] = 멸치
const SKILL_BRANCH = { tail: ['꼬리', '밑천'], paw: ['발바닥', '운'], whisker: ['수염', '눈치'] };   // 복이 탭의 세 갈래
// 스킬 창의 탭: 복이(위 세 갈래) · 네 갈래 · 섞기
const SKILL_TABS = [['tail', '꼬리 · 밑천'], ['paw', '발바닥 · 운'], ['whisker', '수염 · 눈치'], ['work', '노동'], ['lotto', '복권'], ['gamble', '도박'], ['invest', '투자'], ['mix', '섞기']];
const SKILLS = [
  { id: 'purse', branch: 'tail', name: '쌈짓돈', cost: [3, 5, 8, 12, 18], desc: '시작 돈 <b>+3천 원</b>(단계마다)' },
  { id: 'found', branch: 'tail', name: '주워 온 물건', cost: [10, 25], desc: '일반 유물 <b>하나</b>를 들고 시작. 2단계는 <b>셋 중 고르기</b>' },
  { id: 'backdoor', branch: 'tail', name: '암시장 뒷문', cost: [20], desc: '암시장이 <b>1주차부터</b> 열린다' },
  { id: 'cvspal', branch: 'tail', name: '편의점 단골', cost: [3], desc: '편의점 물건을 <b>첫날부터</b> 받고 살 수 있다' },
  { id: 'haggle', branch: 'tail', name: '야옹 흥정', cost: [10], desc: '암시장 값 <b>−10%</b>' },
  { id: 'butler', branch: 'tail', name: '집사 길들이기', cost: [22], desc: '유물 칸 <b>+1</b>' },
  { id: 'beginner', branch: 'paw', name: '초심자의 행운', cost: [2, 4, 6], desc: '<b>첫 주</b> 복이의 응원이 세진다: 당첨 확률 +8%(단계마다, 기본 +10%에 더해)' },
  { id: 'knead', branch: 'paw', name: '꾹꾹이', cost: [4, 6, 9, 13, 18], desc: '행운 <b>+1%</b>(단계마다)' },
  { id: 'groom', branch: 'paw', name: '그루밍', cost: [20], desc: '하루 체력 <b>+1</b>' },
  { id: 'beckon', branch: 'paw', name: '복 부르는 손', cost: [15], desc: '매주 <b>첫 꽝</b>은 판돈을 돌려받는다' },
  { id: 'nine', branch: 'paw', name: '아홉 목숨', cost: [25, 50], desc: '목표를 못 채워도 <b>한 주 유예</b>(판마다 1번, 2단계 2번). 모자란 돈은 다음 주에 얹힌다' },
  { id: 'catnip', branch: 'paw', name: '캣닢', cost: [12], desc: '피버 타임이 <b>한 판 더</b> 간다' },
  { id: 'loaf', branch: 'paw', name: '식빵 굽기', cost: [14], desc: '토 · 일요일 체력 <b>+1</b>' },
  { id: 'regular', branch: 'whisker', name: '단골 얼굴', cost: [8, 16], desc: '도장 <b>3개</b>(단계마다)를 찍고 시작' },
  { id: 'radar', branch: 'whisker', name: '수염 레이더', cost: [12], desc: '매주 로또 당첨 번호 <b>1개</b>를 미리 안다' },
  { id: 'mouser', branch: 'whisker', name: '쥐 잡기', cost: [10], desc: '오늘의 도전 보상 <b>2배</b>' },
  { id: 'sniff', branch: 'whisker', name: '멸치 냄새', cost: [12, 24], desc: '받는 멸치 <b>+20%</b>(단계마다)' },
  // 갈래별(노동 · 복권 · 도박 · 투자)
  { id: 'w_dilig', branch: 'work', name: '근면', cost: [4, 7, 11], desc: '성실 <b>+10</b>(단계마다)' },
  { id: 'w_exp', branch: 'work', name: '경력직', cost: [15], desc: '노동 숙련 <b>2단계</b>(카페 알바)로 시작한다' },
  { id: 'w_two', branch: 'work', name: '투잡 체질', cost: [25], desc: '하루 알바 <b>+1번</b>' },
  { id: 'l_sense', branch: 'lotto', name: '명당 감각', cost: [4, 7, 11], desc: '복권 당첨 확률 <b>+2%</b>(단계마다)' },
  { id: 'l_free', branch: 'lotto', name: '덤 한 장', cost: [15], desc: '매주 <b>처음 사는</b> 긁는 복권은 공짜' },
  { id: 'l_gold', branch: 'lotto', name: '금테 안목', cost: [20], desc: '황금 복권이 <b>1.5배</b> 자주 나온다' },
  { id: 'g_nerve', branch: 'gamble', name: '강심장', cost: [4, 7, 11], desc: '도박 한도 <b>+10%</b>(단계마다)' },
  { id: 'g_tilt', branch: 'gamble', name: '본전 생각', cost: [15], desc: '도박에서 <b>3번 연달아</b> 잃으면 다음 도박 판 확률 +20%' },
  { id: 'g_dbl', branch: 'gamble', name: '따블 본능', cost: [20], desc: '따블 승부 확률 50% → <b>55%</b>' },
  { id: 'i_seed', branch: 'invest', name: '종잣돈', cost: [4, 7, 11], desc: '안목 <b>+10</b>(단계마다)' },
  { id: 'i_deal', branch: 'invest', name: '급매물', cost: [15], desc: '부동산 값 <b>−15%</b>' },
  { id: 'i_pc', branch: 'invest', name: '중고 노트북', cost: [20], desc: '<b>거래소가 열린 채로</b> 시작한다(컴퓨터를 들고 시작)' },
  // 섞기(두 갈래를 잇는다)
  { id: 'm_payday', branch: 'mix', name: '월급날 한 방', mix: '노동 + 도박', cost: [18], desc: '알바한 날, 그날 <b>첫 도박 판</b> 당첨금 +30%' },
  { id: 'm_lunch', branch: 'mix', name: '점심값 복권', mix: '노동 + 복권', cost: [18], desc: '알바할 때마다 가장 싼 긁는 복권 <b>한 장을 덤</b>으로 긁는다(체력 안 듦)' },
  { id: 'm_saving', branch: 'mix', name: '풍차 적금', mix: '노동 + 투자', cost: [18], desc: '알바할 때마다 일당의 30%가 따로 쌓여, 일요일 밤 상환 직전에 <b>1.5배</b>로 나온다' },
  { id: 'm_consol', branch: 'mix', name: '낙첨 위로', mix: '복권 + 도박', cost: [18], desc: '복권 꽝이 <b>3번</b> 쌓이면 다음 도박 판은 잃어도 절반을 돌려받는다' },
  { id: 'm_roll', branch: 'mix', name: '판돈 굴리기', mix: '도박 + 투자', cost: [18], desc: '도박으로 딴 돈의 <b>5%</b>가 다음 날 아침 한 번 더 들어온다' },
  { id: 'shortcut', branch: 'whisker', name: '지름길', cost: [30], desc: '<b>세 번 넘겨 본</b> 주차부터 시작할 수 있다(밑천 · 유물은 그 주에 맞춰)' },
];
const SHORTCUT = { need: 3, money: 0.6, max: 12 };   // 그 주를 넘긴 횟수 / 시작 돈 = 직전 주 목표 × money / 건너뛸 수 있는 가장 먼 주
// 업적 — kind: c 누적 · r 한 판 · h 숨김(따기 전에는 ???). fish = 멸치. ok()는 저장할 때마다 본다(tally = 누적 집계 META.cnt)
const tally = (k) => (META.cnt && META.cnt[k]) || 0;
const ACH = [
  { id: 'scratch1', kind: 'c', name: '첫 은박', desc: '긁는 복권을 한 장 긁는다', fish: 1, ok: () => tally('scratch') >= 1 },
  { id: 'scratch100', kind: 'c', name: '긁기 중독', desc: '긁는 복권 100장', fish: 3, ok: () => tally('scratch') >= 100 },
  { id: 'scratch1000', kind: 'c', name: '은박 가루 수집가', desc: '긁는 복권 1,000장', fish: 10, ok: () => tally('scratch') >= 1000 },
  { id: 'wins50', kind: 'c', name: '당첨 체질', desc: '당첨 50번', fish: 3, ok: () => tally('wins') >= 50 },
  { id: 'wins500', kind: 'c', name: '걸어 다니는 명당', desc: '당첨 500번', fish: 10, ok: () => tally('wins') >= 500 },
  { id: 'works30', kind: 'c', name: '성실한 알바생', desc: '편의점 알바 30번', fish: 3, ok: () => tally('works') >= 30 },
  { id: 'weeks10', kind: 'c', name: '열 주를 버텼다', desc: '넘긴 주 합계 10주', fish: 3, ok: () => tally('weeks') >= 10 },
  { id: 'weeks50', kind: 'c', name: '빚쟁이 단골', desc: '넘긴 주 합계 50주', fish: 8, ok: () => tally('weeks') >= 50 },
  { id: 'weeks200', kind: 'c', name: '상환의 달인', desc: '넘긴 주 합계 200주', fish: 15, ok: () => tally('weeks') >= 200 },
  { id: 'runs5', kind: 'c', name: '다시 한 판', desc: '판을 5번 시작한다', fish: 2, ok: () => META.runs >= 5 },
  { id: 'runs20', kind: 'c', name: '못 끊는 사람', desc: '판을 20번 시작한다', fish: 6, ok: () => META.runs >= 20 },
  { id: 'relics30', kind: 'c', name: '수집벽', desc: '유물을 30번 손에 넣는다', fish: 4, ok: () => tally('relics') >= 30 },
  { id: 'seen36', kind: 'c', name: '도감 절반', desc: '유물 36종을 본다', fish: 5, ok: () => Object.keys(META.seenRelics).length >= 36 },
  { id: 'seenall', kind: 'c', name: '유물 박사', desc: '유물을 전부 본다', fish: 15, ok: () => Object.keys(META.seenRelics).length >= RELICS.length },
  { id: 'cheats20', kind: 'c', name: '반칙왕', desc: '치트를 20번 쓴다', fish: 4, ok: () => tally('cheats') >= 20 },
  { id: 'jackpot1', kind: 'c', name: '통째로', desc: '누적 잭팟을 터뜨린다', fish: 5, ok: () => tally('jackpot') >= 1 },
  { id: 'jackpot5', kind: 'c', name: '잭팟 사냥꾼', desc: '누적 잭팟 5번', fish: 12, ok: () => tally('jackpot') >= 5 },
  { id: 'gold10', kind: 'c', name: '금테 두른 날', desc: '황금 복권으로 10번 당첨', fish: 5, ok: () => tally('gold') >= 10 },
  { id: 'lotto1', kind: 'c', name: '여섯 개의 숫자', desc: '로또에 당첨된다', fish: 2, ok: () => tally('lottoWin') >= 1 },
  { id: 'race20', kind: 'c', name: '경마장 단골', desc: '경마 1착 적중 20번', fish: 4, ok: () => tally('win_h') >= 20 },
  { id: 'bingo10', kind: 'c', name: '빙고!', desc: '빙고 줄 10개', fish: 3, ok: () => tally('bingoLines') >= 10 },
  { id: 'bingofull', kind: 'c', name: '스물다섯 칸', desc: '빙고판을 다 채운다', fish: 8, ok: () => tally('bingoFull') >= 1 },
  { id: 'yabawi10', kind: 'c', name: '눈이 손보다 빠르다', desc: '야바위를 10번 맞힌다', fish: 4, ok: () => tally('win_y') >= 10 },
  { id: 'big10', kind: 'c', name: '한 방', desc: '한 번에 10만 원 이상 당첨', fish: 3, ok: () => META.biggestWin >= 1e5 },
  { id: 'big100', kind: 'c', name: '큰 거 한 장', desc: '한 번에 100만 원 이상 당첨', fish: 6, ok: () => META.biggestWin >= 1e6 },
  { id: 'big1eok', kind: 'c', name: '억 소리', desc: '한 번에 1억 원 이상 당첨', fish: 12, ok: () => META.biggestWin >= 1e8 },
  { id: 'clear5', kind: 'r', name: '사채 완납', desc: '5주를 넘긴다', fish: 10, ok: () => META.bestWeek >= 5 },
  { id: 'clear13', kind: 'r', name: '봄을 넘겼다', desc: '13주를 넘긴다', fish: 15, ok: () => META.bestWeek >= 13 },
  { id: 'clear26', kind: 'r', name: '반년', desc: '26주를 넘긴다', fish: 20, ok: () => META.bestWeek >= 26 },
  { id: 'clear39', kind: 'r', name: '가을걷이', desc: '39주를 넘긴다', fish: 30, ok: () => META.bestWeek >= 39 },
  { id: 'clear52', kind: 'r', name: '1년 결산', desc: '52주를 넘긴다', fish: 50, ok: () => META.bestWeek >= 52 },
  { id: 'norelic3', kind: 'r', name: '맨손', desc: '유물을 하나도 얻지 않고 3주차에 들어선다', fish: 8, ok: () => G.week >= 3 && !G.stats.relics && !G.skip },
  { id: 'noloan5', kind: 'r', name: '무차입 경영', desc: '사채를 한 번도 쓰지 않고 5주를 넘긴다', fish: 6, ok: () => G.week > 5 && !G.stats.loans && !G.skip },
  { id: 'house4', kind: 'r', name: '한강뷰 입주', desc: '가장 좋은 집으로 이사한다', fish: 8, ok: () => G.house >= HOUSES.length - 1 },
  { id: 'quests10', kind: 'c', name: '동네 해결사', desc: '주간 의뢰 10번', fish: 4, ok: () => tally('quests') >= 10 },
  { id: 'rival5', kind: 'c', name: '당첨왕', desc: '라이벌을 5번 이긴다', fish: 5, ok: () => tally('rivalWins') >= 5 },
  { id: 'credit5', kind: 'r', name: '우량 고객', desc: '은행 신용을 끝까지 올린다', fish: 5, ok: () => !!G.bank && G.bank.credit >= BANK.limit.length },
  { id: 'landlord', kind: 'r', name: '조물주 위 건물주', desc: '꼬마 빌딩을 산다', fish: 8, ok: () => (G.estate || []).includes('building') },
  { id: 'topcar', kind: 'r', name: '회장님 차', desc: '가장 비싼 차를 산다', fish: 6, ok: () => !!G.car && CARS.findIndex((c) => c.id === G.car) === CARS.length - 1 },
  { id: 'fever5', kind: 'r', name: '불타는 손', desc: '한 판에 피버 타임 5번', fish: 4, ok: () => (G.stats.fevers || 0) >= 5 },
  { id: 'x100', kind: 'r', name: '초대박', desc: '건 돈의 100배를 한 번에 받는다', fish: 8, ok: () => (G.stats.bestX || 0) >= 100 },
  { id: 'dbl3', kind: 'r', name: '따블 따블 따블', desc: '따블 승부를 세 번 연달아 이긴다', fish: 6, ok: () => tally('dbl3') >= 1 },
  { id: 'lose10', kind: 'h', name: '꽝꽝꽝', desc: '10번 연달아 꽝', fish: 3, ok: () => G.pity >= 10 },
  { id: 'broke', kind: 'h', name: '빈털터리', desc: '100원도 없이 하루를 마친다', fish: 2, ok: () => tally('brokeNight') >= 1 },
  { id: 'over1', kind: 'h', name: '첫 파산', desc: '목표를 못 채워 판이 끝난다', fish: 1, ok: () => tally('overs') >= 1 },
  { id: 'nine', kind: 'h', name: '아홉 중 하나', desc: '아홉 목숨으로 한 주를 버틴다', fish: 3, ok: () => tally('nine') >= 1 },
  { id: 'chatty', kind: 'h', name: '수다쟁이', desc: '복이에게 50번 말을 건다', fish: 2, ok: () => tally('cat') >= 50 },
];
// 집 — 아홉 단계. 이사를 가면 스탯이 오르고, 가구의 tier(집 차례)가 맞으면 그 가구를 들일 수 있다(작가 2026-11-24: 단계를 더 늘림)
const HOUSES = [
  { id: 'room0', name: '고시원', price: 0, stat: {}, desc: '한 칸짜리 방' },
  { id: 'room1', name: '반지하', price: 30000, stat: { charm: 2 }, desc: '매력 +2 · 새 가구가 열린다' },
  { id: 'attic', name: '옥탑방', price: 80000, stat: { charm: 3, luck: 1 }, desc: '매력 +3 · 행운 +1%' },
  { id: 'room2', name: '원룸', price: 200000, stat: { charm: 5, luck: 2 }, desc: '매력 +5 · 행운 +2% · 새 가구가 열린다' },
  { id: 'villa', name: '투룸 빌라', price: 600000, stat: { charm: 7, luck: 3, stamina: 1 }, desc: '매력 +7 · 행운 +3% · 체력 +1' },
  { id: 'room3', name: '아파트', price: 2000000, stat: { charm: 10, luck: 4, stamina: 1 }, desc: '매력 +10 · 행운 +4% · 체력 +1 · 새 가구가 열린다' },
  { id: 'tower', name: '주상복합', price: 10000000, stat: { charm: 14, luck: 6, stamina: 1, guts: 10 }, desc: '매력 +14 · 행운 +6% · 체력 +1 · 배짱 +10' },
  { id: 'room4', name: '펜트하우스', price: 80000000, stat: { charm: 20, luck: 8, stamina: 1, guts: 20 }, desc: '매력 +20 · 행운 +8% · 체력 +1 · 배짱 +20' },
  { id: 'mansion', name: '한강뷰 저택', price: 1000000000, stat: { charm: 30, luck: 12, stamina: 2, guts: 40 }, desc: '매력 +30 · 행운 +12% · 체력 +2 · 배짱 +40' },
];
// 주인공 스탯 — 가구 · 옷 · 차 · 집 · 유물이 올린다
const STATS = [
  ['stamina', '체력', '하루에 할 수 있는 판 수. 복권 한 번에 1, 알바에 2.'],
  ['grit', '성실', '<b>노동</b>의 스탯. 알바 일당이 그만큼(%) 오른다. 노동 숙련 · 가구 · 차가 올린다.'],
  ['luck', '행운', '<b>복권</b>의 스탯. 모든 당첨 확률에 곱해지고, 복권 숙련이 오르면 복권에서 더 오른다.'],
  ['guts', '배짱', '<b>도박</b>의 스탯. 한 번에 걸 수 있는 돈(한도)이 그만큼 늘어난다. 도박 숙련이 오르면 도박에서 더 오른다.'],
  ['eye', '안목', '<b>투자</b>의 스탯. 임대료 · 배당 · 거래소 이익이 그만큼(%) 오른다.'],
  ['charm', '매력', '암시장 값을 깎고(1당 1%, 30%까지) 세금을 줄인다(1당 1.5%, 절반까지).'],
];
// 옷장 — kind: acc 장신구 · outfit 옷 한 벌(가장 좋은 옷이 주인공 모습을 바꾼다, lv = 모습 단계)
// stat에 들어갈 수 있는 것(가구 · 옷 · 차 · 집 · 세트 덤이 같이 쓴다, core.js ownStat):
//   stamina 체력 · luck 행운(%) · guts 배짱 · charm 매력 · wage 성실(일당 %) · eye 안목 · payout 당첨금(%) · relicSlot 유물 칸
//   mission 오늘의 도전 보상(%) · quest 의뢰 사례(%) · refundS / refundG 복권 / 도박 꽝 환불(%) · payoutS / payoutG 복권 / 도박 당첨금(%)
//   limitG 도박 한도(%) · lottoLine 로또 줄 · lottoLuck 복권 확률(%) · fever 피버 판 수 · dbl 따블 확률(%p) · dblMax 따블 횟수 · stamp 도장 덤
//   pity 천장 단축(칸) · punch 뽑기판 하루 칸 수 · cheatSlot 치트 칸
//   gold 황금 복권(% 더 자주) · jackpot 잭팟 확률(%) · workCost 알바 체력 감소 · workMax 하루 알바 횟수 · interest 아침 이자(가진 돈의 천분율) · estateCut 부동산 값(%) · taxCut 세금(%)
// b = 아이콘 묶음(없으면 fashion). set = 속한 세트(FASHION_SETS)
const FASHION = [
  // 동네 백수 세트
  { id: 'cap', set: 'local', name: '야구 모자', price: 3000, stat: { mission: 50 }, desc: '오늘의 도전 보상 +50%', kind: 'acc' },
  { id: 'sneakers', set: 'local', name: '흰 운동화', price: 6000, stat: { wage: 30 }, desc: '성실 +30(알바 일당 +30%)', kind: 'acc' },
  { id: 'casual', set: 'local', name: '캐주얼 한 벌', price: 15000, stat: { refundS: 10 }, desc: '복권 꽝이면 10% 환불 · 차림이 바뀐다', kind: 'outfit', lv: 1 },
  // 멋쟁이 세트
  { id: 'sunglasses', set: 'dandy', name: '선글라스', price: 20000, stat: { guts: 10 }, desc: '배짱 +10', kind: 'acc' },
  { id: 'watch', set: 'dandy', name: '손목시계', price: 25000, stat: { fever: 1 }, desc: '피버 타임이 한 판 더 간다', kind: 'acc' },
  { id: 'perfume', set: 'dandy', name: '향수', price: 30000, stat: { charm: 6 }, desc: '매력 +6(가게 값 · 세금)', kind: 'acc' },
  // 직장인 세트
  { id: 'bag', set: 'office', name: '가죽 가방', price: 15000, stat: { quest: 50 }, desc: '의뢰 사례 +50%', kind: 'acc' },
  { id: 'shoes', set: 'office', name: '구두', price: 40000, stat: { limitG: 10 }, desc: '도박 한도 +10%', kind: 'acc' },
  { id: 'suit', set: 'office', name: '정장 한 벌', price: 60000, stat: { taxCut: 25, charm: 5 }, desc: '세금 −25% · 매력 +5 · 차림이 바뀐다', kind: 'outfit', lv: 2 },
  // 졸부 세트
  { id: 'necklace', set: 'rich', name: '금목걸이', price: 80000, stat: { guts: 20 }, desc: '배짱 +20', kind: 'acc' },
  { id: 'ring', set: 'rich', name: '보석 반지', price: 150000, stat: { luck: 6 }, desc: '행운 +6%', kind: 'acc' },
  { id: 'luxwatch', set: 'rich', name: '명품 시계', price: 300000, stat: { guts: 30 }, desc: '배짱 +30', kind: 'acc' },
  // 부적 세트(복권 · 초반) — 여기부터 아래 세 세트는 차림을 바꾸지 않는 소품뿐이다
  { id: 'keyring', b: 'fashion-c', set: 'charmset', name: '네잎클로버 열쇠고리', price: 4000, stat: { pity: 1 }, desc: '천장이 한 칸 짧아진다(꽝 4번이면 보장)', kind: 'acc' },
  { id: 'pouch', b: 'fashion-c', set: 'charmset', name: '복주머니', price: 9000, stat: { punch: 1 }, desc: '뽑기판을 하루 한 칸 더 뜯는다', kind: 'acc' },
  { id: 'beads', b: 'fashion-c', set: 'charmset', name: '염주 팔찌', price: 18000, stat: { lottoLuck: 3 }, desc: '복권 당첨 확률 +3%', kind: 'acc' },
  // 한탕 세트(도박)
  { id: 'dicechain', b: 'fashion-c', set: 'hustle', name: '주사위 목걸이', price: 35000, stat: { payoutG: 5 }, desc: '도박 당첨금 +5%', kind: 'acc' },
  { id: 'chip', b: 'fashion-c', set: 'hustle', name: '행운의 칩', price: 50000, stat: { limitG: 15 }, desc: '도박 한도 +15%', kind: 'acc' },
  { id: 'rabbitfoot', b: 'fashion-c', set: 'hustle', name: '토끼발', price: 70000, stat: { refundG: 5 }, desc: '도박에서 잃으면 5% 환불', kind: 'acc' },
  // 재테크 세트(투자)
  { id: 'cashbook', b: 'fashion-c', set: 'saver', name: '가계부', price: 120000, stat: { taxCut: 15 }, desc: '세금 −15%', kind: 'acc' },
  { id: 'piggykey', b: 'fashion-c', set: 'saver', name: '돼지 저금통', price: 200000, stat: { interest: 3 }, desc: '매일 아침 가진 돈의 0.3% 이자(1회 한도까지)', kind: 'acc' },
  { id: 'pen', b: 'fashion-c', set: 'saver', name: '만년필', price: 400000, stat: { eye: 10 }, desc: '안목 +10', kind: 'acc' },
  { id: 'earphones', b: 'fashion-c', name: '이어폰', price: 12000, stat: { wage: 20 }, desc: '성실 +20(알바 일당 +20%)', kind: 'acc' },
  { id: 'luxury', name: '명품 한 벌', price: 250000, stat: { charm: 15, payout: 5 }, desc: '매력 +15 · 당첨금 +5% · 차림이 바뀐다', kind: 'outfit', lv: 3 },
  // 구짜 세트(노동)
  { id: 'gc_belt', b: 'fashion-b', set: 'gucca', name: '구짜 벨트', price: 300000, stat: { wage: 50 }, desc: '성실 +50', kind: 'acc' },
  { id: 'gc_loafer', b: 'fashion-b', set: 'gucca', name: '구짜 로퍼', price: 800000, stat: { workCost: 1 }, desc: '알바에 드는 체력 −1', kind: 'acc' },
  { id: 'gc_track', b: 'fashion-b', set: 'gucca', name: '구짜 트레이닝복', price: 2000000, stat: { workMax: 1 }, desc: '하루 알바 +1번', kind: 'acc' },
  // 브라다 세트(복권)
  { id: 'pr_bag', b: 'fashion-b', set: 'brada', name: '브라다 가방', price: 400000, stat: { payoutS: 10 }, desc: '복권 당첨금 +10%', kind: 'acc' },
  { id: 'pr_shoes', b: 'fashion-b', set: 'brada', name: '브라다 구두', price: 600000, stat: { stamp: 1 }, desc: '복권을 살 때 도장을 하나 더 찍는다', kind: 'acc' },
  { id: 'pr_coat', b: 'fashion-b', set: 'brada', name: '브라다 코트', price: 1200000, stat: { gold: 50 }, desc: '황금 복권이 1.5배 자주 나온다', kind: 'acc' },
  // 셔넬 세트(도박)
  { id: 'ch_perfume', b: 'fashion-b', set: 'shanel', name: '셔넬 향수', price: 500000, stat: { payoutG: 8 }, desc: '도박 당첨금 +8%', kind: 'acc' },
  { id: 'ch_bag', b: 'fashion-b', set: 'shanel', name: '셔넬 백', price: 1500000, stat: { limitG: 25 }, desc: '도박 한도 +25%', kind: 'acc' },
  { id: 'ch_tweed', b: 'fashion-b', set: 'shanel', name: '셔넬 트위드', price: 3000000, stat: { refundG: 10 }, desc: '도박에서 잃으면 10% 환불', kind: 'acc' },
  // 에르매스 세트(투자)
  { id: 'hm_scarf', b: 'fashion-b', set: 'hermas', name: '에르매스 스카프', price: 5000000, stat: { eye: 15 }, desc: '안목 +15', kind: 'acc' },
  { id: 'hm_bag', b: 'fashion-b', set: 'hermas', name: '에르매스 버킹 백', price: 30000000, stat: { eye: 25 }, desc: '안목 +25', kind: 'acc' },
  { id: 'hm_watch', b: 'fashion-b', set: 'hermas', name: '에르매스 시계', price: 100000000, stat: { estateCut: 10 }, desc: '부동산 값 −10%', kind: 'acc' },
];
// 옷 세트 — 같은 세트를 two개 · three개 모으면 덤이 붙는다(스탯 +1짜리 큰 덤은 세트로만 준다, 작가 2026-11-24)
const FASHION_SETS = [
  { id: 'local', name: '동네 백수 세트', two: { wage: 20 }, three: { stamina: 1 }, desc2: '성실 +20', desc3: '체력 +1' },
  { id: 'dandy', name: '멋쟁이 세트', two: { luck: 3 }, three: { dbl: 5 }, desc2: '행운 +3%', desc3: '따블 승부 확률 +5%p' },
  { id: 'office', name: '직장인 세트', two: { lottoLine: 1 }, three: { stamina: 1 }, desc2: '로또 한 줄 더', desc3: '체력 +1' },
  { id: 'charmset', name: '부적 세트', two: { luck: 2 }, three: { cheatSlot: 1 }, desc2: '행운 +2%', desc3: '치트 칸 +1' },
  { id: 'hustle', name: '한탕 세트', two: { dbl: 3 }, three: { fever: 1 }, desc2: '따블 승부 확률 +3%p', desc3: '피버 타임이 한 판 더 간다' },
  { id: 'saver', name: '재테크 세트', two: { quest: 50 }, three: { estateCut: 10 }, desc2: '의뢰 사례 +50%', desc3: '부동산 값 −10%' },
  { id: 'rich', name: '졸부 세트', two: { payout: 5 }, three: { relicSlot: 1 }, desc2: '당첨금 +5%', desc3: '유물 칸 +1' },
  { id: 'gucca', name: '구짜 세트', two: { interest: 5 }, three: { stamina: 1 }, desc2: '매일 아침 가진 돈의 0.5% 이자(1회 한도까지)', desc3: '체력 +1' },
  { id: 'brada', name: '브라다 세트', two: { lottoLuck: 5 }, three: { jackpot: 100 }, desc2: '복권 당첨 확률 +5%', desc3: '누적 잭팟 확률 2배' },
  { id: 'shanel', name: '셔넬 세트', two: { dblMax: 1 }, three: { stamina: 1 }, desc2: '따블 승부 한 번 더', desc3: '체력 +1' },
  { id: 'hermas', name: '에르매스 세트', two: { taxCut: 30 }, three: { relicSlot: 1 }, desc2: '세금 −30%', desc3: '유물 칸 +1' },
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
const REG_NAMES = { p: '파워볼', h: '경마장', l: '로또', n: '연금복권', m: '거래소', z: '슬롯머신', t: '스포츠 토토', b: '블랙잭' };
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
  { id: 'safe', name: '중고 금고', price: 40000, stat: { relicSlot: 1 }, desc: '유물 칸 +1', tier: 3, pos: [4, 122] },
  { id: 'chair', name: '안마 의자', price: 60000, stat: { stamina: 1 }, desc: '하루 체력 +1', tier: 3, pos: [244, 122] },
  { id: 'painting', name: '호랑이 그림', price: 80000, stat: { luck: 7 }, desc: '행운 +7%', tier: 3, pos: [28, 10] },
  { id: 'drawer', name: '비밀 서랍장', price: 100000, stat: { cheatSlot: 1 }, desc: '치트 칸 +1', tier: 5, pos: [64, 122] },
  { id: 'toad', name: '금두꺼비', price: 150000, stat: { payout: 10 }, desc: '모든 당첨금 +10%', tier: 5, pos: [118, 70] },
  { id: 'aquarium', name: '아로와나 어항', price: 200000, stat: { luck: 10 }, desc: '행운 +10%', tier: 5, pos: [250, 70] },
  { id: 'chandelier', name: '샹들리에', price: 300000, stat: { relicSlot: 1 }, desc: '유물 칸 +1', tier: 5, pos: [130, 0] },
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
