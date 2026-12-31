// IT 초특가 순위: 작성자 홍보 문구보다 '가격 확인 → 싸다는 근거 → 커뮤니티 반응' 순으로 평가
const PRICEY_KRW = 1000000;

function verifiedDiscount(item) {
  return Math.max(Number(item.marketDiscountPct) || 0, Number(item.discountPct) || 0);
}

// 가격 DB나 할인율처럼 '실제로 싸다'고 볼 근거가 있는지
function hasCheapEvidence(item) {
  return Boolean(item.priceBadge) || verifiedDiscount(item) >= 20;
}

export function scoreBargainRank(item, now = Date.now()) {
  const isFree = item.priceText === '무료';
  const price = item.totalPriceKrw || item.priceKrw || 0;
  if (!isFree && !price) return 0;

  const reasons = (item.bargainReasons || []).join(' ');
  let score = 34;

  // 1) 싸다는 근거
  if (/지난 핫딜보다 저렴|시세대비/.test(item.priceBadge || '')) score += 34;
  else if (item.priceBadge) score += 16;
  else if (/^지난 최저/.test(item.priceNote || '')) score -= 18; // 예전에 더 싸게 팔린 상품
  const pct = verifiedDiscount(item);
  if (pct >= 10) score += Math.min(24, Math.round(pct * 0.4));
  if (/역대가/.test(reasons)) score += 14;
  else if (/특가 표기/.test(reasons)) score += 4;
  if (isFree) score += 24;

  // 2) 커뮤니티 반응 (여러 곳에 동시에 올라온 딜 포함). 큰 수치 하나가 순위를 독점하지 않게 로그로 완만하게
  const reaction = (item.likes || 0) * 3 + (item.comments || 0);
  score += Math.min(24, Math.round(Math.log2(1 + reaction) * 4));
  score += Math.min(16, (item.alsoOn || []).length * 8);

  // 3) 부담 없는 가격 우대, 근거 없는 고가 상품은 뒤로
  if (!isFree) {
    if (price <= 50000) score += 10;
    else if (price <= 200000) score += 6;
    else if (price > PRICEY_KRW && !hasCheapEvidence(item)) score -= price > PRICEY_KRW * 3 ? 45 : 22;
  }

  // 4) 오래된 딜은 이미 끝났을 가능성이 커서 조금씩 감점
  const ageHours = Math.max(0, (now - new Date(item.publishedAt || now).getTime()) / 3600000);
  score -= Math.min(14, Math.floor(ageHours / 6));

  return Math.max(1, Math.min(100, score));
}

// 식품·생활용품 추천 순위: 같은 종류보다 싼 단가 → 커뮤니티 반응 → 여러 곳 동시 등록 → 최근 글
export function scoreValueRank(item, now = Date.now()) {
  const price = item.totalPriceKrw || item.priceKrw || 0;
  if (!price) return 0;
  let score = 30;
  if (item.unitCheapPct) score += Math.min(28, Math.round(item.unitCheapPct * 0.7));
  if (item.discountPct >= 10) score += Math.min(10, Math.round(item.discountPct * 0.15));
  // 뽐뿌마켓은 판매자가 올린 홍보글이고 댓글 이벤트가 많아 반응을 쳐주지 않음
  if (!/pmarket/.test(item.sourceId || '')) {
    const reaction = (item.likes || 0) * 3 + (item.comments || 0);
    score += Math.min(30, Math.round(Math.log2(1 + reaction) * 5));
  } else score -= 12;
  score += Math.min(16, (item.alsoOn || []).length * 8);
  if (item.isFreeShipping) score += 3;
  else if (item.shippingKrw >= price * 0.2) score -= 6; // 배송비가 총액의 큰 몫을 차지
  if (item.syntheticDate) score -= 6;
  const ageHours = Math.max(0, (now - new Date(item.publishedAt || now).getTime()) / 3600000);
  score -= Math.min(20, Math.floor(ageHours / 4));
  return Math.max(1, Math.min(100, score));
}

const isValueDeal = (item) => (['food', 'living', 'fashion'].includes(item.generalCategory) || item.livingSub) && !item.isGame && !item.isGifticon && !item.isNewsArticle;

export function applyBargainRank(items, now = Date.now()) {
  for (const item of items) {
    delete item.bargainRank;
    if (!item.isHotTechDeal && isValueDeal(item)) {
      const rank = scoreValueRank(item, now);
      if (rank) item.bargainRank = rank;
      continue;
    }
    if (!item.isHotTechDeal) continue;
    const price = item.priceKrw || 0;
    const unverified = !price && item.priceText !== '무료';
    if (unverified || (price > PRICEY_KRW * 3 && !hasCheapEvidence(item))) {
      item.isHotTechDeal = false; // IT 탭에는 그대로 남고 초특가에서만 빠짐
      continue;
    }
    item.bargainRank = scoreBargainRank(item, now);
  }
}
