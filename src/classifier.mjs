import { decodeEntities } from './utils.mjs';
// 쌀먹(기프티콘·응모/무료/포인트/앱테크/퀴즈/쿠폰) + IT·전자기기 5대 세부 카테고리 + 판매처·원화환산 + 자동 만료 엔진

const USD_TO_KRW = 1450;
const JPY_TO_KRW = 8.2;

const RULES = [
  {
    key: 'finance',
    label: '금융·코인',
    emoji: '🏦',
    weight: 42,
    patterns: [
      /(?:업비트|빗썸|코인원|코빗|바이낸스|바이비트|okx).*(?:에어드랍|이벤트|경품|거래\s*미션|트레이딩|퀴즈|지급|증정|혜택|쿠폰|리워드|캐시백)/i,
      /에어드랍|거래\s*미션|트레이딩\s*이벤트|퀴즈·거래\s*미션/i,
      /(?:증권|은행|카드사?|저축은행|케이뱅크|카카오뱅크|토스뱅크|메리츠|미래에셋|키움|한국투자|삼성증권|신한투자|kb증권|nh투자|모니모).*(?:계좌\s*개설|신규\s*가입|캐시백|즉시\s*지급|현금\s*지급|상품권|포인트|혜택|이벤트|적금\s*특판|연\s*\d+%)/i,
      /계좌\s*개설\s*(?:이벤트|혜택|시)|신규\s*카드.*(?:캐시백|연회비|포인트|만원)/i,
    ],
  },
  {
    key: 'gifticon',
    label: '기프티콘·응모',
    emoji: '☕',
    weight: 44,
    patterns: [
      /기프티콘|기프티쇼|기프트콘|모바일\s*상품권|문화\s*상품권|신세계\s*상품권|해피머니|배민\s*상품권|배달의민족\s*상품권|네이버페이\s*상품권/i,
      /(?:스타벅스|스벅|메가커피|컴포즈|이디야|투썸|베스킨|배스킨|파리바게뜨|올리브영|CU|GS25).*(?:쿠폰|상품권|기프티콘|기프트카드|증정|추첨|이벤트|할인|무료|100원|반값|50%)/i,
      /아메리카노\s*(?:쿠폰|증정|무료|100원|추첨|기프티콘)|커피\s*(?:쿠폰|증정|교환권|기프티콘|추첨|이벤트)|치킨\s*(?:쿠폰|기프티콘|증정|추첨)|편의점\s*(?:상품권|쿠폰|모바일)/i,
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
  /^\s*[[(]\s*(?:에픽|epic)\s*[\])].*무료(?!\s*배송)|(?:에픽\s*(?:게임즈|스토어)|epic\s*(?:games|store)|gog\.com|프라임\s*게이밍|닌텐도|스위치\s*(?:2(?!\d|\s*(?:구|개|p\b))|게임|타이틀|패키지|oled|라이트|온라인)|nintendo|switch\s*(?:게임|타이틀|패키지|2)|ps5|ps4|플스|플레이스테이션|xbox|게임패스|데이원\s*에디션|슈퍼셀|브롤스타즈|클래시로얄|메이플\s*(?:스토리|랜드|m\b)|로스트아크|던파|배틀그라운드|오버워치|발로란트|리그오브레전드|원신|스타레일|젠레스|몬스터헌터|엘든링|사이버펑크|데스루프|모뉴먼트\s*밸리|ready\s*or\s*not|unbeatable|together\s*after\s*dark|dungeon\s*clawler|dlc|게임\s*할인|인디게임)/i;

// "스팀"은 청소기·다리미·닭가슴살에도 쓰이므로 상점 이름 자리에 있거나 게임 관련 말이 뒤따를 때만 게임으로 봄
const STEAM_STORE_RE =
  /(?:^\s*(?:\[기타\]\s*)?|[\[(]\s*)(?:스팀|steam)(?![가-힣a-z])(?!\s*(?:다리미|물걸레|청소|해동|오븐|타월|타올|닭|통\s*닭))|(?:스팀|steam)\s*(?:게임|키(?![가-힣])|월렛|상점|스토어|기프트|라이브러리|(?:연말|겨울|여름|봄|가을|주말)?\s*(?:할인|세일|무료))/i;

const HARDWARE_OVERRIDE_RE = /(?:rog\s*20주년|컨트롤러|듀얼센스|조이콘|스팀덱|rog\s*ally|umpc|\bvr\b|메타퀘스트|게이밍\s*(?:모니터|키보드|마우스|헤드셋|노트북))/i;

// IT 5대 세부 카테고리 규칙 (순서 중요: 구체적 하위 분류부터)
const TECH_SUBCATEGORIES = [
  {
    key: 'audio',
    label: '음향·이어폰',
    emoji: '🎧',
    re: /(?:에어팟|airpods?|버즈|buds|이어폰|이어버드|헤드폰|헤드셋|스피커|사운드바|마이크(?!로)|오디오\s*인터페이스|보스|bose|소니\s*(?:wh|wf|링크버즈)|젠하이저|마샬|marshall|jbl|edifier|에디파이어|크리에이티브|브리츠|사운드코어|soundcore|qcy|수월우|kanto|베이스어스.*이어폰|dac|앰프)/i,
  },
  {
    key: 'peripheral',
    label: '키보드·마우스',
    emoji: '⌨️',
    re: /(?:키보드|독거미|기계식|무접점|키캡|마우스|트랙패드|웹캠|컨트롤러|조이콘|듀얼센스|로지텍|logitech|레이저|razer|커세어|corsair|스틸시리즈|키크론|레이니|레오폴드|바밀로|게이밍\s*(?:키보드|마우스|패드)|모니터\s*암)/i,
  },
  {
    key: 'pc',
    label: 'PC·모니터·공유기',
    emoji: '🖥️',
    re: /(?:공유기|라우터|와이파이\s*7|노트북|베이직북|랩탑|맥북|macbook|아이맥|맥미니|갤럭시북|lg\s*그램|올데이\s*그램|그램\s*(?:프로|스타일|360|\d{2})|씽크패드|미니\s*pc|데스크탑|컴퓨터\s*본체|모니터(?!링|요원)|oled|qhd|\b4k(?![a-z가-힣])|uhd|144hz|165hz|240hz|그래픽카드|\bgpu\b|rtx\s*\d|rx\s*\d{3,4}|라데온|\bcpu\b|라이젠|ryzen|인텔\s*코어|메인보드|\bssd\b|nvme|m\.2|\bhdd\b|하드디스크|외장하드|외장ssd|microsd|sd카드|ddr4|ddr5|\bram\b|메모리\s*\d+gb|파워\s*서플라이|시소닉|80\s*plus|풀\s*모듈러|\bamd\s*\d{4}|rog\s*20주년|포터블\s*(?:스크린|모니터)|수랭|공랭|cpu\s*쿨러|pc케이스|windows\s*1[01]|윈도우\s*1[01]|스팀덱|rog\s*ally|umpc|벤큐|benq|zsus|마이크론|크루셜|하이닉스|시게이트|\bwd\b|프린터|3d\s*프린터|스캐너)/i,
  },
  {
    key: 'mobile',
    label: '모바일·충전',
    emoji: '📱',
    re: /(?:아이폰|iphone|갤럭시(?!북)|galaxy|아이패드|ipad|갤럭시탭|태블릿|애플워치|스마트워치|갤럭시워치|가민|전자책|이북리더|크레마|킨들|오닉스|충전기|보조\s*배터리|파워뱅크|vention|gan\s*\d|맥세이프|magsafe|c타입\s*케이블|pd\s*충전|usb\s*허브|도킹스테이션|멀티탭|누전차단기|공유기|와이파이|wi-?fi|be\d{4}|ax\d{4}|\bnas\b|앤커|anker|유그린|ugreen|벨킨|베이스어스|baseus|벤션|샤오미\s*(?:공유기|보조배터리|패드|워치))/i,
  },
  {
    key: 'appliance',
    label: '스마트가전·카메라',
    emoji: '🏠',
    re: /(?:스마트tv|oled\s*tv|qled|프로젝터|빔프로젝터|로봇청소기|로보락|드리미|에코백스|다이슨|공기청정기|제습기|가습기|복합환풍기|전기면도기|면도기|전동칫솔|드라이기|에어프라이어|커피머신|전자레인지|식기세척기|인덕션(?!\s*(?:프라이팬|후라이팬|궁중팬|냄비|팬|겸용))|카메라|미러리스|렌즈|고프로|액션캠|인스타360|드론|dji|짐벌|모션데스크)/i,
  },
];

// 비-IT 식품·영양제·주방용품·생활·패션·화장품·침구·워치페이스 오탐 강력 차단
const NON_TECH_EXCLUDE_RE =
  /(?:렌즈\s*세척|인덕션\s*(?:클리너|세정|용)|싱크\s*체어|환풍기|아이허브|iherb|크레아틴|유산균|비타민|오메가|프로틴|단백질|콜라겐|영양제|멜라토닌|루테인|마그네슘|뉴트리션|건강기능|돼지갈비|순대국|부대찌개|고등어|생수|백산수|한우|삼겹살|치킨|피자|버거|라면|햇반|만두|김치|과자|초콜릿|야생화꿀|스틱꿀|벌꿀|커피\s*원두|캡슐커피|샴푸|세제|물티슈|화장지|기저귀|리필봉투|러닝화|런닝화|운동화|아디다스|나이키|패딩|자켓|벤치파카|후드|청바지|매트리스|프라이팬|후라이팬|궁중팬|냄비|밀폐용기|글라스락|백팩|가방(?!\s*증정)|사료|고양이|강아지|펫\s|도서|책\s*세트|파친코|wearos|워치페이스|watchface|미백크림|수분크림|선크림|바디로션|바디워시|폼클렌징|화장품|구스다운\s*이불|전기요|탄소매트|카본매트|전기매트|전기장판|핫팩|손난로|오징어|쥐포|육포|팝콘|파인애플|아보카도|호박즙|옛날\s*통닭|곱도리탕|마라탕|순살족발|버터쿠키|러그|카페트|방한커튼|암막커튼)/i;

// 생활용품 세부 분류 (생활 탭 칩). 순서 중요: 구체적인 품목부터
const LIVING_SUBS = [
  { key: 'season', re: /핫\s*팩|손난로|온풍기|히터|난로|전기\s*요|전기\s*장판|(?:온열|온수|탄소)\s*매트|워머팟|가습기|제습기|선풍기|실링팬|에어컨|방한\s*커튼|암막\s*커튼|외풍|장우산|양우산|우산|침낭|화로대/i },
  { key: 'appliance', re: /청소기|로보락(?!.*(?:세제|클리너|소모품|먼지\s*봉투))|보풀\s*제거기|다리미|건조기(?!\s*시트)|세탁기|공기\s*청정기|체중계|저주파|안마기|마사지기|마사지건|드라이(?:기|어)|고데기|면도기|전동\s*칫솔|홈\s*캠|cctv|복합\s*환풍기|정수기|비데|스타일러|의류\s*관리기/i },
  { key: 'kitchen', re: /커피\s*저울|드리퍼|냄비|곰솥|압력솥|밥솥|프라이팬|후라이팬|궁중팬|무쇠팬|웍|칼블럭|식칼|칼\s*세트|도마|보관\s*용기|밀폐\s*용기|글라스락|락앤락|텀블러|보온병|보온대|물병|그릇|접시|수저|커트러리|주방|에어\s*프라이어|전기\s*포트|커피\s*머신|토스터|믹서기|블렌더|인덕션|식기\s*세척기|머그(?!샷|\s*증정)|키친\s*타월|키친타올|위생\s*백|지퍼\s*백|종이\s*호일|수세미/i },
  { key: 'clean', re: /세제|KF\s*(?:80|94|AD)|황사\s*(?:방역\s*)?마스크|섬유\s*유연제|세정제|탈취제|디퓨저|방향제|룸\s*스프레이|화장지|휴지(?!통)|미용\s*티슈|각티슈|물티슈|티슈|건조기\s*시트|드라이\s*시트|청소포|청소\s*솔|쓰레기통|쓰레기\s*봉투|휴지통|칫솔|치약|구강\s*청결제|가그린|리스테린|수건|송월\s*타월|샤워기|필터\s*샤워|kf\s*-?(?:80|94)|손\s*소독|핸드\s*워시|생리대|팬티라이너|제습제|곰팡이|락스|욕실/i },
  { key: 'family', re: /기저귀|분유|유아|rc\s*카|아기\s*(?:띠|매트|용품)|유모차|카시트|장난감|레고|보드\s*게임|사료|배변|(?:고양이|강아지)\s*(?:모래|간식|용품|장난감|화장실)|캣타워|a4\s*용지|복사\s*용지|문구|필기구|따라쓰기|도서(?!문화상품권)|책\s*세트/i },
  { key: 'home', re: /매트리스|침대|침구|이불|베개|토퍼|러그|카페트|커튼|소파|의자|싱크\s*체어|책상|식탁|사이드\s*테이블|모션\s*데스크|수납|정리함|선반|행거|(?<!스)트레이(?!닝)|옷걸이|조명|스탠드\s*등|전구|거울|벽시계|가구|에르고휴먼|에이픽스|제닉스/i },
  { key: 'tool', re: /드릴|전동\s*드라이버|공구|납땜|히트건|줄자|멀티\s*탭|와이퍼|김서림|차량용|자동차|에어\s*컴프레서|점프\s*스타터|엔진\s*오일|타이어|블랙박스|카플레이|불스원|시트\s*쿠션|사다리|텐트|캠핑|에어\s*매트/i },
];
const LIVING_FOOD_GUARD_RE = /비타민|유산균|에어\s*프라이어[^,/]*(?:통닭|치킨|돈까스|감자|만두)|(?:커피|두유|주스|라면|김치|국밥|간식)(?=[^,/]*\d+\s*(?:g|kg|ml|l|입|팩|봉)\b)/i;

function detectLivingSub(title = '', boardCategory = '') {
  if (/식품|먹거리|음식/.test(boardCategory) || LIVING_FOOD_GUARD_RE.test(title)) return '';
  for (const sub of LIVING_SUBS) if (sub.re.test(title)) return sub.key;
  if (/생활|주방|인테리어/.test(boardCategory) && !FASHION_RE.test(title) && !FOOD_RE.test(title)) return 'etc';
  if (/육아|도서|서적/.test(boardCategory) && !FASHION_RE.test(title) && !FOOD_RE.test(title)) return 'family';
  return '';
}

// 일반 생활 카테고리 (전체 탭 정밀 분리: IT·전자 / 생활가전 / 식품·음료 / 패션·뷰티 / 생활·주방)
const FOOD_RE = /(?:라떼|토마토|홍삼|추출물|글리세롤|설\s*선물\s*세트|팜스빌|식품|음식|먹거리|갈비|순대국|부대찌개|고등어|생수|백산수|한우|삼겹살|치킨|피자|버거|라면|햇반|만두|김치|과자|초콜릿|커피|원두|캡슐|음료|우유|요거트|잡곡|쌀|과일|사과|귤|배달|도미노|맥도날드|버거킹|요기요|비타민|유산균|영양제|크레아틴|단백질|프로틴|오메가|아이허브|빵|케이크|아이스크림|도시락|밀키트|닭가슴살|돈까스|돈구이|학센|소바바|프링글스|봉봉|통닭|치밥|족발|돼지|소고기|소머리|곰탕|국거리|채끝|살치살|한돈|목살|오겹살|불고기|곱창|육포|주물럭|낙곱새|감바스|마라탕|곱도리탕|국밥|어묵|미트볼|새우|오징어|낙지|문어|생굴|굴\s*석화|방어|숭어|연어|과메기|생선|미역|우미부도|캔?김세트|곱창캔?김|캔김|천하장사|유정란|반숙란|계란|샐러드|고구마|감자|당근|마늘|파인애플|바나나|아보카도|레드향|한라봉|부사\s*\d|곶감|호박즙|양배추|푸룬|팝콘|쿠키|오란다|도넛|브라우니|치아바타|시리얼|그래놀라|첵스|견과|아몬드|초코|다이제|샌드|죠리퐁|츄러스|칩\s|꼬북칩|포카칩|나쵸|신짱|빼빼로|떡국|떡볶이|경기미|즉석밥|우동|스낵면|된장|오트|버섯칩|옥수수|티코|구구콘|콘\s*\d+g|하겐다즈|두유|삼다수|탄산수|펩시|사이다|스파클링|아이스티|홍차|해양심층수|비타\s*500|애사비|동치미|버터(?!플라이)|카놀라유|오일\s*\d+ml|레몬즙|부각|야생화꿀|자연꿀|콘드로이친|커큐민|오쏘몰|뉴케어|미숫가루)/i;
const FASHION_RE = /(?:후리스|집업|데님|부츠|방한화|슬립온|블로퍼|트레킹화|런닝화|크루삭스|파자마|안경|에코백|정장|롱?다운(?!로드)|긴팔|반팔|잡스티|에센스|세럼|크림(?!\s*(?:빵|치즈|파스타))|클렌징|미스트|립밤|립슬리핑|퍼퓸|바디\s*워시|청결제|앰플|자음수|네파|라코스테|블랙야크|써코니|이니스프리|에스트라|ahc\s|의류|패션|뷰티|화장품|선크림|스킨|로션|샴푸|향수|러닝화|운동화|스니커즈|신발|패딩|자켓|재킷|코트|파카|후드|맨투맨|티셔츠|니트|청바지|바지|팬츠|양말|속옷|백팩|가방|지갑|모자|선글라스|나이키|아디다스|뉴발란스|노스페이스|파타고니아|유니클로|무신사|올리브영|크록스)/i;
// 화장품 이름에 '버터'·'꿀' 같은 식재료가 들어가도 식품으로 가지 않도록 먼저 확인
const BEAUTY_RE = /세럼|에센스|마스크\s*(?:팩|\d+\s*매)|앰플|토너|바디\s*로션|바디\s*워시|샴푸|트리트먼트|클렌징|향수|퍼퓸/;
// 카드·재테크 게시판의 질문·잡담 글 (혜택 정보가 아님)
const CHAT_NOISE_RE = /추천\s*해\s*주세요|문의(?:$|\s|드)|될까요|되나요|인가요|있나요|있을까요|오나요|구할\s*수\s*있|똥\s*됐|겠죠|발급\s*후\s*해지|정리해서\s*볼|(?:한|은|는|인|던)가요|까요(?:[?!. ]|$)|안\s*(?:되|돼|됩)(?:네|요|니)|혹시\s.*분/;
// 구매 딜이 아닌 홍보 글
const PROMO_SPAM_RE = /핫딜\s*공유|휴대폰\s*성지|마이너스\s*시세표/;
export function isNoiseItem(item = {}) {
  const title = item.title || '';
  if (PROMO_SPAM_RE.test(title)) return true;
  if (item.sourceId === 'ppomppu-money' && (CHAT_NOISE_RE.test(title) || QUESTION_NOISE_RE.test(title.trim()))) return true;
  // IT 뉴스는 할인·행사 정보가 있을 때만 수집
  return /^gnews-(?:it-sale|brand-it)$/.test(item.sourceId || '') && !/할인|특가|세일|쿠폰|프로모션|페스타|삼세페|최저가|반값|캐시백/.test(title);
}
const LIVING_RE = /(?:생활|주방|욕실|세제|섬유유연제|물티슈|화장지|휴지|키친타월|기저귀|치약|칫솔|매트리스|침구|이불|베개|후라이팬|프라이팬|궁중팬|무쇠팬|냄비|밀폐용기|글라스락|텀블러|보온병|리필|의자|책상|수납|정리함|도서|책\s|사료|고양이|강아지|배변패드|모래)/i;

const ENDED_RE = /\[(?:종료|품절|마감|완판|삭제)\]|\((?:이벤트\s*)?(?:종료|품절|마감|완판)\)|품절됨?|종료됨|마감됨|솔드아웃|sold\s*out|완판|재고\s*없음|가격\s*(?:오름|복구|인상)|딜\s*종료|행사\s*종료|판매\s*중지|종료\s*안내|마감\s*안내/i;
const NEWS_HOST_RE = /(?:news\.google\.com|yna\.co\.kr|mk\.co\.kr|hankyung\.com|zdnet\.co\.kr|etnews\.com|chosun\.com|donga\.com|joongang\.co\.kr|sedaily\.com|mt\.co\.kr|fnnews\.com|asiae\.co\.kr|heraldcorp\.com|newsis\.com|news1\.kr|edaily\.co\.kr|biz\.chosun\.com|wowtv\.co\.kr|dt\.co\.kr)/i;
const COMMERCE_HOST_RE = /(?:coupang\.com|smartstore\.naver\.com|brand\.naver\.com|shopping\.naver\.com|gmarket\.co\.kr|11st\.co\.kr|auction\.co\.kr|lotteon\.com|ssg\.com|musinsa\.com|oliveyoung\.co\.kr|kurly\.com|ohou\.se|29cm\.co\.kr|talkstore\.kakao\.com|aliexpress\.com|amazon\.)/i;
const PURCHASE_COND_RE = /(?:구매\s*(?:시|고객|인증|후|자|이벤트|혜택|전원|추첨)|주문\s*(?:시|고객|인증)|결제\s*(?:시|고객|금액|이상)|사은품|만원\s*이상\s*(?:구매|결제)|상품\s*구매)/i;
const LOGIN_COND_RE = /(?:로그인|회원\s*가입|회원\s*전용|신규\s*가입|출석\s*체크|출첵|마이페이지|멤버십|앱\s*(?:설치|로그인|전용)|계좌\s*개설|이웃\s*추가|팔로우|구독)/i;
const NO_PROXY_RE = /(?:본인\s*인증|PASS\s*인증|실명\s*인증|휴대폰\s*인증|신분증|계좌\s*개설|대리\s*(?:응모|참여)\s*불가|매크로\s*금지|자동화\s*금지|AI\s*(?:대행|참여|응모)\s*금지|부정\s*(?:응모|참여))/i;

const QUESTION_NOISE_RE = /(\?$|괜찮나요|어떨까요|끝났으려나요|궁금합니다|질문|문의\s*해|추천\s*부탁|고민|어디가\s*좋을까요)/i;
const BAD_NEWS_RE = /(?:공정위|결합\s*(?:금지|불허)|항소|과세|난감|해킹|해커|오디트|돈잔치|논란|피해|사기|구속|기소|소송|제재|과징금|폭락|급락|압수수색|비판|의혹|실적\s*부진|영업\s*종료|폐점|임대차|계약\s*만료)/i;
const COMMERCE_PRICE_RE = /\(\s*\d{1,3}(?:,\d{3})+\s*원\s*\/|\d{1,3},\d{3}원\s*(?:무배|무료)/;

// 판매처(쇼핑몰) 자동 추출 — 제목 앞 [말머리] → 링크 도메인 → 본문/제목(오인식 제외) 순으로 판정
const SHOP_RULES = [
  { name: '쿠팡', tag: /^쿠팡/i, host: /(?:^|\.)(?:coupang\.com|coupa\.ng)$/i, text: /쿠팡/i },
  { name: '알리', tag: /^알리(?:익스프레스|단독|특가)?$/i, host: /(?:^|\.)aliexpress\.(?:com|us)$/i, text: /알리익스프레스|알리단독|알리특가/i },
  { name: '아마존', tag: /^(?:미|일)?아마존$|^amazon(?:\.jp)?$/i, host: /(?:^|\.)amazon\.(?:com|co\.jp)$/i, text: /(?:미|일)?아마존|\bamazon(?:\.jp)?\b/i },
  { name: '네이버', tag: /^네이버(?:쇼핑|스토어)?$/i, host: /(?:^|\.)(?:smartstore|brand|shopping)\.naver\.com$/i, text: /네이버(?:쇼핑|스토어)/i },
  { name: '지마켓', tag: /^(?:지마켓|G마켓|gmarket)$/i, host: /(?:^|\.)gmarket\.co\.kr$/i, text: /지마켓|G마켓/i },
  { name: '옥션', tag: /^(?:옥션|auction)$/i, host: /(?:^|\.)auction\.co\.kr$/i, text: /옥션/i },
  { name: '11번가', tag: /^(?:11번가|11st)$/i, host: /(?:^|\.)11st\.co\.kr$/i, text: /11번가/i },
  { name: '롯데온', tag: /^(?:롯데온|lotteon)$/i, host: /(?:^|\.)lotteon\.com$/i, text: /롯데온/i },
  { name: 'SSG', tag: /^(?:SSG|신세계(?:쇼핑)?|이마트몰)$/i, host: /(?:^|\.)(?:ssg\.com|shinsegaetvshopping\.com)$/i, text: /\bSSG\b|신세계쇼핑/i },
  { name: '카카오', tag: /^(?:카카오(?:톡(?:딜)?|쇼핑|메이커스|선물하기)?|톡딜)$/i, host: /(?:^|\.)(?:talkstore|store|gift)\.kakao\.com$/i, text: /카카오(?:톡(?:딜)?|쇼핑|메이커스|선물하기)|톡딜/i },
  { name: '토스', tag: /^토스(?:쇼핑)?$/i, host: /(?:^|\.)(?:shopping\.)?toss\.im$/i, text: /토스쇼핑|(?<![가-힣])토스(?![가-힣]*페이|터|트)/i },
  { name: '오늘의집', tag: /^오늘의집$/i, host: /(?:^|\.)ohou\.se$/i, text: /오늘의집/i },
  { name: '29CM', tag: /^29cm$/i, host: /(?:^|\.)29cm\.co\.kr$/i, text: /\b29cm\b/i },
  { name: '무신사', tag: /^무신사$/i, host: /(?:^|\.)musinsa\.com$/i, text: /무신사/i },
  { name: 'GS샵', tag: /^(?:gs샵|gsshop)$/i, host: /(?:^|\.)gsshop\.com$/i, text: /GS샵|\bgsshop\b/i },
  { name: '아이허브', tag: /^아이허브$/i, host: /(?:^|\.)iherb\.com$/i, text: /아이허브/i },
  { name: '에픽', tag: /^에픽(?:게임즈|스토어|모바일)?$/i, host: /(?:^|\.)epicgames\.com$/i, text: /에픽\s*(?:게임즈|스토어|모바일)/i },
  { name: '스팀', tag: /^스팀$/i, host: /(?:^|\.)steampowered\.com$/i, text: /\bsteam\b|(?<![가-힣])스팀(?=\s*(?:키|할인|무료|게임))/i },
];

export function detectShopName(title = '', entryUrl = '') {
  const lead = String(title).match(/^\s*(?:\[(?:끌올|재업|타겟|품절임박|특가|역대급?|최저가|단독|행사|정보공유|EVENT|기타)\]\s*)*\[([^\]]{1,20})\]/i);
  if (lead) {
    const tag = lead[1].trim();
    for (const s of SHOP_RULES) if (s.tag.test(tag)) return s.name;
  }
  if (entryUrl) {
    try {
      const host = new URL(entryUrl).hostname.toLowerCase();
      for (const s of SHOP_RULES) if (s.host.test(host)) return s.name;
    } catch {}
  }
  for (const s of SHOP_RULES) if (s.text.test(title)) return s.name;
  return '';
}

// 제목 앞 중복 [쇼핑몰] 말머리 및 과도한 장식 이모지 정리 (카드 가독성 향상)
export function cleanDisplayTitle(title = '', shopName = '') {
  let out = title.trim();
  if (shopName) {
    const escShop = shopName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`^\\[\\s*(?:${escShop}|G마켓|지마켓|알리익스프레스|알리단독|알리특가|미아마존|일마존|amazon(?:\\.jp)?|네이버쇼핑|네이버스토어|카카오톡딜|신세계쇼핑)\\s*\\]\\s*`, 'i'), '');
  }
  out = out.replace(/^(?:\[\s*기타\s*\]|\[\s*특가\s*\]|\[\s*끌올\s*\]|\[\s*EVENT\s*\])\s*/i, '');
  // 장식용 이모지 과다 노이즈 제거 (✨📢🎉💙🎬🎁⚡ 등)
  out = out.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ').replace(/\s+/g, ' ').trim();
  return out || title;
}

function extractShippingInfo(title = '', snippet = '', priceKrw = 0) {
  const combined = `${title} ${snippet}`;
  // "네멤무배", "3만원이상무배"처럼 조건이 붙은 무료배송
  const memberFree = title.match(/((?:네이버\s*멤버십|네멤|티멤|멤버십|멤버스|유클|유니버스|와우|로켓|스마일클럽|우주패스)\s*(?:무료|무배)(?:배송)?)/i);
  const minFree = title.match(/(?<![\d.,$만])(?:(\d+)\s*만\s*(?=\d\s*천))?(\d+(?:,\d{3})*(?:\.\d+)?)\s*(만|천)?\s*원?\s*(?:이상\s*(?:구매\s*시\s*)?|(?<=만))\s*(?:무료|무배)(?:배송)?/);
  const minFreeKrw = minFree ? Number(minFree[1] || 0) * 10000 + Number(minFree[2].replace(/,/g, '')) * (minFree[3] === '만' ? 10000 : minFree[3] === '천' ? 1000 : 1) : 0;
  const reachesMin = minFreeKrw > 0 && priceKrw >= minFreeKrw;
  const isFree = reachesMin || (!memberFree && !minFree) && /\/\s*(?:무료|무배|직배무료|한국\s*무료배송|미국내\s*(?:무료|free))|무료배송|무배(?![가-힣])|\(\s*무료\s*\)/i.test(title);
  const condFreeMatch = reachesMin ? null : minFree ? [0, `${minFreeKrw >= 10000 ? `${minFreeKrw / 10000}만원` : `${minFreeKrw.toLocaleString()}원`} 이상 무료배송`] : memberFree ? [0, memberFree[1].replace(/\s+/g, ' ').replace(/(?:무료|무배)(?:배송)?$/, ' 무료배송')] : title.match(/\/\s*((?:멤버십|유클|와우|로켓|스마일클럽)\s*무료|\d+(?:,\d{3})*\s*(?:만|원)\s*이상\s*(?:구매\s*시\s*)?무료)/i);
  let shippingKrw = 0;
  // "(9,900원/3,000원, 3만원이상 무배)": 기준 금액에 못 미치면 적힌 배송비를 냄
  if (minFree && !isFree) {
    const fee = title.match(/\d\s*원?\s*\/\s*(\d{1,2},\d{3}|\d{4,5})\s*원?\s*[,)]/);
    if (fee) shippingKrw = Number(fee[1].replace(/,/g, ''));
    if (shippingKrw < 500 || shippingKrw > 10000) shippingKrw = 0;
  }

  if (!isFree && !condFreeMatch) {
    // 1) 한국 핫딜 표준 "(가격/배송비)" 형식 예: (12,900원/3,000원), (9,900/2,500)
    const slashMatch = title.match(/\(\s*[\d,.\$만천원달러불]+\s*\/\s*(\d{1,2}(?:,\d{3})|\d{4,5})\s*원?\s*\)/);
    if (slashMatch) {
      shippingKrw = Number(slashMatch[1].replace(/,/g, '')) || 0;
    }
    // 2) "배송비 3,000원", "유배 3000", "택배비 2,500원"
    if (!shippingKrw) {
      const explicitMatch = combined.match(/(?:배송비?|유배|택배비|직배비?)\s*[:+]?\s*(\d{1,2}(?:,\d{3})|\d{4,5})\s*원?/i);
      if (explicitMatch) shippingKrw = Number(explicitMatch[1].replace(/,/g, '')) || 0;
    }
    // 3) "/3천원", "/2.5천원"
    if (!shippingKrw) {
      const cheonMatch = title.match(/\/\s*(\d(?:\.\d)?)\s*천\s*원?/);
      if (cheonMatch) shippingKrw = Math.round(Number(cheonMatch[1]) * 1000);
    }
    if (shippingKrw < 500 || shippingKrw > 50000) shippingKrw = 0;
  }

  const isPaidUnknown = !isFree && !condFreeMatch && !shippingKrw && /(?:배대지|배송비?\s*별도|직배\s*별도|유료\s*배송|유배)/i.test(title);
  const shippingText = isFree
    ? '무료배송'
    : condFreeMatch
      ? condFreeMatch[1].replace(/\s+/g, ' ').trim()
      : shippingKrw > 0
        ? `배송비 +${shippingKrw.toLocaleString()}원`
        : isPaidUnknown
          ? '배송비 별도'
          : '';

  const totalPriceKrw = priceKrw > 0 ? priceKrw + shippingKrw : 0;
  return { isFreeShipping: isFree, shippingKrw, shippingText, totalPriceKrw };
}

function parseKrwToken(raw = '') {
  const s = String(raw || '').trim();
  const man = s.match(/^(\d+(?:\.\d+)?)\s*만/);
  if (man) return Math.round(Number(man[1]) * 10000);
  const num = Number(s.replace(/[^\d]/g, '')) || 0;
  return num;
}

function extractDiscountAndEffective(title = '', snippet = '', priceKrw = 0) {
  const combined = `${title} ${snippet}`;
  let discountPct = 0;

  // "최대 90%", "~51%", "5% 적립", 다른 상품의 할인율은 이 상품의 할인율이 아님. 본문은 정가와 비교한 값만 믿음
  const firstPct = [...title.matchAll(/(최대|~|부터|\d\s*%\s*[~-]|\d[~-](?=\d)|\d\.)?\s*(?<!\d)(\d{1,2})\s*%\s*(?:쿠폰\s*)?(?:할인|off|세일|↓|인하|특가|할인가)/gi)];
  const names = title.replace(/\([^)]*\)/g, ' ').replace(/\d{1,3}(?:,\d{3})+\s*원?/g, ' ');
  const severalItems = /,\s*[가-힣]/.test(names) && /\s외(?:\s|$)/.test(names);
  const listPct = snippet.match(/정가\s*(?:대비|에서)?\s*(\d{1,2})\s*%/);
  const pctMatch = firstPct.length === 1 && !firstPct[0][1] && !severalItems ? [0, firstPct[0][2]] : listPct;
  if (pctMatch) {
    const v = Number(pctMatch[1]);
    if (v >= 5 && v <= 95) discountPct = v;
  } else if (/반값/i.test(combined)) {
    discountPct = 50;
  }

  // 정가 대비 할인율 자동 역산 (예: 정가 100,000원 / 100,000원 -> 65,000원)
  if (!discountPct && priceKrw > 0) {
    const origMatch =
      combined.match(/정가\s*[:약]?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?\s*만)\s*원?/i) ||
      title.match(/(\d{1,3}(?:,\d{3})+)\s*원?\s*(?:→|->|~>|에서)\s*(\d{1,3}(?:,\d{3})+)/);
    if (origMatch) {
      const orig = parseKrwToken(origMatch[1]);
      const cur = origMatch[2] ? parseKrwToken(origMatch[2]) : priceKrw;
      if (orig > cur && cur > 0) {
        const calc = Math.round(((orig - cur) / orig) * 100);
        if (calc >= 5 && calc <= 95) discountPct = calc;
      }
    }
  }

  // 실제 체감가 / 쿠폰·카드할인 적용가 / 적립 차감 체감가 자동 계산
  let effectivePriceKrw = 0;
  let effectivePriceText = '';
  const effMatch = combined.match(
    /(?:체감가?|최종가?|최대\s*혜택가?|혜택가?|카드\s*(?:할인)?가?|쿠폰\s*(?:적용)?가?|할인가|적립\s*후)\s*[:약~]?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?\s*만)\s*원?/i
  );
  if (effMatch) {
    const val = parseKrwToken(effMatch[1]);
    if (val >= 100 && (priceKrw === 0 || (val < priceKrw && val >= priceKrw * 0.25))) {
      effectivePriceKrw = val;
      effectivePriceText = `체감 ${val.toLocaleString()}원`;
    }
  }
  // 예: "(408,000원~/무료, SSG머니 68,000원 적립)" -> 체감 340,000원 자동 계산!
  if (!effectivePriceKrw && priceKrw > 0) {
    const rewardMatch = combined.match(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?\s*만)\s*(?:원|P|포인트)\s*(?:적립|페이백|캐시백|환급)/i);
    if (rewardMatch) {
      const reward = parseKrwToken(rewardMatch[1]);
      if (reward >= 1000 && reward < priceKrw * 0.7) {
        effectivePriceKrw = priceKrw - reward;
        effectivePriceText = `체감 ${effectivePriceKrw.toLocaleString()}원`;
      }
    }
  }

  return { discountPct, effectivePriceKrw, effectivePriceText };
}

function extractPrizeSummary(title = '', snippet = '', { isGifticon, isSsalmeok, isFinance }) {
  if (!isGifticon && !isSsalmeok && !isFinance) return '';
  const combined = `${title} ${snippet}`;

  let winnerText = '';
  const firstCome = combined.match(/선착순\s*(\d{1,3}(?:,\d{3})*|\d+)\s*(명|분|장|개)/);
  if (firstCome) {
    winnerText = `선착순 ${firstCome[1]}${firstCome[2]}`;
  } else if (/전원\s*(?:증정|지급|제공|당첨)|100%\s*(?:지급|증정|당첨)/.test(combined)) {
    winnerText = '전원 지급';
  } else {
    const cnt = combined.match(/(?<![\d,.])(\d{1,3}(?:,\d{3})+|\d+)\s*(?:명(?!\s*이상)|분\s*(?:께|에게|을?\s*추첨))/);
    if (cnt && Number(cnt[1].replace(/,/g, '')) > 0) winnerText = `${cnt[1]}명 추첨`;
  }

  let prizeText = '';
  const explicitPrize = snippet.match(/경품\s*:\s*([^·|\n]{2,55})/);
  if (explicitPrize) {
    prizeText = explicitPrize[1]
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const prizePatterns = [
    /(스타벅스\s*(?:아메리카노|커피|기프티콘|e카드|상품권|\d+(?:,\d{3})*원|\d+만원)?)/i,
    /((?:메가커피|컴포즈|이디야|투썸)\s*(?:아메리카노|커피|쿠폰|기프티콘)?)/i,
    /((?:네이버페이|네페|N페이|토스\s*포인트|카카오페이)\s*(?:포인트\s*)?(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?만|\d+천)\s*(?:원|P|포인트)?)/i,
    /((?:신세계|문화|배민|배달의민족|CU|GS25|올리브영|편의점)\s*(?:모바일\s*)?(?:상품권|기프티콘|쿠폰)(?:\s*(?:\d{1,3}(?:,\d{3})+원|\d+만원|\d+천원))?)/i,
    /((?:치킨|피자|버거|배스킨라빈스|베스킨|도넛)\s*(?:기프티콘|쿠폰|세트)?)/i,
    /((?:아메리카노|커피)\s*(?:기프티콘|쿠폰|교환권))/i,
    /((?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?만)\s*(?:원|P|포인트)\s*(?:지급|적립|캐시백|페이백|증정))/i,
  ];
  if (!prizeText) {
    for (const re of prizePatterns) {
      const m = combined.match(re);
      if (m) {
        prizeText = m[1].replace(/\s+/g, ' ').trim();
        break;
      }
    }
  }

  if (!prizeText && !winnerText) return '';
  // 이미 경품 문구 안에 인원(5명, 선착순 50명 등)이 포함되어 있으면 중복 표시 방지
  const hasWinnerAlready = prizeText && /(?:\d+\s*(?:명|분|팀|장|개)|전원|선착순)/.test(prizeText);
  return [prizeText, hasWinnerAlready ? '' : winnerText].filter(Boolean).join(' · ');
}

export function extractEventConditions({ title = '', snippet = '', url = '', entryUrl = '', sourceType = '', priceKrw = 0, entryMethod = '' }) {
  const combined = `${title} ${snippet}`;
  const targetUrl = entryUrl || url || '';
  const isNewsArticle =
    (sourceType === 'google-news-rss' && (!entryUrl || NEWS_HOST_RE.test(entryUrl))) ||
    (!entryUrl && NEWS_HOST_RE.test(url));
  const isCommercePrice = COMMERCE_PRICE_RE.test(title);
  const isRewardAmountTitle = !isCommercePrice && /상품권|기프티콘|포인트\s*지급|원\s*증정|원\s*지급|현금성|바로\s*받고|최대\s*\d+\s*만/i.test(title);
  const requiresPurchase =
    isCommercePrice ||
    PURCHASE_COND_RE.test(combined) ||
    (entryUrl && COMMERCE_HOST_RE.test(entryUrl) && !/form\.|survey|event/i.test(entryUrl)) ||
    (priceKrw >= 5000 && !isRewardAmountTitle);
  const requiresLogin =
    LOGIN_COND_RE.test(combined) ||
    ['naver-form', 'insta', 'youtube', 'blog', 'kakao', 'quiz', 'signup'].includes(entryMethod) ||
    /(?:danawa\.com|upbit\.com|bithumb\.com|form\.naver\.com|instagram\.com|youtube\.com)/i.test(targetUrl);
  const noProxy = NO_PROXY_RE.test(combined);
  const isFirstCome = /선착순|소진\s*시|조기\s*종료/.test(combined);

  const conditions = [];
  if (isNewsArticle) conditions.push('기사 요약');
  if (requiresPurchase) conditions.push('구매 필요');
  if (requiresLogin) conditions.push('로그인 필요');
  if (noProxy) conditions.push('본인인증·직접참여');
  if (isFirstCome) conditions.push('선착순');

  return { isNewsArticle, requiresPurchase, requiresLogin, noProxy, isFirstCome, conditions };
}

// 시세·리뷰 1탭 비교용 핵심 상품명 추출
export function buildSearchKeyword(displayTitle = '') {
  return displayTitle
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/(?:역대가|역대급|초특가|특가|최저가|할인|무료배송|무료|무배|코인딜|단독|직배|정품|무지박스|연말|감사제|세일|프로모션|최대\s*\d+%|오늘\s*\d+시까지|\d{1,3}(?:,\d{3})+\s*원|\$\s*[\d.]+)/gi, ' ')
    .replace(/[^\p{L}\p{N}\s.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 4)
    .join(' ');
}

// 쌀먹·기프티콘·무료 혜택 예상 가치 추정 (원 단위, 도장깨기 누적 혜택 계산기용)
function estimateBenefitKrw(title = '', { isGifticon, isSsalmeok, isGame, primaryCategory }) {
  if (!isSsalmeok && !isGifticon && !(isGame && /무료/.test(title))) return 0;
  // 명시된 포인트/지급 금액 (예: 10,000P, 1만원권, 5000원 지급)
  const pMatch = title.match(/(\d{1,3}(?:,\d{3})+|\d{2,5})\s*(?:P|포인트|원권|원\s*(?:지급|적립|증정|쿠폰|할인|받기))/i);
  if (pMatch) {
    const v = Number(pMatch[1].replace(/,/g, '')) || 0;
    if (v >= 10 && v <= 200000) return v;
  }
  const manMatch = title.match(/(\d+(?:\.\d+)?)\s*만\s*원\s*(?:권|지급|증정|상품권|할인|쿠폰)?/);
  if (manMatch && /지급|증정|권|상품권|쿠폰|캐시백|네이버페이/.test(title)) {
    const v = Math.round(Number(manMatch[1]) * 10000);
    if (v >= 1000 && v <= 200000) return v;
  }
  if (/스타벅스|스벅|아메리카노|커피\s*쿠폰|커피\s*증정/i.test(title)) return 4500;
  if (/치킨/i.test(title) && isGifticon) return 20000;
  if (isGame && /무료/.test(title)) return 15000;
  if (primaryCategory === 'quiz') return 50;
  if (isGifticon) return 3000;
  return 0;
}

export function detectEntryMethod({ title = '', snippet = '', url = '', entryUrl = '', sourceType = '', priceKrw = 0, isGifticon = false, isSsalmeok = false }) {
  const text = `${title} ${snippet}`;
  const outUrl = entryUrl || '';

  if (/form\.naver\.com|office\.naver\.com|naver\.me/i.test(outUrl) || /네이버\s*폼/i.test(text)) {
    return { key: 'naver-form', group: 'form', label: '네이버폼 응모' };
  }
  if (/docs\.google\.com\/forms|forms\.gle/i.test(outUrl) || /구글\s*폼/i.test(text)) {
    return { key: 'google-form', group: 'form', label: '구글폼 응모' };
  }
  if (
    /moaform\.com|walla\.my|smore\.im|typeform\.com|surveymonkey|tally\.so|survey|poll/i.test(outUrl) ||
    /설문\s*조사|만족도\s*조사|이용자\s*조사|수요\s*조사|인식\s*조사|설문\s*참여|설문\s*응모/i.test(text)
  ) {
    return { key: 'survey-form', group: 'form', label: '설문폼 응모' };
  }

  if (/instagram\.com/i.test(outUrl) || /인스타|인스타그램|팔로우|리그램|스토리\s*공유|친구\s*태그/i.test(text)) {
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
  if (/youtu\.be|youtube\.com/i.test(outUrl) || /유튜브|youtube/i.test(text)) {
    const label = /댓글/i.test(text) ? '유튜브 댓글·구독' : '유튜브 구독·응모';
    return { key: 'youtube', group: 'sns', label };
  }
  if (/blog\.naver\.com/i.test(outUrl) || /이웃\s*추가|서로\s*이웃|블로그\s*(?:이웃|댓글|이벤트)/i.test(text)) {
    return { key: 'blog', group: 'sns', label: '블로그 이웃·댓글' };
  }
  if (/pf\.kakao\.com/i.test(outUrl) || /카톡\s*채널|카카오톡\s*채널|플친|카카오\s*채널/i.test(text)) {
    return { key: 'kakao', group: 'sns', label: '카톡 채널 응모' };
  }

  // 뉴스 보도자료는 절대 '웹페이지 응모'로 오표기하지 않음
  const isNews =
    (sourceType === 'google-news-rss' && (!outUrl || NEWS_HOST_RE.test(outUrl))) ||
    (!outUrl && NEWS_HOST_RE.test(url || ''));
  if (isNews) {
    return { key: 'news', group: 'news', label: '보도자료·기사' };
  }

  // 구매형 상품 페이지·구매 조건 이벤트는 '구매 후 응모'로 명확히 구분
  const isCommercePrice = COMMERCE_PRICE_RE.test(title);
  const isRewardAmountTitle = !isCommercePrice && /상품권|기프티콘|포인트\s*지급|원\s*증정|원\s*지급|현금성|바로\s*받고|최대\s*\d+\s*만/i.test(title);
  const isPurchase =
    isCommercePrice ||
    PURCHASE_COND_RE.test(text) ||
    (outUrl && COMMERCE_HOST_RE.test(outUrl) && !/form\.|survey|event/i.test(outUrl)) ||
    (priceKrw >= 5000 && !isRewardAmountTitle);
  if (isPurchase && (isGifticon || isSsalmeok)) {
    return { key: 'purchase', group: 'purchase', label: '구매 후 응모' };
  }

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

const DAY_MS = 24 * 3600 * 1000;

// 게시일에 가장 가까운 해의 날짜로 해석 (12월 글의 "~2/15"는 내년, 1월 글의 "12/31"은 작년)
function kstDateTs(m, d, baseTs, hour = 24) {
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && hour >= 0 && hour <= 24)) return 0;
  const baseYear = new Date(baseTs + 9 * 3600 * 1000).getUTCFullYear();
  const at = (y) => Date.UTC(y, m - 1, d) + (hour - 9) * 3600 * 1000 - (hour === 24 ? 1000 : 0);
  return [baseYear - 1, baseYear, baseYear + 1].map(at).sort((a, b) => Math.abs(a - baseTs) - Math.abs(b - baseTs))[0];
}

const HOUR_RE = '(?:\\s*(새벽|아침|오전|오후|낮|저녁|밤)?\\s*(\\d{1,2})\\s*시)?';
const UNTIL_RE = new RegExp(`(?<!최대\\s*)(?:(\\d{1,2})\\s*월\\s*)?(?<!\\d|최대\\s*)(\\d{1,2})\\s*일${HOUR_RE}\\s*까지`);
const DAY_UNTIL_RE = new RegExp(`(오늘|금일|내일)${HOUR_RE}\\s*(?:까지|마감)`);

// 제목에 말로 적힌 기한: "31일까지", "1월 4일까지", "오늘 17시까지", "31일 새벽 1시까지"
function titleDeadline(title, publishedAt) {
  const pubTs = Date.parse(publishedAt) || Date.now();
  const base = new Date(pubTs + 9 * 3600 * 1000);
  const toHour = (word, h) => {
    if (h === undefined) return 24;
    const n = Number(h);
    if (/오후|저녁|밤/.test(word || '') && n < 12) return n + 12;
    if (word === '낮' && n < 6) return n + 12;
    return n;
  };
  const result = (m, d, hour) => {
    const ts = kstDateTs(m, d, pubTs, hour);
    return ts ? { deadline: `~${m}/${d}${hour === 24 ? '' : ` ${hour}시`}`, deadlineTs: ts } : null;
  };

  const day = title.match(DAY_UNTIL_RE);
  if (day) {
    const target = new Date(base.getTime() + (day[1] === '내일' ? DAY_MS : 0));
    return result(target.getUTCMonth() + 1, target.getUTCDate(), toHour(day[2], day[3]));
  }
  const until = title.match(UNTIL_RE);
  if (until) {
    const d = Number(until[2]);
    let m = Number(until[1] || base.getUTCMonth() + 1);
    // 월이 없고 게시일보다 앞선 날이면 다음 달
    if (!until[1] && d < base.getUTCDate()) m = (m % 12) + 1;
    return result(m, d, toHour(until[3], until[4]));
  }
  const korRange = title.match(/~\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
  return korRange ? result(Number(korRange[1]), Number(korRange[2]), 24) : null;
}

// 상품 무게·용량·가격 범위("1.5~2kg", "2~3만원")는 날짜가 아님
const NOT_DATE = '(?![\\d.,]*\\s*(?:kg|g|l|ml|m|cm|mm|t|인치|만|천|원|%|배|개|병|팩|인|명|회|년|세|세대|달러)(?![a-z]))';

function extractDeadline(text) {
  const patterns = [
    new RegExp(`(?<![\\d.,$])(\\d{1,2}[./]\\d{1,2}\\s*~\\s*\\d{1,2}(?:[./]\\d{1,2})?)(?!\\d)${NOT_DATE}`, 'i'),
    new RegExp(`(~\\s*\\d{1,2}[./]\\d{1,2}(?:\\s*까지)?)(?!\\d)${NOT_DATE}`, 'i'),
    /(\d{1,2}[./]\d{1,2}\s*(?:새벽\s*\d{1,2}시까지|마감|까지))/,
    /(오늘\s*마감|선착순\s*마감|소진\s*시\s*종료)/,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[1].replace(/\s+/g, ' ').trim();
  }
  return '';
}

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

  const dawnMatch = deadline.match(/(\d{1,2})[./](\d{1,2})\s*새벽\s*(\d{1,2})시/);
  if (dawnMatch) {
    const m = Number(dawnMatch[1]);
    const d = Number(dawnMatch[2]);
    const hr = Number(dawnMatch[3]);
    return kstDateTs(m, d, baseTs, hr);
  }

  const rangeSameMonth = deadline.match(/(\d{1,2})[./]\d{1,2}\s*~\s*(\d{1,2})(?![\d./])/);
  if (rangeSameMonth) {
    const m = Number(rangeSameMonth[1]);
    const d = Number(rangeSameMonth[2]);
    return kstDateTs(m, d, baseTs);
  }

  const allMd = [...deadline.matchAll(/(\d{1,2})[./](\d{1,2})/g)];
  if (allMd.length) {
    const last = allMd[allMd.length - 1];
    const m = Number(last[1]);
    const d = Number(last[2]);
    return kstDateTs(m, d, baseTs);
  }
  return 0;
}

function isPastDailyEvent(title, primaryCategory, publishedAt) {
  if (primaryCategory !== 'quiz' && !/퀴즈|출석|출첵|오늘의/i.test(title)) return false;
  const now = Date.now();
  const pubTs = new Date(publishedAt || now).getTime();
  if (!Number.isNaN(pubTs) && now - pubTs > 26 * 3600 * 1000) return true;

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

// 화면에 "종료"로 남길 수 있는 확실한 근거가 있을 때만 이유를 돌려줌 (오래돼서 내리는 글은 빈 값)
export function endReasonOf(item) {
  if (item.isEnded) return 'list';
  if (item.deadlineTs > 0 && Date.now() > item.deadlineTs) return 'period';
  return '';
}

export function isItemExpired(item, { retentionHours = 72 } = {}) {
  if (item.isEnded) return true;
  if (BAD_NEWS_RE.test(item.title || '')) return true;
  const now = Date.now();
  const effectiveRetention = item.retentionHours || retentionHours;

  if (item.deadlineTs && item.deadlineTs > 0 && now > item.deadlineTs) return true;
  if (isPastDailyEvent(item.title || '', item.primaryCategory, item.publishedAt)) return true;

  // "[12/21 무료 온라인]", "[12/23 세미나]" 등 이미 지나간 단일 행사일 자동 만료
  if (!item.deadlineTs) {
    const bracketDate = (item.title || '').match(/\[\s*(\d{1,2})[./](\d{1,2})(?!\s*~)\s+[^\]]*\]/);
    if (bracketDate) {
      const nowKst = new Date(now + 9 * 3600 * 1000);
      const curM = nowKst.getUTCMonth() + 1;
      const curD = nowKst.getUTCDate();
      const bm = Number(bracketDate[1]);
      const bd = Number(bracketDate[2]);
      if ((bm === curM && bd < curD) || (bm < curM && !(curM === 12 && bm === 1))) return true;
    }
  }

  const pubTs = new Date(item.publishedAt || now).getTime();
  // "선착순 마감"처럼 날짜가 없는 기한은 하루만 보여줌
  if (!item.deadlineTs && /선착순\s*마감|소진\s*시/.test(item.deadline || '') && now - pubTs > DAY_MS) return true;
  if (!Number.isNaN(pubTs)) {
    const hasFutureDeadline = item.deadlineTs && item.deadlineTs > now;
    // 공식 목록이 종료일을 알려 준 이벤트는 오래전에 시작했어도 종료일까지 유지
    if (hasFutureDeadline && Number(item.offerEndsTs || 0) > now) return false;
    const maxAgeMs = (hasFutureDeadline ? 14 * 24 : effectiveRetention) * 3600 * 1000;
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

// 할인액·적립액·지급액·상품권 액면처럼 판매가가 아닌 금액
const AMOUNT = '(?:\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?\\s*만|\\d+(?:\\.\\d+)?\\s*천|\\d{3,7})\\s*원?';
const NOT_PRICE_RE = new RegExp(
  `(?:네이버\\s*페이|네페|N페이|Npay|토스\\s*포인트|카카오\\s*페이\\s*포인트|캐시백|페이백|적립금|지원금)\\s*(?:최대\\s*)?${AMOUNT}(?:\\s*~\\s*${AMOUNT})?|` +
  `최대\\s*${AMOUNT}(?!\\s*(?:할인\\s*가|혜택\\s*가|최종\\s*가|체감\\s*가))|` +
  `(?<![\\d.,])${AMOUNT}\\s*(?:상당|어치|권(?![가-힣])|이상|넘게|썼|결제\\s*시|지급|증정|입금|까지(?:\\s*\\d+\\s*%)?\\s*(?:할인|페이백|캐시백|적립|환급|지급)|(?:즉시\\s*|추가\\s*|카드\\s*)?(?:할인(?!가)|적립|페이백|캐시백|환급|쿠폰(?!\\s*(?:적용|가))))`,
  'gi'
);

function extractPriceInfo(text) {
  const rawTitle = text.replace(/[₩￦]\s*(\d[\d,]*)(?!\s*원)/g, '$1원');
  const found = readPrice(rawTitle.replace(NOT_PRICE_RE, ' '));
  if (found.priceText && found.priceText !== '무료') return found;
  // "(12,900원 카드할인/무료)", "199,000원 쿠폰할인 무배"는 할인 뒤의 판매가
  if (/\d\s*원?\s*(?:카드|쿠폰|즉시|추가)?\s*(?:할인|쿠폰)[^/\d]{0,8}(?:무료|무배|유배|\/)/.test(rawTitle) && !/최대|이상/.test(rawTitle)) return readPrice(rawTitle);
  return found;
}

function readPrice(masked) {
  // "월990원" 같은 요금제는 물건값이 아니므로 표시만 하고 가격 비교에는 쓰지 않음
  const MONTHLY_RE = /(?<![\d개])월\s*(\d{1,3}(?:,\d{3})+|\d{3,6})\s*원/;
  const monthly = masked.match(MONTHLY_RE);
  const title = masked.replace(new RegExp(MONTHLY_RE, 'g'), ' ');
  if (monthly && !/\d{3}\s*원|\d\s*만\s*원|\$\s*\d/.test(title)) return { priceText: `월 ${Number(monthly[1].replace(/,/g, '')).toLocaleString()}원`, approxKrw: '', priceKrw: 0 };
  // "(19,900원/무료)"처럼 배송비와 함께 적은 값이 하나뿐이면 그것이 판매가
  const slots = [...title.matchAll(/\(\s*(\d{1,3}(?:,\d{3})+)\s*원?\s*\/\s*(?:무료|무배|유배|\d)/g)];
  if (slots.length === 1) return { priceText: `${slots[0][1]}원`, approxKrw: '', priceKrw: Number(slots[0][1].replace(/,/g, '')) };
  const krwMatch = title.match(/(\d{1,3}(?:,\d{3})+\s*원)/);
  if (krwMatch) {
    const num = Number(krwMatch[1].replace(/[^\d]/g, '')) || 0;
    return { priceText: krwMatch[1].replace(/\s+/g, ''), approxKrw: '', priceKrw: num };
  }

  const manMatch = title.match(/(\d+(?:\.\d+)?)\s*만\s*원/) || title.match(/[\(\/]\s*(\d+(?:\.\d+)?)\s*만\s*(?:[\)\/]|$)/);
  if (manMatch) {
    const num = Math.round(Number(manMatch[1]) * 10000);
    const about = new RegExp(`${manMatch[1].replace('.', '\\.')}\\s*만\\s*원\\s*대`).test(title) ? '대' : '';
    return { priceText: `${manMatch[1]}만원${about}`, approxKrw: '', priceKrw: num };
  }

  const usdMatch =
    title.match(/\$\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/) ||
    title.match(/(\d+(?:\.\d{1,2})?)\s*(?:달러|불|USD\b)/i) ||
    (/아마존|amazon/i.test(title) ? title.match(/\b(\d{1,4}\.\d{2})\b/) : null);
  if (usdMatch) {
    const val = Number(usdMatch[1].replace(/,/g, ''));
    const krw = Math.round((val * USD_TO_KRW) / 1000) * 1000;
    const approx = krw >= 10000 ? `약 ${(krw / 10000).toFixed(1).replace(/\.0$/, '')}만원` : `약 ${krw.toLocaleString()}원`;
    const priceText = (title.includes('$') || /아마존|amazon/i.test(title)) ? `$${usdMatch[1]}` : `${usdMatch[1]}달러`;
    return { priceText, approxKrw: val > 0 ? approx : '', priceKrw: krw };
  }

  // 엔화 직구가 "(28980엔)" (엔비디아·엔진 같은 단어는 제외)
  const jpyMatch = title.match(/(\d{1,3}(?:,\d{3})+|\d{3,6})\s*(?:엔(?![가-힣])|円)(?!\s*(?:할인|적립|쿠폰|캐시백|이상|OFF))/i);
  if (jpyMatch) {
    const krw = Math.round((Number(jpyMatch[1].replace(/,/g, '')) * JPY_TO_KRW) / 1000) * 1000;
    const approx = krw >= 10000 ? `약 ${(krw / 10000).toFixed(1).replace(/\.0$/, '')}만원` : `약 ${krw.toLocaleString()}원`;
    return { priceText: `${Number(jpyMatch[1].replace(/,/g, '')).toLocaleString()}엔`, approxKrw: krw > 0 ? approx : '', priceKrw: krw };
  }

  // 쉼표 없이 적은 "8500원/무배", "(4800/무료)"
  // "5000원 지급", "최초 접속 400원"은 받는 돈이라 제외
  const isReward = /받(?:으|는|아|기|자)|지급|최초|첫\s*(?:가입|접속)|신규\s*가입/.test(title);
  const plainMatch =
    (!isReward && title.match(/(?<![\d.,+])(\d{3,7})\s*원(?![가-힣])/)) ||
    title.match(/[(\/\s](\d{3,7})\s*\/\s*(?:무료|무배|유배|유료)/);
  if (plainMatch) {
    const num = Number(plainMatch[1]);
    return { priceText: `${num.toLocaleString()}원`, approxKrw: '', priceKrw: num };
  }

  // 해외 직구 "(499.99/Free)"
  const freeShipUsd = title.match(/\(\s*(\d{1,4}\.\d{2})\s*\/\s*(?:free|무료|무배|fs)/i);
  if (freeShipUsd) {
    const krw = Math.round((Number(freeShipUsd[1]) * USD_TO_KRW) / 1000) * 1000;
    return { priceText: `$${freeShipUsd[1]}`, approxKrw: krw >= 10000 ? `약 ${(krw / 10000).toFixed(1).replace(/\.0$/, '')}만원` : `약 ${krw.toLocaleString()}원`, priceKrw: krw };
  }

  // '원'을 생략한 "(31,900/무료)" 형식
  const bareMatch = title.match(/\(\s*(\d{1,3}(?:,\d{3})+)\s*\/\s*(?:무료|무배|\d)/);
  if (bareMatch) return { priceText: `${bareMatch[1]}원`, approxKrw: '', priceKrw: Number(bareMatch[1].replace(/,/g, '')) };

  const freeMatch = title.match(/(\(\s*(?:0원|무료)\s*(?:\/|\)))/i);
  if (freeMatch) return { priceText: '무료', approxKrw: '', priceKrw: 0 };

  return { priceText: '', approxKrw: '', priceKrw: 0 };
}

function evaluateGame(item, title) {
  if (/만족도\s*조사|설문\s*조사|트렌드/i.test(title)) return false;
  if (HARDWARE_OVERRIDE_RE.test(title)) return false;
  // 게시판 분류가 '게임S/W'여도 포인트 적립·카드 페이백 글은 게임이 아님
  if (/일일\s*적립|라이브\s*예고|페이백|나라사랑\s*카드/.test(title)) return false;
  const boardCat = item.boardCategory || '';
  return GAME_CATEGORY_RE.test(boardCat) || GAME_KEYWORD_RE.test(title) || STEAM_STORE_RE.test(title);
}

function detectTechSubcategory(title) {
  for (const sub of TECH_SUBCATEGORIES) {
    if (sub.re.test(title)) return sub;
  }
  return null;
}

function evaluateTechBargain(item, source, title, snippet, isEnded, isGame) {
  if (isGame) {
    return { isTech: false, isHotTechDeal: false, techSub: '', techSubLabel: '', techSubEmoji: '', bargainScore: 0, bargainReasons: [] };
  }

  // 다나와 체험단·룰렛·OX퀴즈·경품추첨 이벤트는 IT '초특가 구매딜'이 아니라 기프티콘/쌀먹 이벤트 영역으로 분리
  if (
    source?.id === 'danawa-official' ||
    source?.id === 'eventskr-main' ||
    /(?:체험단|룰렛|OX\s*퀴즈|퀴즈\s*이벤트|상품의견\s*이벤트|경품\s*추첨|만족도\s*조사|로또\s*이벤트|인플루언서\s*모집|서포터즈\s*모집)/i.test(title)
  ) {
    return { isTech: false, isHotTechDeal: false, techSub: '', techSubLabel: '', techSubEmoji: '', bargainScore: 0, bargainReasons: [] };
  }

  // 명백한 식품/영양제/주방용품/워치페이스 오탐 먼저 차단 (주방용품 '프라이팬/냄비'는 절대 IT 아님)
  if (NON_TECH_EXCLUDE_RE.test(title)) {
    return { isTech: false, isHotTechDeal: false, techSub: '', techSubLabel: '', techSubEmoji: '', bargainScore: 0, bargainReasons: [] };
  }
  const sub = detectTechSubcategory(title);
  if (!sub) {
    return { isTech: false, isHotTechDeal: false, techSub: '', techSubLabel: '', techSubEmoji: '', bargainScore: 0, bargainReasons: [] };
  }

  const isNews = source?.type === 'google-news-rss';
  const hasPrice = /\d{1,3}(?:,\d{3})+\s*원|\$\s*\d+|\d+\s*(?:달러|불|만원)/i.test(title);
  // 가격 없는 홍보·일반 기사는 살 수 있는 IT 딜이 아님
  if (isNews && !(hasPrice && /할인|특가|세일|%|최저가/.test(title))) {
    return { isTech: false, isHotTechDeal: false, techSub: '', techSubLabel: '', techSubEmoji: '', bargainScore: 0, bargainReasons: [] };
  }

  const combined = `${title} ${snippet}`;
  let score = 15;
  const reasons = [];

  if (/역대가|역대급|오류\s*가격|가격\s*오류|대란|미친\s*가격|최저가\s*갱신|초특가/i.test(combined)) {
    score += 34;
    reasons.push('🔥 작성자 "역대가" 언급');
  } else if (/특가|최저가|체감가|클리어런스|재고\s*정리|리퍼\s*특가|핫딜|관부가세\s*포함|단독\s*할인/i.test(combined)) {
    score += 20;
    reasons.push('🏷️ 특가 표기');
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
  const engagementScore = Math.min(34, likes * 4 + Math.round(comments * 0.8));
  if (likes >= 5 || comments >= 15) {
    score += engagementScore;
    reasons.push(`🚀 반응폭발 (${likes > 0 ? `👍${likes} ` : ''}💬${comments})`);
  } else if (engagementScore > 0) {
    score += engagementScore;
  }

  const ageHours = Math.max(0.1, (Date.now() - new Date(item.publishedAt).getTime()) / 3600000);
  if (ageHours <= 4 && (likes >= 3 || comments >= 8)) {
    score += 14;
    if (!reasons.some((r) => r.includes('반응'))) reasons.push('⚡ 급상승');
  }

  if (hasPrice) score += 8;

  if (isEnded) score = Math.max(0, score - 50);

  score = Math.min(100, score);
  // 근거(할인·특가 표기·반응) 없이 점수만으로 초특가가 되지 않게 하고, 뉴스 기사는 초특가 탭에서 제외
  const isHotTechDeal = !isEnded && !isNews && reasons.length > 0 && score >= 32;

  return {
    isTech: true,
    isHotTechDeal,
    techSub: sub.key,
    techSubLabel: sub.label,
    techSubEmoji: sub.emoji,
    bargainScore: score,
    bargainReasons: reasons.slice(0, 3),
  };
}

// 두 번 인코딩된 기호(&amp;lt; 등)와 잘린 기호를 정리
function cleanSnippet(raw = '') {
  if (!raw.includes('&')) return raw;
  return decodeEntities(decodeEntities(raw))
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(/&[#\w]*(?:\.{3}|…)?$/, '')
    .replace(/[\u200B-\u200D\u2800\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyItem(item, source) {
  const title = item.title || '';
  const snippet = cleanSnippet(item.snippet);
  const targetText = `${title} ${snippet}`;

  const matchedTags = [];
  let score = 0;

  const looksLikePaidProduct = COMMERCE_PRICE_RE.test(title) && !/추첨|설문|이벤트|기프티콘|상품권/i.test(title) && !(/증정/.test(title) && !/\d+\s*박스/.test(title));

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

  const isEnded = Boolean(item.isEnded) || ENDED_RE.test(title) || ENDED_RE.test(snippet.slice(0, 120));
  if (isEnded) score = Math.max(0, score - 45);

  const isQuestionNoise = QUESTION_NOISE_RE.test(title.trim());
  const isBadNews = BAD_NEWS_RE.test(title);
  if ((isQuestionNoise || isBadNews) && !source?.defaultSsalmeok) score = Math.max(0, score - 50);

  const engagementBonus = Math.min(18, (item.likes || 0) * 2 + Math.floor((item.comments || 0) / 3));
  score = Math.min(100, score + engagementBonus);

  const isGame = evaluateGame(item, title);
  const isFinance =
    !isEnded &&
    !isGame &&
    !isBadNews &&
    !isQuestionNoise &&
    (matchedTags.some((t) => t.key === 'finance') || source?.id === 'upbit-event' || source?.id === 'coinone-event' || source?.id === 'gopax-event');
  const isSsalmeok = !isEnded && !isBadNews && (matchedTags.length > 0 || Boolean(source?.defaultSsalmeok) || isFinance) && score >= 26;
  const isGifticon =
    !isEnded &&
    !isGame &&
    (matchedTags.some((t) => t.key === 'gifticon') ||
      source?.id === 'eventskr-main' ||
      source?.id === 'danawa-official' ||
      source?.id === 'dealbada-event-free' ||
      (source?.id === 'ppomppu-event' && !/할인|세일|특가/i.test(title)));

  const tech = evaluateTechBargain(item, source, title, snippet, isEnded, isGame);
  if (tech.isTech) {
    matchedTags.push({ key: 'tech', label: tech.techSubLabel, emoji: tech.techSubEmoji });
  }
  if (isGame) {
    matchedTags.push({ key: 'game', label: '게임', emoji: '🎮' });
  }

  // 정밀 카테고리 분류 (IT·전자 / 생활가전 / 식품·음료 / 패션·뷰티 / 생활·주방 혼재 차단)
  const isNewsSource = source?.type === 'google-news-rss' || item.sourceType === 'google-news-rss';
  const isBuyable = !isGame && !/퀴즈|정답|상품권|이용권|체험단|출석/.test(title) && !isNewsSource && !isGifticon && !source?.defaultSsalmeok;
  const isTechLiving = tech.isTech && (tech.techSub === 'appliance' || /멀티\s*탭|실링팬|선풍기/.test(title));
  const livingSub = isBuyable && (!tech.isTech || isTechLiving) ? detectLivingSub(title, item.boardCategory || '') : '';

  let generalCategory = { key: 'hotdeal', label: '핫딜', emoji: '🔥' };
  if (tech.isTech) {
    generalCategory = tech.techSub === 'appliance'
      ? { key: 'appliance', label: '생활가전', emoji: '🏠' }
      : { key: 'tech', label: 'IT·전자', emoji: '💻' };
  } else if (livingSub && livingSub !== 'etc') {
    generalCategory = { key: 'living', label: '생활용품', emoji: '🏠' };
  } else if (/상품권|금액권|기프트\s*카드|이용권|숙박|리조트|\d박(?!스)/.test(title)) {
    generalCategory = { key: 'hotdeal', label: '핫딜', emoji: '🔥' };
  } else if (BEAUTY_RE.test(title)) {
    generalCategory = { key: 'fashion', label: '패션·뷰티', emoji: '🛍️' };
  } else if (FOOD_RE.test(title) || /음식|식품|먹거리/i.test(item.boardCategory || '')) {
    generalCategory = { key: 'food', label: '식품·음료', emoji: '🍔' };
  } else if (FASHION_RE.test(title) || /의류|잡화|패션|화장품|뷰티/i.test(item.boardCategory || '')) {
    generalCategory = { key: 'fashion', label: '패션·뷰티', emoji: '🛍️' };
  } else if (LIVING_RE.test(title) || /생활|주방|가정|도서|육아/i.test(item.boardCategory || '')) {
    generalCategory = { key: 'living', label: '생활용품', emoji: '🏠' };
  }

  const primaryCategory = isGame
    ? { key: 'game', label: '게임', emoji: '🎮' }
    : isFinance
      ? { key: 'finance', label: '금융·코인', emoji: '🏦' }
      : tech.isTech && !isGifticon
        ? { key: 'tech', label: tech.techSubLabel, emoji: tech.techSubEmoji }
        : matchedTags.find((t) => t.key !== 'tech') || generalCategory;

  // 공식 API가 종료 시각을 준 항목(에픽 무료 배포 등)은 제목 추정보다 우선
  const offerEndsTs = Number(item.offerEndsTs || 0);
  const spoken = offerEndsTs ? null : titleDeadline(title, item.publishedAt);
  const deadline = offerEndsTs
    ? `~${new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }).format(offerEndsTs)}`
    : spoken?.deadline || extractDeadline(targetText);
  const deadlineTs = offerEndsTs || spoken?.deadlineTs || parseDeadlineTs(deadline, item.publishedAt);
  const quickAnswer = extractQuickAnswer(title, snippet);
  // 기사 제목의 금액은 할인 한도나 경품값이라 판매가로 쓰지 않음
  const { priceText, approxKrw, priceKrw } = String(item.sourceId || '').startsWith('gnews-')
    ? { priceText: '', approxKrw: '', priceKrw: 0 }
    : extractPriceInfo(title);
  const { isFreeShipping, shippingKrw, shippingText, totalPriceKrw } = extractShippingInfo(title, snippet, priceKrw);
  const { discountPct, effectivePriceKrw, effectivePriceText } = String(item.sourceId || '').startsWith('gnews-')
    ? { discountPct: 0, effectivePriceKrw: 0, effectivePriceText: '' }
    : extractDiscountAndEffective(title, snippet, priceKrw);
  const shopName = detectShopName(title, item.entryUrl || '');
  const displayTitle = cleanDisplayTitle(title, shopName);
  const searchQuery = buildSearchKeyword(displayTitle);
  const benefitKrw = estimateBenefitKrw(title, { isGifticon, isSsalmeok, isGame, primaryCategory: primaryCategory.key });
  const prizeSummary = extractPrizeSummary(title, snippet, { isGifticon, isSsalmeok, isFinance });
  const entryMethod = detectEntryMethod({
    title,
    snippet,
    url: item.url || '',
    entryUrl: item.entryUrl || '',
    sourceType: source?.type || item.sourceType || '',
    priceKrw,
    isGifticon,
    isSsalmeok,
  });
  const conds = extractEventConditions({
    title,
    snippet,
    url: item.url || '',
    entryUrl: item.entryUrl || '',
    sourceType: source?.type || item.sourceType || '',
    priceKrw,
    entryMethod: entryMethod.key,
  });

  const classified = {
    ...item,
    snippet,
    sourceType: source?.type || item.sourceType || '',
    displayTitle,
    isFreeShipping,
    shippingKrw,
    shippingText,
    totalPriceKrw,
    discountPct,
    effectivePriceKrw,
    effectivePriceText,
    prizeSummary,
    isNewsArticle: conds.isNewsArticle,
    requiresPurchase: conds.requiresPurchase,
    requiresLogin: conds.requiresLogin,
    noProxy: conds.noProxy,
    isFirstCome: conds.isFirstCome,
    conditions: conds.conditions,
    searchQuery,
    benefitKrw,
    isEnded,
    isGame,
    isFinance,
    isSsalmeok,
    isGifticon,
    isTech: tech.isTech,
    isHotTechDeal: tech.isHotTechDeal,
    techSub: tech.techSub,
    techSubLabel: tech.techSubLabel,
    techSubEmoji: tech.techSubEmoji,
    generalCategory: generalCategory.key,
    generalCategoryLabel: generalCategory.label,
    livingSub: ['living', 'appliance', 'tech'].includes(generalCategory.key) ? livingSub || (generalCategory.key === 'living' && isBuyable ? 'etc' : '') : '',
    bargainScore: tech.bargainScore,
    bargainReasons: tech.bargainReasons,
    priceText,
    approxKrw,
    priceKrw,
    shopName,
    retentionHours: source?.retentionHours || 0,
    entryMethod: entryMethod.key,
    entryMethodGroup: entryMethod.group,
    entryMethodLabel: entryMethod.label,
    ssalmeokScore: score,
    primaryCategory: primaryCategory.key,
    primaryCategoryLabel: primaryCategory.label,
    primaryCategoryEmoji: primaryCategory.emoji,
    tags: matchedTags.length > 0 ? matchedTags : [generalCategory],
    deadline,
    deadlineTs,
    quickAnswer,
  };
  classified.isExpired = isItemExpired(classified);
  return classified;
}
