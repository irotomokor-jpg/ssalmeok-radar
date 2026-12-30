// 단가(100g당, 1롤당 등) 계산과 같은 종류 상품끼리의 단가 비교
// 용량을 확실히 읽을 수 있는 제목만 다루고, 애매하면 계산하지 않음

const RETENTION_DAYS = 120;
const MAX_SAMPLES = 40;
const MIN_POSTS = 6; // 비교 기준으로 쓰기 위한 최소 글 수
const CHEAP_PCT = 15;

// [키, 이름, 제목 패턴, 제외 패턴, 단가 단위]
const GROUPS = [
  ['water', '생수', /생수|삼다수|아이시스|스파클(?!링)|몽베스트(?!.*레몬)|백산수|평창수|에비앙/, /탄산|텀블러|정수기|냉온수/, 'ml'],
  ['soda', '탄산음료', /콜라|사이다|탄산수|씨그램|트레비|제로\s*슈거|펩시|스프라이트|환타|밀키스|암바사|소다/, /젤리|사탕|제조기|베이킹|클리너|세제|치킨|버거/, 'ml'],
  ['tissue', '화장지', /화장지|두루마리|휴지(?!통|걸이)/, /물티슈|키친|미용|갑티슈|통|걸이/, 'm'],
  ['wipes', '물티슈', /물티슈/, /워머|케이스|캡만/, '매'],
  ['rice', '쌀', /(?:백미|햅쌀|신동진|새청무|삼광|고시히카리|현미|찹쌀|쌀)(?![가-힣])|(?:^|\s)\S*쌀\s*\d+\s*kg/, /과자|국수|떡|빵|스낵|통|냉장고|식혜|튀밥|라면/, 'g'],
  ['instantrice', '즉석밥', /즉석밥|햇반|오뚜기밥|밥클럽|더미식\s*밥/, /컵반|덮밥|볶음/, 'g'],
  ['ramen', '라면', /라면|신라면|진라면|짜파게티|너구리|불닭볶음면|삼양라면|안성탕면|스낵면|비빔면|우동|짜왕/, /냄비|포트|그릇|스프만|소스/, 'g'],
  ['chicken', '닭가슴살', /닭가슴살/, /소시지\s*제외|간식|사료|강아지|고양이/, 'g'],
  ['porkbelly', '국내산 삼겹살·목살', /(?=.*(?:국내산|한돈|국산)).*(?:삼겹살|목살|오겹살)/, /구이기|불판|세트|김치찌개|밀키트|소스/, 'g'],
  ['porkimport', '삼겹살·목살', /삼겹살|목살|오겹살/, /국내산|한돈|국산|구이기|불판|세트|김치찌개|밀키트|소스/, 'g'],
  ['beef', '소고기', /(?:소고기|한우|우삼겹|척아이롤|부채살|등심|LA\s*갈비|차돌박이)/i, /국밥|국거리|탕|죽|미역|육포|돈까스|장조림|라면|돈가스|돼지|세트/, 'g'],
  ['egg', '계란', /계란|달걀|(?:대란|특란)(?=\s*\d+\s*(?:구|개))|반숙란|구운란|훈제란|유정란/, /찜기|빵|과자|케이스|트레이|조림/, '구'],
  ['apple', '사과', /사과/, /주스|즙|잼|말랭이|칩|식초|파이/, 'g'],
  ['tangerine', '귤', /감귤|(?:^|\s|\])\S*귤(?:\s|$)|타이벡/, /주스|즙|칩|초콜릿|잼/, 'g'],
  ['sweetpotato', '고구마', /고구마/, /말랭이|칩|스틱|빵|과자|케이크|견과|오란다/, 'g'],
  ['mandu', '만두', /만두/, /찜기|피만|빵/, 'g'],
  ['coffeemix', '커피믹스·스틱커피', /커피믹스|스틱커피|모카골드|맥심|카누|G7|아메리카노\s*(?:미니|스틱)/i, /머신|캡슐|텀블러|컵라면/, '개'],
  ['kimchi', '배추김치', /배추김치|포기김치/, /냉장고|찌개|만두|볶음|전|통|라면|찜/, 'g'],
  ['milk', '우유·두유', /우유|두유|멸균/, /식빵|비누|크림|쉐이크|제조기|거품/, 'ml'],
  ['detergent', '세탁세제', /세탁\s*세제|액체\s*세제|퍼실|액츠|비트\s*세제/, /식세기|식기|주방|세탁조|섬유탈취/, 'ml'],
  ['toothpaste', '치약', /치약/, /짜개|디스펜서|칫솔\s*세트/, 'g'],
  ['tuna', '참치캔', /참치/, /액|회|김밥|찌개|뱃살/, 'g'],
  ['laver', '김', /곱창\s*김|재래김|도시락\s*김|조미김|구이김|캔김|파래김|돌김/, /밥|부각|자반|가루/, 'g'],
];

const COUNT_WORDS = '개입|개들이|입|개(?!월|년|국)|마리|펫|pet|봉지|봉|팩|캔|병|포|롤|매|구|박스|box|통|번들|세트|스틱|T|티백|정|캡슐|판|묶음|컵|줄';
const WEIGHT_RE = /(\d+(?:,\d{3})*(?:\.\d+)?)\s*(kg|g|그램|킬로|ml|리터|l|m(?!g|l|m|A|a))(?!(?!x\d)[a-z가-힣]*\d*[a-z])/gi;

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
  // "2+2", "1+1", "3+1": 같은 상품을 묶어 주는 행사
  const bonus = rest.match(/(?<![\d.])(\d{1,2})\s*\+\s*(\d{1,2})(?![\d.]|\s*(?:kg|g|ml|l|%))/i);
  // "1팩+1팩", "160개입+160개입"
  const pair = rest.match(new RegExp(`(\\d+)\\s*(${COUNT_WORDS})\\s*\\+\\s*(\\d+)\\s*\\2`, 'i'));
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
  const seen = [...rest.matchAll(new RegExp(`(?:[x×*]\\s*)?(\\d+(?:,\\d{3})?)\\s*(${COUNT_WORDS})(?![a-z가-힣]*\\d*(?:종|단계))`, 'gi'))].map((m) => [num(m[1]), m[2]]);
  // "20병 x 2", "100매x10"처럼 단위 없이 붙은 곱하기
  let left = rest;
  for (const m of rest.matchAll(new RegExp(`(?:[x×*]\\s*)?\\d+(?:,\\d{3})?\\s*(?:${COUNT_WORDS})`, 'gi'))) left = left.replace(m[0], ' ');
  const bare = left.match(/[x×*]\s*(\d{1,3})(?!\s*(?:\d|cm|mm|kg|g|ml|l|m)\b)/i);
  if (bare) seen.push([num(bare[1]), '개']);
  return { mult, explicit, counts: seen };
}

export function parseQuantity(title = '') {
  if (/택\s*1|골라|모음|\d+\s*종|외\s|다양|세트\s*외|랜덤|~\s*\d|부터/.test(title.replace(/\([^)]*\)/g, ' '))) return null;
  // 한 글에 가격이 여러 개면 어느 상품의 용량인지 알 수 없음
  if ((title.replace(/\/\s*[\d,]+\s*원?/g, ' ').match(/\d{1,3}(?:,\d{3})+\s*원|\d\s*만(?:원|\))|\$\s*\d/g) || []).length > 1) return null;
  if (/원\s*~|\.\.\.$|…$/.test(title)) return null;
  const text = productPart(title);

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
  // "1kg(20개입)", "55개입 870g"은 전체 무게 안에 든 개수. "120g 40개입"은 한 개 무게에 개수를 곱함
  const INNER = '\\d+\\s*(?:개입|입|개들이)';
  const plain = text.replace(new RegExp(`(\\d\\s*(?:kg|g))\\s*\\(\\s*${INNER}\\s*\\)`, 'gi'), '$1').replace(new RegExp(`${INNER}\\s*(?=\\d+(?:\\.\\d+)?\\s*(?:kg|g)(?![a-z]))`, 'gi'), ' ');
  const withoutWeights = plain.replace(WEIGHT_RE, ' ');
  // "1kg+1kg"
  const sameWeights = weights.length;
  // 그릇·용기의 용량이나 수건 무게는 내용물 양이 아님
  if (sameWeights && /용기|텀블러|보틀|솥|냄비|그릇|접시|타월|수건|이불|러그|가습기|바구니|정리함|쓰레기통|히터|박스\s*형/.test(text)) return null;
  if (sameWeights > 1 && !/\+/.test(text)) return null;
  const parsed = multiplierFrom(sameWeights > 1 ? withoutWeights.replace(/\+/g, ' ') : withoutWeights);
  if (!parsed) return null;
  const { mult } = parsed;
  if (sameWeights > 1 && parsed.counts.length) return null;
  const heavy = weights.length && toBase(num(weights[0][1]), weights[0][2]);
  const counts = parsed.counts;
  if (heavy && heavy[0] === 'g' && heavy[1] > 300 && counts.some(([, w]) => /^(?:개입|입|개들이)$/.test(w))) return null;
  const product = counts.reduce((a, [n]) => a * (n || 1), 1) * mult;
  if (counts.length > 3 || product > 20000) return null;

  if (weights.length) {
    const [unit, one] = toBase(num(weights[0][1]), weights[0][2]);
    return { unit, amount: one * Math.max(1, sameWeights) * product, counts, mult };
  }
  // 상자·세트 수만 알면 안에 몇 개가 들었는지 모름
  if (!counts.length || counts.every(([, w]) => /^(?:박스|box|통|세트|판|묶음|줄)$/i.test(w))) return null;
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
  return hit ? { key: hit[0], label: hit[1], unit: hit[4] } : null;
}

// 제목과 총액으로 단가를 구함. 확실하지 않으면 null
export function computeUnitPrice(item) {
  if (!item.priceKrw || item.isNewsArticle || item.isGame || item.isGifticon) return null;
  if (!['food', 'living'].includes(item.generalCategory)) return null;
  const total = item.totalPriceKrw || item.priceKrw;
  const q = parseQuantity(item.title || '');
  if (!q || !q.amount) return null;
  const group = findUnitGroup(item.title || '');
  let unit = q.unit || countUnit(q.counts);
  let amount = q.amount;
  if (unit === 'm' && group?.key !== 'tissue') return null;
  if ((group?.key === 'coffeemix' || group?.key === 'egg') && q.counts?.length) {
    unit = group.unit;
    amount = q.counts.reduce((a, [n]) => a * n, 1) * (q.mult || 1);
  }
  if (['개', '구', '롤', '매'].includes(unit) && amount < 2) return null;
  if (unit === 'g' && (amount < 50 || amount > 60000)) return null;
  if (unit === 'ml' && (amount < 100 || amount > 100000)) return null;
  const [per, label] = LABELS[unit];
  const price = (total / amount) * per;
  if (price < 1) return null;
  return { price: Math.round(price * 10) / 10, label, unit, group: group && group.unit === unit ? group : null };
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
    Object.entries(units).map(([k, list]) => [k, (Array.isArray(list) ? list : []).filter((s) => s && s.p > 0 && s.t >= cutoff)])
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
