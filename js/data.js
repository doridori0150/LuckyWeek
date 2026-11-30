// 럭키 위크 — 데이터 표(숫자 · 이름 · 설명). 규칙 코드는 core.js.
// 주차 개방 · 목표 · 판 크기처럼 흐름을 정하는 숫자는 js/flow.js(FLOW)에 있고 편집기(tools/flow)가 고친다.
'use strict';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const K_TABLE = FLOW.kTable;        // 처음 몇 주의 판 크기(목표 · 한도 · 가격이 이 배수를 따른다). 그 뒤는 주마다 FLOW.kGrow배
const FINAL_WEEK = FLOW.finalWeek;            // 한 판 = 1년을 이 주 수에 담는다(24주). 넘기면 끝, 그 뒤는 무한 모드
// 장에서 실패하면 그 장의 첫 주로 돌아간다(그 주를 시작하던 상태 그대로). 한 판에 lives번까지 — 복이의 아홉 목숨
const CP = { lives: 9 };
// 장 결산 — 이 주를 넘기면 한 장이 끝난다(멸치 덤, 끝낼지 이어 갈지 고른다). who = 그 장에서 일요일마다 돈을 받아 가는 사람
const CHAPTERS = [
  { name: '사채 완납', who: '사채업자', text: '사채업자의 장부에서 이름이 지워졌다.', next: '이제 고시원을 벗어날 차례다. 집주인이 보증금을 부른다.', fish: 5 },
  { name: '보증금 완납', who: '집주인', text: '보증금을 다 치렀다. 통장에 처음으로 목돈이 찍혔다.', next: '복권방 주인이 가게를 내놓는다고 한다. 권리금이 만만치 않다.', fish: 10 },
  { name: '권리금 완납', who: '복권방 주인', text: '복권방 간판에 내 이름이 올랐다. 이제 동네에서 모르는 사람이 없다.', next: '건물주가 건물을 통째로 팔겠다고 한다.', fish: 20 },
  { name: '건물 계약', who: '건물주', text: '계약서에 도장을 찍었다.', next: '남은 건 잔금이다. 겨울이 온다.', fish: 30 },
  { name: '1년 결산', who: '은행', text: '1년. 만 원으로 시작해 건물주가 됐다.', next: '', fish: 50 },
].map((c, i) => Object.assign(c, { w: FLOW.chapters[i] })).filter((c) => c.w);
const SEASONS = ['봄', '여름', '가을', '겨울'];
const TARGETS = FLOW.targets;   // 처음 몇 주의 목표. 그 뒤는 판 크기 × FLOW.tRate, 대목 주 FLOW.bossMult배 · 장 결산 주 FLOW.chapMult배
const BASE_LIMIT = 2000;                       // 1회 구매 한도
const START_MONEY = FLOW.startMoney;
const INTRO_WIN = FLOW.introWin;                      // 도입부의 첫 복권 당첨금(건너뛰어도 받는다)
const BASE_STAMINA = 5;
// ── 감쇠 ── 유물 · 능력이 겹쳐 곱으로 터지지 않게, 기준(knee)을 넘는 몫은 slope만 든다(2026-11-25 어뷰징 점검: 파워볼 홀짝 당첨 90% · 환수 ×3.9, 한도 19배, 로또 ×270 등)
//   prob  = 당첨 확률(boost): 유물 · 행운 · 「한 번 더 뽑기」로 오른 확률 ÷ 맨 확률. 아무리 높아도 max(맨 확률이 그보다 높으면 맨 확률)
//   pay   = 당첨금 배수(winPay에 모이는 유물 · 피버 · 계약 배수의 곱)
//   limit = 한도 배수(VIP · 유리 지갑 · 배짱 · 도박 숙련 · 큰손의 곱)
const DAMP = { prob: { knee: 1.25, slope: 0.15, max: 0.8 }, pay: { knee: 2, slope: 0.25 }, limit: { knee: 2, slope: 0.1 } };
const damp = (x, d) => (x <= d.knee ? x : d.knee + (x - d.knee) * d.slope);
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
  { id: 'mirror', b: 'relic-a', name: '깨진 거울', rar: 'c', tag: 'g', desc: '꽝이 이어질 때마다 당첨 확률 <b>+4%</b>씩 쌓인다. (최대 +40%, 당첨되면 처음부터)<br>긁는 복권의 <b>천장이 두 칸</b> 낮아진다.' },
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
  { id: 'bombsquad', b: 'relic-sc', name: '폭탄 처리반', rar: 'c', tag: 's', desc: '긁는 복권이 꽝이면 값의 <b>10%</b>를 돌려받는다(다른 환불과 따로).' },
  { id: 'twins', b: 'relic-sc', name: '쌍둥이 방울', rar: 'c', tag: 's', desc: '도구로 만든 당첨의 상한이 <b>두 배</b>로 는다.' },
  { id: 'climber', b: 'relic-sc', name: '등산 갈고리', rar: 'c', tag: 's', desc: '도구로 <b>꽝을 뒤집으면</b> 그 당첨금이 <b>1.5배</b>.' },
  { id: 'thumb', b: 'relic-sc', name: '은박 엄지', rar: 'c', tag: 's', desc: '복권방 매대의 긁기 도구 값 <b>−25%</b>.' },
  { id: 'collector2', b: 'relic-sc', name: '꽝 다발', rar: 'r', tag: 's', desc: '아깝다 게이지가 <b>한 칸 적게</b> 차도 터진다.' },
  { id: 'luckypen', b: 'relic-sc', name: '행운의 펜', rar: 'r', tag: 's', desc: '긁는 중에 도구로 꽝을 당첨으로 <b>뒤집으면</b> 암표 +1.' },
  // 로또
  { id: 'ballthief', b: 'relic-b', name: '빼돌린 공', rar: 'c', tag: 'l', desc: '로또 공이 <b>4개</b> 줄어든다. (다음 주 추첨부터, 이번 주에 아직 안 샀으면 바로)' },
  { id: 'rigged', b: 'relic-b', name: '손본 추첨기', rar: 'r', tag: 'l', desc: '로또 공이 <b>6개</b> 줄어든다. (다음 주 추첨부터, 이번 주에 아직 안 샀으면 바로)' },
  { id: 'magnet', b: 'relic-b', name: '자석 공', rar: 'r', tag: 'l', desc: '내가 고른 번호의 공이 뽑힐 가능성 <b>2배</b>.' },
  { id: 'bonusball', b: 'relic-b', name: '보너스 볼', rar: 'c', tag: 'l', desc: '로또 추첨 공이 <b>7개</b>가 된다.' },
  { id: 'insider', b: 'relic-b', name: '내부자', rar: 'l', tag: 'l', desc: '매주 로또 당첨 번호 <b>2개</b>를 미리 알려 준다. (미리 아는 번호는 한 주에 2개까지)' },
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
  { id: 'stopwatch', b: 'relic-c', name: '고장 난 스톱워치', rar: 'l', tag: 'h', desc: '내가 건 말이 <b>2착</b>이면 배당의 <b>절반</b>을 받는다.' },
  // 연금복권
  { id: 'wornmachine', b: 'relic-c', name: '닳은 추첨기', rar: 'r', tag: 'n', desc: '연금복권의 자리마다 내 첫 번째 복권과 같은 숫자가 나올 확률 <b>+10%p</b>.' },
  { id: 'earlybird', b: 'relic-c', name: '조기 수령', rar: 'c', tag: 'n', desc: '연금으로 매일 받는 돈 <b>+50%</b>.' },
  // 거래소
  { id: 'tipsheet', b: 'relic-d', name: '찌라시', rar: 'c', tag: 'm', desc: '거래소에서 <b>내일 가장 많이 오를 종목</b>이 보인다.' },
  { id: 'stoploss', b: 'relic-d', name: '손절 로봇', rar: 'c', tag: 'm', desc: '포지션의 하루 손실이 <b>30% 줄어든다</b>.' },
  { id: 'dividend', b: 'relic-d', name: '배당 수도꼭지', rar: 'c', tag: 'm', desc: '매일 아침 가진 포지션 평가액의 <b>3%</b>를 현금으로 받는다.' },
  { id: 'pumpcrew', b: 'relic-d', name: '작전 세력', rar: 'r', tag: 'm', desc: '내가 <b>롱</b> 잡은 종목은 매일 <b>+1.5%p</b> 더 오른다.' },
  { id: 'shortseller', b: 'relic-d', name: '공매도 곰', rar: 'r', tag: 'm', desc: '<b>숏</b> 포지션으로 번 돈이 <b>1.5배</b>.' },
  { id: 'whale', b: 'relic-d', name: '고래 지갑', rar: 'r', tag: 'm', desc: '무트코인이 <b>떡상</b>할 확률 3배.' },
  { id: 'leverage', b: 'relic-d', name: '레버리지 로켓', rar: 'r', tag: 'm', desc: '포지션의 하루 등락이 <b>2배</b>. 오를 때도, 내릴 때도.' },
  { id: 'newspaper', b: 'relic-d', name: '내일 신문', rar: 'l', tag: 'm', desc: '거래소 <b>모든 종목</b>이 내일 오를지 내릴지 보인다.' },
  // 콤보 · 배율
  { id: 'fever', b: 'relic-d', name: '연승 열차', rar: 'r', tag: 'g', desc: '연달아 당첨될 때마다 당첨금 <b>+10%</b>씩. (최대 +50%, 꽝이면 처음부터)' },
  { id: 'siren', b: 'relic-d', name: '잭팟 사이렌', rar: 'r', tag: 'g', desc: '건 돈의 <b>10배 이상</b>이 터지면 그날 남은 당첨금이 전부 2배.' },
  { id: 'snowball', b: 'relic-d', name: '눈덩이', rar: 'l', tag: 'g', desc: '건 돈의 <b>10배 이상</b>이 터질 때마다 이번 판 내내 당첨금 <b>+15%</b>. (네 번까지, 최대 +60%)' },
  { id: 'doubleup', b: 'relic-d', name: '더블 업', rar: 'c', tag: 'g', desc: '건 돈의 2배 이하인 당첨금은 <b>30%</b> 확률로 2배.' },
  { id: 'allin', b: 'relic-e', name: '올인 본능', rar: 'r', tag: 'g', desc: '<b>한도를 꽉 채워</b> 걸면 당첨금 +25%.' },
  { id: 'smallbet', b: 'relic-e', name: '소액 다건', rar: 'c', tag: 'g', desc: '한도의 <b>1/4 이하</b>로 걸면 당첨 확률 +15%.' },
  { id: 'collector', b: 'relic-e', name: '수집가', rar: 'r', tag: 'g', desc: '가진 유물 하나마다 당첨금 <b>+4%</b>.' },
  { id: 'richer', b: 'relic-e', name: '부익부', rar: 'r', tag: 'g', desc: '잔고가 <b>이번 주 목표를 넘으면</b> 당첨금 +30%.' },
  { id: 'underdog', b: 'relic-e', name: '빈털터리의 촉', rar: 'c', tag: 'g', desc: '가진 돈(예금 · 포지션 포함)이 목표의 <b>10%에 못 미치면</b> 당첨 확률 +30%.' },
  // 숫자 발동
  { id: 'sevencharm', b: 'relic-e', name: '칠성 부적', rar: 'c', tag: 'g', desc: '추첨에 <b>7</b>이 나올 때마다 건 돈만큼 덤. (파워볼 7 · 로또 끝수 7 · 연금 7)' },
  { id: 'fourtaboo', b: 'relic-e', name: '죽을 사', rar: 'c', tag: 'p', desc: '파워볼이 <b>4</b>면 빗나가도 건 돈을 전부 돌려받는다.' },
  { id: 'allsame', b: 'relic-e', name: '홀짝 통일', rar: 'r', tag: 'p', desc: '파워볼 흰 공 5개가 <b>전부 홀</b>이거나 <b>전부 짝</b>이면 건 돈의 8배를 덤으로.' },
  { id: 'sumodd', b: 'relic-e', name: '주판알', rar: 'c', tag: 'p', desc: '파워볼 흰 공의 <b>합이 홀수</b>면 당첨금 +30%.' },
  { id: 'consecutive', b: 'relic-e', name: '연번', rar: 'r', tag: 'l', desc: '로또 당첨 번호에 <b>이어진 번호</b>가 있으면 로또 당첨금 2배.' },
  { id: 'birthday', b: 'relic-e', name: '생일 번호', rar: 'c', tag: 'l', desc: '로또 당첨 번호에 <b>1~12</b>가 3개 이상이면 한도의 2배를 받는다. (로또를 산 주만)' },
  { id: 'pairs', b: 'relic-e', name: '쌍쌍바', rar: 'c', tag: 's', desc: '꽝 복권에 같은 금액 <b>쌍이 4개</b>면 복권 값의 3배를 받는다.' },
  { id: 'scombo', b: 'relic-f', name: '긁기 콤보', rar: 'r', tag: 's', desc: '긁는 복권이 연달아 당첨되면 당첨금 <b>×1.5, ×2 …</b> (최대 ×3)' },
  { id: 'lane1', b: 'relic-f', name: '1번 레인', rar: 'c', tag: 'h', desc: '<b>1번 말</b>이 1착이면 다른 말에 걸었어도 건 돈을 돌려받는다.' },
  // 살림
  { id: 'saver', b: 'relic-f', name: '저축왕', rar: 'c', tag: 'g', desc: '목표를 내고 남은 돈의 <b>10%</b>를 덤으로 받는다. (한도의 2배까지)' },
  { id: 'parttimer', b: 'relic-f', name: '알바왕', rar: 'c', tag: 'g', desc: '알바를 하루 <b>두 번</b> 할 수 있다.' },
  { id: 'monday', b: 'relic-f', name: '월요병 약', rar: 'c', tag: 'g', desc: '<b>월요일</b> 체력 +2.' },
  { id: 'weekend', b: 'relic-f', name: '주말 특근', rar: 'c', tag: 'g', desc: '<b>토 · 일</b> 체력 +1.' },
  { id: 'recycle', b: 'relic-f', name: '재활용', rar: 'r', tag: 'g', desc: '치트를 쓸 때 <b>30%</b> 확률로 사라지지 않는다.' },
  { id: 'nointerest', b: 'relic-f', name: '무이자 카드', rar: 'c', tag: 'g', desc: '사채 <b>이자가 없다</b>.' },
  { id: 'debtlever', b: 'relic-f', name: '빚투', rar: 'r', tag: 'g', desc: '사채 빚이 <b>이번 주 목표의 20%를 넘는 동안</b> 당첨금 +30%.' },
  { id: 'samegame', b: 'relic-f', name: '한 우물', rar: 'c', tag: 'g', desc: '직전과 <b>같은 종류</b>를 하면 당첨 확률 +12%.' },
  { id: 'variety', b: 'relic-f', name: '팔방미인', rar: 'c', tag: 'g', desc: '직전과 <b>다른 종류</b>를 하면 당첨금 +15%.' },
  { id: 'addict', b: 'relic-f', name: '복권 중독', rar: 'c', tag: 'g', desc: '하루 <b>4번째 판</b>부터 당첨 확률 +20%.' },
  // 저주 유물(rar x)
  { id: 'bloodpact', b: 'relic-curse', name: '피의 계약서', rar: 'x', tag: 'g', desc: '모든 당첨금 <b>+40%</b>.<br>대가: 하루 체력 <b>−1</b>.' },
  { id: 'devildice', b: 'relic-curse', name: '악마의 주사위', rar: 'x', tag: 'g', desc: '모든 당첨 확률 <b>+25%</b>.<br>대가: 꽝이 날 때마다 1회 한도의 <b>15%</b>를 더 잃는다.' },
  { id: 'greedpot', b: 'relic-curse', name: '탐욕의 항아리', rar: 'x', tag: 'g', desc: '월요일마다 그 주 목표의 <b>15%</b>를 받는다.<br>대가: 주간 목표 <b>+25%</b>. 돈을 받은 주에는 팔 수 없다.' },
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
  // 긁기 도구(sc) — 긁는 복권에서만 쓴다. 복권방의 「오늘의 도구」로 하루 하나씩 나오고, 치트 팩 · 쿠지에서도 나온다
  // 긁기 도구: use 'live' = 복권을 긁는 도중에 아래 치트 칸에서 눌러 쓴다
  { id: 'glue', sc: true, name: '딱풀', price: 3000, use: 'live', pick: 'open', desc: '긁는 중: 열린 칸 하나를, 열린 칸에 <b>둘 있는 금액</b>(가장 큰 것)으로 바꾼다. 꽝이 당첨이 된다.<br>도구로 만든 당첨은 가장 싼 복권 값의 <b>5배</b>까지.' },
  { id: 'tape', sc: true, name: '수정테이프', price: 1500, use: 'live', pick: 'open', desc: '긁는 중: 열린 칸 하나를 덮고 <b>다시 뽑는다</b>. 무엇이 나올지는 모른다.<br>도구로 만든 당첨은 가장 싼 복권 값의 <b>5배</b>까지.' },
  { id: 'magnifier', sc: true, name: '돋보기', price: 1500, use: 'live', desc: '긁는 중: 이 장이 <b>당첨인지 꽝인지</b> 미리 알려 준다.' },
  { id: 'sticker', sc: true, name: '금딱지', price: 2000, use: 'live', desc: '긁는 중: 이 장의 당첨금 <b>+30%</b>. 당첨인 걸 보고 붙여도 된다.' },
  { id: 'insure', sc: true, name: '보험 쪽지', price: 1500, use: 'live', desc: '긁는 중: <b>다섯 칸을 열기 전에</b> 쓰면, 이 장이 꽝일 때 값을 돌려받는다.' },
  { id: 'marker', sc: true, name: '매직펜', price: 2500, use: 'arm', desc: '다음 긁는 복권이 당첨이면 <b>한 등급 위</b> 당첨금.' },
  { id: 'scissors', sc: true, name: '가위', price: 1500, use: 'now', desc: '꽝 복권을 오려 붙인다. <b>아깝다 게이지</b>가 가득 찬다.' },
  { id: 'halfcoupon', sc: true, name: '반값 쿠폰', price: 1000, use: 'arm', desc: '다음 긁는 복권을 <b>반값</b>에 산다.' },
  // 특급 치트(sp) — 장날의 떠돌이 상인만 판다. 세지만 대가(bad)가 붙는다. 치트 칸을 같이 쓴다
  { id: 'debtnote', sp: true, name: '빚 문서', use: 'now', desc: '지금 이번 주 목표의 <b>30%</b>를 받는다.', bad: '다음 주 목표가 그 돈의 1.4배만큼 늘어난다.' },
  { id: 'allin', sp: true, name: '올인 부적', use: 'now', desc: '오늘 남은 판 전부 당첨금 <b>2배</b>.', bad: '오늘은 꽝 환불을 하나도 못 받는다.' },
  { id: 'awake', sp: true, name: '밤샘 각성제', use: 'now', desc: '오늘 체력 <b>+4</b>.', bad: '내일 체력 −3.' },
  { id: 'fakewin', sp: true, name: '가짜 당첨 복권', use: 'arm', desc: '다음 긁는 복권 한 장이 <b>둘째로 큰 당첨</b>이 된다.', bad: '다섯 번에 한 번은 들통나서 꽝이 된다.' },
  { id: 'fence', sp: true, name: '장물', use: 'now', desc: '희귀 유물 하나를 <b>이번 주 동안</b> 쓴다(유물 칸이 하나 비어 있어야 한다).', bad: '일요일 밤에 사라진다.' },
];
const CHEATS_N = CHEATS.filter((c) => !c.sp), CHEATS_SP = CHEATS.filter((c) => c.sp);   // 보통 치트 / 특급 치트

// 오늘의 소식(하루에 하나, 없는 날도 있다)
// 1주차의 소식은 정해져 있다(요일 0 = 월): 복권 세일과 야근 수당만(작가 2026-11-25 「1주차 암시장 떨이는 의미가 없다」). 그 뒤로도 아직 안 열린 가게의 소식은 나오지 않는다
const WEEK1_EVENTS = [null, 'sale', null, 'overtime', null, 'sale', null];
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
const TICKET_KINDS = { match: ['같은 금액 3개', '같은 금액이 <b>3개</b> 나오면 그 돈을 받는다.', '3개 일치'], lucky: ['행운 번호', '<b>행운 번호</b>와 같은 번호가 나온 칸의 돈을 받는다.', '행운 번호'], pick3: ['세 칸 긁기', '아홉 칸 중 <b>세 칸만</b> 긁는다. 셋이 같으면 당첨. 빨리 끝난다.', '세 칸'], line: ['한 줄 빙고', '같은 금액 3개가 <b>한 줄</b>(가로 · 세로 · 대각선)로 서야 당첨.', '한 줄'], bag: ['복주머니', '내 주머니에서 뽑은 공 아홉 개 가운데 같은 공이 <b>3개</b>면 당첨.', '내 주머니'] };
// 천장 — 긁는 복권이 연달아 꽝이면 다음 장은 가장 작은 당첨(본전)을 보장한다.
// 처음에는 없다. 복이 스킬 「든든한 천장」(단계마다 skill[단계 − 1]번)이나 낮춰 주는 물건(소품 pity · 유물 깨진 거울)을 얻으면 생기고, 모을수록 낮아진다(작가 2026-11-25).
// base = 스킬 없이 물건만으로 생길 때의 높이(첫 한 칸을 깎기 전), min = 가장 낮은 높이
// 긁는 복권의 운 감쇠 — 행운 · 「좋은 쪽」 추첨이 겹쳐 올린 기대 당첨금이 그 복권 맨 값(행운 없이)의 knee배를 넘으면, 넘는 몫은 slope만큼만 든다. 당첨 확률은 아무리 높아도 max.
// 유물 하나하나는 여전히 보탬이 되지만 곱으로 터지지는 않는다(작가 2026-11-25 「당첨 93%에 기대값 5배, 3주차에 113만 원」 — 그때는 행운 ×2.2에 투시 안경이 곱해져 맨 값의 3배였다)
const SCRATCH_CAP = { knee: 1.25, slope: 0.15, max: 0.75 };
const PITY = { base: 11, skill: [9, 7, 5], min: 3, mirror: 2 };
const TICKET_SLOTS = [
  { kind: 'match', price: 1, need: 0, table: [[1, 0.30], [2, 0.08], [5, 0.02], [10, 0.006], [30, 0.0015], [100, 0.0003]] },
  { kind: 'lucky', price: 2, need: 0, table: [[1, 0.26], [2, 0.09], [5, 0.022], [10, 0.007], [30, 0.002], [100, 0.0004]] },
  { kind: 'pick3', price: 3, need: 6, book: { n: 60, prizes: [[15, 1], [5, 2], [2, 6], [1, 11]] } },
  { kind: 'line', price: 5, need: 14, book: { n: 60, prizes: [[25, 1], [5, 2], [2, 4], [1, 9]] } },
  { kind: 'match', price: 10, need: 24, book: { n: 60, prizes: [[30, 1], [5, 1], [2, 4], [1, 8]] } },
];
TICKET_SLOTS.forEach((sl, i) => { if (FLOW.ticketNeed[i] != null) sl.need = FLOW.ticketNeed[i]; });
// ── 별난 복권 ── 긁기는 그대로 두고 고를 것을 하나씩 얹은 여섯 종(작가 2026-11-30 「전부 해 봐, 각각 다른 복권으로」). 숫자는 모두 만든 쪽이 잡은 첫 값이다.
//   tw = 얹은 규칙. 판이 바뀌어도 이름 · 그림은 같고 값만 커진다. 그림은 긁기 무늬(scratch-sym)를 빌려 쓴다.
const TWIST_FROM = TICKET_SLOTS.length;   // 이 자리부터가 별난 복권
const TWISTS = {
  layer: { name: '두 겹 은박', ico: 's4', hue: 'plum', short: '한 겹 더', rule: '한 겹 더', desc: '같은 금액 <b>3개</b>면 당첨. 당첨되면 <b>한 겹 더</b> 긁을 수 있다 — <b>×2</b>가 나오거나 <b>절반</b>이 날아간다.' },
  wear: { name: '닳은 동전', ico: 's7', hue: 'copper', short: '다섯 칸만', rule: '다섯 칸만', desc: '같은 금액 <b>3개</b>면 당첨인데, 동전이 닳아 <b>다섯 칸만</b> 열 수 있다. 공 색이 은박 위로 비친다 — 색 하나에 금액이 <b>두 가지</b>씩이다.' },
  hint: { name: '줄 끝 숫자', ico: 's3', hue: 'amber', short: '줄 힌트', rule: '후보 셋 · 네 칸', desc: '줄 끝 숫자 = 그 줄에 숨은 <b>후보 공</b>의 수. 후보 셋을 <b>네 칸 안에</b> 다 열어야 하고, 셋이 <b>같은 금액</b>이면 당첨(다르면 꽝).' },
  chain: { name: '줄줄이 체리', ico: 's2', hue: 'green', short: '줄줄이', rule: '같은 색 줄줄이', desc: '공 색이 비친다. <b>같은 색</b>을 연달아 열 때마다 이 장의 당첨금이 <b>+6%</b>(여섯 번까지).' },
  card: { name: '무늬 수첩', ico: 's1', hue: 'ink', short: '수첩 도장', rule: '별 공 = 수첩 도장', desc: '<b>별 공</b>의 무늬가 오늘의 <b>무늬 수첩</b>에 찍힌다. 수첩에 한 줄이 서면 덤을 받는다. 수첩은 주마다 새로 받는다.' },
  bag: { name: '복주머니', ico: 's8', hue: 'amber', short: '내 주머니', rule: '내 공 주머니', desc: '<b>내 주머니</b>에서 공 아홉 개를 뽑는다. 같은 공 <b>3개</b>면 당첨. 주머니는 <b>손질</b>해서 키운다.' },
};
const LAYER = { p: 0.35 };                       // 한 겹 더: ×2가 나올 확률(아니면 절반)
const WEAR_OPEN = 5, HINT_OPEN = 4;             // 열 수 있는 칸 수
const WEAR_CATCH = 0.8, CHAIN_AVG = 4;          // 기대값 표시용: 닳은 동전에서 당첨을 찾아내는 비율(어림) · 줄줄이의 평균 이음 수(어림)
const CHAIN = { per: 0.06, max: 6 };            // 같은 색 한 번 이을 때마다 당첨금 +per, max번까지
const SYMCARD = { line: 0.5, full: 3 };           // 무늬 수첩: 한 줄 = 복권 값의 line배, 다 채우면 full배
// 복주머니: 공의 값 = 복권 값의 배수(0 = 꽝 공). 판갈이 때 처음 주머니로 돌아간다. 손질은 한 판에 max번, 값은 복권 값 × cost × grow^(한 횟수)
const BAG = { start: [1, 1, 1, 1, 2, 2, 2, 3, 3, 5, 5, 10, 0, 0, 0], tiers: [1, 2, 3, 5, 10, 20, 50], max: 4, cost: 4, grow: 1.7, min: 13 };
const BAG_UPS = {
  cut: { name: '꽝 공 하나 빼기', desc: '주머니에서 꽝 공 하나를 뺀다.' },
  up: { name: '낮은 공 올리기', desc: '가장 낮은 공 하나를 한 등급 위로 올린다.' },
  twin: { name: '짝 맞추기', desc: '둘뿐인 공(3 이하) 가운데 가장 작은 것을 하나 더 넣는다.' },
  top: { name: '큰 공 올리기', desc: '가장 큰 공 하나를 한 등급 위로 올린다.' },
  trim: { name: '낮은 공 빼기', desc: '가장 낮은 숫자 공 하나를 뺀다(꽝 공은 그대로 남는다).' },
};
[['layer', 1, [[1, 0.30], [2, 0.08], [5, 0.02], [10, 0.006], [30, 0.0015], [100, 0.0003]]],
 ['wear', 2, [[1, 0.30], [3, 0.07], [5, 0.025], [10, 0.007], [30, 0.002], [100, 0.0004]]],
 ['hint', 2, [[1, 0.26], [3, 0.07], [5, 0.025], [10, 0.007], [30, 0.002], [100, 0.0004]]],
 ['chain', 3, [[1, 0.24], [2, 0.065], [5, 0.016], [10, 0.005], [30, 0.0012], [100, 0.0003]]],
 ['card', 3, [[1, 0.24], [2, 0.08], [5, 0.02], [10, 0.006], [30, 0.0015], [100, 0.0003]]],
 ['bag', 5, [[1, 0], [2, 0], [3, 0], [5, 0], [10, 0]]],
].forEach(([tw, price, table]) => TICKET_SLOTS.push({ kind: tw === 'bag' ? 'bag' : 'match', tw, price, need: 0, table }));
// 판 — BOARD_SPAN주마다 복권방이 통째로 바뀐다(판갈이: 1 · 3 · 5주차 …). b = 그림 묶음, tickets = [이름, 그림, 색]
const BOARD_SPAN = FLOW.boardSpan, BOARD_EARLY = 2, BOARD_SPAN_LATE = FLOW.boardSpanLate;   // 처음 두 판은 BOARD_SPAN주씩, 그 뒤는 BOARD_SPAN_LATE주씩
const BOARDS = [
  { name: '동네 복권방', b: 'play', tickets: [['동전 한 닢', 't_coin', 'copper'], ['세잎클로버', 't_clover', 'green'], ['황금 돼지', 't_pig', 'amber'], ['왕관', 't_crown', 'plum'], ['블랙 다이아', 't_black', 'ink']] },
  { name: '시장통 복권방', b: 'tickets-a', tickets: [['은화 두 닢', 'b2_0', 'ink'], ['네잎클로버', 'b2_1', 'green'], ['복돼지 잔치', 'b2_2', 'copper'], ['임금님 왕관', 'b2_3', 'amber'], ['검은 진주', 'b2_4', 'plum']] },
  { name: '역 앞 명당', b: 'tickets-a', tickets: [['금화 주머니', 'b3_0', 'amber'], ['클로버 밭', 'b3_1', 'green'], ['돼지꿈', 'b3_2', 'copper'], ['왕관 수집가', 'b3_3', 'plum'], ['다이아 광산', 'b3_4', 'ink']] },
  { name: '강남 1등 명당', b: 'tickets-b', tickets: [['금괴 한 줄', 'b4_0', 'amber'], ['황금 클로버', 'b4_1', 'green'], ['황금 돼지 저택', 'b4_2', 'copper'], ['회장님 금고', 'b4_3', 'plum'], ['블루 다이아', 'b4_4', 'ink']] },
  { name: 'VIP 라운지', b: 'tickets-b', tickets: [['플래티넘 코인', 'b5_0', 'ink'], ['다이아 클로버', 'b5_1', 'green'], ['돼지 금고', 'b5_2', 'copper'], ['로열 크라운', 'b5_3', 'plum'], ['블랙 다이아몬드', 'b5_4', 'ink']] },
];
// ── 벌점 무늬 ── 보통 복권의 아홉 칸에 섞여 나온다(작가 2026-11-26 「레퍼런스 게임 느낌 · 꽝일 것 같을 때 치트로 판을 뒤집는」).
//   칸마다 공이 들어 있다(작가 2026-11-26 「이 정도 긁으면 다 알아 버린다 · 숫자를 공 같은 것에 넣어서 훼이크」). 살짝 긁으면 공의 색만 보이고, 칸이 반 넘게 긁혀야(OPEN_AT) 공이 깨져 속이 나온다.
//   벌점 무늬는 보통 색 공 속에 숨는다(겉으로는 구분되지 않는다). 당첨은 열린 칸으로만 친다 — 당첨이 서면 멈출지 더 열지가 판단이다.
//   fine = 벌금(복권 값의 배수) · warn = 처음 warn번은 경고만 · pct = 가진 돈의 비율(값의 min~max배 사이). (void = 그 장의 당첨금 몰수: 규칙은 남아 있지만 지금은 쓰지 않는다)
const OPEN_AT = 0.22;   // 칸의 이만큼이 긁히면 열린다(동전으로 한 번 쓱 지나가면 열린다)
const TRAPS = {
  worm: { name: '벌레', fine: 0.2, rule: '벌금 = 복권 값의 20%' },
  cat: { name: '검은 고양이', fine: 0.25, rule: '벌금 = 복권 값의 25%' },
  snake: { name: '뱀눈', fine: 1.5, warn: 1, rule: '하나는 경고, 둘이면 벌금 = 값의 1.5배' },
  thief: { name: '도둑', pct: 0.03, min: 0.3, max: 2, rule: '가진 돈의 3%를 훔쳐 간다' },
  bomb: { name: '폭탄', fine: 0.3, rule: '벌금 = 복권 값의 30%' },
};
// 판마다 · 자리마다 놓이는 벌점 무늬 [무늬, 칸 수]. 세 칸 긁기(셋째 자리)에는 없다. 첫 판 첫 복권은 벌점이 없다(긁는 법을 익히는 자리)
const TRAP_BOARDS = [
  [null, ['worm', 1], null, ['cat', 1], ['bomb', 1]],
  [['worm', 1], ['snake', 2], null, ['thief', 1], ['bomb', 1]],
  [['cat', 1], ['worm', 2], null, ['snake', 2], ['bomb', 2]],
  [['thief', 1], ['cat', 2], null, ['bomb', 1], ['snake', 3]],
  [['worm', 2], ['thief', 2], null, ['cat', 2], ['bomb', 2]],
];
const DARK_WIN = { p: 0.35, bonus: 0.5 };   // 당첨 장에서 당첨 칸 하나가 검은 공에 숨을 확률 · 그걸 열어 당첨되면 붙는 덤
const DARK_EXTRA = [1, 2];   // 검은 공에 벌점 무늬 말고 섞이는 금액 칸 수(최소 · 최대)
const TOOL_CAP = 5;   // 도구(딱풀 · 수정테이프 · 핀셋)로 만든 당첨의 상한 = 그 판에서 가장 싼 복권 값의 몇 배
const START_CHEATS = ['glue', 'magnifier'];   // 새 판을 시작할 때 쥐고 있는 긁기 도구
// 아깝다 게이지 — 긁는 복권이 꽝일 때마다 한 칸. need칸이 차면 다음 보통 복권은 당첨이면 2배, 꽝이면 값과 체력을 돌려받는다(기본으로 있다. 천장은 스킬 쪽)
const NEAR = { need: 4 };
const SC_SHELF = { markup: 1, tools: 3, relics: 1 };   // 복권방 「오늘의 도구」: 긁기 도구 하나를 치트 값의 markup배에 판다(하루 하나)
const STAMP_CARRY = { per: 4, max: 4 };   // 판이 바뀔 때 지난 도장 4개마다 1개를 들고 간다
// 누적 잭팟 — 꽝이 날 때마다 복권 값의 feed만큼 통에 쌓이고, 잭팟 무늬 셋이 나오면 통째로 가져간다
// chance = 가장 싼 복권 한 장의 확률. 비싼 복권은 값 배수(1 · 2 · 3 · 5 · 10)만큼 잘 나온다
const JACKPOT = { base: 5000, feed: 0.1, chance: 0.003, max: 0.05, tease: 0.1 };
// 황금 복권 — 가끔 다음 복권이 금테로 나온다(어느 등급에 쓸지는 고를 수 있다). 당첨금 3배
const GOLD = { chance: 0.05, mult: 3 };
// 보너스 칸 — 아홉 칸 중 하나에 숨는다
const BONUS = { x2: { label: '×2', p: 0.12, text: '당첨금 2배' }, free: { label: '한 장 더', p: 0.08, text: '복권 값 · 체력 돌려받음' }, coin: { label: '용돈', p: 0.1, back: 0.5, text: '복권 값의 절반을 돌려받음' }, stamp: { label: '도장+2', p: 0.08, text: '도장 2개 더' } };   // 금빛 덤 공. p = 나올 확률(×2는 당첨 장, 한 장 더는 꽝 장에서)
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
  { id: 'maxbet', text: '가게 한도를 꽉 채워 걸기', need: 1, on: 'maxbet', week: 6 },
  // 즉석 복권 편(1장)의 과제들
  { id: 'tool1', text: '긁는 중에 도구 하나 쓰기', need: 1, on: 'livecheat' },
  { id: 'clean', text: '금빛 덤 공이 든 복권 긁기', need: 1, on: 'bonusball' },
  { id: 'clean3', text: '금빛 덤 공이 든 복권 3장 긁기', need: 3, on: 'bonusball', week: 2 },
  { id: 'flip', text: '도구로 꽝을 당첨으로 뒤집기', need: 1, on: 'flip', week: 2 },
  { id: 'near', text: '아깝다 게이지 터뜨리기', need: 1, on: 'near' },
];
// 1주차의 과제는 정해져 있다(요일 0 = 월): 복이가 하루에 하나씩 복권방의 것들을 알려 준다
const WEEK1_MISSIONS = ['scr3', 'clean', 'work', 'tool1', 'lotto', 'near', 'win2'];
// 문방구 뽑기판 — 주마다 새 판. cells칸에 상품이 정해진 수만큼 숨어 있고, 남은 상품이 다 보인다. 한 칸 값 = 1,000 × K
// ── 뽑기방 ── 문방구 뽑기판이 옮겨 온 가게(개방 주차는 flow.js unlock.punch). 쿠지판 · 카드 · 피규어. 정보(남은 상품 · 시세 · 소문)를 보고 고르는 곳이다
// 쿠지판: 한 주에 판 여럿이 걸리고, 판마다 남은 상품이 다 보인다. 하루 daily칸(판을 가리지 않고, 체력 안 듦).
//   밤마다 다른 손님이 판마다 night칸씩 뜯어 가되 마지막 keep칸은 남긴다. 마지막 칸을 뜯은 사람이 「라스트원 상」(last)을 받는다.
//   price = 한 칸 값(그 주 목표의 unit% × price — 동전판 한 칸이 목표의 0.5%). need = 그 가게가 열린 뒤에만 걸리는 판
//   상품: mult 현금(칸 값의 배수) · stamina · stamp · fig 피규어(등급) · pack 카드 팩 · relic · cheat · scrip
// 엮임(작가 2026-11-25): 꽝 칸에서도 카드 한 장이 나온다 / 일반 카드 cardSwap장 = 쿠지 무료 한 칸 / 겹친 피규어 = 카드 기본 팩 / 카드 풀셋 = 짝 시리즈의 피규어 하나.
// 하루 daily칸까지는 정가, 그 뒤로는 한 칸마다 over만큼 비싸진다(몰아 뜯을 수는 있다)
const KUJI = { unit: 0.3, daily: 3, over: 0.5, cardSwap: 5, night: 4, keep: 3, boards: [
  { id: 'coin', name: '동전판', price: 1, cols: 10, cells: 40, what: '현금 · 체력 · 도장', prizes: [
    { id: 'p1', name: '1등', mult: 15, n: 1 }, { id: 'p2', name: '2등', mult: 5, n: 2 }, { id: 'p3', name: '3등', mult: 2, n: 4 }, { id: 'p4', name: '본전', mult: 1, n: 7 },
    { id: 'drink', name: '자양강장제', stamina: 1, n: 3, text: '체력 +1' }, { id: 'stamp', name: '복권방 도장', stamp: 2, n: 2, text: '2개' }], last: { name: '라스트원 상', mult: 5 } },
  { id: 'fig', name: '피규어판', price: 2, cols: 10, cells: 30, what: '이번 주 시리즈의 피규어 · 카드 팩', prizes: [
    { id: 'A', name: 'A상', fig: 'r', n: 1, text: '희귀 피규어' }, { id: 'B', name: 'B상', fig: 'c', n: 4, text: '피규어' }, { id: 'C', name: 'C상', pack: 'std', n: 4, text: '카드 기본 팩' }, { id: 'D', name: 'D상', mult: 0.5, n: 6 }], last: { name: '라스트원 상', fig: 's', text: '한정판 피규어' } },
  { id: 'dark', name: '뒷골목판', price: 4, cols: 8, cells: 24, need: 'shop', what: '유물 · 치트 · 암표', prizes: [
    { id: 'A', name: 'A상', relic: 1, n: 1, text: '유물 하나' }, { id: 'B', name: 'B상', cheat: 1, n: 3, text: '치트 하나' }, { id: 'C', name: 'C상', scrip: 1, n: 4, text: '암표 1장' }], last: { name: '라스트원 상', scrip: 3, text: '암표 3장' } },
] };
// 피규어 — 피규어판에서 나온다. 주마다 시리즈 하나가 걸린다(FIG_SERIES 차례. need = 그곳이 열린 뒤에만). rar: c 일반(B상) · r 희귀(A상) · s 한정(라스트원)
// 가진 피규어의 stat은 살림처럼 더해지고(이번 판), 한 시리즈 여섯을 다 모으면 full이 더 붙는다. 겹치면 가게가 되사 준다(FIG_SELL × 동전판 한 칸 값)
// 「스테이지 온!」은 성인 아이돌 그룹, 「심야 한정」은 19 딱지가 붙은 성인 캐릭터 라인(수영복 · 바니 차림까지, 벗은 그림은 없다)
const FIG_SERIES = [
  { id: 'boki', b: 'fig-a', name: '복권방 친구들', full: { luck: 3 }, fullDesc: '행운 +3%' },
  { id: 'mecha', b: 'fig-a', name: '합체 용사 로또카이저', full: { guts: 10 }, fullDesc: '배짱 +10' },
  { id: 'idol', b: 'fig-b', name: '스테이지 온!', full: { charm: 5 }, fullDesc: '매력 +5' },
  { id: 'night', b: 'fig-b', name: '심야 한정', need: 'downtown', adult: true, full: { payoutG: 5 }, fullDesc: '도박 당첨금 +5%' },
];
const FIGURES = [
  { id: 'f_boki', s: 'boki', rar: 'c', name: '견습 복이', stat: { luck: 1 }, desc: '행운 +1%' },
  { id: 'f_pig', s: 'boki', rar: 'c', name: '돼지 저금통', stat: { quest: 10 }, desc: '의뢰 사례 +10%' },
  { id: 'f_clover', s: 'boki', rar: 'c', name: '네잎이', stat: { luck: 1 }, desc: '행운 +1%' },
  { id: 'f_daruma', s: 'boki', rar: 'c', name: '오뚝이', stat: { mission: 10 }, desc: '오늘의 도전 보상 +10%' },
  { id: 'f_toad', s: 'boki', rar: 'r', name: '황금 두꺼비', stat: { payout: 2 }, desc: '당첨금 +2%' },
  { id: 'f_goldboki', s: 'boki', rar: 's', name: '금박 복이', stat: { luck: 3 }, desc: '행운 +3%' },
  { id: 'f_unit1', s: 'mecha', rar: 'c', name: '1호기 불꽃', stat: { guts: 3 }, desc: '배짱 +3' },
  { id: 'f_unit2', s: 'mecha', rar: 'c', name: '2호기 파도', stat: { guts: 3 }, desc: '배짱 +3' },
  { id: 'f_unit3', s: 'mecha', rar: 'c', name: '3호기 번개', stat: { wage: 10 }, desc: '성실 +10' },
  { id: 'f_fixer', s: 'mecha', rar: 'c', name: '정비 로봇 꽝돌이', stat: { wage: 10 }, desc: '성실 +10' },
  { id: 'f_kaiser', s: 'mecha', rar: 'r', name: '합체 로또카이저', stat: { guts: 8 }, desc: '배짱 +8' },
  { id: 'f_clear', s: 'mecha', rar: 's', name: '클리어 로또카이저', stat: { guts: 12, limitG: 5 }, desc: '배짱 +12 · 도박 한도 +5%' },
  { id: 'f_haru', s: 'idol', rar: 'c', name: '리더 하루', stat: { charm: 1 }, desc: '매력 +1' },
  { id: 'f_sora', s: 'idol', rar: 'c', name: '보컬 소라', stat: { charm: 1 }, desc: '매력 +1' },
  { id: 'f_mina', s: 'idol', rar: 'c', name: '댄서 미나', stat: { charm: 1 }, desc: '매력 +1' },
  { id: 'f_yui', s: 'idol', rar: 'c', name: '래퍼 유이', stat: { charm: 1 }, desc: '매력 +1' },
  { id: 'f_airi', s: 'idol', rar: 'r', name: '센터 아이리', stat: { charm: 3 }, desc: '매력 +3' },
  { id: 'f_stage', s: 'idol', rar: 's', name: '콘서트 한정 아이리', stat: { charm: 5 }, desc: '매력 +5' },
  { id: 'f_bunny', s: 'night', rar: 'c', name: '바니 딜러', stat: { guts: 4 }, desc: '배짱 +4' },
  { id: 'f_beach', s: 'night', rar: 'c', name: '해변의 인명구조원', stat: { charm: 2 }, desc: '매력 +2' },
  { id: 'f_maid', s: 'night', rar: 'c', name: '심야 바텐더', stat: { limitG: 5 }, desc: '도박 한도 +5%' },
  { id: 'f_racer', s: 'night', rar: 'c', name: '레이싱 모델', stat: { payoutG: 2 }, desc: '도박 당첨금 +2%' },
  { id: 'f_queen', s: 'night', rar: 'r', name: '카지노의 여왕', stat: { payoutG: 4 }, desc: '도박 당첨금 +4%' },
  { id: 'f_black', s: 'night', rar: 's', name: '검은 상자 한정판', stat: { payoutG: 6, charm: 3 }, desc: '도박 당첨금 +6% · 매력 +3' },
];
const FIG_SELL = { c: 1, r: 4, s: 10 };
// 카드 — 세 시리즈 × 10장(일반 C 5 · 레어 R 3 · 슈퍼 레어 S 1 · 울트라 레어 U 1). 값 = 그 주 목표의 CARD_VAL% × 그 카드의 시세(1 = 평소 값)
// 카드는 한 주가 한 시즌이다: 일요일 밤에 남은 카드는 가게가 시세의 clear배에 정리하고(CARD_MKT.clear), 월요일에 시세가 처음으로 돌아간다. 도감(META.cards)만 남는다
const CARD_SERIES = [{ id: 'mon', name: '주머니 괴수', fig: 'mecha' }, { id: 'ball', name: '동네 야구 스타', fig: 'boki' }, { id: 'photo', name: '스테이지 온! 포토카드', fig: 'idol' }];   // fig = 풀셋을 넘기면 피규어를 주는 시리즈
const CARD_RAR = { C: '일반', R: '레어', S: '슈퍼 레어', U: '울트라 레어' };
const CARD_VAL = { C: 0.04, R: 0.2, S: 1.5, U: 8 };   // 그 주 목표의 %(초반에 팩이 부담스럽지 않게 낮췄다)
const CARDS = [
  ['mon', ['불꼬리 여우', '물방울이', '새싹 고슴도치', '찌릿나방', '돌거북', '화염룡', '해일고래', '숲의 왕', '번개 황제', '무지개 봉황']],
  ['ball', ['1번 타자', '불펜 투수', '유격수', '안방마님 포수', '대주자', '4번 타자', '마무리 투수', '도루왕', '올해의 신인왕', '전설의 20승 투수(사인)']],
  ['photo', ['하루 일반 컷', '소라 일반 컷', '미나 일반 컷', '유이 일반 컷', '아이리 일반 컷', '단체 무대 컷', '연습실 컷', '팬 사인회 컷', '아이리 사인 포카', '미공개 한정 포카']],
].flatMap(([sid, names]) => names.map((name, i) => ({ id: sid + i, s: sid, rar: 'CCCCCRRRSU'[i], name })));
// 팩 — price = 그 주 목표의 몇 %. cards 장수 가운데 rare장은 레어 이상 칸. stock = 하루 재고(box는 한 주에 하나). mix는 시리즈가 섞여 나온다
const CARD_PACKS = [
  { id: 'std', name: '기본 팩', price: 1.5, cards: 5, rare: 1, stock: 5, desc: '5장 · 한 장은 레어 이상' },
  { id: 'mix', name: '떨이 팩', price: 0.25, cards: 3, rare: 0, stock: 3, mix: true, desc: '3장 · 시리즈가 섞여 있다 · 레어는 드물다' },
  { id: 'prem', name: '프리미엄 팩', price: 2.2, cards: 3, rare: 2, stock: 1, desc: '3장 · 두 장이 레어 이상' },
  { id: 'box', name: '박스(10팩)', price: 13, packs: 10, stock: 1, weekly: true, desc: '기본 팩 10개 · 슈퍼 레어 이상 한 장 보장' },
];
const CARD_SLOT = { common: { C: 85, R: 15 }, rare: { R: 72, S: 23, U: 5 }, mix: { C: 90, R: 9, S: 1 } };
// 시세 — 밤마다 움직인다: 평소 값(1)으로 당겨지는 힘 pull, 조금씩 식는 drift, 등급마다 흔들림 vol. 팔면 눌리고(press) 사면 오른다.
//   소문(하루에 하나): 내일 그 카드가 오른다 / 내린다. rumorTrue 확률로 참 — 참이면 up · down 배만큼 움직이고, 헛소문이면 반대로 조금 움직인다. 눈팅(체력 research)으로 참 · 거짓을 안다
//   낱장: 하루 single장(소문난 카드는 꼭 있다), 값 × buy. 가게 매입은 값 × sell. 구함: 누군가 그 카드를 값 × want에 산다(wantDays일 동안)
const CARD_MKT = { buy: 1.15, sell: 0.85, drift: -0.01, pull: 0.1, vol: { C: 0.04, R: 0.08, S: 0.12, U: 0.16 }, min: 0.3, max: 4, press: 0.03, clear: 0.5, rumorTrue: 0.7, up: [1.5, 2.2], down: [0.45, 0.7], single: 3, want: 1.6, wantDays: 2, research: 1, setMult: 2, setScrip: 3 };
// 따블 승부 — 당첨 직후 「받는다 / 두 배에 건다」. 반반, max번까지
const DOUBLE = { p: 0.5, max: 3, cap: 0.53 };   // cap = 스킬 · 옷으로 올려도 이길 확률은 여기까지
// 패자부활 추첨 — 꽝 한 번 = 응모권 한 장. 일요일 밤 결산 직전에 한 장씩 추첨한다. 당첨금 = mult × 그 주 한도
const SECOND = { max: 40, tiers: [{ name: '1등', p: 0.002, mult: 10 }, { name: '2등', p: 0.01, mult: 2 }, { name: '3등', p: 0.06, mult: 0.5 }] };
// 야바위 아저씨 — 가끔 거리에 나온다. 컵 셋 가운데 하나. 매력이 높으면 빈 컵 하나를 슬쩍 열어 준다(그때는 바꾸는 쪽이 유리하다)
const YABAWI = { chance: 0.35, pay: 2.2, bets: [0.5, 1, 2], hintBase: 0.1, hintPer: 0.02, hintMax: 0.6 };
// 주간 빙고 — 한 판 할 때마다 행운 번호(1~25) 하나가 나온다. 줄마다 한도 × line, 다 채우면 한도 × full
const BINGO = { size: 5, line: 0.5, full: 10 };
const BOOK_NIGHT_SALE = 0.15;                  // 밤마다 다른 손님이 사 가는 몫(한 판 장수 대비)
const SCRATCH_DECOY = [1, 2, 5, 10, 20, 50, 100];   // 꽝 칸에 섞여 보이는 금액 배수

const LOTTO_BASE_POOL = 30;   // 공 30개에서 6개(4개 맞음이 줄마다 0.7%쯤 — 걸어 두면 가끔 터진다)
const LOTTO_PRIZE = { 2: 1, 3: 3, 4: 30, 5: 300, 6: 5000 };   // 줄 값의 배수(2개는 본전)
const LOTTO_KNOWN_MAX = 2;   // 미리 아는 당첨 번호는 한 주에 여기까지(쪽지 · 내부자 · 레이더 · 귀띔을 다 합쳐)
const LOTTO_LINES = 5;

const PENSION_TICKETS = 2;
// 끝에서부터 맞은 자리 수 → 보상
const PENSION_PRIZE = { 1: { mult: 1 }, 2: { mult: 10 }, 3: { daily: 2 }, 4: { daily: 20 } };   // 한 자리는 본전
const PENSION_DAYS = 28;   // 연금은 당첨된 뒤 이만큼의 아침 동안 들어온다

const PB_PAY = { side: 2, num: 9 };

const HORSE_NAMES = ['번개돌이', '월급루팡', '칼퇴근', '로또한방', '치킨런', '한강뷰', '존버왕', '떡상', '풀매수', '야근싫어', '인생역전', '금수저', '흑진주', '백설기', '대박이', '불금질주', '통장잔고', '막차', '새벽배송', '김밥천국'];
const HORSE_TAKEOUT = 0.9;   // 마사회 몫 10%(유물 없이 걸면 조금씩 잃는다)

const WORK_WAGE = 1000, WORK_WAGE_STEP = 1000;   // 편의점 일당 = 1,000 + 주차마다 1,000. 기본 판은 빡빡하고, 복이 스킬(시급 협상 · 체력 단련)과 자격증이 푼다(작가 2026-11-25 「영구 성장을 켠 상태에서 쉬워야」)

// 사채: 한 주에 한도의 5배까지, 빌린 돈 × (1 + 이자)가 그 주 목표에 얹힌다
const LOAN_CAP_MULT = 5, LOAN_INTEREST = 0.3;

// 거래소 — 포지션 값은 밤마다 움직인다(등락률은 레버리지가 이미 들어간 값). 포지션 하나는 한도의 3배까지
const MARKET_CAP_MULT = 3, MARKET_FEE = 0.01;
// 증권가 찌라시 — 날마다 종목 하나의 내일 방향이 돈다. real 확률로 참(유물 「내일 신문」 · 「찌라시」는 따로, 틀리지 않는다)
const MARKET_TIP = { real: 0.65 };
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
  bj: { name: '블랙잭', new: '딜러보다 21에 가까우면 1.7배. 처음 두 장이 21이면 2배.', tip: ['카드 합이 <b>21</b>에 가까운 쪽이 이긴다. 21을 넘으면 진다. 그림 카드는 10, A는 1이나 11.', '<b>히트</b>는 한 장 더, <b>스탠드</b>는 멈춤, <b>더블</b>은 판돈을 두 배로 걸고 딱 한 장만 받는다. 딜러는 17이 될 때까지 받는다.', '<b>행운</b>이 높으면 21을 넘길 카드를 한 번 다시 뽑아 준다.'] },
  food: { name: '먹거리 좌판', new: '시장 골목의 좌판들. 사 먹으면 그날 밤까지 버프가 붙는다. 하루 두 끼, 무엇이 나올지는 복불복.', tip: [] },
  raffle: { name: '경품 추첨소', new: '응모권 한 장에 추첨기를 한 번 돌린다. 응모권은 시장에서 사 먹거나 알바를 하면 한 장씩 생긴다.', tip: [] },
  punch: { name: '뽑기방', new: '쿠지판 · 카드 팩 · 피규어를 파는 가게. 남은 상품과 시세가 다 보인다. 체력은 들지 않는다.', tip: ['<b>쿠지판</b>은 칸을 뜯으면 그 자리에서 상품이 나온다. 판마다 <b>남은 상품</b>이 다 보이고, <b>마지막 칸</b>을 뜯은 사람이 라스트원 상을 받는다. 하루 세 칸.', '<b>카드 팩</b>을 뜯어 나온 카드는 <b>시세</b>대로 팔 수 있다. 시세는 밤마다 움직이고, 게시판의 <b>소문</b>이 내일 오르내릴 카드를 알려 준다(헛소문도 있다).', '<b>피규어</b>는 가지고 있으면 스탯이 붙는다. 시리즈 여섯을 다 모으면 덤이 더 붙는다.'] },
  double: { name: '따블 승부', new: '도박에서 이긴 직후, 딴 돈을 걸고 두 배를 노린다. 3번까지 이어 갈 수 있다.' },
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
  { target: 'job', text: '<b>편의점 알바</b>는 잃을 일이 없는 돈이야. 몇 번 일해서 얼굴을 익히면 사장님이 <b>물건</b>(치트)도 내준다냥.' },
  { target: 'lotto', text: '<b>로또</b>는 토요일 밤에 추첨해. 한 줄 사 둬라냥.' },
  { target: 'end', text: '체력을 다 쓰면 <b>하루 마치기</b>. 일요일 밤에 목표 금액을 낸다냥.' },
];
// 컷신 — 한 컷씩, 글은 한 줄씩 넘긴다. art = assets/cut/<art>/<art>.png(없으면 ico 아이콘으로 대신), fx = 컷이 뜰 때 연출(flicker · shake · flash)
// lines: 글자열이면 해설, { who: 'boki' | 'me', pose, t }면 대사(boki = 도우미 고양이 복이, pose = assets/mascot/boki/<pose>.png)
// 서술 줄은 주인공의 속말(1인칭)이고, 숫자는 FLOW · ROOM의 값을 읽어 쓴다(값을 고치면 대사도 따라간다)
const manWon = (n) => { const m = Math.floor(n / 10000), c = Math.round((n % 10000) / 1000); return (m ? (m === 1 ? '만' : m + '만') : '') + (c ? (m ? ' ' : '') + c + '천' : '') + ' 원'; };
const CUTS = {
  // 첫 복권을 사기 전
  get intro() {
    const have = manWon(START_MONEY), debt = manWon(TARGETS[0]), fix = manWon((ROOM.find((r) => r.id === 'monitors') || { price: 30000 }).price);
    return [
      { art: 'room', ico: ['room', 'monitors'], fx: 'flicker', lines: [
        { who: 'me', t: '켜져라. 한 번만.' },
        '전원 단추를 스무 번쯤 눌렀다. 컴퓨터는 대답이 없다.',
        '백수 3년. 이 고시원 방에서 내 편은 컴퓨터 하나였는데.',
      ] },
      { art: 'bill', ico: ['ui', 'debt'], fx: 'shake', lines: [
        `<b>「수리 견적 — ${fix}」</b>`,
        `통장에는 ${have}이 있다. 견적서는 그 사정을 모른다.`,
        `달력의 빨간 동그라미는 일요일. 사채 ${debt}을 갚는 날이다.`,
        `세 번을 세어 봐도 ${have}은 ${debt}이 되지 않았다.`,
      ] },
      { art: 'flyer', ico: ['venue', 'scratch'], lines: [
        '방에 있어 봐야 돈이 늘 리 없다. 일단 나왔다.',
        '<b>「즉석복권 — 긁으면 바로!」</b>',
        '전봇대가 말을 건다. 하필 지금, 하필 나한테.',
        '천 원이면 라면 한 봉지다. …속는 셈 치자.',
      ] },
    ];
  },
  // 첫 복권이 당첨된 뒤 — 고양이를 만나고 방으로 돌아간다
  get after() {
    const win = manWon(INTRO_WIN), debt = manWon(TARGETS[0]);
    return [
      { art: 'win', ico: ['play', 't_coin'], fx: 'flash', lines: [
        { who: 'me', t: `…${win}?` },
        `천 원이 ${win}이 됐다. 손이 떨려서 복권을 떨어뜨릴 뻔했다.`,
        '이거다. 이걸로 빚도 갚고 컴퓨터도 고친다.',
      ] },
      { art: 'cat', ico: ['venue', 'scratch'], lines: [
        { who: 'boki', pose: 'idle', t: '좋아 죽네. 그거, 네 운인 줄 알지?' },
        '조끼를 입은 고양이가 상자 위에 두 발로 서 있었다.',
        { who: 'me', t: '…고양이가 말을 하네.' },
        { who: 'boki', pose: 'happy', t: '말만 하는 줄 알아? 방금 그 복권도 내가 밀어 준 거다냥.' },
        { who: 'boki', pose: 'point', t: '난 <b>복이</b>. 이 복권방 앞이 내 구역이야. 넌 오늘부터 내 단골이고.' },
      ] },
      { art: 'home', ico: ['room', 'monitors'], lines: [
        { who: 'boki', pose: 'shock', t: '여기가 네 방이라고? 내 상자가 더 넓다냥.' },
        { who: 'me', t: '…따라오라고 한 적 없는데.' },
        { who: 'boki', pose: 'idle', t: '첫 주는 내가 옆에서 <b>운을 밀어 줄게</b>. 공짜는 이번 주뿐이다냥.' },
        { who: 'boki', pose: 'point', t: '복권이 안 풀리는 날엔 <b>편의점</b>에 가서 일해. 굶으면 긁을 힘도 없어.' },
        `일요일까지 ${debt}. 믿을 건 천 원짜리 복권과 말하는 고양이뿐이다.`,
      ] },
    ];
  },
};
// 이야기 컷신 — 그 주차가 시작될 때 한 번(처음 본 뒤로는 다시 나오지 않는다. 도감 · 기록에서 다시 볼 수 있다). end = 1년 결산을 넘긴 직후.
// 줄거리(두 가닥):
// 주차: 2 · 4 · 6(1장 뒤) · 11(2장 뒤) · 13 · 16(3장 뒤) · 19 · 22 · 24(마지막 주) · end
//   복이 — 「복을 배달하는 고양이」의 견습. 실적이 모자라 잘릴 판이라 가장 바닥인 인간(주인공)을 부자로 올려 점수를 채우려 한다.
//          사실은 3년 전 주인공 몫의 복을 옆 빌라(동네 당첨왕 박 씨)로 잘못 배달한 사고를 메우러 온 것이다(6 · 11주 떡밥 → 16주에 들킴 → 끝에 자진 신고).
//   주인공 — 마지막 회사가 3년 전에 망한 뒤로 엄마한테 「회사 잘 다닌다」고 거짓말을 해 왔다(4 · 13주 전화 → 22주에 털어놓음). 3년 불운이 제 탓이 아니었음을 16주에 안다.
// 첫 주의 응원(확률 +10%)은 견습 권한 일주일치, 파산해도 다시 하는 것은 아홉 목숨, 멸치는 수업료다.
// 장면은 주인공이 어느 집에 살든 · 무엇으로 벌든 말이 되게 쓴다(집 · 가게 이름을 못 박지 않는다). 서술 줄 = 주인공 속말, npc = 그 밖의 인물(name)
const MOM = '엄마', INSP = '금 심사관';
const STORY_TITLE = { 2: '왜 나야', 4: '엄마 전화', 6: '서류', 11: '불시 점검', 13: '닮은 사람', 16: '배달 장부', 19: '쪽지', 22: '할 말', 24: '마지막 주', end: '심사 결과' };
const STORY = {
  2: () => [
    { art: 'home', ico: ['room', 'monitors'], lines: [
      { who: 'me', t: '하나만 묻자. 왜 나야?' },
      { who: 'boki', pose: 'idle', t: '뭐가.' },
      { who: 'me', t: '복권방 앞에 사람이 그렇게 많았는데, 왜 나를 따라왔냐고.' },
      { who: 'boki', pose: 'point', t: '네가 제일 바닥이었으니까.' },
      '칭찬은 아닌 것 같았다.',
      { who: 'boki', pose: 'happy', t: '난 복을 배달하는 고양이다냥. 정확히는 <b>견습</b>. 실적이 모자라.' },
      { who: 'boki', pose: 'point', t: '바닥인 인간을 부자로 올려야 점수가 크게 잡혀. 넌 점수 덩어리야.' },
      { who: 'me', t: '…내가 망하면?' },
      { who: 'boki', pose: 'shock', t: '그럼 나도 잘린다냥. 그러니까 망하지 마. 부탁이 아니라 업무 지시야.' },
      { who: 'boki', pose: 'idle', t: '참, 내가 밀어 주던 운은 어제까지다냥. 견습 권한이 일주일치라서.' },
      { who: 'me', t: '…그걸 지금 말해?' },
      '상사가 생겼다. 고양이였다. 출근은 오늘부터다.',
    ] },
  ],
  4: () => [
    { art: 'phone', ico: ['ui', 'debt'], fx: 'shake', lines: [
      '「엄마」',
      '화면에 뜬 두 글자를 보고도 세 번 울릴 때까지 기다렸다. 목소리를 고르는 데 그만큼 걸린다.',
      { who: 'call', name: MOM, t: '「밥은 먹었니? 회사는 잘 다니고?」' },
      { who: 'me', t: '응. 요새 좀 바빠.' },
      '마지막 회사는 3년 전에 망했다. 내가 들어가고 석 달 만이었다. 엄마한테는 아직 말을 못 했다.',
      { who: 'call', name: MOM, t: '「상사는 어떠니. 좋은 분이야?」' },
      '복이가 식빵처럼 웅크리고 앉아 나를 빤히 보고 있었다.',
      { who: 'me', t: '…털이 좀 많으셔.' },
      { who: 'call', name: MOM, t: '「어머, 인상 좋으시겠다.」' },
      { who: 'boki', pose: 'happy', t: '어머니가 사람 볼 줄 아시네냥.' },
      { who: 'call', name: MOM, t: '「방금 고양이 소리 안 났니?」' },
      { who: 'me', t: '회사에서 키워. 끊을게, 회의 들어가야 돼.' },
      '전화를 끊었다. 회사 얘기는 3년째 거짓말이다. 상사 얘기는 오늘이 처음인데, 그건 거짓말이 아니었다.',
    ] },
  ],
  6: () => [
    { art: 'bench', ico: ['ui', 'day'], lines: [
      { who: 'me', t: '사채 다 갚았다. 이제 끝난 거지?' },
      { who: 'boki', pose: 'idle', t: '뭐가 끝나.' },
      { who: 'me', t: `${manWon(TARGETS[0])}에서 시작한 빚. 어제 장부에서 내 이름 지웠잖아.` },
      { who: 'boki', pose: 'point', t: '보고서에 「인간, 빚 갚음」이라고 쓰라고? 그걸로는 점수가 안 나와.' },
      { who: 'boki', pose: 'idle', t: '내 실적은 「바닥에서 부자까지」다냥. 넌 이제 겨우 바닥이야. 전에는 지하였고.' },
      '따지려다 그만뒀다. 3년 만에 사채업자가 찾아오지 않는 월요일이다. 기분을 망치기 싫었다.',
      { who: 'boki', pose: 'happy', t: '그리고 네 서류를 봤는데, 넌 진짜 대단하더라.' },
      { who: 'me', t: '서류?' },
      { who: 'boki', pose: 'point', t: '들어간 회사 세 곳이 다 망했고, 경품 응모 214번에 당첨이 0번.' },
      { who: 'boki', pose: 'shock', t: '가위바위보 11연패는 나도 처음 봤다냥. 17만 번에 한 번 나오는 일이야.' },
      { who: 'me', t: '…그런 게 왜 서류로 남아 있어?' },
      { who: 'boki', pose: 'idle', t: '담당이니까.' },
      '복이는 그 말만 하고 꼬리로 얼굴을 가렸다. 언제부터 담당이었는지는 묻지 못했다.',
    ] },
  ],
  11: () => [
    { art: 'inspector', ico: ['ui', 'book'], fx: 'flash', lines: [
      { who: 'npc', name: '???', t: '견습 복이. 중간 점검입니다.' },
      '복권방 앞에 회색 고양이가 서 있었다. 안경을 쓰고 넥타이를 맸다. 덩치가 복이의 세 배는 된다.',
      { who: 'boki', pose: 'shock', t: '시, 심사관님! 점검은 다음 달이라고…' },
      { who: 'npc', name: INSP, t: '불시 점검입니다. 이쪽이 담당 인간입니까.' },
      '심사관이 나를 위아래로 훑었다. 중고 물건 상태를 볼 때 사람들이 저런 눈을 한다.',
      { who: 'npc', name: INSP, t: '직업.' },
      { who: 'me', t: '…복권을 긁습니다.' },
      { who: 'npc', name: INSP, t: '「무직(긁음)」.' },
      '서류판에 받아 적는 소리가 났다. 다섯 달을 버틴 사람한테 할 소리냐고 따지려 했는데, 틀린 데가 없었다.',
      { who: 'npc', name: INSP, t: '실적은 나쁘지 않군요. 다만 견습 복이, 3년 전 배달 기록에 빈칸이 있습니다.' },
      { who: 'boki', pose: 'shock', t: '그, 그건 정리 중이다냥! 아니, 정리 중입니다!' },
      { who: 'npc', name: INSP, t: '연말 심사 전까지 채워 두세요. 그럼.' },
      '심사관은 담장 위로 올라가 사라졌다. 복이는 한참 동안 내 눈을 피했다.',
      { who: 'me', t: '3년 전 배달 기록이 뭔데.' },
      { who: 'boki', pose: 'idle', t: '…오늘 날씨 좋다냥.' },
    ] },
  ],
  13: () => [
    { art: 'phone', ico: ['ui', 'debt'], fx: 'shake', lines: [
      { who: 'call', name: MOM, t: '「너, 어제 텔레비전에 나왔더라.」' },
      { who: 'me', t: '…내가? 무슨 텔레비전에.' },
      { who: 'call', name: MOM, t: '「동네 복권방 소개하는 데서. 뒤에서 복권 긁던 사람이 꼭 너 같던데.」' },
      { who: 'me', t: '닮은 사람이겠지. 나 그 시간에 회사에 있었어.' },
      { who: 'call', name: MOM, t: '「그래? 어깨에 누런 고양이도 앉아 있던데.」' },
      { who: 'me', t: '…닮은 고양이겠지.' },
      { who: 'boki', pose: 'shock', t: '누렇다니. 치즈색이다냥.' },
      { who: 'call', name: MOM, t: '「긁는 솜씨가 보통이 아니더라. 그 사람은 뭐 해서 먹고사나 몰라.」' },
      '나도 그게 궁금하다고는 말하지 못했다.',
      { who: 'call', name: MOM, t: '「아무튼 넌 그런 데 기웃거리지 말고, 회사 일이나 열심히 해.」' },
      { who: 'me', t: '응. 열심히 하고 있어. 진짜로.' },
      '이번에는 거짓말이 아니었다. 다만 이 회사는 일요일마다 월급을 주는 게 아니라 걷어 간다.',
    ] },
  ],
  16: () => [
    { art: 'ledger', ico: ['ui', 'book'], fx: 'flash', lines: [
      '「배달 사고 — 3년치. 받는 곳: 고시원 302호. 간 곳: 빌라 203호」',
      '복이가 깔고 자던 장부에 그렇게 적혀 있었다. 고시원 302호라면 내가 3년 전에 들어간 방이다.',
      { who: 'me', t: '복이. 이거 뭐야.' },
      { who: 'boki', pose: 'shock', t: '그, 그건 읽으면 안 되는 서류다냥!' },
      { who: 'me', t: '내 방으로 올 복이 3년 동안 203호로 갔다고 적혀 있는데.' },
      { who: 'boki', pose: 'idle', t: '…주소가 비슷했어. 302랑 203. 견습 첫 해였다고.' },
      '빌라 203호에는 「동네 당첨왕 박 씨」가 산다. 그 사람이 3년 내리 당첨된 까닭을 이제 알았다.',
      { who: 'me', t: '회사 세 곳이 망한 것도, 가위바위보 11연패도 그래서였어?' },
      { who: 'boki', pose: 'idle', t: '…가위바위보는 네 실력이다냥.' },
      { who: 'boki', pose: 'point', t: '그래서 온 거야. 배달 사고는 낸 놈이 직접 메워야 해. 규정이야.' },
      { who: 'me', t: '점수 덩어리라며.' },
      { who: 'boki', pose: 'happy', t: '그것도 맞아. 사고도 메우고 점수도 따고. 꿩 먹고 알 먹고다냥.' },
      '화를 내야 맞다. 그런데 속이 시원했다. 3년 동안 일이 안 풀린 게 내가 못나서는 아니었다.',
      { who: 'me', t: '…못 받은 복은 이자까지 쳐서 받는다.' },
      { who: 'boki', pose: 'shock', t: '이자는 규정에 없다냥!' },
    ] },
  ],
  19: () => [
    { art: 'bench', ico: ['ui', 'day'], lines: [
      '「견습 복이 — 연말 심사를 통과하면 정직원으로 올리고 새 구역으로 보낸다」',
      '복이의 방울에 끼워져 있던 쪽지다. 본인은 사흘째 그 얘기를 꺼내지 않았다.',
      { who: 'me', t: '새 구역이 어딘데.' },
      { who: 'boki', pose: 'idle', t: '…봤냐. 나도 몰라. 멀대. 바닥인 인간이 많은 동네래.' },
      { who: 'me', t: '그럼 연말에 내가 잔금까지 치르면, 넌 가는 거네.' },
      { who: 'boki', pose: 'happy', t: '정직원이다냥. 멸치가 월급으로 나와. 좋은 일이지.' },
      '좋은 일이라면서 꼬리는 축 처져 있었다. 고양이는 꼬리로 거짓말을 못 한다.',
      { who: 'me', t: '거기 인간이 가위바위보를 12번 내리 지면 어쩔래.' },
      { who: 'boki', pose: 'point', t: '그런 인간은 너 하나로 족해.' },
      '아홉 달 전에는 고양이가 따라오는 게 싫었다. 지금은 안 따라올까 봐 싫다. 그 말은 하지 않았다.',
      { who: 'boki', pose: 'idle', t: '쓸데없는 생각 말고 긁어. 이번 주 목표, 봤지?' },
    ] },
  ],
  22: () => [
    { art: 'phone', ico: ['ui', 'debt'], lines: [
      { who: 'me', t: '엄마. 나 할 말 있어.' },
      { who: 'call', name: MOM, t: '「왜, 무슨 일 있니? 회사에서 잘렸어?」' },
      { who: 'me', t: '회사는 3년 전에 망했어. 그동안 다닌다고 한 건 다 거짓말이야.' },
      '전화기 너머가 조용했다. 옆에서 복이까지 숨을 죽였다.',
      { who: 'me', t: '지금은 복권을 긁어서 먹고살아. 상사는 고양이고. 진짜 고양이.' },
      { who: 'call', name: MOM, t: '「…그래서, 벌이는 되니?」' },
      { who: 'me', t: `지난주에 낸 돈이 ${wonS(baseTarget(21))}원이야.` },
      { who: 'call', name: MOM, t: '「얘가 뭐라니. 그 고양이 좀 바꿔 봐라.」' },
      { who: 'boki', pose: 'shock', t: '냐, 냐옹.' },
      { who: 'call', name: MOM, t: '「우리 애 잘 부탁드립니다. 밥은 제때 먹이시고요.」' },
      { who: 'boki', pose: 'happy', t: '…어머니는 역시 사람 볼 줄 아신다냥.' },
      '3년 묵은 거짓말이 3분 만에 끝났다. 엄마는 끊기 전에 밥 얘기를 두 번 더 했다.',
    ] },
  ],
  24: () => [
    { art: 'bench', ico: ['ui', 'day'], lines: [
      { who: 'boki', pose: 'idle', t: '마지막 주다냥.' },
      { who: 'me', t: '알아.' },
      { who: 'boki', pose: 'point', t: '일요일에 은행 잔금만 치르면 넌 건물주, 난 정직원이야.' },
      { who: 'me', t: '심사는 언제야.' },
      { who: 'boki', pose: 'idle', t: '일요일 밤. 네 결산이 끝나면 바로.' },
      `1년 전 이 복권방 앞에서 천 원짜리 복권을 긁었다. 그때는 ${manWon(INTRO_WIN)}에 손이 떨렸다.`,
      { who: 'boki', pose: 'happy', t: '지금은 목표가 얼마더라. 동그라미 세다가 졸았다냥.' },
      { who: 'me', t: '복이.' },
      { who: 'boki', pose: 'idle', t: '왜.' },
      { who: 'me', t: '…아니다. 일요일에 말할게.' },
      { who: 'boki', pose: 'point', t: '그럼 일요일까지 살아남아. 업무 지시다냥.' },
    ] },
  ],
  end: () => [
    { art: 'inspector', ico: ['ui', 'book'], lines: [
      { who: 'npc', name: INSP, t: '견습 복이. 연말 심사 결과를 알립니다.' },
      { who: 'npc', name: INSP, t: '담당 인간, 바닥에서 건물주까지. 실적 점수는 만점입니다.' },
      { who: 'boki', pose: 'happy', t: '들었냐! 만점이다냥!' },
      { who: 'npc', name: INSP, t: '다만 어젯밤 자진 신고가 한 건 들어왔습니다. 3년 전 배달 사고.' },
      { who: 'npc', name: INSP, t: '신고한 고양이는 견습 복이 본인. 감점으로 불합격, 견습 1년 연장입니다.' },
      '복이는 놀라지 않았다. 놀란 쪽은 나였다.',
    ] },
    { art: 'bench', ico: ['ui', 'day'], lines: [
      { who: 'me', t: '네가 신고했다고? 가만있으면 정직원인데?' },
      { who: 'boki', pose: 'idle', t: '빈칸은 채워 두라고 했잖아. 규정이야.' },
      { who: 'boki', pose: 'point', t: '덕분에 1년 더 견습이다냥. 새 구역도 날아갔고. 다 네 탓이야.' },
      { who: 'me', t: '신고는 네가 했는데 왜 내 탓이야.' },
      { who: 'boki', pose: 'happy', t: '몰라. 아무튼 네 탓이야. 그러니까 책임져. 밥그릇은 쓰던 걸로.' },
      '일요일에 하려던 말은 끝내 하지 않았다. 안 해도 되게 됐다.',
      { who: 'me', t: '…내년 목표는 얼마야.' },
      { who: 'boki', pose: 'point', t: '동그라미가 더 붙지. 긁어. 업무 지시다냥.' },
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
// 갈래마다 버는 성격이 다르다(작가 2026-11-25 「어떻게 돈을 벌지?」 — 하나씩 열리며 점점 큰 판으로):
//   노동 = 잃지 않는다. 작고 확실하다. / 복권 = 싸게 여러 번. 남은 당첨을 보고 고르고, 연달아 맞으면 피버가 붙는다.
//   도박 = 판돈이 크다(CAT_STAKE배). 유물 없이는 조금씩 잃고, 이긴 돈은 따블로 불릴 수 있다. / 투자 = 가진 돈에 비례해서 묶어 둔다(INVEST_SHARE). 느리게 크다.
const CATS = {
  work: { name: '노동', stat: 'grit', statName: '성실', games: [], what: '알바 한 번', desc: '잃지 않는 돈. 작고 확실하다.' },
  lotto: { name: '복권', stat: 'luck', statName: '행운', games: ['s', 'l', 'n', 'k'], what: '복권 세 장 · 쿠지 세 칸', desc: '싸게 여러 번. 남은 당첨을 보고 고른다. 연달아 맞으면 피버.' },
  gamble: { name: '도박', stat: 'guts', statName: '배짱', games: ['p', 'h', 'z', 't', 'b', 'y'], what: '도박 두 판', desc: '판돈이 크다. 그냥 하면 조금씩 잃는다. 이긴 돈은 따블로.' },
  invest: { name: '투자', stat: 'eye', statName: '안목', games: ['m'], what: '거래소 포지션 · 부동산 구입(5)', desc: '가진 돈을 묶어 두면 불어난다. 돈이 많을수록 크다.' },
};
const CAT_STAKE = { gamble: 4 };   // 도박 가게의 한 판 한도 = 기본 한도 × 단골 등급 × 이 배수(복권의 가장 비싼 장과 비슷한 크기에서 시작해 숙련 · 유물로 더 커진다)
const INVEST_SHARE = 0.25;         // 거래소 포지션 하나는 가진 돈의 이만큼까지(기본 한도 쪽이 더 크면 그쪽)
const CAT_XP = [0, 4, 10, 20, 35, 55];   // 숙련 1~6단계에 필요한 경험치
const CAT_RATE = { work: 1, lotto: 3, gamble: 2, invest: 1 };   // 경험치 1에 필요한 횟수(복권은 하루에 여러 장을 긁으니 세 장에 1)
// 숙련 한 단계마다 오르는 갈래 스탯: 성실 +15 · 복권 당첨 확률 +3% · 도박 한도 +10% · 안목 +10
const CAT_STEP = { work: 15, lotto: 0.03, gamble: 0.1, invest: 10 };
// 테크트리 — 갈래마다 숙련 1~6단계에서 열리는 것(글은 화면용, 효과는 core.js가 단계 수로 본다)
const TECH = {
  work: ['편의점 알바', '카페 알바(일당 1.6배)', '노가다(일당 3.2배 · 체력 3)', '대리운전(일당 2.4배 · 체력 1)', '투잡: 하루 알바 +1번', '반장: 일당 +50%'],
  lotto: ['긁는 복권 · 로또', '복권 당첨 확률 +3%(단계마다)', '로또 한 줄 더', '뽑기판 하루 한 칸 더', '황금 복권 2배 자주', '누적 잭팟 확률 +50%'],
  gamble: ['파워볼 · 야바위(판돈이 복권보다 크다)', '도박 한도 +10%(단계마다)', '따블 승부 한 번 더', '야바위 힌트 +10%', '도박 당첨금 +10%', '단골 등급이 하나씩 높게'],
  invest: ['거래소 · 부동산', '안목 +10(단계마다): 임대료 · 배당 · 거래 이익', '부동산 값 −10%', '거래소 수수료 없음', '거래소 포지션 한도 1.5배', '임대료 +25%'],
};
// 일자리 — lv = 노동 숙련 몇 단계에서 열리나, wage = 편의점 일당의 몇 배, cost = 체력
// 자격증 — 판 안에서 돈을 내고 딴다(지출). 따면 그 판이 끝날 때까지 성실(일당 %)이 오른다(소득). 값 = 그 주차(wk) 평소 목표의 cost배, wk주차부터 딸 수 있다
const LICENSES = [
  { id: 'lic_food', name: '보건증', wk: 1, cost: 0.2, wage: 30 },
  { id: 'lic_barista', name: '바리스타 자격증', wk: 2, cost: 0.2, wage: 40 },
  { id: 'lic_drive', name: '운전면허', wk: 4, cost: 0.2, wage: 60 },
  { id: 'lic_fork', name: '지게차 면허', wk: 7, cost: 0.15, wage: 80 },
  { id: 'lic_elec', name: '전기기능사', wk: 11, cost: 0.12, wage: 120 },
  { id: 'lic_pro', name: '기술사', wk: 16, cost: 0.1, wage: 200 },
];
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
  { id: 'bulk', name: '박리다매', good: '긁는 복권 값 −30%(세일과 겹치지 않는다)', bad: '긁는 복권 당첨금 −35%' },
  { id: 'whale', name: '큰손', good: '도박 한도 2배', bad: '꽝 환불이 전부 사라진다', need: 'gamble' },
  { id: 'night', name: '야근 계약', good: '하루 알바 +1번', bad: '하루 체력 −1' },
  { id: 'abstain', name: '금욕 서약', good: '복권 당첨 확률 +15%', bad: '이번 주 도박 가게에 못 간다', need: 'gamble' },
  { id: 'owl', name: '올빼미', good: '하루 체력 +2', bad: '알바 일당 · 임대료가 절반' },
  { id: 'prepay', name: '선금', good: '지금 그 주 목표의 15%를 받는다', bad: '이번 주 목표 +20%' },
  { id: 'frugal', name: '절약 서약', good: '일요일 밤 가진 돈(은행 빚 제외)의 10%를 덤으로(목표의 8%까지)', bad: '이번 주 암시장 · 편의점 매대에 못 간다', need: 'shop' },
  { id: 'jackpot', name: '잭팟 계약', good: '누적 잭팟 확률 3배', bad: '복권 당첨금 −20%' },
];
// 편의점 — 알바 자리이자 작은 치트 가게. 이번 판에 편의점 알바를 need번 하면 사장님이 물건을 내준다(작가 2026-11-25: 첫 주부터 바로 나오지 않게, 값은 비싸게, 하루 하나만).
//   열리면: 알바 보수를 현금 대신 물건(offer 가운데 하나)으로 받을 수 있고, 매대(shelf개)에서 하루 buy개만 살 수 있다. 값 = 치트 값 × markup
// 복이의 응원 — 첫 주에는 복이가 확률을 밀어 준다(컷신의 「방금 그거, 네 운인 줄 알지?」). 초심자의 행운 스킬이 여기에 더해진다
const CHEER = { luck: 0.1, skill: 0.08 };
const CVS = { need: 5, items: ['drink', 'scanner', 'refund'], offer: 2, markup: 2, buy: 1 };   // 편의점은 정해진 것만 판다(판을 뒤집는 치트는 암시장 · 쿠지 · 떠돌이 상인에서)   // 암시장이 열린 뒤에는 매대가 shelfLate개로 준다

// ── 시장 골목 ── 셋째 거리. 먹거리 좌판(복불복 버프)과 경품 추첨소
// 먹거리: 하루 meals끼까지. 값 = price × 판 크기. 붙은 버프(행운 · 당첨금)는 그날 밤까지 간다.
//   bung = 세 마리의 속을 따로 뽑는다(fill의 w = 비중). 셋이 같으면 효과 두 배
//   dalgona · tteok = 고른 것(opts)의 p로 성공. 실패하면 아무것도 없고, failStamina가 있으면 체력을 잃는다
//   vending = 체력 +1, bonus 확률로 하나 더
// 응모권: 시장에서 사 먹을 때 · 알바 한 번 · 편의점 매대에서 살 때마다 한 장. raffle장을 모으면 추첨 한 번
// 장날: from주차부터 day요일(0 = 월)에만 시장 골목이 선다 — 떠돌이 상인(특급 치트 show개 중 하나, 값 = 그 주 목표의 price%) · 야바위 · 일일 알바 · 경품 추첨.
// 먹거리는 평소 휴대폰 배달(값 delivery배), 장날 좌판에서는 정가. 일일 알바 = 남은 체력(dayJobMin 이상)을 다 써서 평소 일당의 dayJob배
const ALLEY = { meals: 2, raffle: 1, from: 7, day: 2, delivery: 1.5, show: 3, price: 12, dayJob: 4, dayJobBase: 2.5, dayJobMin: 3 };
// 먹거리는 「한 방짜리」다(작가 2026-11-25: 넣는 순간 뭔가 나와야 한다): 먹고 나서 치는 다음 판에 바로 듣는다. 그날 밤에 사라진다
//   luckN = 다음 N판의 당첨 확률 +FOOD_LUCK / pay = 다음 당첨 한 번의 당첨금 배수 / stamp = 도장
const FOOD_LUCK = 0.1;
const FOODS = [
  { id: 'bung', name: '붕어빵', price: 500, sub: '속은 복불복', rule: '세 마리 한 봉지. 속은 먹어 봐야 안다. <b>셋이 같은 속</b>이면 한 봉지를 더 준다(효과 두 배).',
    fill: [{ id: 'pat', name: '팥', w: 45, luckN: 1, text: '다음 판 확률 +10%' }, { id: 'cream', name: '슈크림', w: 35, pay: 1.2, text: '다음 당첨 +20%' }, { id: 'goguma', name: '고구마', w: 20, stamp: 1, text: '도장 +1' }] },
  { id: 'dalgona', name: '달고나', price: 500, sub: '모양 떼기 · 확률', rule: '모양을 고른다. 안 깨고 떼어 내면 <b>다음 몇 판</b>의 당첨 확률이 +10%. 어려운 모양일수록 오래 간다.', fail: '부서졌다. 부스러기는 달았다.',
    opts: [{ name: '동그라미', p: 0.7, luckN: 2, text: '다음 2판 확률 +10%' }, { name: '별', p: 0.4, luckN: 5, text: '다음 5판 확률 +10%' }, { name: '우산', p: 0.15, luckN: 15, text: '다음 15판 확률 +10%' }] },
  { id: 'tteok', name: '떡볶이', price: 1000, sub: '맵기 도전 · 당첨금', rule: '맵기를 고른다. 다 먹으면 <b>다음 당첨 한 번</b>이 커진다. 못 버티면 배탈이 난다(체력 −1).', fail: '배탈이 났다. 체력 −1.', failStamina: 1,
    opts: [{ name: '순한맛', p: 1, pay: 1.2, text: '다음 당첨 ×1.2' }, { name: '매운맛', p: 0.6, pay: 1.6, text: '다음 당첨 ×1.6' }, { name: '불지옥맛', p: 0.3, pay: 2.5, text: '다음 당첨 ×2.5' }] },
  { id: 'vending', name: '룰렛 자판기', price: 1000, sub: '체력 +1', rule: '캔 하나에 <b>체력 +1</b>. 표시창의 숫자 셋이 같으면 하나가 더 나온다.', bonus: 0.15 },
];
// 경품 추첨소 — 응모권 ALLEY.raffle장에 한 번. w = 공의 비중(행운이 높으면 흰 공이 그만큼 덜 나온다). cash = 1,000원 × 판 크기의 배수
const RAFFLE = [
  { id: 'white', name: '흰 공', w: 72, prize: '휴지 한 롤', text: '꽝. 휴지는 언제나 쓸모가 있다.' },
  { id: 'green', name: '초록 공', w: 17, cash: 0.3, prize: '시장 상품권' },
  { id: 'blue', name: '파란 공', w: 6, stamina: 1, prize: '자양강장제 한 병', text: '체력 +1' },
  { id: 'red', name: '빨간 공', w: 3, cheat: 1, cash: 2, prize: '수상한 꾸러미' },   // 치트 하나. 칸이 찼으면 cash
  { id: 'gold', name: '금색 공', w: 2, cash: 5, scrip: 1, prize: '1등' },
];

// ── 번화가의 가게들 ──
// 슬롯머신: 한 판 = spins번. table = [배당, 한 번 돌릴 때 확률] (sym과 같은 차례). near = 꽝일 때 둘만 맞는 그림이 나올 가능성
const SLOT = { spins: 3, table: [[2, 0.16], [5, 0.045], [10, 0.014], [25, 0.004], [100, 0.0007]], sym: ['cherry', 'lemon', 'bell', 'star', 'seven'], names: ['체리', '레몬', '종', '별', '7'], near: 0.3 };
// 스포츠 토토: 주마다 games경기, day요일 밤에 결과. margin = 배당에서 떼는 몫(배당 = margin ÷ 진짜 확률)
const TOTO = { games: 3, day: 4, margin: 0.88, maxSlips: 2, teams: ['한강 드래곤즈', '부산 갈매기', '대구 사자단', '인천 고래', '광주 호랑이', '수원 까치', '대전 불새', '울산 범고래', '제주 해녀단', '강릉 커피즈', '춘천 닭갈비즈', '전주 비빔밥스'] };
// 블랙잭: pay = 처음 두 장 21의 배당. luck = 터질 카드를 다시 뽑을 확률 = (행운 배수 − 1) × luck (max까지)
const BJ = { win: 1.7, pay: 2.0, luck: 2, max: 0.4 };   // win = 이겼을 때 배당(가게 몫 5%)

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
  { id: 'pawn', name: '담보', desc: () => '유물 하나를 맡긴다(무작위로 사라진다). 이번 주 목표 <b>−15%</b>.', need: () => G.relics.length > 0 },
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
// need = 먼저 한 단계라도 배워야 하는 스킬(테크 트리). 이미 배운 것은 need가 비어도 그대로 간다
const SKILLS = [
  { id: 'purse', branch: 'tail', name: '쌈짓돈', cost: [3, 5, 8, 12, 18], desc: '시작 돈 <b>+3천 원</b>(단계마다)' },
  { id: 'found', branch: 'tail', need: ['purse'], name: '주워 온 물건', cost: [10, 25], desc: '일반 유물 <b>하나</b>를 들고 시작. 2단계는 <b>셋 중 고르기</b>' },
  { id: 'backdoor', branch: 'tail', need: ['found'], name: '암시장 뒷문', cost: [20], desc: '암시장이 <b>1주차부터</b> 열린다' },
  { id: 'cvspal', branch: 'tail', need: ['purse'], name: '편의점 단골', cost: [3], desc: '편의점에서 <b>첫날부터</b> 받고 산다(없으면 알바 5번 뒤)' },
  { id: 'delivery', branch: 'tail', need: ['cvspal'], name: '배달 앱', cost: [6], desc: '먹거리를 <b>어디서든</b> 시킨다(없으면 장날에만)' },
  { id: 'haggle', branch: 'tail', need: ['cvspal'], name: '야옹 흥정', cost: [10], desc: '암시장 값 <b>−10%</b>' },
  { id: 'butler', branch: 'tail', need: ['haggle'], name: '집사 길들이기', cost: [22], desc: '유물 칸 <b>+1</b>' },
  { id: 'beginner', branch: 'paw', name: '초심자의 행운', cost: [2, 4, 6], desc: '<b>첫 주</b> 복이의 응원이 세진다: 당첨 확률 +8%(단계마다, 기본 +10%에 더해)' },
  { id: 'ceiling', branch: 'paw', need: ['beginner'], name: '든든한 천장', cost: [5, 9, 14], desc: '긁는 복권에 <b>천장</b>이 생긴다: 꽝이 <b>9번</b>(→ 7번 → 5번) 이어지면 다음 장은 당첨 보장' },
  { id: 'knead', branch: 'paw', name: '꾹꾹이', cost: [4, 6, 9, 13, 18], desc: '행운 <b>+1%</b>(단계마다)' },
  { id: 'groom', branch: 'paw', need: ['loaf'], name: '그루밍', cost: [20], desc: '하루 체력 <b>+1</b>' },
  { id: 'beckon', branch: 'paw', need: ['knead'], name: '복 부르는 손', cost: [15], desc: '매주 <b>첫 꽝</b>은 판돈을 돌려받는다' },
  { id: 'nine', branch: 'paw', need: ['beckon'], name: '한 번만 봐줘', cost: [25, 50], desc: '목표를 못 채워도 <b>한 주 유예</b>(판마다 1번, 2단계 2번). 모자란 돈은 다음 주에 얹힌다' },
  { id: 'catnip', branch: 'paw', need: ['ceiling'], name: '캣닢', cost: [12], desc: '피버 타임이 <b>한 판 더</b> 간다' },
  { id: 'loaf', branch: 'paw', need: ['knead'], name: '식빵 굽기', cost: [14], desc: '토 · 일요일 체력 <b>+1</b>' },
  { id: 'regular', branch: 'whisker', name: '단골 얼굴', cost: [8, 16], desc: '도장 <b>3개</b>(단계마다)를 찍고 시작' },
  { id: 'radar', branch: 'whisker', need: ['mouser'], name: '수염 레이더', cost: [12], desc: '매주 로또 당첨 번호 <b>1개</b>를 미리 안다' },
  { id: 'coupon', branch: 'whisker', need: ['regular'], name: '영수증 모으기', cost: [5], desc: '알바 · 편의점 · 카드 팩에서도 <b>경품 응모권</b>이 나온다(없으면 먹을 때만)' },
  { id: 'mouser', branch: 'whisker', need: ['regular'], name: '쥐 잡기', cost: [10], desc: '오늘의 도전 보상 <b>2배</b>' },
  { id: 'sniff', branch: 'whisker', need: ['regular'], name: '멸치 냄새', cost: [12, 24], desc: '받는 멸치 <b>+20%</b>(단계마다)' },
  // 갈래별(노동 · 복권 · 도박 · 투자)
  { id: 'w_dilig', branch: 'work', name: '근면', cost: [4, 7, 11], desc: '성실 <b>+10</b>(단계마다)' },
  { id: 'w_pay', branch: 'work', need: ['w_dilig'], name: '시급 협상', cost: [6], desc: '편의점 기본 일당 <b>+1,000원</b>' },
  { id: 'w_fit', branch: 'work', need: ['w_dilig'], name: '체력 단련', cost: [8], desc: '알바에 드는 체력 <b>−1</b>' },
  { id: 'w_day', branch: 'work', need: ['w_fit'], name: '일용직 반장', cost: [10], desc: '장날 일일 알바가 일당의 2.5배 → <b>4배</b>' },
  { id: 'w_exp', branch: 'work', need: ['w_dilig'], name: '경력직', cost: [15], desc: '노동 숙련 <b>2단계</b>(카페 알바)로 시작한다' },
  { id: 'w_two', branch: 'work', need: ['w_exp'], name: '투잡 체질', cost: [25], desc: '하루 알바 <b>+1번</b>' },
  { id: 'l_sense', branch: 'lotto', name: '명당 감각', cost: [4, 7, 11], desc: '복권 당첨 확률 <b>+2%</b>(단계마다)' },
  { id: 'l_card', branch: 'lotto', need: ['l_sense'], name: '꽝도 수집', cost: [8], desc: '쿠지판의 <b>꽝 칸</b>에서도 카드 한 장이 나온다' },
  { id: 'l_free', branch: 'lotto', need: ['l_sense'], name: '덤 한 장', cost: [15], desc: '매주 <b>처음 사는</b> 긁는 복권은 공짜' },
  { id: 'l_gold', branch: 'lotto', need: ['l_free'], name: '금테 안목', cost: [20], desc: '황금 복권이 <b>1.5배</b> 자주 나온다' },
  { id: 'g_nerve', branch: 'gamble', name: '강심장', cost: [4, 7, 11], desc: '도박 한도 <b>+10%</b>(단계마다)' },
  { id: 'g_tilt', branch: 'gamble', need: ['g_nerve'], name: '본전 생각', cost: [15], desc: '도박에서 <b>3번 연달아</b> 잃으면 다음 도박 판 확률 +20%' },
  { id: 'g_dbl', branch: 'gamble', need: ['g_tilt'], name: '따블 본능', cost: [20], desc: '따블 승부 확률 50% → <b>53%</b>' },
  { id: 'i_seed', branch: 'invest', name: '종잣돈', cost: [4, 7, 11], desc: '안목 <b>+10</b>(단계마다)' },
  { id: 'i_deal', branch: 'invest', need: ['i_seed'], name: '급매물', cost: [15], desc: '부동산 값 <b>−15%</b>' },
  { id: 'i_pc', branch: 'invest', need: ['i_deal'], name: '중고 노트북', cost: [20], desc: '<b>거래소가 열린 채로</b> 시작한다(컴퓨터를 들고 시작)' },
  // 섞기(두 갈래를 잇는다)
  { id: 'm_payday', branch: 'mix', need: ['w_dilig', 'g_nerve'], name: '월급날 한 방', mix: '노동 + 도박', cost: [18], desc: '알바한 날, 그날 <b>첫 도박 판</b> 당첨금 +30%' },
  { id: 'm_lunch', branch: 'mix', need: ['w_dilig', 'l_sense'], name: '점심값 복권', mix: '노동 + 복권', cost: [18], desc: '알바할 때마다 가장 싼 긁는 복권 <b>한 장을 덤</b>으로 긁는다(체력 안 듦)' },
  { id: 'm_saving', branch: 'mix', need: ['w_dilig', 'i_seed'], name: '풍차 적금', mix: '노동 + 투자', cost: [18], desc: '알바할 때마다 일당의 30%가 따로 쌓여, 일요일 밤 상환 직전에 <b>1.5배</b>로 나온다' },
  { id: 'm_consol', branch: 'mix', need: ['l_sense', 'g_nerve'], name: '낙첨 위로', mix: '복권 + 도박', cost: [18], desc: '복권 꽝이 <b>3번</b> 쌓이면 다음 도박 판은 잃어도 절반을 돌려받는다' },
  { id: 'm_roll', branch: 'mix', need: ['g_nerve', 'i_seed'], name: '판돈 굴리기', mix: '도박 + 투자', cost: [18], desc: '도박으로 딴 돈의 <b>5%</b>가 다음 날 아침 한 번 더 들어온다' },
  { id: 'shortcut', branch: 'whisker', need: ['sniff'], name: '지름길', cost: [30], desc: '<b>세 번 넘겨 본</b> 주차부터 시작할 수 있다(밑천 · 유물은 그 주에 맞춰)' },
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
  { id: 'clear13', kind: 'r', name: '보증금 완납', desc: '둘째 장(집주인)을 넘긴다', fish: 15, ok: () => CHAPTERS[1] && META.bestWeek >= CHAPTERS[1].w },
  { id: 'clear26', kind: 'r', name: '권리금 완납', desc: '셋째 장(복권방 주인)을 넘긴다', fish: 20, ok: () => CHAPTERS[2] && META.bestWeek >= CHAPTERS[2].w },
  { id: 'clear39', kind: 'r', name: '건물 계약', desc: '넷째 장(건물주)을 넘긴다', fish: 30, ok: () => CHAPTERS[3] && META.bestWeek >= CHAPTERS[3].w },
  { id: 'clear52', kind: 'r', name: '1년 결산', desc: '마지막 장(은행)을 넘긴다', fish: 50, ok: () => META.bestWeek >= FINAL_WEEK },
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
  { id: 'nine', kind: 'h', name: '한 번만 봐줘', desc: '스킬 「한 번만 봐줘」로 한 주를 버틴다', fish: 3, ok: () => tally('nine') >= 1 },
  { id: 'fig1', kind: 'c', name: '첫 피규어', desc: '피규어를 하나 뽑는다', fish: 1, ok: () => tally('figs') >= 1 },
  { id: 'figset', kind: 'r', name: '진열장 한 줄', desc: '한 판에서 피규어 한 시리즈 여섯을 다 모은다', fish: 5, ok: () => !!G && FIG_SERIES.some((x) => figFull(x.id)) },
  { id: 'lastone', kind: 'c', name: '라스트원', desc: '쿠지판의 마지막 칸을 뜯는다', fish: 3, ok: () => tally('lastone') >= 1 },
  { id: 'cardU', kind: 'c', name: '울트라 레어', desc: '울트라 레어 카드를 뽑는다', fish: 3, ok: () => tally('cardU') >= 1 },
  { id: 'cardset', kind: 'c', name: '풀셋', desc: '카드 한 시리즈 10장을 모아 가게에 넘긴다', fish: 5, ok: () => tally('cardSet') >= 1 },
  { id: 'cardall', kind: 'c', name: '카드 도감 완성', desc: '카드 30종을 모두 뽑아 본다', fish: 10, ok: () => Object.keys(META.cards || {}).length >= CARDS.length },
  { id: 'chatty', kind: 'h', name: '수다쟁이', desc: '복이에게 50번 말을 건다', fish: 2, ok: () => tally('cat') >= 50 },
];
// 집 — 아홉 단계. 이사를 가면 스탯이 오르고, 가구의 tier(집 차례)가 맞으면 그 가구를 들일 수 있다(작가 2026-11-24: 단계를 더 늘림)
// cost가 있는 것은 값이 그 주차(wk) 목표의 cost배다(core.js lifePrices가 목표 곡선에서 매긴다 — 곡선을 고치면 값도 따라간다). cost가 없는 초반 물건은 price 그대로.
// 살림(집 · 가구 · 옷 · 차)의 wk = 그 주차부터 살 수 있다. 첫 주에는 화분과 야구 모자뿐이고, 값은 뒤로 갈수록 그 주차 목표를 따라 크게 오른다(작가 2026-11-25: 「돈만 있으면 뭐든 사니 주차별 잠금 · 뒤 금액은 확」 「반지하는 40만 원」)
const HOUSES = [
  { id: 'room0', name: '고시원', price: 0, stat: {}, desc: '한 칸짜리 방' },
  { id: 'room1', name: '반지하', price: 400000, wk: 3, stat: { charm: 2 }, desc: '매력 +2 · 새 가구가 열린다' },
  { id: 'attic', name: '옥탑방', price: 1000000, wk: 5, stat: { charm: 3, luck: 1 }, desc: '매력 +3 · 행운 +1%' },
  { id: 'room2', name: '원룸', price: 0, cost: 1.2, wk: 7, stat: { charm: 5, luck: 2 }, desc: '매력 +5 · 행운 +2% · 새 가구가 열린다' },
  { id: 'villa', name: '투룸 빌라', price: 0, cost: 1.2, wk: 9, stat: { charm: 7, luck: 3, stamina: 1 }, desc: '매력 +7 · 행운 +3% · 체력 +1' },
  { id: 'room3', name: '아파트', price: 0, cost: 1.2, wk: 12, stat: { charm: 10, luck: 4, stamina: 1 }, desc: '매력 +10 · 행운 +4% · 체력 +1 · 새 가구가 열린다' },
  { id: 'tower', name: '주상복합', price: 0, cost: 1.2, wk: 15, stat: { charm: 14, luck: 6, stamina: 1, guts: 10 }, desc: '매력 +14 · 행운 +6% · 체력 +1 · 배짱 +10' },
  { id: 'room4', name: '펜트하우스', price: 0, cost: 1.2, wk: 18, stat: { charm: 20, luck: 8, stamina: 1, guts: 20 }, desc: '매력 +20 · 행운 +8% · 체력 +1 · 배짱 +20' },
  { id: 'mansion', name: '한강뷰 저택', price: 0, cost: 1.2, wk: 21, stat: { charm: 30, luck: 12, stamina: 2, guts: 40 }, desc: '매력 +30 · 행운 +12% · 체력 +2 · 배짱 +40' },
];
// 주인공 스탯 — 가구 · 옷 · 차 · 집 · 유물이 올린다
const STATS = [
  ['stamina', '체력', '하루에 할 수 있는 판 수. 복권 한 번에 1, 알바에 2(스킬 「체력 단련」으로 1).'],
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
  { id: 'cap', set: 'local', name: '야구 모자', price: 5000, wk: 1, stat: { mission: 50 }, desc: '오늘의 도전 보상 +50%', kind: 'acc' },
  { id: 'sneakers', set: 'local', name: '흰 운동화', price: 12000, wk: 2, stat: { wage: 30 }, desc: '성실 +30(알바 일당 +30%)', kind: 'acc' },
  { id: 'casual', set: 'local', name: '캐주얼 한 벌', price: 30000, wk: 2, stat: { refundS: 10 }, desc: '복권 꽝이면 10% 환불 · 차림이 바뀐다', kind: 'outfit', lv: 1 },
  // 멋쟁이 세트
  { id: 'sunglasses', set: 'dandy', name: '선글라스', price: 300000, wk: 5, stat: { guts: 10 }, desc: '배짱 +10', kind: 'acc' },
  { id: 'watch', set: 'dandy', name: '손목시계', price: 0, cost: 0.3, wk: 6, stat: { fever: 1 }, desc: '피버 타임이 한 판 더 간다', kind: 'acc' },
  { id: 'perfume', set: 'dandy', name: '향수', price: 0, cost: 0.4, wk: 6, stat: { charm: 6 }, desc: '매력 +6(가게 값 · 세금)', kind: 'acc' },
  // 직장인 세트
  { id: 'bag', set: 'office', name: '가죽 가방', price: 100000, wk: 4, stat: { quest: 50 }, desc: '의뢰 사례 +50%', kind: 'acc' },
  { id: 'shoes', set: 'office', name: '구두', price: 300000, wk: 5, stat: { limitG: 10 }, desc: '도박 한도 +10%', kind: 'acc' },
  { id: 'suit', set: 'office', name: '정장 한 벌', price: 500000, wk: 5, stat: { taxCut: 25, charm: 5 }, desc: '세금 −25% · 매력 +5 · 차림이 바뀐다', kind: 'outfit', lv: 2 },
  // 졸부 세트
  { id: 'necklace', set: 'rich', name: '금목걸이', price: 0, cost: 0.3, wk: 9, stat: { guts: 20 }, desc: '배짱 +20', kind: 'acc' },
  { id: 'ring', set: 'rich', name: '보석 반지', price: 0, cost: 0.45, wk: 9, stat: { luck: 6 }, desc: '행운 +6%', kind: 'acc' },
  { id: 'luxwatch', set: 'rich', name: '명품 시계', price: 0, cost: 0.5, wk: 10, stat: { guts: 30 }, desc: '배짱 +30', kind: 'acc' },
  // 부적 세트(복권 · 초반) — 여기부터 아래 세 세트는 차림을 바꾸지 않는 소품뿐이다
  { id: 'keyring', b: 'fashion-c', set: 'charmset', name: '네잎클로버 열쇠고리', price: 10000, wk: 2, stat: { pity: 1 }, desc: '천장이 한 칸 낮아진다(천장이 없으면 꽝 10번짜리가 생긴다)', kind: 'acc' },
  { id: 'pouch', b: 'fashion-c', set: 'charmset', name: '복주머니', price: 25000, wk: 3, stat: { punch: 1 }, desc: '쿠지판을 하루 한 칸 더 뜯는다', kind: 'acc' },
  { id: 'beads', b: 'fashion-c', set: 'charmset', name: '염주 팔찌', price: 50000, wk: 3, stat: { lottoLuck: 3 }, desc: '복권 당첨 확률 +3%', kind: 'acc' },
  // 한탕 세트(도박)
  { id: 'dicechain', b: 'fashion-c', set: 'hustle', name: '주사위 목걸이', price: 0, cost: 0.25, wk: 7, stat: { payoutG: 5 }, desc: '도박 당첨금 +5%', kind: 'acc' },
  { id: 'chip', b: 'fashion-c', set: 'hustle', name: '행운의 칩', price: 0, cost: 0.3, wk: 7, stat: { limitG: 15 }, desc: '도박 한도 +15%', kind: 'acc' },
  { id: 'rabbitfoot', b: 'fashion-c', set: 'hustle', name: '토끼발', price: 0, cost: 0.4, wk: 8, stat: { refundG: 5 }, desc: '도박에서 잃으면 5% 환불', kind: 'acc' },
  // 재테크 세트(투자)
  { id: 'cashbook', b: 'fashion-c', set: 'saver', name: '가계부', price: 0, cost: 0.3, wk: 10, stat: { taxCut: 15 }, desc: '세금 −15%', kind: 'acc' },
  { id: 'piggykey', b: 'fashion-c', set: 'saver', name: '돼지 저금통', price: 0, cost: 0.4, wk: 11, stat: { interest: 3 }, desc: '매일 아침 가진 돈의 0.3% 이자(1회 한도까지)', kind: 'acc' },
  { id: 'pen', b: 'fashion-c', set: 'saver', name: '만년필', price: 0, cost: 0.5, wk: 11, stat: { eye: 10 }, desc: '안목 +10', kind: 'acc' },
  { id: 'earphones', b: 'fashion-c', name: '이어폰', price: 20000, wk: 2, stat: { wage: 20 }, desc: '성실 +20(알바 일당 +20%)', kind: 'acc' },
  { id: 'luxury', name: '명품 한 벌', price: 0, cost: 0.6, wk: 12, stat: { charm: 15, payout: 5 }, desc: '매력 +15 · 당첨금 +5% · 차림이 바뀐다', kind: 'outfit', lv: 3 },
  // 구짜 세트(노동)
  { id: 'gc_belt', b: 'fashion-b', set: 'gucca', name: '구짜 벨트', price: 0, cost: 0.3, wk: 13, stat: { wage: 50 }, desc: '성실 +50', kind: 'acc' },
  { id: 'gc_loafer', b: 'fashion-b', set: 'gucca', name: '구짜 로퍼', price: 0, cost: 0.5, wk: 14, stat: { workCost: 1 }, desc: '알바에 드는 체력 −1', kind: 'acc' },
  { id: 'gc_track', b: 'fashion-b', set: 'gucca', name: '구짜 트레이닝복', price: 0, cost: 0.8, wk: 15, stat: { workMax: 1 }, desc: '하루 알바 +1번', kind: 'acc' },
  // 브라다 세트(복권)
  { id: 'pr_bag', b: 'fashion-b', set: 'brada', name: '브라다 가방', price: 0, cost: 0.3, wk: 15, stat: { payoutS: 10 }, desc: '복권 당첨금 +10%', kind: 'acc' },
  { id: 'pr_shoes', b: 'fashion-b', set: 'brada', name: '브라다 구두', price: 0, cost: 0.4, wk: 16, stat: { stamp: 1 }, desc: '복권을 살 때 도장을 하나 더 찍는다', kind: 'acc' },
  { id: 'pr_coat', b: 'fashion-b', set: 'brada', name: '브라다 코트', price: 0, cost: 0.6, wk: 17, stat: { gold: 50 }, desc: '황금 복권이 1.5배 자주 나온다', kind: 'acc' },
  // 셔넬 세트(도박)
  { id: 'ch_perfume', b: 'fashion-b', set: 'shanel', name: '셔넬 향수', price: 0, cost: 0.3, wk: 17, stat: { payoutG: 8 }, desc: '도박 당첨금 +8%', kind: 'acc' },
  { id: 'ch_bag', b: 'fashion-b', set: 'shanel', name: '셔넬 백', price: 0, cost: 0.5, wk: 18, stat: { limitG: 25 }, desc: '도박 한도 +25%', kind: 'acc' },
  { id: 'ch_tweed', b: 'fashion-b', set: 'shanel', name: '셔넬 트위드', price: 0, cost: 0.8, wk: 19, stat: { refundG: 10 }, desc: '도박에서 잃으면 10% 환불', kind: 'acc' },
  // 에르매스 세트(투자)
  { id: 'hm_scarf', b: 'fashion-b', set: 'hermas', name: '에르매스 스카프', price: 0, cost: 0.4, wk: 20, stat: { eye: 15 }, desc: '안목 +15', kind: 'acc' },
  { id: 'hm_bag', b: 'fashion-b', set: 'hermas', name: '에르매스 버킹 백', price: 0, cost: 0.7, wk: 21, stat: { eye: 25 }, desc: '안목 +25', kind: 'acc' },
  { id: 'hm_watch', b: 'fashion-b', set: 'hermas', name: '에르매스 시계', price: 0, cost: 1.0, wk: 22, stat: { estateCut: 10 }, desc: '부동산 값 −10%', kind: 'acc' },
];
// 옷 세트 — 같은 세트를 two개 · three개 모으면 덤이 붙는다(스탯 +1짜리 큰 덤은 세트로만 준다, 작가 2026-11-24)
const FASHION_SETS = [
  { id: 'local', name: '동네 백수 세트', two: { wage: 20 }, three: { stamina: 1 }, desc2: '성실 +20', desc3: '체력 +1' },
  { id: 'charmset', name: '부적 세트', two: { luck: 2 }, three: { cheatSlot: 1 }, desc2: '행운 +2%', desc3: '치트 칸 +1' },
  { id: 'office', name: '직장인 세트', two: { lottoLine: 1 }, three: { stamina: 1 }, desc2: '로또 한 줄 더', desc3: '체력 +1' },
  { id: 'dandy', name: '멋쟁이 세트', two: { luck: 3 }, three: { dbl: 5 }, desc2: '행운 +3%', desc3: '따블 승부 확률 +5%p' },
  { id: 'hustle', name: '한탕 세트', two: { dbl: 3 }, three: { fever: 1 }, desc2: '따블 승부 확률 +3%p', desc3: '피버 타임이 한 판 더 간다' },
  { id: 'rich', name: '졸부 세트', two: { payout: 5 }, three: { relicSlot: 1 }, desc2: '당첨금 +5%', desc3: '유물 칸 +1' },
  { id: 'saver', name: '재테크 세트', two: { quest: 50 }, three: { estateCut: 10 }, desc2: '의뢰 사례 +50%', desc3: '부동산 값 −10%' },
  { id: 'gucca', name: '구짜 세트', two: { interest: 5 }, three: { stamina: 1 }, desc2: '매일 아침 가진 돈의 0.5% 이자(1회 한도까지)', desc3: '체력 +1' },
  { id: 'brada', name: '브라다 세트', two: { lottoLuck: 5 }, three: { jackpot: 100 }, desc2: '복권 당첨 확률 +5%', desc3: '누적 잭팟 확률 2배' },
  { id: 'shanel', name: '셔넬 세트', two: { dblMax: 1 }, three: { stamina: 1 }, desc2: '따블 승부 한 번 더', desc3: '체력 +1' },
  { id: 'hermas', name: '에르매스 세트', two: { taxCut: 30 }, three: { relicSlot: 1 }, desc2: '세금 −30%', desc3: '유물 칸 +1' },
];
const OUTFITS = ['jersey', 'casual', 'suit', 'luxury'];
// 차 — 한 대만 탄다(더 좋은 차를 사면 바뀐다). stat은 그 차의 값 전부
const CARS = [
  { id: 'bike', name: '낡은 자전거', price: 20000, wk: 2, stat: { wage: 30 }, desc: '알바 일당 +30%' },
  { id: 'scooter', name: '배달 스쿠터', price: 300000, wk: 4, stat: { wage: 30, stamina: 1 }, desc: '알바 일당 +30% · 체력 +1' },
  { id: 'minicar', name: '중고 경차', price: 0, cost: 0.6, wk: 7, stat: { stamina: 1, guts: 15 }, desc: '체력 +1 · 배짱 +15' },
  { id: 'sedan', name: '세단', price: 0, cost: 0.6, wk: 10, stat: { stamina: 1, guts: 25, charm: 5 }, desc: '체력 +1 · 배짱 +25 · 매력 +5' },
  { id: 'sports', name: '스포츠카', price: 0, cost: 0.6, wk: 14, stat: { stamina: 2, guts: 40, charm: 10 }, desc: '체력 +2 · 배짱 +40 · 매력 +10' },
  { id: 'supercar', name: '슈퍼카', price: 0, cost: 0.8, wk: 18, stat: { stamina: 2, guts: 60, charm: 20, luck: 5 }, desc: '체력 +2 · 배짱 +60 · 매력 +20 · 행운 +5%' },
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
  { id: 'plant', name: '네잎클로버 화분', price: 5000, wk: 1, stat: { luck: 3 }, desc: '행운 +3%', tier: 0, pos: [96, 74] },
  { id: 'coffee', name: '믹스커피', price: 15000, wk: 2, stat: { wage: 50 }, desc: '알바 일당 +50%', tier: 0, pos: [188, 132] },
  { id: 'mattress', name: '푹신한 침대', price: 200000, wk: 3, stat: { stamina: 1 }, desc: '하루 체력 +1', tier: 1, pos: [110, 122] },
  { id: 'monitors', name: '컴퓨터 수리', price: 30000, wk: 3, stat: { guts: 10 }, desc: '거래소 개방 · 배짱 +10', opens: 'market', tier: 1, pos: [182, 66] },
  { id: 'moneytree', name: '금전수', price: 150000, wk: 3, stat: { luck: 5 }, desc: '행운 +5%', tier: 1, pos: [46, 70] },
  { id: 'safe', name: '중고 금고', price: 0, cost: 0.5, wk: 7, stat: { relicSlot: 1 }, desc: '유물 칸 +1', tier: 3, pos: [4, 122] },
  { id: 'chair', name: '안마 의자', price: 0, cost: 0.4, wk: 7, stat: { stamina: 1 }, desc: '하루 체력 +1', tier: 3, pos: [244, 122] },
  { id: 'painting', name: '호랑이 그림', price: 0, cost: 0.3, wk: 7, stat: { luck: 7 }, desc: '행운 +7%', tier: 3, pos: [28, 10] },
  { id: 'drawer', name: '비밀 서랍장', price: 0, cost: 0.25, wk: 12, stat: { cheatSlot: 1 }, desc: '치트 칸 +1', tier: 5, pos: [64, 122] },
  { id: 'toad', name: '금두꺼비', price: 0, cost: 0.5, wk: 12, stat: { payout: 10 }, desc: '모든 당첨금 +10%', tier: 5, pos: [118, 70] },
  { id: 'aquarium', name: '아로와나 어항', price: 0, cost: 0.4, wk: 12, stat: { luck: 10 }, desc: '행운 +10%', tier: 5, pos: [250, 70] },
  { id: 'chandelier', name: '샹들리에', price: 0, cost: 0.7, wk: 12, stat: { relicSlot: 1 }, desc: '유물 칸 +1', tier: 5, pos: [130, 0] },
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
