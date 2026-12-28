// 쌀먹(기프티콘·응모/무료/포인트/앱테크/퀴즈/쿠폰) + IT·전자기기 초특가 + 게임 분리 + 응모 방식 자동 판별 엔진

const RULES = [
  {
    key: 'gifticon',
    label: '기프티콘·응모',
    emoji: '☕',
    weight: 44,
    patterns: [
      /기프티콘|기프티쇼|기프트콘|모바일\s*상품권|문화\s*상품권|신세계\s*상품권|해피머니|배민\s*상품권|배달의민족\s*상품권|네이버페이\s*상품권/i,
      /스타벅스|스벅|아메리카노|커피\s*(?:쿠폰|증정|교환권|기프티콘|추첨|이벤트)|치킨\s*(?:쿠폰|기프티콘|증정|추첨)|편의점\s*(?:상품권|쿠폰|모바일)|CU\s*(?:상품권|모바일|기프티콘)|GS25\s*(?:상품권|모바일|기프티콘)|메가커피|컴포즈|이디야|투썸|베스킨|배스킨|파리바게뜨|올리브영\s*(?:기프트카드|상품권)/i,
      /설문\s*조사|만족도\s*조사|이용자\s*조사|수요\s*조사|인식\s*조사|모니터링\s*설문|경품\s*(?:추첨|증정|이벤트)|공유\s*이벤트|댓글\s*이벤트|응모\s*이벤트|사전\s*등록\s*이벤트|참여\s*이벤트|퀴즈\s*응모/i,
      /(?:추첨|전원|선착순).*(?:증정|지급|제공|발송|선물|쿠폰|커피|상품권|포인트)/i,
    ],
  },
  {
    key: 'quiz',
    label: '앱테크·퀴즈',
    emoji: '🪙',
    weight: 34,
    patterns: [
      /퀴즈|정답|출석|출첵|미션|챌린지|룰렛|뽑기|만보기|걷기|방치|리워드/i,
      /모니모(?!\s*링크)|캐시워크|캐시닥|타임스프레드|비트버니|하나\s*pay|하나페이|신한\s*슈퍼\s*sol|슈퍼쏠|쏠퀴즈|카카오뱅크|케이뱅크|페이북|ok캐쉬백|오퀴즈|무퀴즈|올리브영\s*퀴즈|토스\s*(?:만보기|퀴즈|행운|버튼|고양이|복권)/i,
    ],
  },
  {
    key: 'point',
    label: '포인트·지급',
    emoji: '🎁',
    weight: 36,
    patterns: [
      /네이버\s*페이|네페|N페이|Npay|토스\s*포인트|카카오\s*페이\s*포인트|페이백|캐시백|즉시\s*지급|포인트\s*(?:지급|적립|증정|받기|획득)|적립금/i,
      /\b\d{1,3}(?:,\d{3})*\s*(?:P|원)\s*(?:지급|적립|증정|페이백|캐시백|즉시)/i,
      /100%\s*(?:당첨|지급|증정)|전원\s*(?:지급|증정)|신규\s*(?:가입|계좌).*(?:지급|증정|혜택|포인트|원)/i,
    ],
  },
  {
    key: 'free',
    label: '0원·무료',
    emoji: '🆓',
    weight: 42,
    patterns: [
      /\(\s*(?:0\s*원|무료)\s*(?:\/|\))/i,
      /(?:^|[\s\[\(])(?:0원|공짜|일시\s*무료|한시적\s*무료|기간\s*한정\s*무료|무료\s*배포|무료\s*증정|무료\s*코드|무료\s*나눔|무료\s*체험|무료\s*구독|무료\s*이용권|무료\s*쿠폰|무료\s*다운|무료\s*지급|체감가?\s*0원)/i,
      /(?:에픽\s*(?:게임즈|스토어)|epic\s*(?:games|store)|스팀|steam|gog|프라임\s*게이밍|playstation|xbox|ios|wearos|안드로이드).*무료/i,
      /\d+\s*(?:개월|주|일)\s*무료/i,
    ],
  },
  {
    key: 'coupon',
    label: '쿠폰·혜택',
    emoji: '🎟️',
    weight: 26,
    patterns: [
      /쿠폰|선착순|할인\s*코드|프로모션\s*코드|리딤\s*코드|바우처|(?<!\/)멤버십\s*무료|패스\s*(?:플러스|무료)|반값\s*(?:할인|쿠폰|이벤트)|50%\s*할인|체험단|사전\s*예약/i,
    ],
  },
];

// 게임 판별 규칙 (별도 후순위 탭 + 🎮 아이콘 통일)
const GAME_CATEGORY_RE = /(?:게임|game|S\/W|콘솔|패키지)/i;
const GAME_KEYWORD_RE =
  /(?:에픽\s*(?:게임즈|스토어)|epic\s*(?:games|store)|스팀|steam(?!\s*다리미)|gog\.com|프라임\s*게이밍|닌텐도|스위치|nintendo|switch\s*(?:게임|타이틀|패키지|2)|ps5|ps4|플스|플레이스테이션|xbox|게임패스|데이원\s*에디션|슈퍼셀|브롤스타즈|클래시로얄|메이플|로스트아크|던파|배틀그라운드|오버워치|발로란트|롤|리그오브레전드|원신|스타레일|젠레스|몬스터헌터|엘든링|사이버펑크|데스루프|모뉴먼트\s*밸리|ready\s*or\s*not|unbeatable|together\s*after\s*dark|dungeon\s*clawler|dlc|스팀키|게임\s*할인|인디게임)/i;

// 하드웨어 자체(PS5 본체, 닌텐도 본체, 스팀덱, 컨트롤러 등)는 게임 소프트웨어보다 IT 기기로 유지하고 싶을 때 구분
const HARDWARE_OVERRIDE_RE = /(?:컨트롤러|듀얼센스|조이콘|스팀덱|rog\s*ally|umpc|vr|메타퀘스트|게이밍\s*(?:모니터|키보드|마우스|헤드셋|노트북|의자))/i;

// IT·전자기기 판별 규칙 (순수 하드웨어·디지털·가전)
const TECH_CATEGORY_RE = /(?:디지털|가전|컴퓨터|주변기기|PC|모바일|전자|하드웨어|휴대폰|태블릿|음향|카메라)/i;

const TECH_KEYWORD_RE =
  /(?:노트북|랩탑|맥북|macbook|아이맥|맥미니|갤럭시북|그램|씽크패드|미니\s*pc|데스크탑|본체|모니터|oled|qhd|4k|uhd|144hz|165hz|240hz|키보드|독거미|기계식|무접점|키캡|마우스|트랙패드|웹캠|마이크|오디오\s*인터페이스|스피커|사운드바|헤드폰|헤드셋|이어폰|이어버드|에어팟|airpods|버즈|buds|보스|소니|젠하이저|마샬|jbl|크리에이티브|브리츠|에디파이어|베이스어스|baseus|앤커|anker|유그린|ugreen|벨킨|아이폰|iphone|갤럭시|galaxy|아이패드|ipad|태블릿|탭|워치|애플워치|스마트워치|가민|전자책|이북|크레마|킨들|오닉스|그래픽카드|gpu|rtx|rx\s*\d{3,4}|라데온|cpu|라이젠|ryzen|인텔|코어|메인보드|ssd|nvme|m\.2|hdd|하드디스크|외장하드|외장ssd|microsd|sd카드|usb|메모리|ddr4|ddr5|ram|파워서플라이|수랭|공랭|쿨러|pc케이스|공유기|와이파이|wi-?fi|be\d{4}|ax\d{4}|nas|허브|도킹스테이션|충전기|보조배터리|gan|맥세이프|magsafe|케이블|멀티탭|어댑터|스팀덱|rog\s*ally|umpc|컨트롤러|조이콘|듀얼센스|vr|메타퀘스트|카메라|렌즈|고프로|액션캠|인스타360|드론|dji|짐벌|tv|스마트tv|프로젝터|빔프로젝터|로봇청소기|로보락|드리미|에코백스|다이슨|공기청정기|제습기|가습기|면도기|전동칫솔|드라이기|에어프라이어|커피머신|전자레인지|식기세척기|인덕션|3d\s*프린터|프린터|스캐너|라벨기|asus|에이수스|msi|기가바이트|레노버|lenovo|dell|델|hp|벤큐|benq|로지텍|logitech|레이저|razer|커세어|corsair|스틸시리즈|wd|시게이트|마이크론|크루셜|하이닉스|삼성전자|lg전자|샤오미|xiaomi|qcy|모엔드롭|수월우|kanto|zsus)/i;

const NON_TECH_FOOD_RE = /(?:돼지갈비|순대국|부대찌개|고등어|생수|백산수|한우|치킨|피자|버거|라면|햇반|만두|김치|과자|초콜릿|샴푸|세제|물티슈|화장지|기저귀|영양제|비타민|멜라토닌|유산균|러닝화|운동화|패딩|자켓|벤치파카|매트리스|후라이팬|무쇠팬)/i;

const QUESTION_NOISE_RE = /(\?$|괜찮나요|어떨까요|끝났으려나요|궁금합니다|질문|추천\s*부탁|고민|어디가\s*좋을까요)/i;
const COMMERCE_PRICE_RE = /\(\s*\d{1,3}(?:,\d{3})+\s*원\s*\/|\d{1,3},\d{3}원\s*(?:무배|무료)/;

// 응모 방식 세분화 판별 (제목 + 본문 + 추출된 외부 링크 종합)
export function detectEntryMethod({ title = '', snippet = '', entryUrl = '', isGifticon = false, isSsalmeok = false }) {
  const text = `${title} ${snippet}`;
  const url = entryUrl || '';

  // 1) 폼/설문 계열
  if (/form\.naver\.com|office\.naver\.com|naver\.me/i.test(url) || /네이버\s*폼/i.test(text)) {
    return { key: 'naver-form', group: 'form', label: '네이버폼 응모' };
  }
  if (/docs\.google\.com\/forms|forms\.gle/i.test(url) || /구글\s*폼/i.test(text)) {
    return { key: 'google-form', group: 'form', label: '구글폼 응모' };
  }
  if (
    /moaform\.com|walla\.my|smore\.im|typeform\.com|surveymonkey|tally\.so|survey|poll/i.test(url) ||
    /설문\s*조사|만족도\s*조사|이용자\s*조사|수요\s*조사|인식\s*조사|설문\s*참여|설문\s*응모/i.test(text)
  ) {
    return { key: 'survey-form', group: 'form', label: '설문폼 응모' };
  }

  // 2) SNS 팔로우/댓글/구독 계열
  if (/instagram\.com/i.test(url) || /인스타|인스타그램|팔로우|리그램|스토리\s*공유|친구\s*태그/i.test(text)) {
    const hasComment = /댓글|태그|공유/i.test(text);
    const hasFollow = /팔로우/i.test(text);
    const label =
      hasFollow && hasComment
        ? '인스타 팔로우·댓글'
        : hasFollow
          ? '인스타 팔로우 응모'
          : hasComment
            ? '인스타 공유·댓글'
            : '인스타 응모';
    return { key: 'insta', group: 'sns', label };
  }
  if (/youtu\.be|youtube\.com/i.test(url) || /유튜브|youtube/i.test(text)) {
    const label = /댓글/i.test(text) ? '유튜브 댓글·구독' : '유튜브 구독·응모';
    return { key: 'youtube', group: 'sns', label };
  }
  if (/blog\.naver\.com/i.test(url) || /이웃\s*추가|서로\s*이웃|블로그\s*(?:이웃|댓글|이벤트)/i.test(text)) {
    return { key: 'blog', group: 'sns', label: '블로그 이웃·댓글' };
  }
  if (/pf\.kakao\.com/i.test(url) || /카톡\s*채널|카카오톡\s*채널|플친|카카오\s*채널/i.test(text)) {
    return { key: 'kakao', group: 'sns', label: '카톡 채널 응모' };
  }

  // 3) 앱 퀴즈/출첵/리뷰/가입
  if (/퀴즈|정답|출석|출첵|룰렛|미션|챌린지/i.test(text)) {
    return { key: 'quiz', group: 'app', label: '앱 퀴즈·출첵' };
  }
  if (/리뷰\s*이벤트|사진\s*리뷰|포토\s*리뷰|후기\s*이벤트|인증\s*이벤트/i.test(text)) {
    return { key: 'review', group: 'action', label: '리뷰·인증 응모' };
  }
  if (/신규\s*가입|가입\s*시|계좌\s*개설|초대\s*링크|추천인|전자문서\s*발송/i.test(text)) {
    return { key: 'signup', group: 'action', label: '가입·미션 응모' };
  }
  if (/댓글\s*이벤트|공유\s*이벤트/i.test(text)) {
    return { key: 'comment', group: 'sns', label: '댓글·공유 응모' };
  }
  if (isGifticon) {
    return { key: 'web-event', group: 'action', label: '웹페이지 응모' };
  }
  if (isSsalmeok && /선착순|쿠폰|적립/i.test(text)) {
    return { key: 'instant', group: 'app', label: '선착순·즉시적립' };
  }

  return { key: '', group: '', label: '' };
}

function extractDeadline(text) {
  const patterns = [
    /(\d{1,2}[./]\d{1,2}\s*~\s*\d{1,2}(?:[./]\d{1,2})?)/,
    /(~\s*\d{1,2}[./]\d{1,2}(?:\s*까지)?)/,
    /(\d{1,2}[./]\d{1,2}\s*(?:새벽\s*\d{1,2}시까지|마감|까지))/,
    /(오늘\s*마감|선착순\s*마감|소진\s*시\s*종료)/,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[1].replace(/\s+/g, ' ').trim();
  }
  return '';
}

// 마감 임박순 정렬 및 만료 자동 판별용 타임스탬프 (KST 기준)
function parseDeadlineTs(deadline, publishedAt) {
  if (!deadline) return 0;
  const now = Date.now();
  const pubTs = new Date(publishedAt || now).getTime();
  const baseTs = Number.isNaN(pubTs) ? now : pubTs;
  const baseKst = new Date(baseTs + 9 * 3600 * 1000);
  const baseYear = baseKst.getUTCFullYear();
  const baseMonth = baseKst.getUTCMonth() + 1;
  const baseDay = baseKst.getUTCDate();

  if (/오늘\s*마감/i.test(deadline)) {
    const dt = new Date(`${baseYear}-${String(baseMonth).padStart(2, '0')}-${String(baseDay).padStart(2, '0')}T23:59:59+09:00`);
    return Number.isNaN(dt.getTime()) ? 0 : dt.getTime();
  }
  if (/선착순\s*마감|소진\s*시/i.test(deadline)) {
    // 선착순은 게시 후 24시간을 기본 유효기간으로 추정
    return baseTs + 24 * 3600 * 1000;
  }

  // 시간 포함형 (예: 12/28 새벽1시까지, 12/29 새벽 1시까지)
  const dawnMatch = deadline.match(/(\d{1,2})[./](\d{1,2})\s*새벽\s*(\d{1,2})시/);
  if (dawnMatch) {
    const m = Number(dawnMatch[1]);
    const d = Number(dawnMatch[2]);
    const hr = Number(dawnMatch[3]);
    let y = baseYear;
    if (m === 1 && baseMonth === 12) y = baseYear + 1;
    const dt = new Date(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T${String(hr).padStart(2, '0')}:00:00+09:00`);
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }

  // 같은 달 범위형 (예: 12/28~31, 7.20~7.31) — 12/24~12/28처럼 뒤에 월/일이 오는 경우는 제외
  const rangeSameMonth = deadline.match(/(\d{1,2})[./]\d{1,2}\s*~\s*(\d{1,2})(?![\d./])/);
  if (rangeSameMonth) {
    const m = Number(rangeSameMonth[1]);
    const d = Number(rangeSameMonth[2]);
    let y = baseYear;
    if (m === 1 && baseMonth === 12) y = baseYear + 1;
    const dt = new Date(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T23:59:59+09:00`);
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }

  const allMd = [...deadline.matchAll(/(\d{1,2})[./](\d{1,2})/g)];
  if (allMd.length) {
    const last = allMd[allMd.length - 1];
    const m = Number(last[1]);
    const d = Number(last[2]);
    let y = baseYear;
    if (m === 1 && baseMonth === 12) y = baseYear + 1;
    const dt = new Date(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T23:59:59+09:00`);
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  return 0;
}

// 제목 속 단일 날짜(예: "[무신사] 12/25 무퀴즈 정답", "12/26 출석 퀴즈")가 오늘 이전인지 체크
function isPastDailyEvent(title, primaryCategory, publishedAt) {
  if (primaryCategory !== 'quiz' && !/퀴즈|출석|출첵|오늘의/i.test(title)) return false;
  const now = Date.now();
  const pubTs = new Date(publishedAt || now).getTime();
  // 일일 퀴즈/출석은 게시 후 26시간 지나면 자동 만료
  if (!Number.isNaN(pubTs) && now - pubTs > 26 * 3600 * 1000) return true;

  // 제목에 MM/DD 날짜가 있고 오늘(KST)보다 이전 날짜면 만료
  const md = title.match(/(?<!\d)(\d{1,2})[./](\d{1,2})(?!\s*[~.\-\d])/);
  if (md) {
    const nowKst = new Date(now + 9 * 3600 * 1000);
    const curM = nowKst.getUTCMonth() + 1;
    const curD = nowKst.getUTCDate();
    const m = Number(md[1]);
    const d = Number(md[2]);
    if (m === curM && d < curD) return true;
    if (m < curM && !(curM === 12 && m === 1)) return true;
  }
  return false;
}

export function isItemExpired(item, { retentionHours = 72 } = {}) {
  if (item.isEnded) return true;
  const now = Date.now();

  // 1) 명시된 유효기간(마감일)이 이미 지났으면 만료
  if (item.deadlineTs && item.deadlineTs > 0 && now > item.deadlineTs) {
    return true;
  }

  // 2) 일일 퀴즈/출석 이벤트는 당일 지나면 만료
  if (isPastDailyEvent(item.title || '', item.primaryCategory, item.publishedAt)) {
    return true;
  }

  // 3) 미래 마감일이 아직 남아있다면 최대 14일까지 유지, 마감일 없는 일반 글은 retentionHours(72h) 후 만료
  const pubTs = new Date(item.publishedAt || now).getTime();
  if (!Number.isNaN(pubTs)) {
    const hasFutureDeadline = item.deadlineTs && item.deadlineTs > now;
    const maxAgeMs = (hasFutureDeadline ? 14 * 24 : retentionHours) * 3600 * 1000;
    if (now - pubTs > maxAgeMs) return true;
  }

  return false;
}

function extractQuickAnswer(title, snippet) {
  const combined = `${title} ${snippet}`;
  const m = combined.match(/정답\s*[:：\-]\s*([^\n\r,.]{1,35})/);
  if (m) return m[1].trim();
  return '';
}

function extractPriceText(title) {
  const patterns = [
    /(\d{1,3}(?:,\d{3})+\s*원)/,
    /(\d+(?:\.\d+)?\s*만\s*원)/,
    /(\$\s*\d+(?:,\d{3})*(?:\.\d{1,2})?)/,
    /(\d+(?:\.\d{1,2})?\s*(?:달러|불))/,
    /(\(\s*(?:0원|무료)\s*(?:\/|\)))/i,
  ];
  for (const re of patterns) {
    const m = title.match(re);
    if (m) return m[1].replace(/[()]/g, '').replace(/\s+/g, '').trim();
  }
  return '';
}

function evaluateGame(item, title) {
  // 게임 산업 설문조사 등은 기프티콘 설문이지 게임 딜이 아님
  if (/만족도\s*조사|설문\s*조사|트렌드/i.test(title)) return false;
  if (HARDWARE_OVERRIDE_RE.test(title)) return false;
  const boardCat = item.boardCategory || '';
  return GAME_CATEGORY_RE.test(boardCat) || GAME_KEYWORD_RE.test(title);
}

function evaluateTechBargain(item, title, snippet, isEnded, isGame) {
  if (isGame) {
    return { isTech: false, isHotTechDeal: false, bargainScore: 0, bargainReasons: [] };
  }

  const boardCat = item.boardCategory || '';
  const hasTechCat = TECH_CATEGORY_RE.test(boardCat);
  const hasTechKw = TECH_KEYWORD_RE.test(title);
  const looksLikePureFood = NON_TECH_FOOD_RE.test(title) && !hasTechKw;

  const isTech = !looksLikePureFood && (hasTechKw || (hasTechCat && !/음식|식품|의류|잡화|생활/i.test(boardCat)));
  if (!isTech) {
    return { isTech: false, isHotTechDeal: false, bargainScore: 0, bargainReasons: [] };
  }

  const combined = `${title} ${snippet}`;
  let score = 15;
  const reasons = [];

  if (/역대가|역대급|오류\s*가격|가격\s*오류|대란|미친\s*가격|최저가\s*갱신|초특가/i.test(combined)) {
    score += 34;
    reasons.push('🔥 역대가·초특가');
  } else if (/특가|최저가|체감가|클리어런스|재고\s*정리|리퍼\s*특가|핫딜|관부가세\s*포함|단독\s*할인/i.test(combined)) {
    score += 20;
    reasons.push('🏷️ 특가·최저가');
  }

  const pctMatch = combined.match(/(\d{2})\s*%\s*(?:할인|off|세일|적립|쿠폰)?/i);
  if (pctMatch && Number(pctMatch[1]) >= 40) {
    score += Number(pctMatch[1]) >= 55 ? 26 : 18;
    reasons.push(`📉 ${pctMatch[1]}% 할인`);
  } else if (/반값|50%|1\+1|코인딜|천원마트|할인\s*코드|카드\s*할인|체감/i.test(combined)) {
    score += 14;
    reasons.push('💳 추가할인');
  }

  if (/\(\s*(?:0\s*원|무료)\s*(?:\/|\))|무료\s*배포|일시\s*무료|공짜/i.test(title)) {
    score += 32;
    reasons.push('🆓 무료·0원');
  }

  const likes = item.likes || 0;
  const comments = item.comments || 0;
  const engagementScore = Math.min(34, likes * 4 + Math.round(comments * 1.5));
  if (engagementScore >= 10) {
    score += engagementScore;
    reasons.push(`🚀 반응폭발 (${likes > 0 ? `👍${likes} ` : ''}💬${comments})`);
  } else if (engagementScore > 0) {
    score += engagementScore;
  }

  const ageHours = Math.max(0.1, (Date.now() - new Date(item.publishedAt).getTime()) / 3600000);
  if (ageHours <= 4 && (likes >= 3 || comments >= 6)) {
    score += 14;
    if (!reasons.some((r) => r.includes('반응'))) reasons.push('⚡ 급상승');
  }

  const hasPrice = /\d{1,3}(?:,\d{3})+\s*원|\$\s*\d+/i.test(title);
  if (hasPrice) score += 8;

  if (isEnded) score = Math.max(0, score - 50);

  score = Math.min(100, score);
  const isHotTechDeal = !isEnded && score >= 32;

  return {
    isTech: true,
    isHotTechDeal,
    bargainScore: score,
    bargainReasons: reasons.slice(0, 3),
  };
}

export function classifyItem(item, source) {
  const title = item.title || '';
  const snippet = item.snippet || '';
  const targetText = `${title} ${snippet}`;

  const matchedTags = [];
  let score = 0;

  const looksLikePaidProduct = COMMERCE_PRICE_RE.test(title) && !/증정|추첨|설문|이벤트|기프티콘|상품권/i.test(title);

  for (const rule of RULES) {
    if (rule.key === 'gifticon' && looksLikePaidProduct) continue;

    let hitTitle = false;
    let hitBody = false;
    for (const re of rule.patterns) {
      if (re.test(title)) hitTitle = true;
      else if (re.test(snippet)) hitBody = true;
    }
    if (hitTitle || hitBody) {
      matchedTags.push({ key: rule.key, label: rule.label, emoji: rule.emoji });
      score += hitTitle ? rule.weight : Math.round(rule.weight * 0.65);
    }
  }

  if (source?.defaultSsalmeok) {
    score = Math.max(score + 18, 35);
    if (matchedTags.length === 0) {
      matchedTags.push({ key: 'coupon', label: '이벤트·혜택', emoji: '🎟️' });
    }
  }

  const isEnded = Boolean(item.isEnded) || /\[(?:종료|품절|마감)\]|품절|종료됨/i.test(title);
  if (isEnded) {
    score = Math.max(0, score - 45);
  }

  const isQuestionNoise = QUESTION_NOISE_RE.test(title.trim());
  if (isQuestionNoise && !source?.defaultSsalmeok) {
    score = Math.max(0, score - 28);
  }

  const engagementBonus = Math.min(18, (item.likes || 0) * 2 + Math.floor((item.comments || 0) / 3));
  score = Math.min(100, score + engagementBonus);

  const isGame = evaluateGame(item, title);
  const isSsalmeok = !isEnded && (matchedTags.length > 0 || Boolean(source?.defaultSsalmeok)) && score >= 26;
  const isGifticon =
    !isEnded &&
    !isGame &&
    (matchedTags.some((t) => t.key === 'gifticon') ||
      (source?.id === 'ppomppu-event' && !/할인|세일|특가/i.test(title)));

  const tech = evaluateTechBargain(item, title, snippet, isEnded, isGame);
  if (tech.isTech) {
    matchedTags.push({ key: 'tech', label: 'IT·전자', emoji: '💻' });
  }
  if (isGame) {
    matchedTags.push({ key: 'game', label: '게임', emoji: '🎮' });
  }

  const primaryCategory = isGame
    ? { key: 'game', label: '게임', emoji: '🎮' }
    : matchedTags.find((t) => t.key !== 'tech') ||
      (tech.isTech ? { key: 'tech', label: 'IT·전자', emoji: '💻' } : { key: 'hotdeal', label: '핫딜', emoji: '🔥' });

  const deadline = extractDeadline(targetText);
  const deadlineTs = parseDeadlineTs(deadline, item.publishedAt);
  const quickAnswer = extractQuickAnswer(title, snippet);
  const priceText = extractPriceText(title);
  const entryMethod = detectEntryMethod({
    title,
    snippet,
    entryUrl: item.entryUrl || '',
    isGifticon,
    isSsalmeok,
  });

  const classified = {
    ...item,
    isEnded,
    isGame,
    isSsalmeok,
    isGifticon,
    isTech: tech.isTech,
    isHotTechDeal: tech.isHotTechDeal,
    bargainScore: tech.bargainScore,
    bargainReasons: tech.bargainReasons,
    priceText,
    entryMethod: entryMethod.key,
    entryMethodGroup: entryMethod.group,
    entryMethodLabel: entryMethod.label,
    ssalmeokScore: score,
    primaryCategory: primaryCategory.key,
    primaryCategoryLabel: primaryCategory.label,
    primaryCategoryEmoji: primaryCategory.emoji,
    tags: matchedTags.length > 0 ? matchedTags : [{ key: 'hotdeal', label: '핫딜', emoji: '🔥' }],
    deadline,
    deadlineTs,
    quickAnswer,
  };
  classified.isExpired = isItemExpired(classified);
  return classified;
}
