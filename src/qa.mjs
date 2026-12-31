// 매 수집 결과의 링크·종료·배지·단가·사진 품질을 숫자로 집계해 추세와 이상 징후를 감시
const SHOP_DOMAINS = [
  ['쿠팡', /(?:^|\.)(?:coupang\.com|coupa\.ng)$/i],
  ['지마켓', /(?:^|\.)(?:gmarket\.co\.kr|ebay\.co\.kr)$/i],
  ['옥션', /(?:^|\.)auction\.co\.kr$/i],
  ['11번가', /(?:^|\.)11st\.co\.kr$/i],
  ['네이버', /(?:^|\.)(?:naver\.com|naver\.me)$/i],
  ['롯데온', /(?:^|\.)lotteon\.com$/i],
  ['SSG', /(?:^|\.)(?:ssg\.com|shinsegaetvshopping\.com|emart\.ssg\.com)$/i],
  ['카카오', /(?:^|\.)(?:kakao\.com|kakaocorp\.com|kko\.to|kko\.kakao\.com)$/i],
  ['오늘의집', /(?:^|\.)(?:ohou\.se|bucketplace\.co\.kr)$/i],
  ['알리익스프레스', /(?:^|\.)(?:aliexpress\.com|aliexpress\.us|s\.click\.aliexpress\.com)$/i],
  ['무신사', /(?:^|\.)musinsa\.com$/i],
  ['CJ온스타일', /(?:^|\.)(?:cjonstyle\.com|cjoshopping\.com)$/i],
];

const REDIRECT_HOST_RE = /(?:^|\.)(?:link\.|click\.|app\.|abr\.|bit\.ly|vo\.la|han\.gl|me2\.do|linktr\.ee|ppomppu\.co\.kr|ruliweb\.com|clien\.net|dealbada\.com|meeco\.kr|events\.kr|google\.com|t\.co|tinyurl\.com|app\.ac|ir\.|ad\.|go\.link|onelink\.me|airbridge\.io|smart\.link|linkprice\.com)(?:$|\.)/i;

function titleShop(title = '') {
  const m = String(title).match(/^\s*(?:\[(?:끌올|재업|타겟|품절임박)\]\s*)*\[([^\]]{1,16})\]/);
  if (!m) return '';
  const tag = m[1].trim().toLowerCase();
  if (/쿠팡/.test(tag)) return '쿠팡';
  if (/지마켓|g마켓|gmarket/.test(tag)) return '지마켓';
  if (/옥션|auction/.test(tag)) return '옥션';
  if (/11번가|11st/.test(tag)) return '11번가';
  if (/네이버|naver/.test(tag)) return '네이버';
  if (/롯데온|lotteon/.test(tag)) return '롯데온';
  if (/ssg|신세계|이마트몰/.test(tag)) return 'SSG';
  if (/카카오|톡딜|카카오톡/.test(tag)) return '카카오';
  if (/오늘의집/.test(tag)) return '오늘의집';
  if (/알리/.test(tag)) return '알리익스프레스';
  if (/무신사/.test(tag)) return '무신사';
  if (/cj온스타일|cjonstyle/.test(tag)) return 'CJ온스타일';
  return '';
}

function hostnameOf(url = '') {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

// 제목 앞 쇼핑몰 태그와 실제 링크가 다른 대형 쇼핑몰로 튀는 명백한 도메인 불일치만 탐지
function detectDomainMismatch(item) {
  if (!item.entryUrl) return false;
  const shop = titleShop(item.title) || item.shopName;
  if (!shop) return false;
  const host = hostnameOf(item.entryUrl);
  if (!host || REDIRECT_HOST_RE.test(host)) return false;
  const expected = SHOP_DOMAINS.find(([name]) => name === shop);
  if (!expected) return false;
  if (expected[1].test(host)) return false;
  // 다른 대형 쇼핑몰 도메인에 걸렸을 때만 명백한 불일치로 판정 (자사몰·브랜드몰 경유 제외)
  return SHOP_DOMAINS.some(([name, re]) => name !== shop && re.test(host));
}

function pushSample(bucket, item, extra = '') {
  bucket.count++;
  if (bucket.samples.length < 5) {
    bucket.samples.push({ id: item.id, title: (item.title || '').slice(0, 80), ...(extra ? { detail: extra } : {}) });
  }
}

export function buildQaReport(payload, nowMs = Date.now()) {
  const items = payload.items || [];
  const ended = payload.endedItems || [];
  const noThumbBySource = {};

  const counts = {
    total: items.length,
    ended: ended.length,
    noThumb: 0,
    withEntryUrl: 0,
    withSubLinks: 0,
    withAiNote: 0,
    aiUntil: 0,
    aiEnded: ended.filter((i) => i.endReason === 'ai').length,
    endDoubt: 0,
    groupOf: 0,
    pastMatched: 0,
    priceBadge: 0,
    unitText: 0,
    unitCheap: 0,
    picksLive: 0,
  };

  const issues = {
    ellipsisUrls: { count: 0, samples: [] },
    badCoupangAd: { count: 0, samples: [] },
    badFooterLink: { count: 0, samples: [] },
    badAnchorText: { count: 0, samples: [] },
    domainMismatches: { count: 0, samples: [] },
    pastDeadlineAlive: { count: 0, samples: [] },
    zeroPriceBadged: { count: 0, samples: [] },
  };

  const liveIdSet = new Set(items.map((i) => i.id));
  counts.picksLive = ((payload.picks && payload.picks.items) || []).filter((p) => liveIdSet.has(p.id)).length;

  for (const it of items) {
    if (!it.thumbnail) {
      counts.noThumb++;
      noThumbBySource[it.sourceId || 'unknown'] = (noThumbBySource[it.sourceId || 'unknown'] || 0) + 1;
    }
    if (it.entryUrl) counts.withEntryUrl++;
    if ((it.subLinks || []).length) counts.withSubLinks++;
    if (it.aiNote) counts.withAiNote++;
    if (it.aiUntil) counts.aiUntil++;
    if (it.endDoubt) counts.endDoubt++;
    if (it.groupOf) counts.groupOf++;
    if ((it.past || []).length) counts.pastMatched++;
    if (it.priceBadge) counts.priceBadge++;
    if (it.unitText) counts.unitText++;
    if (it.unitCheapPct) counts.unitCheap++;

    const urls = [it.entryUrl, ...(it.subLinks || []).map((s) => s?.u)].filter(Boolean);
    const badEllipsis = urls.find((u) => /…|\.\.\.$/.test(u));
    if (badEllipsis) pushSample(issues.ellipsisUrls, it, badEllipsis);

    const badBelkin = urls.find((u) => /shop\.coupang\.com\/belkin/i.test(u));
    if (badBelkin) pushSample(issues.badCoupangAd, it, badBelkin);

    const badFooter = urls.find((u) => /(?:^|\/\/)(?:www\.)?chatgpt\.com\b/i.test(u));
    if (badFooter) pushSample(issues.badFooterLink, it, badFooter);

    const badText = /상품바로가기>>>/.test(it.title || '') || (it.subLinks || []).some((s) => /상품바로가기>>>/.test(s?.t || ''));
    if (badText) pushSample(issues.badAnchorText, it);

    if (detectDomainMismatch(it)) pushSample(issues.domainMismatches, it, `${it.shopName} != ${hostnameOf(it.entryUrl)}`);

    if (it.deadlineTs > 0 && it.deadlineTs < nowMs - 3600 * 1000 && !it.isEnded) {
      pushSample(issues.pastDeadlineAlive, it, new Date(it.deadlineTs).toISOString());
    }

    if (!it.priceKrw && (it.priceBadge || it.unitText || it.unitCheapPct)) {
      pushSample(issues.zeroPriceBadged, it, it.priceBadge || it.unitText);
    }
  }

  const topNoThumbSources = Object.entries(noThumbBySource)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([sourceId, count]) => ({ sourceId, count }));

  return {
    updatedAt: payload.updatedAt || new Date(nowMs).toISOString(),
    counts,
    topNoThumbSources,
    issues,
  };
}
