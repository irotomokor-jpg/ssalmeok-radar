import { decodeEntities, fetchWithRetry, normalizeUrl, sanitizeThumbnailUrl } from './utils.mjs';

const IGNORED_HOST_RE =
  /(?:^|\.)(?:ppomppu\.co\.kr|clien\.net|ruliweb\.com|dealbada\.com|coolenjoy\.net|coolenjoy\.co\.kr|fmkorea\.com|events\.kr|webworks\.co\.kr|chatgpt\.com|chat\.openai\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|addtoany\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|w3\.org|googlesyndication\.com|doubleclick\.net|googletagmanager\.com|google-analytics\.com|kakao\.com\/sdk|facebook\.com\/tr|schema\.org|imgur\.com|giphy\.com|youtube\.com\/iframe_api|googleapis\.com|gstatic\.com)$/i;

const ASSET_EXT_RE = /\.(?:jpg|jpeg|png|gif|webp|svg|ico|css|js|woff2?|ttf|mp4|webm)(?:\?|$)/i;
const BAD_THUMB_RE = /(?:noimage|icon|logo|btn_|button|badge|banner|ad_|emoji|emoticon|blank|transparent|spacer|1x1|end_icon|pop_icon|favicon|avatar|profile|level)/i;
const SOLD_OUT_HTML_RE = /(?:end_icon\.(?:png|gif|svg)|판매\s*종료|종료된\s*(?:게시물|글|이벤트|딜)|마감된\s*(?:이벤트|글|딜)|품절\s*되었습니다|삭제된\s*(?:게시물|글)|블라인드\s*처리)/i;
const COMMENT_SOLDOUT_RE = /(?:품절(?:이네요|됐|됨|입니다|났)|솔드아웃|sold\s*out|끝났(?:네요|습니다|군요)|마감(?:됐|됨|이네요)|종료(?:됐|됨|이네요)|가격\s*(?:올랐|오름|복구|바뀜|인상)|막혔(?:네요|습니다)|다\s*팔렸)/gi;

function detectEndedInHtml(html = '') {
  if (SOLD_OUT_HTML_RE.test(html)) return true;
  const commentChunk =
    (html.match(/(?:id="(?:bo_vc|comment_list|quote)"|class="[^"]*(?:comment_view|comment_wrapper|comment_area)[^"]*")[\s\S]{0,18000}/i) || [''])[0];
  if (commentChunk) {
    const plain = commentChunk.replace(/<[^>]+>/g, ' ');
    const hits = plain.match(COMMENT_SOLDOUT_RE) || [];
    if (hits.length >= 2) return true;
  }
  return false;
}

function classifyOutboundUrl(url) {
  if (/docs\.google\.com\/forms|forms\.gle/i.test(url)) return { type: 'google-form', label: '구글폼 자동입력', cta: '바로 응모' };
  if (/form\.naver\.com|naver\.me|office\.naver\.com/i.test(url)) return { type: 'naver-form', label: '네이버폼 자동입력', cta: '바로 응모' };
  if (/moaform\.com|walla\.my|smore\.im|typeform\.com|surveymonkey|tally\.so|survey|poll/i.test(url)) {
    return { type: 'survey', label: '설문폼 자동입력', cta: '바로 응모' };
  }
  if (/coupang\.com|link\.coupang\.com/i.test(url)) return { type: 'shop', label: '쿠팡 직행', cta: '쿠팡 바로가기' };
  if (/aliexpress\.com|s\.click\.aliexpress\.com/i.test(url)) return { type: 'shop', label: '알리 직행', cta: '알리 바로가기' };
  if (/amazon\.(?:com|co\.jp)|amzn\.to/i.test(url)) return { type: 'shop', label: '아마존 직행', cta: '아마존 바로가기' };
  if (/smartstore\.naver\.com|brand\.naver\.com|shopping\.naver\.com|mkt\.shopping\.naver\.com/i.test(url)) {
    return { type: 'shop', label: '네이버 직행', cta: '네이버 바로가기' };
  }
  if (/gmarket\.co\.kr|auction\.co\.kr|11st\.co\.kr|ssg\.com|lotteon\.com|compuzone\.co\.kr|danawa\.com|apple\.com|samsung\.com|store\.steampowered\.com|store\.epicgames\.com|29cm\.co\.kr|musinsa\.com|talkstore\.kakao\.com|gift\.kakao\.com|iherb\.com/i.test(url)) {
    return { type: 'shop', label: '쇼핑몰 직행', cta: '상품 바로가기' };
  }
  return { type: 'event-page', label: '외부 바로가기', cta: '바로 가기' };
}

// 제목에 여러 상품·가격이 묶인 모음글(예: 벤션 65W($22) 22.5W($9), 이불($66) 전기요(46,159원))인지 판별
export function isMultiProductTitle(title = '') {
  const usdPrices = title.match(/\$\s*\d+(?:\.\d+)?/g) || [];
  const krwPrices = title.match(/\d{1,3}(?:,\d{3})+\s*원|\d+(?:\.\d+)?\s*만\s*원?/g) || [];
  if (usdPrices.length >= 2) return true;
  if (usdPrices.length >= 1 && krwPrices.length >= 1 && !/약\s*\d/.test(title)) return true;
  if (krwPrices.length >= 2 && !/정가|할인|적립|페이백|캐시백|체감|최대|이상|권/.test(title)) return true;
  if (/^\[\s*[^\]]*\+[^\]]*\]/.test(title)) return true;
  if (/,\s*[A-Z]{3,}\s+[A-Z0-9]{2,}/i.test(title) && /\(\$/.test(title)) return true; // 예: MIJIA S301($14), MIJIA H501
  return false;
}

const TITLE_SHOP_GUARDS = [
  { titleRe: /[\[(]\s*(?:지마켓|G마켓)\s*[\])]/i, hostRe: /gmarket\.co\.kr/i },
  { titleRe: /[\[(]\s*옥션\s*[\])]/i, hostRe: /auction\.co\.kr/i },
  { titleRe: /[\[(]\s*11번가\s*[\])]/i, hostRe: /11st\.co\.kr/i },
  { titleRe: /[\[(]\s*쿠팡\s*[\])]/i, hostRe: /coupang\.com/i },
  { titleRe: /[\[(]\s*(?:(?:미|일)아?마존|amazon(?:\.jp)?)\s*[\])]/i, hostRe: /amazon\.|amzn\.to/i },
  { titleRe: /[\[(]\s*알리(?:익스프레스|단독|특가)?\s*[\])]/i, hostRe: /aliexpress\.com/i },
  { titleRe: /[\[(]\s*네이버(?:쇼핑|스토어)?\s*[\])]/i, hostRe: /naver\.com|naver\.me/i },
  { titleRe: /[\[(]\s*(?:카카오톡딜|톡딜|카카오선물하기|카카오)\s*[\])]/i, hostRe: /kakao\.com|kakaocorp\.com/i },
  { titleRe: /[\[(]\s*오늘의집\s*[\])]/i, hostRe: /ohou\.se|bucketplace/i },
  { titleRe: /[\[(]\s*롯데온\s*[\])]/i, hostRe: /lotteon\.com/i },
  { titleRe: /[\[(]\s*SSG\s*[\])]/i, hostRe: /ssg\.com/i },
  { titleRe: /[\[(]\s*아이허브\s*[\])]/i, hostRe: /iherb\.com/i },
  { titleRe: /[\[(]\s*무신사\s*[\])]/i, hostRe: /musinsa\.com/i },
  { titleRe: /[\[(]\s*컴퓨존\s*[\])]/i, hostRe: /compuzone\.co\.kr/i },
  { titleRe: /[\[(]\s*올리브영\s*[\])]/i, hostRe: /oliveyoung\.co\.kr/i },
  { titleRe: /[\[(]\s*하이마트\s*[\])]/i, hostRe: /e-himart\.co\.kr/i },
];

const SHORT_LINK_HOST_RE = /^https?:\/\/(?:www\.)?(?:bit\.ly|vo\.la|han\.gl|t\.co|linktr\.ee)\//i;

function isUsableEntryUrl(raw) {
  if (!raw || /[…\u2026]|\.{3}/.test(raw)) return false; // 말줄임표로 잘린 깨진 URL 차단
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    if (IGNORED_HOST_RE.test(u.hostname)) return false;
    if (ASSET_EXT_RE.test(u.pathname)) return false;
    if (/\/sharer|\/intent\/tweet|\/share\?/i.test(u.pathname + u.search)) return false;
    // 쇼핑몰 루트 홈페이지(예: https://www.aliexpress.com/)는 상품 링크가 아니므로 차단
    const isRoot = !u.pathname || u.pathname === '/';
    if (isRoot && !u.search && /(?:aliexpress|coupang|gmarket|auction|11st|amazon|naver|lotteon|ssg|iherb|danawa)/i.test(u.hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// 추출된(또는 기존 캐시된) entryUrl이 실제 해당 게시글 상품/이벤트와 일치하는지 엄격 검증
export function isValidEntryUrlForItem(item, rawUrl) {
  if (!rawUrl) return false;
  if (!isUsableEntryUrl(rawUrl)) return false;
  const title = item.title || '';
  const { type } = classifyOutboundUrl(rawUrl);

  // 여러 상품이 묶인 모음글에 단일 쇼핑몰 링크를 걸면 엉뚱한 상품으로 가므로 차단 (원문 열기 유도)
  if (type === 'shop' && isMultiProductTitle(title)) return false;

  // 쿠팡 브랜드관 사이드바 광고(예: shop.coupang.com/belkin)가 제목과 무관한 글에 붙는 현상 차단
  const coupangBrand = rawUrl.match(/shop\.coupang\.com\/([a-z0-9_-]+)/i);
  if (coupangBrand) {
    const slug = coupangBrand[1].toLowerCase();
    const titleLower = title.toLowerCase();
    const knownBrandMap = { belkin: /벨킨|belkin/, apple: /애플|apple|아이폰|아이패드|에어팟|맥북|워치/ };
    if (knownBrandMap[slug] && !knownBrandMap[slug].test(titleLower)) return false;
    if (!knownBrandMap[slug] && !titleLower.includes(slug) && !/쿠팡/.test(title)) return false;
  }

  // 제목에 [지마켓], [일마존], [카카오톡딜], (오늘의집) 등 쇼핑몰이 명시됐는데 엉뚱한 쇼핑몰/외부 브랜드 도메인으로 가는 경우 차단
  for (const g of TITLE_SHOP_GUARDS) {
    if (g.titleRe.test(title)) {
      if (['google-form', 'naver-form', 'survey'].includes(type)) break;
      if (!g.hostRe.test(rawUrl) && !SHORT_LINK_HOST_RE.test(rawUrl)) return false;
    }
  }

  return true;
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

// 가시 텍스트(…로 잘림)가 아닌 실제 <a href="..."> 속성에서 우선 추출
function extractUrlsFromHtml(chunk) {
  if (!chunk) return [];
  const out = [];
  for (const m of chunk.matchAll(/href=["']([^"']+)["']/gi)) {
    const raw = decodeEntities(m[1]).trim();
    if (!/^https?:\/\//i.test(raw)) continue;
    const url = normalizeUrl(raw.replace(/[.,;!?]+$/, ''));
    if (isUsableEntryUrl(url)) out.push(url);
  }
  // <a> 태그 없이 본문에 순수 텍스트로 적힌 URL 보완 (잘림 없는 경우만)
  if (!out.length) {
    const stripped = decodeEntities(chunk.replace(/<[^>]+>/g, ' '));
    for (const m of stripped.matchAll(/https?:\/\/[^\s"'<>()]+/gi)) {
      const url = normalizeUrl(m[0].replace(/[.,;!?]+$/, ''));
      if (isUsableEntryUrl(url)) out.push(url);
    }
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

function decodePpomppuTargets(chunk) {
  const out = [];
  for (const m of (chunk || '').matchAll(/target=([A-Za-z0-9+/=_-]{12,})&(?:amp;)?encode=on/gi)) {
    try {
      const decoded = Buffer.from(decodeURIComponent(m[1]), 'base64').toString('utf-8').trim();
      const url = normalizeUrl(decoded);
      if (isUsableEntryUrl(url)) out.push(url);
    } catch {
      // ignore
    }
  }
  return out;
}

function parsePpomppuDetail(html) {
  const ended = detectEndedInHtml(html);
  // 사이드바/상단 광고 배너(shop.coupang.com/belkin 등)를 절대 읽지 않도록 본문 + 원문 공식 링크 영역으로 엄격 제한!
  const headerLinkArea = (html.match(/class="(?:wordfix|topTitle-link)[^"]*"[\s\S]{0,1200}/gi) || []).join('\n');
  const bodyMatch = html.match(/<!--DCM_BODY-->([\s\S]*?)<!--\/DCM_BODY-->/i);
  const body = bodyMatch ? bodyMatch[1] : '';

  const headerUrls = [...decodePpomppuTargets(headerLinkArea), ...extractUrlsFromHtml(headerLinkArea)];
  const bodyUrls = [...decodePpomppuTargets(body), ...extractUrlsFromHtml(body)];
  const allUrls = [...new Set([...headerUrls, ...bodyUrls])];

  // 본문에 서로 다른 쇼핑몰 상품 링크가 3개 이상이면 모음글 → 단일 직행 링크 추출 안 함 (원문으로 연결!)
  const distinctShopUrls = new Set(allUrls.filter((u) => classifyOutboundUrl(u).type === 'shop'));
  const urls = distinctShopUrls.size >= 3 ? [] : allUrls;

  const thumb = extractFirstProductImage(body);
  return { urls, thumb, ended };
}

function parseClienDetail(html) {
  const ended = detectEndedInHtml(html) || /class="[^"]*sold_out[^"]*"/i.test(html);
  const sections = [
    ...(html.match(/<div class="attached_link"[\s\S]*?<\/div>/gi) || []),
    ...(html.match(/<div class="post_article"[\s\S]*?<\/div>\s*<\/div>/gi) || []),
  ];
  const joined = sections.join('\n');
  const allUrls = extractUrlsFromHtml(joined);
  const distinctShopUrls = new Set(allUrls.filter((u) => classifyOutboundUrl(u).type === 'shop'));
  return { urls: distinctShopUrls.size >= 3 ? [] : allUrls, thumb: extractFirstProductImage(joined), ended };
}

function parseRuliwebDetail(html) {
  const ended = detectEndedInHtml(html);
  const sections = [
    ...(html.match(/<div class="source_url[^"]*"[\s\S]*?<\/div>/gi) || []),
    ...(html.match(/<div class="view_content[\s\S]*?<\/div>\s*<\/div>/gi) || []),
  ];
  const joined = sections.join('\n');
  const allUrls = extractUrlsFromHtml(joined);
  const distinctShopUrls = new Set(allUrls.filter((u) => classifyOutboundUrl(u).type === 'shop'));
  return { urls: distinctShopUrls.size >= 3 ? [] : allUrls, thumb: extractFirstProductImage(joined), ended };
}

function parseDealbadaDetail(html) {
  const ended = detectEndedInHtml(html);
  const sections = [
    ...(html.match(/<section id="bo_v_link"[\s\S]*?<\/section>/gi) || []),
    ...(html.match(/<div id="bo_v_con"[\s\S]*?<\/div>/gi) || []),
  ];
  const joined = sections.join('\n');
  const allUrls = extractUrlsFromHtml(joined);
  const distinctShopUrls = new Set(allUrls.filter((u) => classifyOutboundUrl(u).type === 'shop'));
  return { urls: distinctShopUrls.size >= 3 ? [] : allUrls, thumb: extractFirstProductImage(joined), ended };
}

function parseCoolenjoyDetail(html) {
  const ended = detectEndedInHtml(html);
  const sections = [
    ...(html.match(/<section id="bo_v_link"[\s\S]*?<\/section>/gi) || []),
    ...(html.match(/<div id="bo_v_con"[\s\S]*?<\/div>/gi) || []),
    ...(html.match(/<div class="view-content[\s\S]*?<\/div>/gi) || []),
  ];
  const joined = sections.join('\n');
  const allUrls = extractUrlsFromHtml(joined);
  const distinctShopUrls = new Set(allUrls.filter((u) => classifyOutboundUrl(u).type === 'shop'));
  const thumb = extractFirstProductImage(joined);
  return { urls: distinctShopUrls.size >= 3 ? [] : allUrls, thumb, ended };
}

function parseEventsKrDetail(html) {
  const ended = detectEndedInHtml(html);
  // footer(ChatGPT 요약 버튼 등) 이전 본문 영역만 엄격 추출
  const beforeFooter = html.split(/<footer\b/i)[0] || html;
  const mainMatch = beforeFooter.match(/<main[\s\S]*?<\/main>/i) || beforeFooter.match(/<div class="container[\s\S]*$/i);
  const chunk = mainMatch ? mainMatch[0] : beforeFooter;
  return { urls: extractUrlsFromHtml(chunk), thumb: extractFirstProductImage(chunk), ended };
}

async function extractDetailForItem(item) {
  const preferShop = Boolean(item.isHotTechDeal && !item.isGifticon);
  let parsed = { urls: [], thumb: '', ended: false };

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

  const validUrls = (parsed.urls || []).filter((u) => isValidEntryUrlForItem(item, u));
  let linkInfo = null;
  if (validUrls.length) {
    validUrls.sort((a, b) => scoreCandidateUrl(b, preferShop) - scoreCandidateUrl(a, preferShop));
    const best = validUrls[0];
    const info = classifyOutboundUrl(best);
    linkInfo = { entryUrl: best, formType: info.type, formLabel: info.label, entryCta: info.cta };
  }

  return { linkInfo, thumb: parsed.thumb || '', ended: Boolean(parsed.ended) };
}

export async function enrichEntryLinks(items, { maxLookups = 35 } = {}) {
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
