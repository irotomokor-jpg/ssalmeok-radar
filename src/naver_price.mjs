// 네이버 쇼핑 검색 Open API 연동 — IT 초특가 실시간 시세 비교 엔진
// 환경변수 NAVER_CLIENT_ID, NAVER_CLIENT_SECRET 설정 시 자동 활성화됩니다 (미설정 시 조용히 스킵).

function buildCleanQuery(title = '') {
  return title
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/(?:역대가|역대급|초특가|특가|최저가|할인|무료|무배|코인딜|단독|직배|정품|무지박스|연말|감사제|세일|\d{1,3}(?:,\d{3})+\s*원|\$\s*[\d.]+)/gi, ' ')
    .replace(/[^\p{L}\p{N}\s.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 5)
    .join(' ');
}

async function queryNaverLowestPrice(query, clientId, clientSecret) {
  const url = `https://openapi.naver.com/v1/search/shop.json?query=${encodeURIComponent(query)}&display=5&sort=asc`;
  const res = await fetch(url, {
    headers: {
      'X-Naver-Client-Id': clientId,
      'X-Naver-Client-Secret': clientSecret,
    },
  });
  if (!res.ok) throw new Error(`Naver API HTTP ${res.status}`);
  const data = await res.json();
  const prices = (data.items || [])
    .map((it) => Number(it.lprice) || 0)
    .filter((p) => p >= 5000);
  if (!prices.length) return 0;
  // 극단적 액세서리 오매칭을 피하기 위해 중앙값에 가까운 2번째 최저가(없으면 1번째) 사용
  prices.sort((a, b) => a - b);
  return prices[Math.min(1, prices.length - 1)];
}

export async function enrichWithNaverMarketPrice(items, { maxLookups = 12 } = {}) {
  const clientId = process.env.NAVER_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.NAVER_CLIENT_SECRET?.trim() || '';
  if (!clientId || !clientSecret) {
    return { active: false, checked: 0, matched: 0 };
  }

  const targets = items
    .filter((it) => it.isHotTechDeal && !it.naverChecked && it.priceKrw >= 10000)
    .slice(0, maxLookups);

  let matched = 0;
  for (const item of targets) {
    const query = buildCleanQuery(item.title);
    item.naverChecked = true;
    if (query.length < 4) continue;

    try {
      const marketPrice = await queryNaverLowestPrice(query, clientId, clientSecret);
      if (marketPrice > item.priceKrw * 1.12 && marketPrice < item.priceKrw * 3.5) {
        const discountPct = Math.round((1 - item.priceKrw / marketPrice) * 100);
        item.marketPriceKrw = marketPrice;
        item.marketDiscountPct = discountPct;
        item.priceBadge = `🔥 시세대비 -${discountPct}%`;
        item.priceNote = `네이버 시세 ${marketPrice.toLocaleString()}원`;
        item.bargainScore = Math.min(100, (item.bargainScore || 0) + Math.min(22, Math.round(discountPct * 0.6)));
        matched++;
      }
    } catch {
      // ignore per-item failure
    }
  }

  return { active: true, checked: targets.length, matched };
}
