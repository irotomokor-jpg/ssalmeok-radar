import { decodeEntities, fetchWithRetry, normalizeUrl, sanitizeThumbnailUrl } from './utils.mjs';

const IGNORED_HOST_RE =
  /(?:^|\.)(?:ppomppu\.co\.kr|clien\.net|ruliweb\.com|dealbada\.com|coolenjoy\.net|coolenjoy\.co\.kr|fmkorea\.com|events\.kr|webworks\.co\.kr|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|w3\.org|googlesyndication\.com|doubleclick\.net|googletagmanager\.com|google-analytics\.com|kakao\.com\/sdk|facebook\.com\/tr|schema\.org|imgur\.com|giphy\.com|youtube\.com\/iframe_api|googleapis\.com|gstatic\.com)$/i;

const ASSET_EXT_RE = /\.(?:jpg|jpeg|png|gif|webp|svg|ico|css|js|woff2?|ttf|mp4|webm)(?:\?|$)/i;
const BAD_THUMB_RE = /(?:noimage|icon|logo|btn_|button|badge|banner|ad_|emoji|emoticon|blank|transparent|spacer|1x1|end_icon|pop_icon|favicon|avatar|profile|level)/i;

function classifyOutboundUrl(url) {
  if (/docs\.google\.com\/forms|forms\.gle/i.test(url)) return { type: 'google-form', label: '구글폼 자동입력', cta: '🚀 바로 응모' };
  if (/form\.naver\.com|naver\.me|office\.naver\.com/i.test(url)) return { type: 'naver-form', label: '네이버폼 자동입력', cta: '🚀 바로 응모' };
  if (/moaform\.com|walla\.my|smore\.im|typeform\.com|surveymonkey|tally\.so|survey|poll/i.test(url)) {
    return { type: 'survey', label: '설문폼 자동입력', cta: '🚀 바로 응모' };
  }
  if (/coupang\.com|link\.coupang\.com/i.test(url)) return { type: 'shop', label: '쿠팡 직행', cta: '🛒 쿠팡 바로가기' };
  if (/aliexpress\.com|s\.click\.aliexpress\.com/i.test(url)) return { type: 'shop', label: '알리 직행', cta: '🛒 알리 바로가기' };
  if (/amazon\.(?:com|co\.jp)|amzn\.to/i.test(url)) return { type: 'shop', label: '아마존 직행', cta: '🛒 아마존 바로가기' };
  if (/smartstore\.naver\.com|brand\.naver\.com|shopping\.naver\.com/i.test(url)) {
    return { type: 'shop', label: '네이버 직행', cta: '🛒 네이버 바로가기' };
  }
  if (/gmarket\.co\.kr|auction\.co\.kr|11st\.co\.kr|ssg\.com|lotteon\.com|compuzone\.co\.kr|danawa\.com|apple\.com|samsung\.com|store\.steampowered\.com|store\.epicgames\.com|29cm\.co\.kr|musinsa\.com|talkstore\.kakao\.com/i.test(url)) {
    return { type: 'shop', label: '쇼핑몰 직행', cta: '🛒 상품 바로가기' };
  }
  return { type: 'event-page', label: '외부 바로가기', cta: '🚀 바로 가기' };
}

function isUsableEntryUrl(raw) {
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    if (IGNORED_HOST_RE.test(u.hostname)) return false;
    if (ASSET_EXT_RE.test(u.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

function scoreCandidateUrl(url, preferShop = false) {
  const { type } = classifyOutboundUrl(url);
  if (preferShop) {
    if (type === 'shop') return 100;
    if (type === 'event-page') return 60;
    return 40;
  }
  if (type === 'google-form') return 100;
  if (type === 'naver-form') return 95;
  if (type === 'survey') return 90;
  if (type === 'shop') return 80;
  if (/event|promo|apply|entry|quiz|benefit|campaign|gift/i.test(url)) return 75;
  return 50;
}

function extractUrlsFromText(chunk) {
  const decoded = decodeEntities(chunk);
  const out = [];
  for (const m of decoded.matchAll(/https?:\/\/[^\s"'<>()]+/gi)) {
    const url = normalizeUrl(m[0].replace(/[.,;!?]+$/, ''));
    if (isUsableEntryUrl(url)) out.push(url);
  }
  return [...new Set(out)];
}

function extractFirstProductImage(chunk) {
  if (!chunk) return '';
  for (const m of chunk.matchAll(/<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/gi)) {
    const raw = sanitizeThumbnailUrl(m[1]);
    if (!raw) continue;
    if (BAD_THUMB_RE.test(raw)) continue;
    return raw;
  }
  return '';
}

const SOLD_OUT_HTML_RE = /(?:end_icon\.(?:png|gif|svg)|판매\s*종료|종료된\s*(?:게시물|글|이벤트|딜)|마감된\s*(?:이벤트|글|딜)|품절\s*되었습니다|삭제된\s*(?:게시물|글)|블라인드\s*처리)/i;
const COMMENT_SOLDOUT_RE = /(?:품절(?:이네요|됐|됨|입니다|났)|솔드아웃|sold\s*out|끝났(?:네요|습니다|군요)|마감(?:됐|됨|이네요)|종료(?:됐|됨|이네요)|가격\s*(?:올랐|오름|복구|바뀜|인상)|막혔(?:네요|습니다)|다\s*팔렸)/gi;

function detectEndedInHtml(html = '') {
  if (SOLD_OUT_HTML_RE.test(html)) return true;
  // 댓글 영역에 '품절/끝났네요/가격 올랐' 신호가 2회 이상 독립적으로 감지되면 종료로 판별
  const commentChunk =
    (html.match(/(?:id="(?:bo_vc|comment_list|quote)"|class="[^"]*(?:comment_view|comment_wrapper|comment_area)[^"]*")[\s\S]{0,18000}/i) || [''])[0];
  if (commentChunk) {
    const plain = commentChunk.replace(/<[^>]+>/g, ' ');
    const hits = plain.match(COMMENT_SOLDOUT_RE) || [];
    if (hits.length >= 2) return true;
  }
  return false;
}

function parsePpomppuDetail(html) {
  const ended = detectEndedInHtml(html);
  const candidates = [];
  for (const m of html.matchAll(/target=([A-Za-z0-9+/=_-]{12,})&(?:amp;)?encode=on/gi)) {
    try {
      const decoded = Buffer.from(decodeURIComponent(m[1]), 'base64').toString('utf-8').trim();
      const url = normalizeUrl(decoded);
      if (isUsableEntryUrl(url)) candidates.push(url);
    } catch {
      // ignore
    }
  }
  const bodyMatch = html.match(/<!--DCM_BODY-->([\s\S]*?)<!--\/DCM_BODY-->/i);
  const body = bodyMatch ? bodyMatch[1] : '';
  if (body) candidates.push(...extractUrlsFromText(body));
  const thumb = extractFirstProductImage(body);
  return { urls: [...new Set(candidates)], thumb, ended };
}

function parseClienDetail(html) {
  const ended = detectEndedInHtml(html) || /class="[^"]*sold_out[^"]*"/i.test(html);
  const sections = [
    ...(html.match(/<div class="attached_link"[\s\S]*?<\/div>/gi) || []),
    ...(html.match(/<div class="post_article"[\s\S]*?<\/div>\s*<\/div>/gi) || []),
  ];
  const joined = sections.join('\n');
  return { urls: extractUrlsFromText(joined), thumb: extractFirstProductImage(joined), ended };
}

function parseRuliwebDetail(html) {
  const ended = detectEndedInHtml(html);
  const sections = [
    ...(html.match(/<div class="source_url[^"]*"[\s\S]*?<\/div>/gi) || []),
    ...(html.match(/<div class="view_content[\s\S]*?<\/div>\s*<\/div>/gi) || []),
  ];
  const joined = sections.join('\n');
  return { urls: extractUrlsFromText(joined), thumb: extractFirstProductImage(joined), ended };
}

function parseDealbadaDetail(html) {
  const ended = detectEndedInHtml(html);
  const sections = [
    ...(html.match(/<section id="bo_v_link"[\s\S]*?<\/section>/gi) || []),
    ...(html.match(/<div id="bo_v_con"[\s\S]*?<\/div>/gi) || []),
  ];
  const joined = sections.join('\n');
  return { urls: extractUrlsFromText(joined), thumb: extractFirstProductImage(joined), ended };
}

function parseCoolenjoyDetail(html) {
  const ended = detectEndedInHtml(html);
  const sections = [
    ...(html.match(/<section id="bo_v_link"[\s\S]*?<\/section>/gi) || []),
    ...(html.match(/<div id="bo_v_con"[\s\S]*?<\/div>/gi) || []),
    ...(html.match(/<div class="view-content[\s\S]*?<\/div>/gi) || []),
  ];
  const joined = sections.join('\n');
  // 전체 HTML에서 사이드바/배너 이미지를 잘못 긁는 폴백 제거 — 본문 내부 이미지만 추출
  const thumb = extractFirstProductImage(joined);
  return { urls: extractUrlsFromText(joined), thumb, ended };
}

function parseEventsKrDetail(html) {
  const ended = detectEndedInHtml(html);
  const bodyMatch = html.match(/<main[\s\S]*?<\/main>/i) || html.match(/<div class="container[\s\S]*?<\/footer>/i);
  const chunk = bodyMatch ? bodyMatch[0] : html;
  return { urls: extractUrlsFromText(chunk), thumb: extractFirstProductImage(chunk), ended };
}

async function extractDetailForItem(item) {
  const preferShop = Boolean(item.isHotTechDeal && !item.isGifticon);
  let parsed = { urls: [], thumb: '' };

  if (item.sourceId.startsWith('ppomppu-')) {
    const html = await fetchWithRetry(item.url, { encoding: 'euc-kr', timeoutMs: 8000, retries: 1 });
    parsed = parsePpomppuDetail(html);
  } else if (item.sourceId === 'clien-jirum') {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 1 });
    parsed = parseClienDetail(html);
  } else if (item.sourceId === 'ruliweb-hotdeal') {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 1 });
    parsed = parseRuliwebDetail(html);
  } else if (item.sourceId.startsWith('dealbada-')) {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 1 });
    parsed = parseDealbadaDetail(html);
  } else if (item.sourceId.startsWith('coolenjoy-')) {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 1 });
    parsed = parseCoolenjoyDetail(html);
  } else if (item.sourceId === 'eventskr-main') {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 1 });
    parsed = parseEventsKrDetail(html);
  }

  let linkInfo = null;
  if (parsed.urls.length) {
    parsed.urls.sort((a, b) => scoreCandidateUrl(b, preferShop) - scoreCandidateUrl(a, preferShop));
    const best = parsed.urls[0];
    const info = classifyOutboundUrl(best);
    linkInfo = { entryUrl: best, formType: info.type, formLabel: info.label, entryCta: info.cta };
  }

  return { linkInfo, thumb: parsed.thumb || '', ended: Boolean(parsed.ended) };
}

export async function enrichEntryLinks(items, { maxLookups = 35 } = {}) {
  // IT 초특가와 기프티콘 중 아직 링크/썸네일 보강을 안 한 항목 최우선
  const targets = items
    .filter(
      (it) =>
        !it.isEnded &&
        (!it.entryChecked || (!it.thumbnail && (it.isHotTechDeal || it.isGifticon) && !it.thumbChecked)) &&
        (it.isHotTechDeal || it.isGifticon || it.sourceId === 'ppomppu-event')
    )
    .sort((a, b) => (b.isHotTechDeal ? 2 : b.isGifticon ? 1 : 0) - (a.isHotTechDeal ? 2 : a.isGifticon ? 1 : 0))
    .slice(0, maxLookups);

  if (!targets.length) return { checked: 0, found: 0, thumbsFound: 0, endedFound: 0 };

  let found = 0;
  let thumbsFound = 0;
  let endedFound = 0;
  const chunkSize = 5;
  for (let i = 0; i < targets.length; i += chunkSize) {
    const batch = targets.slice(i, i + chunkSize);
    await Promise.all(
      batch.map(async (item) => {
        try {
          const { linkInfo, thumb, ended } = await extractDetailForItem(item);
          item.entryChecked = true;
          item.thumbChecked = true;
          if (ended) {
            item.isEnded = true;
            item.isExpired = true;
            endedFound++;
          }
          if (linkInfo && !item.entryUrl) {
            item.entryUrl = linkInfo.entryUrl;
            item.formType = linkInfo.formType;
            item.formLabel = linkInfo.formLabel;
            item.entryCta = linkInfo.entryCta;
            found++;
          }
          if (thumb && !item.thumbnail) {
            item.thumbnail = thumb;
            thumbsFound++;
          }
        } catch {
          // Retry next run
        }
      })
    );
  }

  return { checked: targets.length, found, thumbsFound, endedFound };
}

const LIVENESS_SOURCES = ['ppomppu-', 'clien-jirum', 'coolenjoy-', 'dealbada-', 'ruliweb-hotdeal'];

// 이미 등록된 인기 IT 초특가 중 30분 이상 재확인 안 된 상위 딜의 원문·댓글을 주기적으로 재검사해 품절 즉시 제거
export async function recheckHotDealsLiveness(items, { maxRechecks = 12, intervalMs = 30 * 60 * 1000 } = {}) {
  const now = Date.now();
  const candidates = items
    .filter((it) => {
      if (it.isEnded || it.isExpired || !it.isHotTechDeal || !it.entryChecked) return false;
      if (!LIVENESS_SOURCES.some((p) => it.sourceId === p || it.sourceId.startsWith(p))) return false;
      const last = Number(it.lastLivenessAt || 0);
      return !last || now - last >= intervalMs;
    })
    .sort((a, b) => (Number(a.lastLivenessAt || 0) - Number(b.lastLivenessAt || 0)) || ((b.bargainScore || 0) - (a.bargainScore || 0)))
    .slice(0, maxRechecks);

  if (!candidates.length) return { rechecked: 0, soldOutFound: 0 };

  let soldOutFound = 0;
  const chunkSize = 4;
  for (let i = 0; i < candidates.length; i += chunkSize) {
    const batch = candidates.slice(i, i + chunkSize);
    await Promise.all(
      batch.map(async (item) => {
        try {
          const { ended } = await extractDetailForItem(item);
          item.lastLivenessAt = now;
          if (ended) {
            item.isEnded = true;
            item.isExpired = true;
            soldOutFound++;
          }
        } catch (err) {
          // 404/410 삭제된 원문도 즉시 종료 처리
          if (/HTTP (?:404|410)/.test(err?.message || '')) {
            item.isEnded = true;
            item.isExpired = true;
            soldOutFound++;
          }
        }
      })
    );
  }

  return { rechecked: candidates.length, soldOutFound };
}
