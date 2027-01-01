import { addPastDeals, applyPastPrices, loadPastDeals, savePastDeals } from './past_prices.mjs';
import { groupSameProducts } from './same_product.mjs';
import { applyAiEnded } from './ai_ended.mjs';
import { makeDailyPicks } from './ai_picks.mjs';
import { aiDeadline, applyAiSummaries } from './ai_summary.mjs';
import { applyAiCategories, loadGeminiKey } from './ai_titles.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyAffiliateLinks } from './affiliate.mjs';
import { buildSearchKeyword, classifyItem, cleanDisplayTitle, detectEntryMethod, detectShopName, endReasonOf, extractEventConditions, isItemExpired, isNoiseItem } from './classifier.mjs';
import { markEnded, shouldKeepEnded, trackPpomppuEnded } from './ended.mjs';
import { writeEventPages } from './event_pages.mjs';
import { applyEventInfo, cleanAnchorLabel, enrichEntryLinks, pageTexts, isCutTitle, isFullTitleOf, isMultiProductTitle, isValidEntryUrlForItem, recheckHotDealsLiveness, SUB_PRICE_VERSION } from './enricher.mjs';
import { buildRssFeed, updateReadmeLiveBoard } from './feed.mjs';
import { syncSourceHealthIssue, writeGithubStepSummary } from './github_sync.mjs';
import { applyPriceHistory, loadPriceHistory } from './history.mjs';
import { applyBargainRank } from './ranking.mjs';
import { applyUnitPrices } from './unit.mjs';
import { sendNotifications } from './notify.mjs';
import { fetchSourceItems } from './parsers.mjs';
import { renderHtml, writeUiAssets } from './renderer.mjs';
import { buildQaReport } from './qa.mjs';
import { sanitizeThumbnailUrl } from './utils.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT_DIR, 'config', 'sources.json');
const DOCS_DIR = path.join(ROOT_DIR, 'docs');
const DATA_PATH = path.join(DOCS_DIR, 'data.json');
const VERSION_PATH = path.join(DOCS_DIR, 'version.json');
const QA_PATH = path.join(DOCS_DIR, 'qa.json');
const HTML_PATH = path.join(DOCS_DIR, 'index.html');
const FEED_PATH = path.join(DOCS_DIR, 'feed.xml');
const README_PATH = path.join(ROOT_DIR, 'README.md');
const MANIFEST_PATH = path.join(DOCS_DIR, 'manifest.json');
const HISTORY_PATH = path.join(DOCS_DIR, 'price_history.json');
const PAST_PATH = path.join(DOCS_DIR, 'past_deals.json');

const PWA_MANIFEST = {
  name: '쌀먹 레이더 — IT 초특가·기프티콘',
  short_name: '쌀먹레이더',
  start_url: './index.html',
  scope: './',
  display: 'standalone',
  background_color: '#f2f4f6',
  theme_color: '#f2f4f6',
  description: 'IT·전자기기 초특가와 기프티콘·무료 혜택을 자동 감지하는 실시간 앱',
  icons: [
    { src: './icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
  ],
};

async function readExistingData() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return { items: [] };
  }
}

// 한·영 혼용 브랜드/제품명 정규화 (예: "에어팟 프로 3" == "AirPods Pro 3")
const BILINGUAL_MAP = [
  [/에어팟|airpods?/gi, ' airpods '],
  [/애플워치|apple\s*watch/gi, ' applewatch '],
  [/아이패드|ipad/gi, ' ipad '],
  [/아이폰|iphone/gi, ' iphone '],
  [/맥북|macbook/gi, ' macbook '],
  [/애플|apple/gi, ' apple '],
  [/갤럭시|galaxy/gi, ' galaxy '],
  [/아마존|미아마존|amazon/gi, ' amazon '],
  [/알리익스프레스|알리/gi, ' aliexpress '],
  [/보스|bose/gi, ' bose '],
  [/앤커|anker/gi, ' anker '],
  [/마샬|marshall/gi, ' marshall '],
  [/베이스어스|baseus/gi, ' baseus '],
  [/소니|sony/gi, ' sony '],
  [/로지텍|logitech/gi, ' logitech '],
  [/샤오미|xiaomi/gi, ' xiaomi '],
  [/에픽\s*(?:게임즈|스토어)|epic\s*(?:games|store)/gi, ' epic '],
  [/모뉴먼트\s*밸리|monument\s*valley/gi, ' monumentvalley '],
  [/프로|pro/gi, ' pro '],
  [/스피커|speaker/gi, ' speaker '],
  [/헤드폰|headphone/gi, ' headphone '],
  [/이어폰|earbuds?/gi, ' earbuds '],
  [/에이리언|alien/gi, ' alien '],
  [/아이솔레이션|isolation/gi, ' isolation '],
  [/세대/gi, ' '],
];

export function titleTokens(title = '') {
  let normalized = title.toLowerCase();
  for (const [re, rep] of BILINGUAL_MAP) {
    normalized = normalized.replace(re, rep);
  }
  const cleaned = normalized
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const stop = new Set([
    '무료', '무배', '할인', '특가', '다시', '풀림', '판매', '시작', '이벤트', '정답', '퀴즈', '쿠폰', '포함',
    '끌올', '미국내', '직배', 'wireless', 'with', 'active', 'noise', 'cancellation', 'the', 'and', 'for',
  ]);
  return new Set(cleaned.split(' ').filter((w) => (w.length >= 2 || /^\d+$/.test(w)) && !stop.has(w)));
}

function jaccard(setA, setB) {
  if (setA.size < 2 || setB.size < 2) return 0;
  let inter = 0;
  for (const w of setA) if (setB.has(w)) inter++;
  const union = setA.size + setB.size - inter;
  const minSize = Math.min(setA.size, setB.size);
  // 짧은 제목이 긴 영문 제목의 핵심 토큰 80%+를 포함해도 동일 상품으로 인식
  const overlap = minSize >= 3 ? inter / minSize : 0;
  return Math.max(union ? inter / union : 0, overlap >= 0.8 ? 0.72 : 0);
}

const PRODUCT_URL_RE = /\/(?:products?|goods|dp|gp\/product|p)\/(?:detail\/|product\/)?[\w-]*\d|[?&](?:goodscode|itemno|product_no)=\w+/i;
function productUrlKey(url = '') {
  if (!url || !PRODUCT_URL_RE.test(url)) return '';
  return url.replace(/(store\.epicgames\.com)\/[a-z]{2}(?:-[A-Z]{2})?\/p\//, '$1/p/');
}

// 두 글자씩 잘라 비교: 띄어쓰기와 조사가 달라도 같은 제목인지 알 수 있음
function titleGrams(title = '') {
  const t = title.toLowerCase().replace(/삼세페/g, '세일페스타').replace(/[^\p{L}\p{N}]/gu, '');
  const grams = new Set();
  for (let i = 0; i < t.length - 1; i++) grams.add(t.slice(i, i + 2));
  return grams;
}

function gramSimilarity(a, b) {
  if (!a.size || !b.size) return 0;
  let same = 0;
  for (const g of a) if (b.has(g)) same++;
  return (2 * same) / (a.size + b.size);
}

const NEWS_SAME_STORY = 0.4;
// 날짜마다 새로 나오는 퀴즈 정답 글은 제목이 비슷해도 다른 글
const DAILY_RE = /퀴즈|정답|출석/;
const dateIn = (title) => (title.match(/\d{1,2}\s*[월/.]\s*\d{1,2}/) || [''])[0].replace(/\D+/g, '-');

// 가격과 쇼핑몰이 같고 제목까지 비슷하면 같은 딜
function isSameDeal(a, b, similarity) {
  if (!a.priceKrw || a.priceKrw !== b.priceKrw || (a.shopName || '') !== (b.shopName || '')) return false;
  return similarity >= (a.sourceId === b.sourceId ? 0.85 : 0.62);
}

// 여러 커뮤니티에 동시에 뜬 동일 딜을 하나로 묶고 '🔥 N곳 동시 포착' 보너스 부여
export function deduplicateAndBoost(items) {
  const kept = [];
  const tokenCache = [];
  const gramCache = []; // 묶인 글들의 제목까지 모아 비교

  for (const item of items) {
    const tokens = titleTokens(item.title);
    const grams = titleGrams(item.title);
    const daily = DAILY_RE.test(item.title);
    let dupIdx = -1;

    for (let i = 0; i < kept.length; i++) {
      const target = kept[i];
      // 48시간 이내 올라온 유사 제목만 묶기
      const timeDiffHrs = Math.abs(new Date(item.publishedAt) - new Date(target.publishedAt)) / 3600000;
      // 같은 소식을 여러 언론사가 쓴 기사는 제목 표현이 달라 기준을 낮춰 묶음
      const bothNews = item.sourceId?.startsWith('gnews-') && target.sourceId?.startsWith('gnews-');
      if (timeDiffHrs > (bothNews ? 96 : 48)) continue;

      if (daily && dateIn(item.title) !== dateIn(target.title)) continue;

      const sim = jaccard(tokens, tokenCache[i]);
      const close = Math.max(...gramCache[i].map((g) => gramSimilarity(grams, g)));
      const similar = !daily && (bothNews ? close >= NEWS_SAME_STORY : isSameDeal(item, target, close));
      // 기획전·쿠폰 페이지처럼 주소만 같은 다른 상품이 합쳐지지 않도록 제목도 일부 겹칠 때만 병합
      // 단, 개별 상품 페이지 주소가 같으면 제목 언어·표기가 달라도 같은 딜
      const urlKey = productUrlKey(item.entryUrl);
      const sameUrl =
        (urlKey && urlKey === productUrlKey(target.entryUrl)) ||
        (item.entryUrl && item.entryUrl === target.entryUrl && sim >= 0.2);
      // 제목이 비슷해도 가격이 5% 넘게 다르면 용량·모델이 다른 상품 (예: 감귤 3kg와 9kg)
      const priceGap = item.priceKrw && target.priceKrw ? Math.abs(item.priceKrw - target.priceKrw) / Math.max(item.priceKrw, target.priceKrw) : 0;
      if (!sameUrl && !bothNews && priceGap > 0.05) continue;
      if (sameUrl || similar || sim >= (bothNews ? 0.35 : 0.62)) {
        dupIdx = i;
        break;
      }
    }

    if (dupIdx === -1) {
      kept.push({
        ...item,
        alsoOn: item.alsoOn || [],
      });
      tokenCache.push(tokens);
      gramCache.push([grams]);
    } else {
      const primary = kept[dupIdx];
      gramCache[dupIdx].push(grams);
      // 다른 소스에서 또 올라왔다면 '다중 포착' 보너스 & 추가 출처 기록
      const existingNames = new Set([primary.sourceShort, ...(primary.alsoOn || []).map((a) => a.sourceShort)]);
      const bothNews = item.sourceId?.startsWith('gnews-') && primary.sourceId?.startsWith('gnews-');
      if (!bothNews && !existingNames.has(item.sourceShort)) {
        primary.alsoOn = [...(primary.alsoOn || []), { sourceShort: item.sourceShort, url: item.url }];
        const totalSites = 1 + primary.alsoOn.length;
        if (primary.isTech) {
          primary.bargainScore = Math.min(100, (primary.bargainScore || 0) + 15);
          primary.isHotTechDeal = !primary.isEnded && primary.bargainScore >= 32;
        }
        primary.ssalmeokScore = Math.min(100, (primary.ssalmeokScore || 0) + 12);
        const tag = `🔥 ${totalSites}곳 동시포착`;
        primary.bargainReasons = [
          tag,
          ...(primary.bargainReasons || []).filter((r) => !r.includes('동시포착')),
        ].slice(0, 3);
      }
      // 더 좋은 정보(직행 링크, 멀티링크, 쿠폰, 썸네일, 정답, 높은 반응)를 병합
      if (!primary.entryUrl && item.entryUrl) {
        primary.entryUrl = item.entryUrl;
        primary.formType = item.formType;
        primary.formLabel = item.formLabel;
        primary.entryCta = item.entryCta;
      }
      if (!primary.couponUrl && item.couponUrl) primary.couponUrl = item.couponUrl;
      if (!(primary.subLinks || []).length && (item.subLinks || []).length) primary.subLinks = item.subLinks;
      if (!primary.thumbnail && item.thumbnail) primary.thumbnail = item.thumbnail;
      if (!primary.quickAnswer && item.quickAnswer) primary.quickAnswer = item.quickAnswer;
      primary.likes = Math.max(primary.likes || 0, item.likes || 0);
      primary.comments = Math.max(primary.comments || 0, item.comments || 0);
    }
  }

  return kept;
}

// 처음 발견한 시각보다 나중에 게시됐을 수는 없으므로, 잘못 읽힌 미래·수집 시각을 바로잡음
function clampPublishedAt(publishedAt, firstSeenAt, nowIso) {
  const limit = Math.min(Date.parse(firstSeenAt || nowIso) || Date.now(), Date.parse(nowIso));
  const ts = Date.parse(publishedAt);
  return Number.isNaN(ts) || ts > limit ? new Date(limit).toISOString() : publishedAt;
}

const kstDay = (ts) => Math.floor((ts + 9 * 3600 * 1000) / 86400000);

// 목록은 시간이 지나면 "13시간 전"이나 날짜만 보여주므로 처음 읽은 정확한 시각을 유지하고, 더 이른 날짜로 확인될 때만 고침
function stablePublishedTime(fresh, prev) {
  if (!prev?.publishedAt) return fresh.publishedAt;
  if (fresh.syntheticDate) return prev.publishedAt;
  if (prev.syntheticDate) return fresh.publishedAt;
  const before = Date.parse(prev.publishedAt);
  const now = Date.parse(fresh.publishedAt);
  return kstDay(before) === kstDay(now) || before < now ? prev.publishedAt : fresh.publishedAt;
}

const ENRICHED_KEYS = [
  'publishedAt', 'firstSeenAt', 'entryUrl', 'formType', 'formLabel', 'entryCta', 'couponUrl', 'subLinks', 'subVer', 'linkVer', 'thumbnail', 'alsoOn',
  'entryChecked', 'entryTries', 'entryTriedAt', 'thumbChecked', 'titleChecked', 'isEnded', 'isExpired', 'endReason', 'likes', 'comments',
];

export async function runUpdate() {
  const startedAt = Date.now();
  const nowIso = new Date().toISOString();
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf-8'));
  const previous = await readExistingData();
  const hadPrevious = (previous.items || []).length > 0;

  const prevById = new Map();
  for (const item of [...(previous.endedItems || []), ...(previous.items || [])]) {
    prevById.set(item.id, item);
  }

  console.log(`🌾 쌀먹 레이더 수집 시작 (${config.sources.length}개 소스)...`);

  const results = await Promise.all(
      config.sources.map(async (source) => {
        const t0 = Date.now();
        try {
          const rawItems = await fetchSourceItems(source);
          const classified = rawItems.map((it) => {
            // 원문에서 확인한 전체 제목은 목록의 잘린 제목으로 되돌리지 않음
            const known = prevById.get(it.id)?.title || '';
            return classifyItem(isCutTitle(it.title) && isFullTitleOf(known, it.title) ? { ...it, title: known } : it, source);
          });
          const kept = source.onlySsalmeok ? classified.filter((it) => it.isSsalmeok) : classified;
          const durationMs = Date.now() - t0;
          console.log(`  ✅ ${source.name}: ${rawItems.length}건 수집 → ${kept.length}건 반영 (${durationMs}ms)`);
          return {
            status: {
              id: source.id,
              name: source.name,
              shortName: source.shortName,
              siteUrl: source.siteUrl,
              color: source.color,
              ok: true,
              fetched: rawItems.length,
              kept: kept.length,
              durationMs,
            },
            items: kept,
          };
        } catch (err) {
          const durationMs = Date.now() - t0;
          console.warn(`  ⚠️ ${source.name} 수집 실패: ${err.message} (${durationMs}ms)`);
          return {
            status: {
              id: source.id,
              name: source.name,
              shortName: source.shortName,
              siteUrl: source.siteUrl,
              color: source.color,
              ok: false,
              fetched: 0,
              kept: 0,
              durationMs,
              error: err.message,
            },
            items: [],
          };
        }
      })
  );

  const mergedMap = new Map();
  const endedMap = new Map(); // 끝난 글: 목록에 "종료"로 표시
  const newlyDiscovered = [];
  const retentionHours = config.retentionHours || 72;

  const sourceLookup = new Map(config.sources.map((s) => [s.id, s]));
  // 현재 진행 중인 목록을 통째로 주는 공식 API(snapshot)는 목록에서 사라지면 바로 내림
  const snapshotIds = new Map(
    results
      // 다나와처럼 늘 진행 중인 이벤트가 있는 곳이 0건이면 페이지 구조가 바뀐 것이므로 기존 항목을 유지
      .filter((r) => r.status.ok && sourceLookup.get(r.status.id)?.snapshot && (r.items.length || !sourceLookup.get(r.status.id).neverEmpty))
      .map((r) => [r.status.id, new Set(r.items.map((it) => it.id))])
  );
  const keepHoursOf = (item) => sourceLookup.get(item.sourceId)?.retentionHours || retentionHours;
  for (const old of previous.endedItems || []) {
    if (sourceLookup.has(old.sourceId) && shouldKeepEnded(old, keepHoursOf(old))) endedMap.set(old.id, old);
  }
  for (const rawOld of previous.items || []) {
    // 수집 목록에서 뺀 소스의 기존 글은 바로 내림
    if (!sourceLookup.has(rawOld.sourceId)) continue;
    if (snapshotIds.has(rawOld.sourceId) && !snapshotIds.get(rawOld.sourceId).has(rawOld.id)) {
      endedMap.set(rawOld.id, markEnded(rawOld, endReasonOf(rawOld) || 'list'));
      continue;
    }
    const oldItem = { ...rawOld, publishedAt: clampPublishedAt(rawOld.publishedAt, rawOld.firstSeenAt, nowIso) };
    if (isItemExpired(oldItem, { retentionHours })) {
      if (endReasonOf(oldItem)) endedMap.set(oldItem.id, markEnded(oldItem, endReasonOf(oldItem)));
    } else {
      const src = sourceLookup.get(oldItem.sourceId);
      const hydrated = {
        ...oldItem,
        sourceName: oldItem.sourceName || src?.name || '',
        sourceShort: oldItem.sourceShort || src?.shortName || '',
        sourceType: oldItem.sourceType || src?.type || '',
      };
      const reclass = classifyItem(hydrated, src || { id: hydrated.sourceId, type: hydrated.sourceType });
      if (oldItem.aiUntil && (!reclass.deadlineTs || reclass.deadlineTs === oldItem.aiUntil)) Object.assign(reclass, aiDeadline(oldItem.aiUntil));
      if (isItemExpired(reclass, { retentionHours })) {
        const reason = endReasonOf(reclass);
        if (reason) endedMap.set(oldItem.id, markEnded({ ...oldItem, deadline: reclass.deadline, deadlineTs: reclass.deadlineTs }, reason));
        continue;
      }
      const keepEntry = oldItem.entryUrl && (oldItem.entryUrl === oldItem.url || isValidEntryUrlForItem(reclass, oldItem.entryUrl));
      const allowSubs = isMultiProductTitle(reclass.title || '') || Boolean(keepEntry);
      const cleanSubLinks = allowSubs && Array.isArray(oldItem.subLinks)
        ? oldItem.subLinks
            .map((sl) => (sl && sl.u ? { ...sl, t: cleanAnchorLabel(sl.t || ''), p: sl.p && !/^\d{3,}만$/.test(sl.p) ? sl.p : '' } : null))
            .filter((sl) => sl && sl.t && isValidEntryUrlForItem(reclass, sl.u, { allowMultiProduct: true, role: sl.r || '' }))
            .map((sl) => (sl.p && oldItem.subVer >= SUB_PRICE_VERSION ? sl : { t: sl.t, u: sl.u, r: sl.r }))
        : [];
      const cleanCoupon = oldItem.couponUrl && isValidEntryUrlForItem(reclass, oldItem.couponUrl, { allowMultiProduct: true, role: 'coupon' }) ? oldItem.couponUrl : '';
      mergedMap.set(oldItem.id, {
        ...hydrated,
        ...reclass,
        firstSeenAt: oldItem.firstSeenAt || oldItem.publishedAt || nowIso,
        entryUrl: keepEntry ? oldItem.entryUrl : '',
        formType: keepEntry ? (oldItem.formType || '') : '',
        entryCta: keepEntry ? (oldItem.entryCta || '') : '',
        couponUrl: cleanCoupon,
        subLinks: cleanSubLinks,
        linkVer: allowSubs || keepEntry ? Number(oldItem.linkVer || 0) : 0,
        entryChecked: keepEntry || cleanSubLinks.length >= 2 ? Boolean(oldItem.entryChecked) : false,
        thumbChecked: Boolean(oldItem.thumbChecked),
        lastLivenessAt: Number(oldItem.lastLivenessAt || 0),
        thumbnail: sanitizeThumbnailUrl(oldItem.thumbnail || ''),
        alsoOn: [],
      });
    }
  }

  for (const { items } of results) {
    for (const fresh of items) {
      const prev = prevById.get(fresh.id);
      if (prev?.aiUntil && !fresh.deadlineTs) Object.assign(fresh, aiDeadline(prev.aiUntil), { aiUntil: prev.aiUntil });
      if (isItemExpired(fresh, { retentionHours })) {
        // 보여주던 딜이 품절·종료로 바뀌었으면 목록에서 "종료"로 표시 (처음 봤을 때 이미 끝난 글은 넣지 않음)
        const reason = endReasonOf(fresh);
        if (reason && mergedMap.has(fresh.id)) {
          endedMap.set(fresh.id, markEnded({ ...prev, deadline: fresh.deadline, deadlineTs: fresh.deadlineTs }, reason));
        }
        mergedMap.delete(fresh.id);
        continue;
      }
      if (endedMap.has(fresh.id)) {
        // 목록 표시가 풀렸거나 기간이 늘어난 글만 다시 살림. 원문을 열어 확인한 종료는 유지
        if (!['list', 'period'].includes(endedMap.get(fresh.id).endReason)) continue;
        endedMap.delete(fresh.id);
      }
      // 게시 시각이 없는 소스(events.kr, 다나와 공식 등)는 매 실행마다 '방금 전'으로 리셋하지 않고 최초 발견 시각 유지
      const stablePublishedAt = stablePublishedTime(fresh, prev);
      const keepPrevEntry = prev?.entryUrl && (prev.entryUrl === fresh.url || isValidEntryUrlForItem(fresh, prev.entryUrl));
      const allowPrevSubs = isMultiProductTitle(fresh.title || '') || Boolean(keepPrevEntry);
      const cleanPrevSubs = allowPrevSubs && Array.isArray(prev?.subLinks)
        ? prev.subLinks
            .map((sl) => (sl && sl.u ? { ...sl, t: cleanAnchorLabel(sl.t || ''), p: sl.p && !/^\d{3,}만$/.test(sl.p) ? sl.p : '' } : null))
            .filter((sl) => sl && sl.t && isValidEntryUrlForItem(fresh, sl.u, { allowMultiProduct: true, role: sl.r || '' }))
            .map((sl) => (sl.p && prev.subVer >= SUB_PRICE_VERSION ? sl : { t: sl.t, u: sl.u, r: sl.r }))
        : [];
      const cleanPrevCoupon = prev?.couponUrl && isValidEntryUrlForItem(fresh, prev.couponUrl, { allowMultiProduct: true, role: 'coupon' }) ? prev.couponUrl : '';
      const merged = {
        ...fresh,
        publishedAt: clampPublishedAt(stablePublishedAt, prev?.firstSeenAt, nowIso),
        entryTries: Number(prev?.entryTries || 0),
        entryTriedAt: Number(prev?.entryTriedAt || 0),
        firstSeenAt: prev?.firstSeenAt || nowIso,
        entryUrl: fresh.entryUrl || (keepPrevEntry ? prev.entryUrl : ''),
        formType: fresh.formType || (keepPrevEntry ? prev.formType : ''),
        formLabel: fresh.formLabel || (keepPrevEntry ? prev.formLabel : ''),
        entryCta: fresh.entryCta || (keepPrevEntry ? prev.entryCta : ''),
        couponUrl: fresh.couponUrl || cleanPrevCoupon,
        subLinks: (fresh.subLinks || []).length ? fresh.subLinks : cleanPrevSubs,
        linkVer: allowPrevSubs || keepPrevEntry ? Number(fresh.linkVer || prev?.linkVer || 0) : 0,
        entryChecked: Boolean(fresh.entryChecked) || ((keepPrevEntry || cleanPrevSubs.length >= 2) ? Boolean(prev?.entryChecked) : false),
        thumbChecked: Boolean(prev?.thumbChecked),
        subVer: Number(prev?.subVer || 0),
        infoChecked: Boolean(prev?.infoChecked),
        titleChecked: Boolean(prev?.titleChecked) && prev.title === fresh.title,
        winners: prev?.winners || '',
        aiCat: prev?.title === fresh.title ? prev?.aiCat || '' : '',
        announce: prev?.announce || '',
        past: prev?.title === fresh.title ? prev?.past || [] : [],
        pastChecked: prev?.title === fresh.title ? Number(prev?.pastChecked || 0) : 0,
        sameAs: prev?.sameAs || [],
        notSame: prev?.notSame || [],
        endSeen: Number(prev?.endSeen || 0),
        endDoubt: Boolean(prev?.endDoubt),
        aiRead: Boolean(prev?.aiRead),
        sumTries: Number(prev?.sumTries || 0),
        aiNote: prev?.aiNote || '',
        aiNeeds: prev?.aiNeeds || [],
        aiEffort: prev?.aiEffort || '',
        aiSoldOut: Boolean(prev?.aiSoldOut),
        lastLivenessAt: Number(prev?.lastLivenessAt || 0),
        thumbnail: sanitizeThumbnailUrl(fresh.thumbnail || prev?.thumbnail || ''),
        affiliateConverted: Boolean(prev?.affiliateConverted),
        isAffiliate: Boolean(prev?.isAffiliate),
        alsoOn: [],
      };
      mergedMap.set(fresh.id, merged);
      if (!prev) newlyDiscovered.push(merged);
    }
  }

  const sortedRaw = [...mergedMap.values()]
    .filter((it) => !isNoiseItem(it))
    .filter((it) => !isItemExpired(it, { retentionHours }))
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, config.maxItems || 600);

  const allItems = deduplicateAndBoost(sortedRaw);
  const mergedCount = sortedRaw.length - allItems.length;

  const hasAi = Boolean(await loadGeminiKey());
  const enrichStats = await enrichEntryLinks(allItems, { maxLookups: 45, wantSummary: hasAi });
  // 제목을 원문대로 바꾼 글은 가격·분류를 바로 다시 읽음
  for (const item of allItems) {
    if (!item.titleRestored) continue;
    delete item.titleRestored;
    const kept = {};
    for (const k of ENRICHED_KEYS) if (item[k]) kept[k] = item[k]; // 전체 제목에서 새로 드러난 종료 표시는 살림
    Object.assign(item, classifyItem({ ...item }, sourceLookup.get(item.sourceId)), kept);
  }
  applyEventInfo(allItems);
  const liveCheckStats = await recheckHotDealsLiveness(allItems, { maxRechecks: 12, readComments: hasAi });
  const endStats = await applyAiEnded(allItems, pageTexts);
  // 뽐뿌 조회가 이번 주기에 막혔으면 목록 추적도 쉼
  const ppomppuBlocked = liveCheckStats.limited || enrichStats.blockedHosts.has('www.ppomppu.co.kr');
  const trackStats = ppomppuBlocked
    ? { pages: 0, checked: 0, endedFound: 0, track: previous.endedTrack || {} }
    : await trackPpomppuEnded(allItems, previous.endedTrack || {});
  // 본문 확인과 품절 재검증에서 끝난 것으로 확인된 항목은 "종료"로 옮김
  for (const it of allItems) {
    if (it.isEnded || it.isExpired) endedMap.set(it.id, markEnded(it, it.endReason || 'detail'));
  }
  const liveItems = allItems.filter((it) => !it.isEnded && !it.isExpired);
  const endedItems = [...endedMap.values()].sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt)).slice(0, 400);
  for (const item of liveItems) {
    const em = detectEntryMethod(item);
    item.entryMethod = em.key;
    item.entryMethodGroup = em.group;
    item.entryMethodLabel = em.label;
    const conds = extractEventConditions(item);
    item.isNewsArticle = conds.isNewsArticle;
    item.requiresPurchase = conds.requiresPurchase;
    item.requiresLogin = conds.requiresLogin;
    item.noProxy = conds.noProxy;
    item.isFirstCome = conds.isFirstCome;
    item.conditions = conds.conditions;
    item.shopName = detectShopName(item.title, item.entryUrl || '');
    item.displayTitle = cleanDisplayTitle(item.title, item.shopName);
    item.searchQuery = buildSearchKeyword(item.displayTitle);
    item.thumbnail = sanitizeThumbnailUrl(item.thumbnail || '');
  }
  const aiStats = await applyAiCategories(liveItems);
  const sumStats = await applyAiSummaries(liveItems, pageTexts);
  const prevHistory = await loadPriceHistory(HISTORY_PATH);
  const { history: nextHistory, stats: histStats } = applyPriceHistory(liveItems, prevHistory, nowIso);
  const pastDeals = await loadPastDeals(PAST_PATH);
  const pastStats = await applyPastPrices(liveItems, pastDeals);
  const units = applyUnitPrices(liveItems, previous.units || {});
  applyBargainRank(liveItems);
  const groupStats = await groupSameProducts(liveItems);
  const pickStats = await makeDailyPicks(liveItems, previous.picks);
  const affStats = await applyAffiliateLinks(liveItems);

  const extraLogs = [];
  const totalEndedFound = (enrichStats.endedFound || 0) + (liveCheckStats.soldOutFound || 0);
  if (liveCheckStats.rechecked) extraLogs.push(`생존 재검증 ${liveCheckStats.rechecked}건(품절 ${liveCheckStats.soldOutFound}건)`);
  if (totalEndedFound && !liveCheckStats.rechecked) extraLogs.push(`품절 자동제거 ${totalEndedFound}건`);
  extraLogs.push(`종료 추적 ${trackStats.pages}쪽 ${trackStats.checked}건 확인(종료 ${trackStats.endedFound}건) · 종료 표시 ${endedItems.length}건`);
  if (aiStats.asked || aiStats.applied || aiStats.error) extraLogs.push(`Gemini 분류 ${aiStats.applied}건(새로 ${aiStats.asked}건)${aiStats.error ? ' ' + aiStats.error.slice(0, 80) : ''}`);
  if (sumStats.asked || sumStats.error) extraLogs.push(`Gemini 요약 새로 ${sumStats.asked}건(표시 ${sumStats.noted}건)${sumStats.error ? ' ' + sumStats.error.slice(0, 80) : ''}`);
  if (endStats.asked || endStats.error) extraLogs.push(`Gemini 종료 확인 ${endStats.asked}건(종료 ${endStats.ended}건 · 의심 ${endStats.doubt}건)${endStats.error ? ' ' + endStats.error.slice(0, 80) : ''}`);
  if (groupStats.grouped || groupStats.error) extraLogs.push(`같은 상품 묶음 ${groupStats.grouped}개(새로 ${groupStats.asked}쌍 확인)${groupStats.error ? ' ' + groupStats.error.slice(0, 80) : ''}`);
  if (pastDeals.broken) extraLogs.push('⚠️ past_deals.json을 읽지 못해 가격 기록을 저장하지 않음. git에서 되살려야 함');
  if (pastStats.asked || pastStats.error) extraLogs.push(`지난 핫딜가 새로 ${pastStats.asked}건 확인(기록 있는 딜 ${pastStats.found}건)${pastStats.error ? ' ' + pastStats.error.slice(0, 80) : ''}`);
  if (pickStats.made || pickStats.error) extraLogs.push(`오늘의 추천 ${pickStats.made ? pickStats.picks.items.length + '건 선정' : pickStats.error.slice(0, 80)}`);
  if (affStats.active) extraLogs.push(`제휴 변환 ${affStats.convertedCount}건(${affStats.providers.join(',')})`);

  console.log(
    `  🔗 직행/사진 추출: ${enrichStats.checked}건 확인 → 링크 ${enrichStats.found}건 · 멀티링크 ${enrichStats.multiFound || 0}건 · 사진 ${enrichStats.thumbsFound}건 | 중복 병합 ${mergedCount}건 | 가격 DB ${histStats.totalTrackedDb}개 상품(최저가 갱신 ${histStats.newLowCount}건)${extraLogs.length ? ' | ' + extraLogs.join(' | ') : ''}`
  );

// 출력 JSON 크기 대폭 절감용 초경량 직렬화 (프론트엔드에서 sources/카테고리 맵으로 0.2ms 자동 복원)
const DROP_KEYS = new Set([
  'naverChecked', 'marketPriceKrw', 'marketDiscountPct', 'views', 'sourceColor',
  'author', 'primaryCategoryEmoji', 'techSubEmoji', 'formLabel',
  'sourceName', 'sourceShort', 'sourceType', 'generalCategoryLabel', 'primaryCategoryLabel',
  'entryMethodGroup',
]);

function compactItem(item) {
  const out = {};
  for (const [k, v] of Object.entries(item)) {
    if (DROP_KEYS.has(k)) continue;
    if (v === '' || v === false || v === 0 || v === null || v === undefined) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (k === 'searchQuery' && !item.isTech && !item.priceKrw && !item.isNewsArticle) continue;
    if (k === 'tags' && Array.isArray(v)) {
      const extra = v.map((t) => t.key).filter((tk) => tk && tk !== item.primaryCategory);
      if (extra.length) out.tags = extra.map((key) => ({ key }));
      continue;
    }
    if (k === 'displayTitle' && v === item.title) continue;
    out[k] = v;
  }
  return out;
}

  const livingCount = liveItems.filter((i) => i.livingSub).length;
  const ssalmeokCount = liveItems.filter((i) => i.isSsalmeok && !i.isGame).length;
  const gifticonCount = liveItems.filter((i) => i.isGifticon).length;
  const techHotCount = liveItems.filter((i) => i.isHotTechDeal && !i.isGame).length;
  const financeCount = liveItems.filter((i) => i.isFinance).length;
  const gameCount = liveItems.filter((i) => i.isGame).length;

  const fullPayload = {
    updatedAt: nowIso,
    newBadgeMinutes: config.newBadgeMinutes || 120,
    totalCount: liveItems.length,
    ssalmeokCount,
    gifticonCount,
    techHotCount,
    financeCount,
    gameCount,
    livingCount,
    ai: { asked: aiStats.asked, applied: aiStats.applied, error: aiStats.error.slice(0, 40), read: sumStats.asked, noted: sumStats.noted, readError: sumStats.error.slice(0, 40), endAsked: endStats.asked, endFound: endStats.ended, endDoubt: endStats.doubt, endError: endStats.error.slice(0, 40), groups: groupStats.grouped, groupError: groupStats.error.slice(0, 40), pastAsked: pastStats.asked, pastFound: pastStats.found, pastError: pastStats.error.slice(0, 40) },
    pastSince: pastDeals.deals[0]?.t || '',
    pastTotal: pastDeals.deals.length,
    picks: pickStats.picks,
    trackedPrices: histStats.totalTrackedDb,
    sources: results.map((r) => r.status),
    items: liveItems,
  };

  await fs.mkdir(DOCS_DIR, { recursive: true });
  await writeEventPages(DOCS_DIR, liveItems, nowIso);

  const payload = {
    ...fullPayload,
    items: liveItems.map(compactItem),
    endedItems: endedItems.map(compactItem),
    endedTrack: trackStats.track,
    units,
  };

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(PWA_MANIFEST), 'utf-8');
  await fs.writeFile(HISTORY_PATH, JSON.stringify(nextHistory), 'utf-8');
  // GitHub 서버는 이 파일을 커밋하지 않으므로 PC에서만 저장
  const nextPast = process.env.GITHUB_ACTIONS ? null : addPastDeals(pastDeals, liveItems);
  if (nextPast) await savePastDeals(PAST_PATH, nextPast);
  await fs.writeFile(DATA_PATH, JSON.stringify(payload), 'utf-8');
  const qaReport = buildQaReport(payload);
  // GitHub Actions 워크플로우는 qa.json·version.json·app.*를 커밋하지 않으므로 PC에서만 써서 merge 충돌 방지
  if (!process.env.GITHUB_ACTIONS) {
    await fs.writeFile(VERSION_PATH, JSON.stringify({ updatedAt: nowIso, totalCount: liveItems.length, endedCount: endedItems.length }), 'utf-8');
    await fs.writeFile(QA_PATH, JSON.stringify(qaReport, null, 2), 'utf-8');
    await writeUiAssets(DOCS_DIR);
  }
  await fs.writeFile(HTML_PATH, renderHtml(payload), 'utf-8');
  const qaIssues = Object.entries(qaReport.issues).filter(([, v]) => v.count > 0).map(([k, v]) => `${k}:${v.count}`);
  console.log(`  🩺 QA: 사진없음 ${qaReport.counts.noThumb}건 · 배지 ${qaReport.counts.priceBadge}건 · 묶음 ${qaReport.counts.groupOf}건 · AI종료 ${qaReport.counts.aiEnded}건 · 의심 ${qaIssues.length ? qaIssues.join(', ') : '0건'}`);
  await fs.writeFile(FEED_PATH, buildRssFeed(fullPayload), 'utf-8');
  await updateReadmeLiveBoard(README_PATH, fullPayload);
  await writeGithubStepSummary(fullPayload);
  await syncSourceHealthIssue(fullPayload);

  if (hadPrevious && newlyDiscovered.length > 0) {
    const notifyRes = await sendNotifications(newlyDiscovered);
    if (notifyRes.sent) {
      console.log(`  🔔 신규 알림 발송: ${notifyRes.count}건`, notifyRes.results);
    }
  }

  console.log(
    `✨ 완료! 전체 ${allItems.length}건 (IT 초특가 ${techHotCount}건 / 생활용품 ${livingCount}건 / 금융·코인 ${financeCount}건 / 기프티콘 ${gifticonCount}건 / 쌀먹 추천 ${ssalmeokCount}건) → docs/index.html 생성 (${Date.now() - startedAt}ms)`
  );
  return payload;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runUpdate().catch((err) => {
    console.error('❌ 업데이트 중 치명적 오류:', err);
    process.exit(1);
  });
}
