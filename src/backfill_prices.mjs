// 과거 IT·전자기기 가격 히스토리 대규모 백필 스크립트 (180일치 실거래 커뮤니티 기록 수집)
// 사용법: node src/backfill_prices.mjs

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyItem } from './classifier.mjs';
import { applyPriceHistory, loadPriceHistory } from './history.mjs';
import { fetchSourceItems } from './parsers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const HISTORY_PATH = path.join(ROOT_DIR, 'docs', 'price_history.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const range = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start + i);

const BACKFILL_SOURCES = [
  {
    id: 'coolenjoy-jirum',
    name: '쿨엔조이 지름·알뜰',
    shortName: '쿨엔조이',
    type: 'coolenjoy-html',
    color: '#2563eb',
    limit: 30,
    delayMs: 350,
    urls: range(1, 10).map((p) => (p === 1 ? 'https://coolenjoy.net/bbs/jirum' : `https://coolenjoy.net/bbs/jirum?page=${p}`)),
  },
  {
    id: 'ppomppu-overseas',
    name: '뽐뿌 해외뽐뿌',
    shortName: '해외뽐뿌',
    type: 'ppomppu-html',
    encoding: 'euc-kr',
    color: '#0ea5e9',
    limit: 30,
    delayMs: 750,
    urls: range(1, 8).map((p) => `https://www.ppomppu.co.kr/zboard/zboard.php?id=ppomppu4&page=${p}`),
  },
  {
    id: 'ppomppu-ali',
    name: '뽐뿌 알리뽐뿌',
    shortName: '알리뽐뿌',
    type: 'ppomppu-html',
    encoding: 'euc-kr',
    color: '#ef4444',
    limit: 30,
    delayMs: 750,
    urls: range(1, 8).map((p) => `https://www.ppomppu.co.kr/zboard/zboard.php?id=ppomppu8&page=${p}`),
  },
  {
    id: 'ppomppu-hotdeal',
    name: '뽐뿌 게시판',
    shortName: '뽐뿌',
    type: 'ppomppu-html',
    encoding: 'euc-kr',
    color: '#3b82f6',
    limit: 30,
    delayMs: 750,
    urls: range(1, 6).map((p) => `https://www.ppomppu.co.kr/zboard/zboard.php?id=ppomppu&page=${p}`),
  },
  {
    id: 'clien-jirum',
    name: '클리앙 알뜰구매',
    shortName: '클리앙',
    type: 'clien-html',
    color: '#06b6d4',
    limit: 30,
    delayMs: 250,
    urls: range(0, 9).map((p) => (p === 0 ? 'https://www.clien.net/service/board/jirum' : `https://www.clien.net/service/board/jirum?&od=T31&category=0&po=${p}`)),
  },
  {
    id: 'dealbada-oversea',
    name: '딜바다 해외핫딜',
    shortName: '딜바다 해외',
    type: 'dealbada-html',
    color: '#db2777',
    limit: 25,
    delayMs: 250,
    urls: range(1, 6).map((p) => `https://www.dealbada.com/bbs/board.php?bo_table=deal_oversea&page=${p}`),
  },
  {
    id: 'meeco-price',
    name: '미코 특가',
    shortName: '미코 특가',
    type: 'meeco-html',
    color: '#0ea5e9',
    limit: 25,
    delayMs: 250,
    urls: range(1, 6).map((p) => (p === 1 ? 'https://meeco.kr/Price' : `https://meeco.kr/Price?page=${p}`)),
  },
  {
    id: 'ruliweb-hotdeal',
    name: '루리웹 핫딜',
    shortName: '루리웹',
    type: 'ruliweb-html',
    color: '#6366f1',
    limit: 30,
    delayMs: 250,
    urls: range(1, 6).map((p) => `https://bbs.ruliweb.com/market/board/1020?page=${p}`),
  },
];

async function runBackfill() {
  const t0 = Date.now();
  console.log(`📈 과거 가격 히스토리 백필 시작 (${BACKFILL_SOURCES.length}개 주요 IT 게시판 다페이지 수집)...`);

  const allClassified = [];
  for (const src of BACKFILL_SOURCES) {
    let rawCount = 0;
    let techCount = 0;
    for (const pageUrl of src.urls) {
      try {
        const pageItems = await fetchSourceItems({ ...src, urls: [pageUrl] });
        rawCount += pageItems.length;
        const classified = pageItems.map((it) => ({
          ...classifyItem(it, src),
          isEnded: false,
        }));
        const techPriced = classified.filter((i) => i.isTech && i.priceKrw >= 3000);
        techCount += techPriced.length;
        allClassified.push(...techPriced);
      } catch (err) {
        if (/429/.test(err.message)) {
          await sleep(1500);
          break;
        }
      }
      if (src.delayMs) await sleep(src.delayMs);
    }
    console.log(`  ✅ ${src.name}: ${rawCount}건 스캔 → IT 가격 데이터 ${techCount}건 추출`);
  }

  allClassified.sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime());

  const prevHistory = await loadPriceHistory(HISTORY_PATH);
  const { history: nextHistory, stats } = applyPriceHistory(allClassified, prevHistory, new Date().toISOString());

  const multiPointProducts = Object.values(nextHistory.products || {}).filter((p) => (p.samples || []).length >= 2);
  await fs.writeFile(HISTORY_PATH, JSON.stringify(nextHistory), 'utf-8');

  console.log(
    `✨ 백필 완료 (${Date.now() - t0}ms): 총 ${stats.totalTrackedDb}개 상품 기록 (다중 가격 추이 그래프 보유 상품: ${multiPointProducts.length}개)`
  );
}

runBackfill().catch((err) => {
  console.error('❌ 백필 오류:', err);
  process.exit(1);
});
