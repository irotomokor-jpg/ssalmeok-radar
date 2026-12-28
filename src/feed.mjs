// 공식 RSS 2.0 피드 (docs/feed.xml) 생성 및 README.md 실시간 TOP 5 대시보드 자동 갱신

import fs from 'node:fs/promises';
import { formatKst } from './utils.mjs';

const SITE_URL = process.env.RADAR_PAGES_URL || 'https://irotomokor-jpg.github.io/ssalmeok-radar/';

function xmlEsc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildRssFeed(payload) {
  const updatedDate = new Date(payload.updatedAt || Date.now()).toUTCString();
  const live = (payload.items || []).filter((i) => !i.isEnded && !i.isExpired);

  // IT 초특가 + 기프티콘 + 금융·코인 중심으로 최신 60건 발행
  const picked = [];
  const seen = new Set();
  const push = (it) => {
    if (!it || seen.has(it.id)) return;
    seen.add(it.id);
    picked.push(it);
  };
  live.filter((i) => i.isHotTechDeal && !i.isGame).slice(0, 25).forEach(push);
  live.filter((i) => i.isGifticon && !i.isNewsArticle).slice(0, 20).forEach(push);
  live.filter((i) => i.isFinance).slice(0, 10).forEach(push);
  live.slice(0, 60).forEach(push);
  picked.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  const itemsXml = picked
    .slice(0, 60)
    .map((it) => {
      const link = it.entryUrl || it.url;
      const prefix = it.isHotTechDeal ? '[IT 초특가]' : it.isGifticon ? '[기프티콘]' : it.isFinance ? '[금융·코인]' : '[핫딜]';
      const priceBit = it.priceText ? ` · ${it.priceText}` : '';
      const descParts = [
        it.prizeSummary ? `경품: ${it.prizeSummary}` : '',
        it.priceText ? `가격: ${it.priceText}${it.approxKrw ? ` (${it.approxKrw})` : ''}` : '',
        it.effectivePriceText || '',
        it.shippingText || '',
        it.entryMethodLabel ? `방식: ${it.entryMethodLabel}` : '',
        it.deadline ? `마감: ${it.deadline}` : '',
        `출처: ${it.sourceName}`,
      ].filter(Boolean);
      const pubDate = new Date(it.publishedAt || payload.updatedAt || Date.now()).toUTCString();
      return `    <item>
      <title>${xmlEsc(`${prefix} ${it.displayTitle || it.title}${priceBit}`)}</title>
      <link>${xmlEsc(link)}</link>
      <guid isPermaLink="false">${xmlEsc(it.id)}</guid>
      <pubDate>${xmlEsc(pubDate)}</pubDate>
      <category>${xmlEsc(it.primaryCategoryLabel || '핫딜')}</category>
      <description>${xmlEsc(descParts.join(' | '))}</description>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>쌀먹 레이더 — IT 초특가 · 기프티콘 · 금융 이벤트</title>
    <link>${xmlEsc(SITE_URL)}</link>
    <atom:link href="${xmlEsc(SITE_URL)}feed.xml" rel="self" type="application/rss+xml" />
    <description>한국 주요 커뮤니티와 공식 API에서 실시간 수집하는 IT·전자 초특가, 기프티콘, 금융·코인 이벤트 피드</description>
    <language>ko</language>
    <lastBuildDate>${xmlEsc(updatedDate)}</lastBuildDate>
    <ttl>30</ttl>
${itemsXml}
  </channel>
</rss>
`;
}

function mdEsc(s = '') {
  return String(s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function buildReadmeLiveSection(payload) {
  const updatedKst = formatKst(payload.updatedAt);
  const okCount = (payload.sources || []).filter((s) => s.ok).length;
  const totalSrc = (payload.sources || []).length;
  const live = (payload.items || []).filter((i) => !i.isEnded && !i.isExpired);

  const topTech = live
    .filter((i) => i.isHotTechDeal && !i.isGame)
    .sort((a, b) => (b.bargainScore || 0) - (a.bargainScore || 0))
    .slice(0, 5);

  const topGift = live
    .filter((i) => i.isGifticon && !i.isNewsArticle)
    .sort((a, b) => (b.ssalmeokScore || 0) - (a.ssalmeokScore || 0))
    .slice(0, 5);

  const techRows = topTech.length
    ? topTech
        .map((i) => {
          const title = mdEsc((i.displayTitle || i.title).slice(0, 52));
          const price = mdEsc([i.priceText, i.discountPct >= 10 ? `${i.discountPct}%↓` : '', i.shippingText].filter(Boolean).join(' · ') || '-');
          return `| [${title}](${i.entryUrl || i.url}) | ${price} | ${mdEsc(i.shopName || i.sourceShort)} |`;
        })
        .join('\n')
    : '| 수집 대기 중 | - | - |';

  const giftRows = topGift.length
    ? topGift
        .map((i) => {
          const title = mdEsc((i.displayTitle || i.title).slice(0, 52));
          const prize = mdEsc(i.prizeSummary || i.entryMethodLabel || '-');
          const dl = mdEsc(i.deadline || '진행중');
          return `| [${title}](${i.entryUrl || i.url}) | ${prize} | ${dl} |`;
        })
        .join('\n')
    : '| 수집 대기 중 | - | - |';

  return `<!-- LIVE_BOARD_START -->
> **실시간 현황** · 마지막 갱신: \`${updatedKst}\` · 수집 소스 \`${okCount}/${totalSrc}\` 정상 · 라이브 \`${payload.totalCount}건\` (IT 초특가 \`${payload.techHotCount}\` · 기프티콘 \`${payload.gifticonCount}\` · 금융·코인 \`${payload.financeCount}\`)
>
> 🔗 **[라이브 대시보드 바로가기](${SITE_URL})** · 📡 **[RSS 피드 구독](${SITE_URL}feed.xml)** · 📝 **[특가·이벤트 제보하기](https://github.com/irotomokor-jpg/ssalmeok-radar/issues/new?template=submit-deal.yml)**

### 지금 뜨는 IT 초특가 TOP 5

| 상품명 | 가격 · 할인 | 출처 |
|---|---|---|
${techRows}

### 추천 기프티콘 · 경품 TOP 5

| 이벤트명 | 경품 · 방식 | 마감 |
|---|---|---|
${giftRows}
<!-- LIVE_BOARD_END -->`;
}

export async function updateReadmeLiveBoard(readmePath, payload) {
  try {
    const raw = await fs.readFile(readmePath, 'utf-8');
    const block = buildReadmeLiveSection(payload);
    if (raw.includes('<!-- LIVE_BOARD_START -->') && raw.includes('<!-- LIVE_BOARD_END -->')) {
      const next = raw.replace(/<!-- LIVE_BOARD_START -->[\s\S]*?<!-- LIVE_BOARD_END -->/, block);
      await fs.writeFile(readmePath, next, 'utf-8');
    } else {
      const next = raw.replace(/^(# .+\r?\n)/, `$1\n${block}\n\n`);
      await fs.writeFile(readmePath, next, 'utf-8');
    }
    return true;
  } catch {
    return false;
  }
}
