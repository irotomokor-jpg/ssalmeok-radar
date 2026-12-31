// 단가(100g당, 1롤당 등) 계산과 같은 종류 상품끼리의 단가 비교
// 용량을 확실히 읽을 수 있는 제목만 다루고, 애매하면 계산하지 않음

const RETENTION_DAYS = 120;
const MAX_SAMPLES = 40;
const MIN_POSTS = 6; // 비교 기준으로 쓰기 위한 최소 글 수
const CHEAP_PCT = 15;

// [키, 이름, 제목 패턴, 제외 패턴, 단가 단위, [최소 정상 단가, 최대 정상 단가]]
const GROUPS = [
  ['water', '생수', /생수|삼다수|아이시스|스파클(?!링)|몽베스트(?!.*레몬)|백산수|평창수|에비앙|샘물|물하나|탐사수|석수|천년수/, /탄산|텀블러|정수기|냉온수|레몬즙|음료/, 'ml', [5, 300]],
  ['soda', '탄산음료', /콜라|사이다|탄산수|씨그램|트레비|제로\s*슈거|펩시|스프라이트|환타|밀키스|암바사|소다/, /젤리|사탕|제조기|베이킹|클리너|세제|치킨|버거|아이스티|커피|초콜릿/, 'ml', [30, 500]],
  ['kitchentowel', '키친타올', /키친타[올월]/, /걸이|홀더|케이스|스탠드|통/, '매', [20, 300]],
  ['facialtissue', '미용티슈·각티슈', /미용\s*티슈|각티슈|갑티슈|팝업\s*티슈/, /케이스|커버|홀더|물티슈|키친타[올월]/, '매', [15, 250]],
  ['tissue', '화장지', /화장지|두루마리|휴지(?!통|걸이)/, /물티슈|키친|미용|갑티슈|각티슈|통|걸이/, 'm', [40, 400]],
  ['wipes', '물티슈', /물티슈/, /워머|케이스|캡만/, '매', [20, 500]],
  ['mask', '마스크', /(?:KF\s*94|KF\s*80|KF\s*-?AD|황사|방역|새부리형|비말\s*차단).*마스크|마스크.*(?:KF\s*94|KF\s*80|KF\s*-?AD|황사|방역|새부리형)/i, /마스크\s*팩|시트\s*마스크|수면\s*마스크|헤어\s*마스크|스트랩|가드|케이스|각티슈|미용티슈/, '매', [200, 6000]],
  ['hotpack', '핫팩', /핫팩|손난로|주머니\s*난로|보온대/, /충전식|보조배터리|전기|USB/i, '개', [50, 2000]],
  ['rice', '쌀', /(?:백미|햅쌀|신동진|새청무|삼광|고시히카리|현미|찹쌀|쌀)(?![가-힣])|(?:^|\s)\S*쌀\s*\d+\s*kg/, /과자|국수|떡|빵|스낵|통|냉장고|식혜|튀밥|라면|치킨|핫도그|부각|수프|스프|강정|유과|약과|도넛|호떡|만두|죽|누룽지|막걸리|음료|아침햇살|즉석밥|햇반|오뚜기밥/, 'g', [150, 900]],
  ['instantrice', '즉석밥', /즉석밥|햇반|오뚜기밥|밥클럽|더미식\s*밥/, /컵반|덮밥|볶음/, 'g', [150, 1000]],
  ['ramen', '라면', /라면|신라면|진라면|짜파게티|짜짜로니|너구리|불닭볶음면|삼양라면|안성탕면|스낵면|비빔면|짜왕|열라면|참깨라면|틈새라면|진짬뽕|오징어짬뽕|왕뚜껑|사발면|우동/, /냄비|포트|그릇|스프만|소스|전골|밀키트|어묵탕|과자|스낵/, 'g', [150, 1500]],
  ['chicken', '닭가슴살', /닭가슴살/, /소시지\s*제외|간식|사료|강아지|고양이|펫|반려|애견|애묘|츄르|햄|소시지|소세지/, 'g', [300, 3000]],
  ['porkbelly', '국내산 삼겹살·목살', /(?=.*(?:국내산|한돈|국산)).*(?:삼겹살|목살|오겹살)/, /구이기|불판|세트|김치찌개|밀키트|소스|양념|칩|과자|스낵|육포/, 'g', [600, 4500]],
  ['porkimport', '삼겹살·목살', /삼겹살|목살|오겹살/, /국내산|한돈|국산|구이기|불판|세트|김치찌개|밀키트|소스|양념|칩|과자|스낵|육포/, 'g', [400, 3500]],
  ['hanwoo', '한우', /한우(?!물)/, /국밥|국거리|해장국|탕|죽|미역|육포|돈까스|돈가스|장조림|라면|돼지|한돈|세트|볶음밥|비빔밥|카레|짜장|만두|미트볼|떡갈비|함박|버거|소스|육수|사골|우족|도가니|꼬리|스지|스프|수프/, 'g', [1500, 20000]],
  ['beef', '소고기', /(?:소고기|쇠고기|우삼겹|척아이롤|부채살|LA\s*갈비|차돌박이|살치살|채끝|치마살|와규|블랙앵거스|(?=(?:미국산|호주산|프라임|초이스|소)).*(?:등심|안심))/i, /한우|국밥|국거리|해장국|탕|죽|미역|육포|돈까스|돈가스|장조림|라면|돼지|한돈|세트|볶음밥|비빔밥|카레|짜장|만두|미트볼|떡갈비|함박|버거|소스|육수|사골|우족|도가니|꼬리|스지|스프|수프/, 'g', [700, 10000]],
  ['egg', '계란', /계란|달걀|(?:대란|특란)(?=\s*\d+\s*(?:구|개))|반숙란|구운란|훈제란|유정란/, /찜기|빵|과자|케이스|트레이|조림|완자|계란옷|계란말이|계란찜|계란국|후라이|프라이|볶음밥|샌드위치|김밥|타르트/, '구', [80, 1000]],
  ['apple', '사과', /사과/, /주스|쥬스|즙|잼|말랭이|칩|식초|파이|몽쉘|롯샌|쿠키|과자|초코|빵|케이크|젤리|사탕|요거트|캔디|타르트|에이드|스무디|콤부차|음료|소주|맥주|사이다/, 'g', [80, 1200]],
  ['citrus', '한라봉·천혜향·레드향', /한라봉|천혜향|레드향|황금향|카라향/, /주스|쥬스|즙|잼|청(?:\s|$)|차(?:\s|$)|스무디|에이드|초콜릿|젤리|사탕|빵|케이크|과자|쿠키|요거트/, 'g', [150, 2000]],
  ['tangerine', '귤', /감귤|(?:^|\s|\])\S*귤(?:\s|$)|타이벡/, /주스|쥬스|즙|칩|초콜릿|잼|젤리|과자|쿠키|캔디|차(?:\s|$)/, 'g', [50, 1200]],
  ['tomato', '토마토', /(?:방울|대추|스테비아|찰|완숙|흑)?\s*토마토/, /주스|쥬스|소스|케[첩챂찹]|페이스트|파스타|스파게티|피자|스프|수프|라면|과자|스낵|칩|샐러드|젤리/, 'g', [100, 2000]],
  ['sweetpotato', '고구마', /고구마/, /말랭이|칩|스틱|빵|과자|케이크|견과|오란다|맛|쉐이크|프로틴|단백질|고구마바|라떼|아이스크림|피자|샐러드|무스|치즈|돈까스/, 'g', [50, 1000]],
  ['oyster', '생굴', /생굴|통영\s*굴|알굴/, /굴소스|굴비|겉절이|김치|국밥|라면|짬뽕|석화|하프쉘|무침|젓갈/, 'g', [400, 3000]],
  ['mandu', '만두', /만두/, /찜기|피만|빵|육개장|전골|찌개|국밥|라면/, 'g', [200, 3000]],
  ['tonkatsu', '돈까스', /돈[까가]스|카츠(?!오)/, /소스|라면|김밥|도시락|팝콘|과자|스낵/, 'g', [400, 3500]],
  ['ham', '햄·소시지', /스팸|리챔|런천미트|소시지|소세지|프랑크|비엔나|의성마늘햄|로스팜|키스틱|천하장사/, /볶음밥|김밥|부대찌개|찌개|밀키트|빵|피자|핫도그|라면|도시락|강아지|고양이|간식|사료|펫/, 'g', [300, 3000]],
  ['soup', '국·탕·찌개', /곰탕|설렁탕|갈비탕|육개장|도가니탕|삼계탕|감자탕|된장찌개|김치찌개|부대찌개|순대국|해장국|시래기국|미역국|국밥/, /라면|컵라면|용기면|스낵|과자|분말|블럭|티백|코인|육수|소스|양념/, 'g', [100, 2500]],
  ['tteok', '떡국떡·가래떡', /떡국떡|가래떡|떡볶이떡/, /밀키트|소스|라면|만두|세트/, 'g', [150, 1500]],
  ['snack', '과자·쿠키', /초코파이|초코칩|오레오|쿠크다스|빅파이|다이제|포카칩|꼬북칩|감자칩|프링글스|빼빼로|죠리퐁|홈런볼|몽쉘|카스타드|오예스|빈츠|칸쵸|에이스|칙촉|롯데샌드|롯샌|크래커|비스킷|웨하스|땅콩샌드|치즈샌드|버터와플|새우깡|스윙칩|신짱|콘초|콘칩|츄러스|고구마칩/, /아이스크림|케이크|우유|음료|라떼|프로틴|단백질|시리얼/, 'g', [300, 4000]],
  ['cereal', '시리얼·그래놀라', /시리얼|그래놀라|오트밀|콘푸로스트|첵스초코|켈로그|포스트(?!\s*잇)/, /그래놀라바|에너지바|프로틴바|시리얼바|음료|우유|요거트/, 'g', [300, 3500]],
  ['coffeecapsule', '캡슐커피', /(?:네스프레소|돌체구스토|일리|스타벅스|카누|라바짜|폴바셋).*캡슐|캡슐\s*커피|호환\s*캡슐/i, /머신|기계|홀더|거치대|보관함|세제|영양제|유산균|비타민/, '개', [150, 1500]],
  ['coffeemix', '커피믹스·스틱커피', /커피믹스|카페믹스|스틱커피|모카골드|화이트골드|맥심|카누|프렌치카페|루카스나인|G7|아메리카노\s*(?:미니|스틱)/i, /머신|캡슐|텀블러|컵라면|원두|홀빈|드립백/, '개', [40, 600]],
  ['coffee', '커피음료', /아메리카노|콜드브루|카페라떼|블랙\s*커피|조지아|칸타타|레쓰비|티오피|바리스타룰스|콘트라베이스|보스\s*커피|더치\s*커피|컵커피/, /믹스|스틱|캡슐|원두|홀빈|드립백|머신|메이커|그라인더|텀블러|케이크|빵|과자|쿠키|사탕|캔디|젤리|초콜릿|아이스크림|단백질|프로틴/, 'ml', [50, 1200]],
  ['tea', '차·이온음료', /옥수수수염차|보리차|헛개수|헛개차|녹차|홍차|밀크티|데자와|아이스티|콤부차|포카리|토레타|게토레이|파워에이드|이온음료|하늘보리|블랙보리|우엉차|마테차/, /티백|스틱|분말|가루|잎|케이크|빵|과자|쿠키|아이스크림|초콜릿|오레오|크림|샴푸|비누|마스크/, 'ml', [40, 800]],
  ['protein', '단백질 음료', /프로틴|단백질|셀렉스|하이뮨|더단백|닥터유\s*프로|그린비아/, /파우더|분말|프로틴바|에너지바|쿠키|칩|과자|스낵|쉐이크|파우치|스틱/, 'ml', [80, 1200]],
  ['kimchi', '배추김치', /배추김치|포기김치/, /냉장고|찌개|만두|볶음|전|통|라면|찜|과자|스낵|맛/, 'g', [150, 1500]],
  ['milk', '우유·두유', /우유|두유|멸균|아몬드\s*브리즈/, /식빵|비누|크림|쉐이크|제조기|거품|초코파이|과자|쿠키|젤리|사탕|아이스크림|단백질|프로틴/, 'ml', [50, 900]],
  ['oliveoil', '올리브오일', /올리브\s*(?:오일|유)/, /김|과자|스낵|치킨|비누|샴푸|로션|스킨|크림|클렌징|화장품|마스크|참치/, 'ml', [500, 8000]],
  ['capsule', '캡슐세제', /캡슐\s*세제|세탁\s*캡슐|올인원\s*캡슐|파워\s*캡슐|디스크\s*캡슐/, /커피|네스프레소|돌체구스토|일리|스타벅스|카누|영양제|유산균|비타민|오메가/, '개', [30, 800]],
  ['detergent', '세탁세제', /세탁\s*세제|액체\s*세제|액상\s*세제|퍼실|액츠|비트\s*세제|피지\s*모락셀라/, /식세기|식기|주방|세탁조|섬유탈취|캡슐|디스크|시트|유연제/, 'ml', [30, 1200]],
  ['softener', '섬유유연제', /섬유\s*유연제|다우니|피[죤존]|샤프란|스너글/, /시트|건조기|탈취|향수|디퓨저|부스터|비즈|세탁\s*세제|액체\s*세제|캡슐/, 'ml', [40, 1000]],
  ['toothpaste', '치약', /치약/, /짜개|디스펜서|칫솔\s*세트|칫솔.*\+|반려|강아지|고양이|펫/, 'g', [500, 10000]],
  ['toothbrush', '칫솔', /칫솔/, /치약|전동|칫솔모|교체모|리필모|살균기|거치대|홀더|케이스|세트/, '개', [100, 3000]],
  ['tuna', '참치캔', /참치/, /액|회|김밥|찌개|뱃살|고양이|강아지|반려|애묘|애견|사료|간식|파우치|츄르|위스카스|ANF|캐츠|캣/i, 'g', [400, 3500]],
  ['laver', '김', /곱창\s*김|재래김|도시락\s*김|조미김|구이김|캔김|파래김|돌김/, /밥|부각|자반|가루|과자|스낵/, 'g', [1500, 25000]],
];

const GROUP_BOUNDS = Object.fromEntries(GROUPS.map(([k, , , , , bounds]) => [k, bounds]));

const COUNT_WORDS = '개입|개들이|포입|입|개(?!월|년|국)|마리|페트|펫|pet(?![a-z])|봉지|봉|팩|캔|병|포|롤|매|구(?![가-힣])|박스|box(?![a-z])|통|번들|세트|스틱|T(?![a-z])|티백|정|캡슐|판|묶음|컵|줄';
const CONTAINER_RE = /^(?:박스|box|통|세트|판|묶음|줄)$/i;
const OUTER_RE = /^(?:박스|box|세트|묶음|번들)$/i;
const WEIGHT_RE = /(\d+(?:,\d{3})*(?:\.\d+)?)\s*(kg|g|그램|킬로|ml|리터|l|m(?!g|l|m|A|a))(?!(?!x\d)[a-z가-힣]*\d*[a-z])/gi;
const SLASH_OPT_RE = new RegExp(`\\d+(?:\\.\\d+)?\\s*(?:kg|g|ml|리터|l|${COUNT_WORDS})\\s*\\/\\s*\\d+(?:\\.\\d+)?\\s*(?:kg|g|ml|리터|l|${COUNT_WORDS})`, 'i');
const CONTAINER_ITEM_RE = /용기|텀블러|보틀|솥|냄비|그릇|접시|타월|수건|이불|러그|가습기|바구니|정리함|쓰레기통|휴지통|분리수거함|수납함|물통|아이스박스|보냉백|히터|박스\s*형|음식물\s*처리기|커피\s*메이커|커피\s*머신|전기포트|주전자|믹서기|블렌더|보온병|밥솥|멀티쿠커/;
const APPLIANCE_ML_RE = /에어프라이어|전자레인지|오븐|냉장고/;
const NON_EGG_GU_RE = /멀티탭|콘센트|어댑터|충전기|전구|조명|가스레인지|인덕션|하이라이트/;
const PREFER_COUNT_GROUPS = new Set(['coffeemix', 'coffeecapsule', 'egg', 'capsule', 'hotpack']);

const num = (s) => Number(String(s).replace(/,/g, ''));

function toBase(value, unit) {
  const u = unit.toLowerCase();
  if (u === 'kg' || u === '킬로') return ['g', value * 1000];
  if (u === 'g' || u === '그램') return ['g', value];
  if (u === 'l' || u === '리터') return ['ml', value * 1000];
  if (u === 'ml') return ['ml', value];
  return ['m', value];
}

// 가격·쇼핑몰 표기를 뺀 상품 부분만 남김
function productPart(title) {
  return title
    .replace(/^\s*(?:\[[^\]]*\]\s*)+/, '')
    // 한우·한돈 등급(1++, 1+)의 "+"는 상품 추가 구성이 아님
    .replace(/(?<![\d.])1\+\+?(?=\s*(?:등급|한우|투뿔|암소|거세|육우))/g, ' ')
    // 가로×세로 치수(150*200mm 등)는 수량 곱하기가 아님
    .replace(/\d+(?:\.\d+)?\s*[x×*]\s*\d+(?:\.\d+)?(?:\s*[x×*]\s*\d+(?:\.\d+)?)?\s*(?:cm|mm|m)\b/gi, ' ')
    // 구매 제한 수량은 상품 구성이 아님
    .replace(/(?:1인당?|인당|아이디당|ID당|최대)\s*\d+\s*(?:개|박스|세트|팩|병)(?:\s*(?:제한|까지|한정))?|\d+\s*(?:개|박스|세트|팩|병)\s*(?:제한|한정)/gi, ' ')
    .replace(/\([^()]*(?:원|무료|무배|유배|\$|달러)[^()]*\)?/g, ' ')
    .replace(/\d{1,3}(?:,\d{3})+\s*원?|\d+(?:\.\d+)?\s*만\s*원?|\d+\s*원/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function multiplierFrom(text) {
  let mult = 1;
  let explicit = false;
  let rest = text;
  // "1팩+1팩", "160개입+160개입"
  const pair = rest.match(new RegExp(`(?<![\\d.])(\\d+)\\s*(${COUNT_WORDS})\\s*\\+\\s*(\\d+)\\s*\\2`, 'i'));
  // "2+2", "1+1", "24+24팩": 같은 상품을 묶어 주는 행사 (뒤에 붙은 단위도 함께 소비)
  const bonus = rest.match(new RegExp(`(?<![\\d.])(\\d{1,2})\\s*\\+\\s*(\\d{1,2})(?![\\d.]|\\s*(?:kg|g|ml|l|%))(?:\\s*(?:${COUNT_WORDS}))?`, 'i'));
  if (pair) {
    mult *= num(pair[1]) + num(pair[3]);
    explicit = true;
    rest = rest.replace(pair[0], ' ');
  } else if (bonus) {
    mult *= num(bonus[1]) + num(bonus[2]);
    explicit = true;
    rest = rest.replace(bonus[0], ' ');
  }
  // 남은 "+"는 다른 상품을 함께 주는 구성이라 수량을 알 수 없음
  if (/\+/.test(rest)) return null;
  const seen = [...rest.matchAll(new RegExp(`(?:(?<![a-zA-Z])[x×*]\\s*|(?<![\\d.]))(\\d+(?:,\\d{3})?)\\s*(${COUNT_WORDS})(?![a-z가-힣]*\\d*(?:종|단계))`, 'gi'))].map((m) => [num(m[1]), m[2]]);
  // "20병 x 2", "100매x10"처럼 단위 없이 붙은 곱하기 (모델명 HX6014나 치수 제외)
  let left = rest;
  for (const m of rest.matchAll(new RegExp(`(?:(?<![a-zA-Z])[x×*]\\s*|(?<![\\d.]))\\d+(?:,\\d{3})?\\s*(?:${COUNT_WORDS})`, 'gi'))) left = left.replace(m[0], ' ');
  const bare = left.match(/(?<![a-zA-Z])[x×*]\s*(\d{1,3})(?!\d|\s*(?:cm|mm|kg|g|ml|l|m)\b|[a-zA-Z/])/i);
  if (bare) seen.push([num(bare[1]), '개']);
  return { mult, explicit, counts: seen };
}

const prodOf = (parsed) => parsed.counts.reduce((a, [n]) => a * (n || 1), 1) * parsed.mult;

// "20입 (5입 x 4개)", "4입 4개 (16봉)"처럼 괄호 안에 같은 수량을 풀어 쓴 경우 중복 제거
function resolveParenCounts(str) {
  let out = str;
  for (const m of [...str.matchAll(/\(([^()]+)\)/g)]) {
    const inside = multiplierFrom(m[1]);
    if (!inside || (!inside.counts.length && !inside.explicit)) continue;
    const without = out.replace(m[0], ' ');
    const outside = multiplierFrom(without);
    if (!outside || (!outside.counts.length && !outside.explicit)) continue;
    if (prodOf(inside) === prodOf(outside)) {
      out = without;
    } else if (inside.counts.length === 1 && outside.counts.some(([, w]) => w === inside.counts[0][1])) {
      // "x2롤(24롤)"처럼 같은 단위가 다른 숫자로 반복되면 애매함
      return null;
    }
  }
  return out;
}

export function parseQuantity(title = '') {
  if (/택\s*1|골라|모음|\d+\s*종|외\s|다양|세트\s*외|랜덤|~\s*\d|부터/.test(title.replace(/\([^)]*\)/g, ' '))) return null;
  // 한 글에 가격이 여러 개면 어느 상품의 용량인지 알 수 없음
  if ((title.replace(/\/\s*[\d,]+\s*원?/g, ' ').match(/\d{1,3}(?:,\d{3})+\s*원|\d\s*만(?:원|\))|\$\s*\d/g) || []).length > 1) return null;
  if (/원\s*~|\.\.\.$|…$/.test(title)) return null;
  const text = productPart(title);
  if (SLASH_OPT_RE.test(text)) return null;

  const total = text.match(/총\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(kg|g|ml|리터|l)(?![a-z])/i);
  if (total) {
    // "총 1kg x 3세트"는 총량이 한 묶음의 양인지 전체인지 알 수 없음
    if (/^\s*\)?\s*(?:[x×*]\s*\d|\d+\s*(?:세트|박스|팩|봉|개|통))/.test(text.slice(total.index + total[0].length))) return null;
    const [unit, amount] = toBase(num(total[1]), total[2]);
    return { unit, amount, counts: [] };
  }

  const weights = [...text.matchAll(WEIGHT_RE)];
  const distinct = new Set(weights.map((m) => m[0].replace(/\s/g, '').toLowerCase()));
  if (distinct.size > 1) return null;
  // "1kg(20개입)", "1kg(8~12마리)", "55개입 870g", "100매 450g"은 전체 무게 안에 든 개수
  const INNER_PAREN = '\\d+(?:\\s*[~-]\\s*\\d+)?\\s*(?:개입|입|개들이|개|마리|미|과|매|봉|팩|조각|쪽)';
  const INNER_BEFORE = '(?<![\\d.])\\d+\\s*(?:개입|입|개들이|매)';
  const plain = text
    .replace(new RegExp(`(\\d\\s*(?:kg|g))\\s*\\(\\s*${INNER_PAREN}\\s*\\)`, 'gi'), '$1')
    .replace(new RegExp(`${INNER_BEFORE}\\s*(?=\\d+(?:\\.\\d+)?\\s*(?:kg|g)(?![a-z]))`, 'gi'), ' ');
  let withoutWeights = plain.replace(WEIGHT_RE, ' ');
  // "1kg+1kg"
  const sameWeights = weights.length;
  // 그릇·용기·가전의 용량이나 수건 무게는 내용물 양이 아님
  if (sameWeights && CONTAINER_ITEM_RE.test(text)) return null;
  if (sameWeights && toBase(num(weights[0][1]), weights[0][2])[0] === 'ml' && APPLIANCE_ML_RE.test(text)) return null;
  if (sameWeights > 1 && !/\+/.test(text)) return null;
  if (sameWeights > 1) withoutWeights = withoutWeights.replace(/\+/g, ' ');

  // "총 60롤", "(총 24입)"처럼 전체 개수가 따로 적힌 경우 중복 곱셈 방지
  const totalCountMatch = withoutWeights.match(new RegExp(`총\\s*(\\d+(?:,\\d{3})*)\\s*(${COUNT_WORDS})`, 'i'));
  let counts;
  let mult = 1;
  const heavy = weights.length ? toBase(num(weights[0][1]), weights[0][2]) : null;
  if (totalCountMatch) {
    if (/^\s*\)?\s*(?:[x×*]\s*\d|\d+\s*(?:세트|박스|팩|봉|개|통))/.test(withoutWeights.slice(totalCountMatch.index + totalCountMatch[0].length))) return null;
    const totalN = num(totalCountMatch[1]);
    const totalUnit = totalCountMatch[2];
    const restStr = resolveParenCounts(withoutWeights.replace(totalCountMatch[0], ' '));
    if (restStr === null) return null;
    const other = multiplierFrom(restStr);
    if (!other) return null;
    const otherProd = prodOf(other);
    if (sameWeights > 1 && (other.counts.length || totalN !== sameWeights)) return null;
    if (!weights.length) {
      if (CONTAINER_RE.test(totalUnit) && other.counts.some(([, w]) => !CONTAINER_RE.test(w)) && otherProd !== totalN) return null;
      counts = [[totalN, totalUnit]];
    } else if (otherProd === 1 || otherProd === totalN) {
      counts = [[totalN, totalUnit]];
    } else if (
      other.counts.length &&
      other.counts.every(([, w]) => OUTER_RE.test(w) || (heavy[0] === 'm' && w === '팩')) &&
      totalN >= otherProd
    ) {
      counts = [[totalN, totalUnit]];
    } else if (heavy && heavy[0] === 'g' && heavy[1] > 300) {
      // "350g x 3봉 총 30개"처럼 봉지 안의 낱개 총수는 무게에 곱하지 않음
      counts = other.counts;
      mult = other.mult;
    } else {
      return null;
    }
  } else {
    const resolved = resolveParenCounts(withoutWeights);
    if (resolved === null) return null;
    const parsed = multiplierFrom(resolved);
    if (!parsed) return null;
    if (sameWeights > 1 && parsed.counts.length) return null;
    counts = parsed.counts;
    mult = parsed.mult;
  }

  if (heavy && heavy[0] === 'g' && heavy[1] > 300 && counts.some(([, w]) => /^(?:개입|입|개들이|매)$/.test(w))) return null;
  const product = counts.reduce((a, [n]) => a * (n || 1), 1) * mult;
  if (counts.length > 3 || product > 20000) return null;

  if (weights.length) {
    const [unit, one] = heavy;
    return { unit, amount: one * Math.max(1, sameWeights) * product, counts, mult };
  }
  // 상자·세트 수만 알면 안에 몇 개가 들었는지 모름
  if (!counts.length || counts.every(([, w]) => CONTAINER_RE.test(w))) return null;
  return { unit: '', amount: product, counts, mult };
}

const LABELS = { g: [100, '100g당'], ml: [100, '100ml당'], m: [10, '10m당'], 매: [10, '10매당'], 구: [1, '1구당'], 개: [1, '1개당'], 롤: [1, '1롤당'] };

function countUnit(counts) {
  const words = counts.map(([, w]) => w);
  if (words.includes('매')) return '매';
  if (words.includes('구')) return '구';
  if (words.includes('롤')) return '롤';
  return '개';
}

export function findUnitGroup(title = '') {
  const text = productPart(title);
  const hit = GROUPS.find(([, , re, not]) => re.test(text) && !not.test(text));
  return hit ? { key: hit[0], label: hit[1], unit: hit[4], bounds: hit[5] } : null;
}

// 제목과 총액으로 단가를 구함. 확실하지 않으면 null
export function computeUnitPrice(item) {
  if (!item.priceKrw || item.isNewsArticle || item.isGame || item.isGifticon) return null;
  if (!['food', 'living'].includes(item.generalCategory)) return null;
  const title = item.title || '';
  const total = item.totalPriceKrw || item.priceKrw;
  const q = parseQuantity(title);
  if (!q || !q.amount) return null;
  const group = findUnitGroup(title);
  let unit = q.unit || countUnit(q.counts);
  let amount = q.amount;
  if (unit === 'm' && group?.key !== 'tissue') return null;
  if (unit === '구' && NON_EGG_GU_RE.test(title)) return null;
  if (PREFER_COUNT_GROUPS.has(group?.key) && q.counts?.length) {
    unit = group.unit;
    amount = q.counts.reduce((a, [n]) => a * n, 1) * (q.mult || 1);
  }
  if (['개', '구', '롤', '매'].includes(unit) && amount < 2) return null;
  if (unit === 'g' && (amount < 50 || amount > 60000)) return null;
  if (unit === 'ml' && (amount < 100 || amount > 100000)) return null;
  const [per, label] = LABELS[unit];
  const price = Math.round(((total / amount) * per) * 10) / 10;
  if (price < 1) return null;
  const matchedGroup = group && group.unit === unit ? group : null;
  // 종류별 정상 범위를 크게 벗어나면 묶음 수량 누락·오인식으로 보고 버림
  if (matchedGroup?.bounds && (price < matchedGroup.bounds[0] || price > matchedGroup.bounds[1])) return null;
  return { price, label, unit, group: matchedGroup ? { key: matchedGroup.key, label: matchedGroup.label, unit: matchedGroup.unit } : null };
}

const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

// 최근 글들의 단가를 종류별로 모아 두고, 그 중간값보다 얼마나 싼지 표시
export function applyUnitPrices(items, units = {}, now = Date.now()) {
  const cutoff = new Date(now - RETENTION_DAYS * 86400000).toISOString().slice(0, 10);
  const next = Object.fromEntries(
    Object.entries(units).map(([k, list]) => {
      const bounds = GROUP_BOUNDS[k];
      return [
        k,
        (Array.isArray(list) ? list : []).filter(
          (s) => s && s.p > 0 && s.t >= cutoff && (!bounds || (s.p >= bounds[0] && s.p <= bounds[1]))
        ),
      ];
    })
  );
  const found = [];
  for (const item of items) {
    delete item.unitText;
    delete item.unitCheapPct;
    delete item.unitNote;
    const u = computeUnitPrice(item);
    if (!u) continue;
    const shown = u.price >= 100 ? Math.round(u.price).toLocaleString() : u.price.toLocaleString();
    item.unitText = `${u.label} ${shown}원`;
    if (!u.group) continue;
    found.push([item, u]);
    const list = (next[u.group.key] ||= []);
    const sample = { p: u.price, t: (item.publishedAt || new Date(now).toISOString()).slice(0, 10), i: item.id };
    const at = list.findIndex((s) => s.i === item.id);
    if (at >= 0) list[at] = sample;
    else list.push(sample);
  }
  for (const [item, u] of found) {
    const others = next[u.group.key].filter((s) => s.i !== item.id).map((s) => s.p);
    if (others.length < MIN_POSTS) continue;
    const mid = median(others);
    const pct = Math.round((1 - u.price / mid) * 100);
    // 절반보다 훨씬 싼 값은 용량을 잘못 읽었을 가능성이 커서 표시하지 않음
    if (pct >= CHEAP_PCT && pct <= 65) {
      item.unitCheapPct = pct;
      item.unitNote = `최근 올라온 ${u.group.label} ${others.length}건의 중간값보다 ${pct}% 저렴`;
    }
  }
  for (const k of Object.keys(next)) next[k] = next[k].sort((a, b) => (a.t < b.t ? -1 : 1)).slice(-MAX_SAMPLES);
  return next;
}
