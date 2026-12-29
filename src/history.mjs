// IT·전자기기 가격 히스토리 누적 및 진짜 '역대가' 판별 엔진
// docs/price_history.json 에 최대 500개 상품의 최저가/최근가 이력을 가볍게 보관합니다.

import fs from 'node:fs/promises';
import { isMultiProductTitle } from './enricher.mjs';
import { titleTokens } from './update.mjs';

const MAX_PRODUCTS = 2000;
const RETENTION_DAYS = 180;
const MAX_SAMPLES = 24;
// "최저가" 배지를 붙이기 위한 최소 근거: 서로 다른 날짜 3일 이상, 첫 관측부터 7일 이상
const MIN_BADGE_DAYS = 3;
const MIN_BADGE_SPAN_DAYS = 7;

// 이 글 자신을 뺀 과거 관측치 (id가 없는 예전 표본은 같은 날·같은 가격이면 자신으로 간주)
function priorSamples(rec, item, itemDate) {
  const seen = (rec.seenIds || []).includes(item.id);
  return (rec.samples || []).filter((s) => {
    if (s.i) return s.i !== item.id && String(s.t) <= itemDate;
    return String(s.t) < itemDate || (String(s.t) === itemDate && !(seen && Number(s.p) === item.priceKrw));
  });
}

// 가격 히스토리 매칭용 상품 지문 생성 (브랜드/모델명 중심, 프로모션/쇼핑몰 잡음 제거)
const NOISE_TOKENS = new Set([
  'amazon', 'aliexpress', '쿠팡', '네이버', '지마켓', '11번가', '옥션', '롯데온', '오늘의집', '29cm',
  '특가', '초특가', '역대가', '역대급', '최저가', '할인', '코인딜', '코인특가', '단독', '신제품',
  '무료', '무배', '무료배송', '직배', '미국내', '국내산', '정품', '공식', '리퍼', '체감가', '체감',
  '선착순', '감사제', '연말', '세일', '행사', '증정', '포함', '무지박스', '블랙', '화이트', '크림',
]);

export function makeProductKey(item) {
  if (!item.isTech || item.isNewsArticle || !item.priceKrw || item.priceKrw < 3000) return '';
  // 여러 상품을 묶은 글은 첫 가격이 어느 상품 것인지 알 수 없어 시세로 쓰지 않음
  if (isMultiProductTitle(item.title || '')) return '';
  const tokens = [...titleTokens(item.title || '')].filter(
    (t) => !NOISE_TOKENS.has(t) && !/^\d{4,}$/.test(t) && !/^\d+원$/.test(t)
  );
  if (tokens.length < 2) return '';

  // 모델명(영문+숫자 조합 예: rx9060, mr4, be6500, a20, xc1, s301, 5700x)을 우선 포함
  const modelTokens = tokens.filter((t) => /[a-z]/i.test(t) && /\d/.test(t));
  const otherTokens = tokens.filter((t) => !modelTokens.includes(t));
  const picked = [...modelTokens.slice(0, 2), ...otherTokens.slice(0, 4 - Math.min(2, modelTokens.length))]
    .sort();
  if (picked.length < 2) return '';
  return picked.join('_').slice(0, 64);
}

export async function loadPriceHistory(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.products === 'object' ? parsed : { updatedAt: '', products: {} };
  } catch {
    return { updatedAt: '', products: {} };
  }
}

export function applyPriceHistory(items, history, nowIso = new Date().toISOString()) {
  const products = Object.fromEntries(
    Object.entries(history.products || {}).filter(([, v]) => !isMultiProductTitle(v.label || ''))
  );
  let trackedCount = 0;
  let newLowCount = 0;

  for (const item of items) {
    delete item.priceBadge;
    delete item.priceNote;
    delete item.productKey;
    if (!item.isTech || !item.priceKrw || item.isEnded) continue;
    const key = makeProductKey(item);
    if (!key) continue;

    trackedCount++;
    item.productKey = key;
    const price = item.priceKrw;
    const prev = products[key];

    const prior = prev ? priorSamples(prev, item, (item.publishedAt || nowIso).slice(0, 10)) : [];
    if (prior.length) {
      const prevMin = Math.min(...prior.map((s) => Number(s.p)).filter((v) => v > 0));
      const days = [...new Set(prior.map((s) => String(s.t)))].sort();
      const spanDays = (Date.parse(item.publishedAt || nowIso) - Date.parse(days[0])) / 86400000;
      const enough = days.length >= MIN_BADGE_DAYS && spanDays >= MIN_BADGE_SPAN_DAYS;
      if (!enough) {
        item.priceNote = `지난 관측 ${prevMin.toLocaleString()}원`;
      } else if (price < prevMin * 0.98) {
        item.priceBadge = '📉 관측 최저가';
        item.priceNote = `이전 최저 ${prevMin.toLocaleString()}원 · ${days.length}일 관측`;
        item.bargainScore = Math.min(100, (item.bargainScore || 0) + 18);
        item.isHotTechDeal = !item.isEnded && item.bargainScore >= 32;
        item.bargainReasons = [
          '📉 관측 최저가 갱신',
          ...(item.bargainReasons || []).filter((r) => !r.includes('최저가 갱신')),
        ].slice(0, 3);
        newLowCount++;
      } else if (price <= prevMin * 1.03) {
        item.priceBadge = '🎯 최저가 동일';
        item.priceNote = `관측 최저 ${prevMin.toLocaleString()}원`;
        item.bargainScore = Math.min(100, (item.bargainScore || 0) + 8);
        item.isHotTechDeal = !item.isEnded && item.bargainScore >= 32;
      } else {
        item.priceNote = `지난 최저 ${prevMin.toLocaleString()}원`;
      }
    }

    // 히스토리 갱신
    const existing = products[key] || {
      label: item.title.slice(0, 50),
      minPrice: price,
      lastPrice: price,
      samples: [],
      seenIds: [],
      lastSeenAt: nowIso,
    };

    const seenSet = new Set(existing.seenIds || []);
    const itemDate = (item.publishedAt || nowIso).slice(0, 10);
    if (!seenSet.has(item.id)) {
      seenSet.add(item.id);
      const nextSamples = [...(existing.samples || []), { p: price, t: itemDate, i: item.id }]
        .sort((a, b) => String(a.t || '').localeCompare(String(b.t || '')))
        .slice(-MAX_SAMPLES);
      existing.samples = nextSamples;
      const allPrices = nextSamples.map((s) => Number(s.p) || 0).filter((v) => v > 0);
      existing.minPrice = Math.min(existing.minPrice || price, ...allPrices);
      existing.maxPrice = Math.max(existing.maxPrice || price, ...allPrices);
      existing.avgPrice = allPrices.length ? Math.round(allPrices.reduce((a, b) => a + b, 0) / allPrices.length) : price;
      existing.lastPrice = nextSamples[nextSamples.length - 1]?.p || price;
    }
    existing.seenIds = [...seenSet].slice(-40);
    const seenIso = item.publishedAt || nowIso;
    if (!existing.lastSeenAt || seenIso > existing.lastSeenAt) existing.lastSeenAt = seenIso;
    products[key] = existing;
  }

  // 오래된 상품 정리 & 최대 개수 제한
  const cutoff = Date.now() - RETENTION_DAYS * 24 * 3600 * 1000;
  const prunedEntries = Object.entries(products)
    .filter(([, v]) => new Date(v.lastSeenAt || 0).getTime() >= cutoff)
    .sort((a, b) => new Date(b[1].lastSeenAt).getTime() - new Date(a[1].lastSeenAt).getTime())
    .slice(0, MAX_PRODUCTS);

  return {
    history: {
      updatedAt: nowIso,
      productCount: prunedEntries.length,
      products: Object.fromEntries(prunedEntries),
    },
    stats: { trackedCount, newLowCount, totalTrackedDb: prunedEntries.length },
  };
}
