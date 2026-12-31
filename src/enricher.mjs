import { readPageText } from './ai_summary.mjs';
import { decodeEntities, fetchWithRetry as fetchPage, normalizeUrl, sanitizeThumbnailUrl } from './utils.mjs';

export const LINK_SCHEMA_VERSION = 5;
// 모음글 하위 상품 가격 판별 버전. 이보다 낮은 버전으로 저장된 가격은 버리고 다시 읽음
export const SUB_PRICE_VERSION = 2;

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
  if (/smartstore\.naver\.com|brand\.naver\.com|shopping\.naver\.com|mkt\.shopping\.naver\.com|shoppinglive\.naver\.com/i.test(url)) {
    return { type: 'shop', label: '네이버 직행', cta: '네이버 바로가기' };
  }
  if (/gmarket\.co\.kr|auction\.co\.kr|11st\.co\.kr|ssg\.com|lotteon\.com|compuzone\.co\.kr|danawa\.com|apple\.com|samsung\.com|store\.steampowered\.com|store\.epicgames\.com|29cm\.co\.kr|musinsa\.com|talkstore\.kakao\.com|gift\.kakao\.com|store\.ohou\.se|ohou\.se|iherb\.com|oliveyoung\.co\.kr|\/\/oy\.run\/|e-himart\.co\.kr/i.test(url)) {
    return { type: 'shop', label: '쇼핑몰 직행', cta: '상품 바로가기' };
  }
  return { type: 'event-page', label: '외부 바로가기', cta: '바로 가기' };
}

const DIRECT_PRODUCT_URL_RE = /(?:\/item\/\d+|\/dp\/[A-Z0-9]+|\/gp\/product\/|\/goods\/\d+|\/products\/\d+|goodscode=\d+|itemNo=|\/vp\/products\/|product\/detail|productNo=)/i;
const COUPON_LABEL_RE = /(?:쿠폰|할인\s*코드|코드\s*다운|알급날\s*코드|프로모션\s*코드|카드\s*할인|혜택\s*받기|쿠폰\s*받기|다운로드|기획전|행사\s*페이지|적립\s*신청)/i;
const COUPON_URL_RE = /(?:coupon|voucher|promotion|benefit|discount|event_coupon|\/plan\/|\/exhibition\/|\/promotion\/)/i;
const SNS_HOST_RE = /(?:instagram\.com|pf\.kakao\.com|open\.kakao\.com|blog\.naver\.com|cafe\.naver\.com|x\.com|twitter\.com|threads\.net|facebook\.com)/i;
const VIDEO_REF_HOST_RE = /(?:youtube\.com|youtu\.be|prod\.danawa\.com|search\.danawa\.com)/i;

// 링크 역할 분류: form(응모폼) / coupon(쿠폰·코드) / shop(상품) / sns(SNS) / ref(리뷰·참고) / event(외부 이벤트)
export function classifyLinkRole(url, label = '', { isTechDeal = false } = {}) {
  const { type } = classifyOutboundUrl(url);
  if (['google-form', 'naver-form', 'survey'].includes(type)) return 'form';
  if (COUPON_LABEL_RE.test(label) && !DIRECT_PRODUCT_URL_RE.test(url)) return 'coupon';
  if (COUPON_URL_RE.test(url) && !DIRECT_PRODUCT_URL_RE.test(url)) return 'coupon';
  if (VIDEO_REF_HOST_RE.test(url)) return isTechDeal ? 'ref' : 'sns';
  if (SNS_HOST_RE.test(url)) return 'sns';
  if (type === 'shop') return 'shop';
  return 'event';
}

// 제목에 여러 상품·가격이 묶인 모음글인지 판별 (500만개, 2만mAh 등 수량/용량 오탐 차단)
export function isMultiProductTitle(rawTitle = '') {
  // "(15,180원/3만무배)", "(8,900원/4,000원)"의 뒤쪽은 배송비라서 상품 가격으로 세지 않음
  const title = String(rawTitle || '').replace(/(\d\s*원?)\s*\/\s*(?:\d{1,2}(?:\.\d)?\s*만\s*원?\s*(?:이상)?\s*무(?:료|배)[^)]*|\d{1,2}(?:,\d{3})\s*원?)\s*\)/g, '$1)');
  const usdPrices = title.match(/\$\s*\d+(?:\.\d+)?/g) || [];
  const krwPrices = title.match(/\d{1,3}(?:,\d{3})+\s*원|\d{1,3}(?:\.\d+)?\s*만\s*원?(?!\s*(?:개|명|건|회|팩|매|입|원대|이상|mAh|mah|보배|\(\s*\$))/gi) || [];
  if (usdPrices.length >= 2) return true;
  if (usdPrices.length >= 1 && krwPrices.length >= 1 && !/약\s*\d/.test(title)) return true;
  if (krwPrices.length >= 2 && !/정가|할인|적립|페이백|캐시백|체감|최대|이상|권/.test(title)) return true;
  if (/^\[\s*[^\]]*\+[^\]]*\]/.test(title)) return true;
  // 뒤가 잘린 모음글 제목: "A(15,689원), B 6팩..."
  if (usdPrices.length + krwPrices.length >= 1 && /(?:원|\$\s*[\d.]+)\s*\)?\s*,\s*[^,\d\s][^,]*(?:\.{3}|…)\s*$/.test(title)) return true;
  if (/,\s*[A-Z]{3,}\s+[A-Z0-9]{2,}/i.test(title) && /\(\$/.test(title)) return true;
  if (/(?:\d+\s*종|모음전?)\b/.test(title) && (usdPrices.length >= 1 || krwPrices.length >= 1)) return true;
  return false;
}

const TITLE_SHOP_GUARDS = [
  { titleRe: /(?:^|[\[(])\s*(?:지마켓|G마켓)\s*[\])]/i, hostRe: /gmarket\.co\.kr/i },
  { titleRe: /(?:^|[\[(])\s*옥션\s*[\])]/i, hostRe: /auction\.co\.kr/i },
  { titleRe: /(?:^|[\[(])\s*11번가\s*[\])]/i, hostRe: /11st\.co\.kr/i },
  { titleRe: /(?:^|[\[(])\s*쿠팡\s*[\])]/i, hostRe: /coupang\.com/i },
  { titleRe: /(?:^|[\[(])\s*(?:(?:미|일)아?마존|amazon(?:\.jp)?)\s*[\])]/i, hostRe: /amazon\.|amzn\.to/i },
  { titleRe: /(?:^|[\[(])\s*알리(?:익스프레스|단독|특가)?\s*[\])]/i, hostRe: /aliexpress\.com/i },
  { titleRe: /(?:^|[\[(])\s*네이버(?:쇼핑|스토어)?\s*[\])]/i, hostRe: /naver\.com|naver\.me/i },
  { titleRe: /(?:^|[\[(])\s*(?:카카오톡딜|톡딜|카카오선물하기|카카오)\s*[\])]/i, hostRe: /kakao\.com|kakaocorp\.com/i },
  { titleRe: /(?:^|[\[(])\s*오늘의집\s*[\])]/i, hostRe: /ohou\.se|bucketplace/i },
  { titleRe: /(?:^|[\[(])\s*롯데온\s*[\])]/i, hostRe: /lotteon\.com/i },
  { titleRe: /(?:^|[\[(])\s*SSG\s*[\])]/i, hostRe: /ssg\.com/i },
  { titleRe: /(?:^|[\[(])\s*아이허브\s*[\])]/i, hostRe: /iherb\.com/i },
  { titleRe: /(?:^|[\[(])\s*무신사\s*[\])]/i, hostRe: /musinsa\.com/i },
  { titleRe: /(?:^|[\[(])\s*컴퓨존\s*[\])]/i, hostRe: /compuzone\.co\.kr/i },
  { titleRe: /(?:^|[\[(])\s*올리브영\s*[\])]/i, hostRe: /oliveyoung\.co\.kr|\/\/oy\.run\//i },
  { titleRe: /(?:^|[\[(])\s*하이마트\s*[\])]/i, hostRe: /e-himart\.co\.kr/i },
];

const SHORT_LINK_HOST_RE = /^https?:\/\/(?:www\.)?(?:bit\.ly|vo\.la|han\.gl|t\.co|linktr\.ee)\//i;

function isUsableEntryUrl(raw) {
  if (!raw || /[…\u2026]|\.{3}/.test(raw)) return false;
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    if (IGNORED_HOST_RE.test(u.hostname)) return false;
    if (ASSET_EXT_RE.test(u.pathname)) return false;
    if (/\/sharer|\/intent\/tweet|\/share\?/i.test(u.pathname + u.search)) return false;
    const isRoot = !u.pathname || u.pathname === '/';
    if (isRoot && !u.search && /(?:aliexpress|coupang|gmarket|auction|11st|amazon|naver|lotteon|ssg|iherb|danawa)/i.test(u.hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// 추출된(또는 기존 캐시된) URL이 게시글과 도메인·광고 충돌이 없는지 검증
export function isValidEntryUrlForItem(item, rawUrl, { allowMultiProduct = false, role = '' } = {}) {
  if (!rawUrl) return false;
  if (!isUsableEntryUrl(rawUrl)) return false;
  const title = item.title || '';
  const { type } = classifyOutboundUrl(rawUrl);
  const resolvedRole = role || classifyLinkRole(rawUrl, '', { isTechDeal: Boolean(item.isHotTechDeal || item.isTech) });

  // 단일 entryUrl 검증 시에는 모음글에 단일 쇼핑몰 링크가 걸리지 않도록 차단 (subLinks는 allowMultiProduct=true로 허용)
  if (!allowMultiProduct && type === 'shop' && isMultiProductTitle(title)) return false;

  // 쿠팡 브랜드관 사이드바 광고(예: shop.coupang.com/belkin)가 제목과 무관한 글에 붙는 현상 차단
  const coupangBrand = rawUrl.match(/shop\.coupang\.com\/([a-z0-9_-]+)/i);
  if (coupangBrand) {
    const slug = coupangBrand[1].toLowerCase();
    const titleLower = title.toLowerCase();
    const knownBrandMap = { belkin: /벨킨|belkin/, apple: /애플|apple|아이폰|아이패드|에어팟|맥북|워치/ };
    if (knownBrandMap[slug] && !knownBrandMap[slug].test(titleLower)) return false;
    if (!knownBrandMap[slug] && !titleLower.includes(slug) && !/쿠팡/.test(title)) return false;
  }

  // 제목에 [지마켓], [일마존], [카카오톡딜], (오늘의집) 등 쇼핑몰이 명시됐는데 엉뚱한 쇼핑몰/브랜드 도메인으로 가는 경우 차단
  for (const g of TITLE_SHOP_GUARDS) {
    if (g.titleRe.test(title)) {
      if (['form', 'ref'].includes(resolvedRole)) break;
      if (!g.hostRe.test(rawUrl) && !SHORT_LINK_HOST_RE.test(rawUrl)) return false;
    }
  }

  return true;
}

const GENERIC_ANCHOR_RE = /^(?:바로가기|상품\s*바로가기|구매\s*바로가기|링크|클릭|여기|이동|구매|구매하기|구매링크|상품링크|보러가기|상세보기|더보기|확인|참여|응모|신청|다운로드|다운받기|알뜰마트|천원마트|코인딜|기획전|할인전|스토어|브랜드관|쿠폰함|홈|메인|download|link|click|url|here)$/i;
const DECOR_EDGE_RE = /^[\s\-=><»›➢➤➔→←▶▷►●•★☆※👉🔗·:|/]+|[\s\-=><»›➢➤➔→←▶▷►●•★☆※👉🔗·:|/]+$/g;

export function cleanAnchorLabel(raw = '') {
  const rawStr = String(raw || '');
  // 태그를 지운 뒤에도 속성 조각이 남으면 깨진 라벨 (<span style="..."> 안의 정상 상품명은 살림)
  if (/(?:class|href|style|target)\s*=\s*["']/i.test(rawStr.replace(/<[^>]+>/g, ' '))) return '';
  let s = decodeEntities(rawStr.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .replace(/^\s*(?:보기|구매)\s*[>»➔→]{2,}\s*/, '')
    .replace(DECOR_EDGE_RE, '')
    .replace(/^(?:상품\s*바로가기|구매\s*바로가기|바로가기\s*링크|바로가기|가기|구매\s*링크|상품\s*링크|링크|구매하기|보러가기|클릭)\s*[:>\-»›➢➤➔→★☆·]*\s*/i, '')
    .replace(/\s*[:>\-»›➢➤➔→★☆·]*\s*(?:상품\s*바로가기|구매\s*바로가기|바로가기\s*링크|바로가기|구매\s*링크|상품\s*링크|링크|보러가기|클릭)\s*[:>\-»›➢➤➔→★☆·]*$/gi, '')
    .replace(/\s*[★☆➢➤➔→]{1,}\s*(?:바로가기|알급날|링크|클릭)?\s*[★☆➢➤➔→]*$/g, '')
    .replace(DECOR_EDGE_RE, '')
    .trim();
  // 반복 접두/접미 잔여물 1회 추가 제거 (예: "★★ 바로가기 ➢➢➢")
  s = s
    .replace(/\s*(?:바로가기|상품\s*바로가기|링크)\s*$/i, '')
    .replace(DECOR_EDGE_RE, '')
    .trim();
  if (!s || /^https?:\/\//i.test(s) || /^www\./i.test(s)) return '';
  if (s.length < 2 || GENERIC_ANCHOR_RE.test(s)) return '';
  return s.length > 46 ? `${s.slice(0, 45).trim()}…` : s;
}

function extractPriceHint(text = '') {
  const s = decodeEntities(String(text || '').replace(/<[^>]+>/g, ' '));
  const usd = s.match(/\$\s*\d{1,4}(?:,\d{3})*(?:\.\d{1,2})?/);
  if (usd) return usd[0].replace(/\s+/g, '');
  const krw = s.match(/\d{1,3}(?:,\d{3})+\s*원/);
  if (krw) return krw[0].replace(/\s+/g, '');
  const man = s.match(/(\d{1,3}(?:\.\d+)?)\s*만\s*(원?)(?!\s*(?:개|명|건|회|팩|매|입|원대|이상|mAh|mah|g|kg|ml|w))/i);
  if (man && Number(man[1]) > 0 && Number(man[1]) < 300) {
    return `${man[1]}만${man[2] || ''}`;
  }
  return '';
}

// 가격 밀림(+1 오매칭) 원천 차단:
// 1) 링크 텍스트/같은 줄에 명시된 가격
// 2) 링크 바로 윗줄에 같은 상품명 키워드와 함께 적힌 가격
// 3) 링크 아래쪽에서 '최종가/체감가/할인가/결제가'로 명시된 가격만 추출 (다음 상품의 무라벨 가격은 절대 가져오지 않음)
const FINAL_PRICE_RE = /(?:최종\s*(?:가|금액|[:=])|체감\s*(?:가|[:=])|할인가|결제가|적용가|실구매가)/;
const plainLine = (raw = '') => decodeEntities(raw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const isFinalPriceLine = (raw) => {
  const plain = plainLine(raw);
  return FINAL_PRICE_RE.test(plain) && Boolean(extractPriceHint(plain));
};

// 글마다 "가격 다음 링크" / "링크 다음 가격" 순서가 달라 한 칸씩 밀릴 수 있음. 글 전체에서 순서를 정하고, 애매하면 가격을 붙이지 않음
function detectPriceLayout(lines) {
  const linkIdx = lines
    .map((l, i) => (/href=/i.test(l) && !/scrap_bx/i.test(l) && !COUPON_LABEL_RE.test(plainLine(l)) ? i : -1))
    .filter((i) => i >= 0);
  if (!linkIdx.length) return 'none';
  const before = lines.slice(0, linkIdx[0]).some(isFinalPriceLine);
  const after = lines.slice(linkIdx[linkIdx.length - 1] + 1).some(isFinalPriceLine);
  if (before === after) return 'none';
  return before ? 'before' : 'after';
}

function extractBlockDealPrice(lines, startIdx, anchorText, lineWithoutAnchors, layout) {
  const direct =
    extractPriceHint(anchorText) ||
    (/(?:할인|코드|쿠폰|기본가|정가)/.test(lineWithoutAnchors) ? '' : extractPriceHint(lineWithoutAnchors));
  if (direct) return direct;

  // 바로 윗줄(이전 링크 없을 때)에 상품명 키워드가 겹치면서 가격이 적힌 경우 (예: "오발 대왕발16번지 10개 (10,360원)" 다음 줄에 링크)
  if (startIdx > 0) {
    const prevRaw = lines[startIdx - 1];
    if (!/href=/i.test(prevRaw)) {
      const prevPlain = decodeEntities(prevRaw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
      const prevPrice = extractPriceHint(prevPlain);
      if (prevPrice && !/(?:할인|코드|쿠폰|기본가|정가)/.test(prevPlain)) {
        const aToks = tokenizeKeywords(anchorText);
        const prevLow = prevPlain.toLowerCase();
        if (aToks.some((t) => prevLow.includes(t))) return prevPrice;
      }
    }
  }

  if (layout === 'none') return '';
  const step = layout === 'before' ? -1 : 1;
  const found = [];
  let scanned = 0;
  for (let j = startIdx + step; j >= 0 && j < lines.length && scanned < 30; j += step) {
    const rawLine = lines[j];
    const plain = decodeEntities(rawLine.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (!plain) continue;
    // 다음 상품 링크가 나오면 현재 상품 블록 종료 (쿠폰 다운로드 줄은 건너뜀)
    if (/href=/i.test(rawLine) && !COUPON_LABEL_RE.test(plain)) break;
    scanned++;

    const p = extractPriceHint(plain);
    if (!p) continue;
    if (FINAL_PRICE_RE.test(plain)) found.push(p);
  }
  // 옵션(4팩/6팩)마다 최종가가 따로 있으면 가장 싼 값에 "~"를 붙임. 통화가 섞이면 표시하지 않음
  const uniq = [...new Set(found)];
  if (uniq.length <= 1) return uniq[0] || '';
  if (new Set(uniq.map((p) => p.startsWith('$'))).size > 1 || uniq.some((p) => /만/.test(p))) return '';
  const num = (p) => Number(p.replace(/[^\d.]/g, ''));
  return `${uniq.sort((a, b) => num(a) - num(b))[0]}~`;
}

function decodePpomppuHref(rawHref) {
  const m = rawHref.match(/target=([A-Za-z0-9+/=_-]{12,})&(?:amp;)?encode=on/i);
  if (!m) return normalizeUrl(rawHref.replace(/[.,;!?]+$/, ''));
  try {
    const decoded = Buffer.from(decodeURIComponent(m[1]), 'base64').toString('utf-8').trim();
    return normalizeUrl(decoded.replace(/[.,;!?]+$/, ''));
  } catch {
    return '';
  }
}

// HTML에서 각 링크를 실제 <a href> + 주변 줄 문맥(라벨·가격)과 함께 추출
function extractCandidatesFromHtml(chunk, { fromHeader = false, decodePpomppu = false } = {}) {
  if (!chunk) return [];
  const cleaned = chunk
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(?:br|\/p|\/div|\/li|\/tr|\/h[1-6])[^>]*>/gi, '\n');

  const lines = cleaned.split('\n');
  const out = [];
  const priceLayout = detectPriceLayout(lines);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!/href=/i.test(line)) continue;

    // 뽐뿌 자동 생성 상단 프리뷰 박스(scrap_bx_href)는 본문이 아닌 헤더 출처로 태깅
    const isScrapBox = /class=["'][^"']*scrap_bx_href/i.test(line);

    const anchorRe = /<a\b[^>]*href=["']?([^"'\s>]+)["']?[^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = anchorRe.exec(line)) !== null) {
      const rawHref = decodeEntities(m[1]).trim();
      if (!/^https?:\/\//i.test(rawHref)) continue;
      const url = decodePpomppu ? decodePpomppuHref(rawHref) : normalizeUrl(rawHref.replace(/[.,;!?]+$/, ''));
      if (!isUsableEntryUrl(url)) continue;

      const rawAnchorInner = m[2] || '';
      const anchorText = cleanAnchorLabel(rawAnchorInner);

      // 같은 줄에서 링크 앞/뒤 텍스트 및 바로 위·아래 1~2줄에서 문맥/가격 보완
      const lineWithoutAnchors = decodeEntities(line.replace(/<a\b[\s\S]*?<\/a>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
      const prevLine = i > 0 ? decodeEntities(lines[i - 1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : '';
      const next1 = i + 1 < lines.length ? decodeEntities(lines[i + 1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : '';
      const next2 = i + 2 < lines.length ? decodeEntities(lines[i + 2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : '';

      let label = anchorText;
      if (!label) {
        const lineCandidate = cleanAnchorLabel(lineWithoutAnchors);
        if (lineCandidate && !/^(?:스토어\s*할인|코드|할인코드|옵션|배송비)/.test(lineCandidate)) {
          label = lineCandidate;
        }
      }
      if (!label && prevLine && !/https?:\/\//i.test(prevLine) && !/^(?:스토어\s*할인|코드|할인코드|▼|▲)/.test(prevLine)) {
        const prevCandidate = cleanAnchorLabel(prevLine);
        if (prevCandidate && prevCandidate.length <= 44) label = prevCandidate;
      }

      const contextText = [prevLine, lineWithoutAnchors, anchorText, next1].filter(Boolean).join(' ').slice(0, 220);
      const isCouponAnchor = COUPON_LABEL_RE.test(anchorText || lineWithoutAnchors);
      const priceHint = isCouponAnchor ? '' : extractBlockDealPrice(lines, i, anchorText, lineWithoutAnchors, priceLayout);

      out.push({
        url,
        label,
        contextText,
        priceHint,
        fromHeader: fromHeader || isScrapBox,
        hasHumanLabel: Boolean(label),
        isRawUrlAnchor: /^https?:\/\//i.test(decodeEntities(rawAnchorInner.replace(/<[^>]+>/g, '')).trim()),
      });
    }
  }

  // <a> 태그가 아예 없는 본문 텍스트 링크 보완 (말줄임 없는 온전한 URL만)
  if (!out.length) {
    const stripped = decodeEntities(cleaned.replace(/<[^>]+>/g, ' '));
    for (const m of stripped.matchAll(/https?:\/\/[^\s"'<>()]+/gi)) {
      const url = normalizeUrl(m[0].replace(/[.,;!?]+$/, ''));
      if (isUsableEntryUrl(url)) {
        out.push({
          url,
          label: '',
          contextText: stripped.slice(Math.max(0, m.index - 60), m.index + 80),
          priceHint: '',
          fromHeader,
          hasHumanLabel: false,
          isRawUrlAnchor: true,
        });
      }
    }
  }

  return out;
}

const OG_SITE_LOGO_RE = /(?:ppomppu\.co\.kr|ruliweb\.com|clien\.net|meeco\.kr|dealbada\.com|gigglehd\.com|events\.kr|danawa\.com)[^"']*(?:logo|default|og_image|og-image|share|common|icon|favicon|symbol)/i;

function extractMetaImage(html) {
  if (!html) return '';
  const patterns = [
    /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/gi,
  ];
  for (const re of patterns) {
    for (const m of html.matchAll(re)) {
      const raw = sanitizeThumbnailUrl(m[1]);
      if (!raw || BAD_THUMB_RE.test(raw) || OG_SITE_LOGO_RE.test(raw)) continue;
      return raw;
    }
  }
  return '';
}

function extractFirstProductImage(chunk, fullHtml = '') {
  if (chunk) {
    for (const m of chunk.matchAll(/<img[^>]+(?:data-lazy-src|data-src|data-original|src)=["']([^"']+)["']/gi)) {
      const raw = sanitizeThumbnailUrl(m[1]);
      if (!raw) continue;
      if (BAD_THUMB_RE.test(raw)) continue;
      return raw;
    }
  }
  return extractMetaImage(fullHtml);
}

function parsePpomppuDetail(html) {
  const ended = detectEndedInHtml(html);
  // 사이드바/상단 광고 배너(shop.coupang.com/belkin 등)를 절대 읽지 않도록 본문 + 원문 공식 링크 영역으로 엄격 제한
  const headerLinkArea = (html.match(/<[a-z]+[^>]*class="(?:wordfix|topTitle-link)[^"]*"[\s\S]{0,1200}/gi) || []).join('\n');
  const bodyMatch = html.match(/<!--DCM_BODY-->([\s\S]*?)<!--\/DCM_BODY-->/i);
  const body = bodyMatch ? bodyMatch[1] : '';

  const headerCands = extractCandidatesFromHtml(headerLinkArea, { fromHeader: true, decodePpomppu: true });
  const bodyCands = extractCandidatesFromHtml(body, { fromHeader: false, decodePpomppu: true });

  // 본문 맨 위에 뽐뿌가 자동 삽입한 헤더 URL 복제본(라벨 없는 날 URL)은 fromHeader로 표시
  const headerUrlSet = new Set(headerCands.map((c) => c.url));
  for (const c of bodyCands) {
    if (headerUrlSet.has(c.url) && c.isRawUrlAnchor && !c.hasHumanLabel) {
      c.fromHeader = true;
    }
  }

  const thumb = extractFirstProductImage(body, html);
  return { candidates: [...headerCands, ...bodyCands], thumb, ended };
}

function parseMeecoDetail(html) {
  // 작성자가 입력한 "상품 링크" 칸만 사용 (본문 하단·사이드 제휴 배너 제외)
  const row = (html.match(/<th>\s*상품\s*링크\s*<\/th>\s*<td>([\s\S]*?)<\/td>/i) || [])[1] || '';
  const a = row.match(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
  const candidates = [];
  if (a) {
    // 화면에 보이는 원래 상품 주소를 우선하고, 말줄임이면 링크의 tu(목적지) 값을 사용
    const shown = decodeEntities(a[2].replace(/<[^>]+>/g, '')).trim();
    const tu = (decodeEntities(a[1]).match(/[?&]tu=([^&]+)/) || [])[1];
    let raw = shown;
    if (!isUsableEntryUrl(raw)) {
      try { raw = tu ? decodeURIComponent(tu) : decodeEntities(a[1]); } catch { raw = ''; }
    }
    if (isUsableEntryUrl(raw)) candidates.push({ url: normalizeUrl(raw), label: '', contextText: '', priceHint: '', fromHeader: true, hasHumanLabel: false });
  }
  return { candidates, thumb: extractFirstProductImage((html.split(/rhymix_content xe_content">/i)[1] || '').slice(0, 6000), html), ended: detectEndedInHtml(row) };
}

function parseClienDetail(html) {
  const ended = detectEndedInHtml(html) || /class="[^"]*sold_out[^"]*"/i.test(html);
  const headerChunk = (html.match(/<div class="attached_link"[\s\S]*?<\/div>/gi) || []).join('\n');
  const bodyChunk = (html.match(/<div class="post_article"[\s\S]*?<\/div>\s*<\/div>/gi) || []).join('\n');
  const candidates = [
    ...extractCandidatesFromHtml(headerChunk, { fromHeader: true }),
    ...extractCandidatesFromHtml(bodyChunk, { fromHeader: false }),
  ];
  return { candidates, thumb: extractFirstProductImage(bodyChunk || headerChunk, html), ended };
}

function parseGigglehdDetail(html) {
  const bodyChunk = html.match(/<!--BeforeDocument[\s\S]*?<!--AfterDocument/i)?.[0] || '';
  return {
    candidates: extractCandidatesFromHtml(bodyChunk, { fromHeader: false }),
    thumb: extractFirstProductImage(bodyChunk, html),
    ended: detectEndedInHtml(html),
  };
}

function parseRuliwebDetail(html) {
  const ended = detectEndedInHtml(html);
  const headerChunk = (html.match(/<div class="source_url[^"]*"[\s\S]*?<\/div>/gi) || []).join('\n');
  const bodyChunk = (html.match(/<div class="view_content[\s\S]*?<\/div>\s*<\/div>/gi) || []).join('\n');
  const candidates = [
    ...extractCandidatesFromHtml(headerChunk, { fromHeader: true }),
    ...extractCandidatesFromHtml(bodyChunk, { fromHeader: false }),
  ];
  return { candidates, thumb: extractFirstProductImage(bodyChunk || headerChunk, html), ended };
}

function parseDealbadaDetail(html) {
  const ended = detectEndedInHtml(html);
  const headerChunk = (html.match(/<section id="bo_v_link"[\s\S]*?<\/section>/gi) || []).join('\n');
  const bodyChunk = (html.match(/<div id="bo_v_con"[\s\S]*?<\/div>/gi) || []).join('\n');
  const candidates = [
    ...extractCandidatesFromHtml(headerChunk, { fromHeader: true }),
    ...extractCandidatesFromHtml(bodyChunk, { fromHeader: false }),
  ];
  return { candidates, thumb: extractFirstProductImage(bodyChunk || headerChunk, html), ended };
}

function parseEventsKrDetail(html) {
  const ended = detectEndedInHtml(html);
  const beforeFooter = html.split(/<footer\b/i)[0] || html;
  const mainMatch = beforeFooter.match(/<main[\s\S]*?<\/main>/i) || beforeFooter.match(/<div class="container[\s\S]*$/i);
  const chunk = mainMatch ? mainMatch[0] : beforeFooter;
  return {
    candidates: extractCandidatesFromHtml(chunk, { fromHeader: false }),
    thumb: extractFirstProductImage(chunk, html),
    ended,
    info: {
      winners: decodeEntities((html.match(/총\s*당첨자\s*[:：]\s*<strong>([^<]{1,20})<\/strong>/) || [])[1] || '').trim(),
      announce: decodeEntities((html.match(/발표일\s*[:：]\s*<strong>([^<]{1,24})<\/strong>/) || [])[1] || '').trim(),
    },
  };
}

// 상세 페이지에서 확인한 당첨 인원을 경품 요약에 반영
export function applyEventInfo(items) {
  for (const it of items) {
    if (!it.winners || !/^[\d,]+\s*(?:명|팀|분|개)?$/.test(it.winners)) continue;
    const count = /\d$/.test(it.winners) ? `${it.winners}명` : it.winners;
    if (/^0/.test(count) || /^(?:99|999|9,?999)(?!\d)/.test(count) || /추첨|선착순|전원/.test(it.prizeSummary || '')) continue;
    it.prizeSummary = [`${count} 추첨`, it.prizeSummary].filter(Boolean).join(' · ');
  }
}

function tokenizeKeywords(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !/^(?:특가|할인|무료|무배|배송|이벤트|응모|증정|쿠폰|최저가|코인딜|알리|네이버|쿠팡|지마켓|옥션|오늘의집|카카오톡딜)$/.test(w));
}

function contextOverlapScore(titleTokens, cand) {
  if (!titleTokens.length) return 0;
  const hay = `${cand.label || ''} ${cand.contextText || ''}`.toLowerCase();
  if (!hay.trim()) return 0;
  let hits = 0;
  for (const tk of titleTokens) {
    if (hay.includes(tk)) hits++;
  }
  return Math.min(36, hits * 12);
}

function scoreCandidate(cand, titleTokens, preferShop) {
  let score = 0;
  const role = cand.role;
  if (preferShop) {
    if (role === 'shop') score += 100;
    else if (role === 'event') score += 60;
    else if (role === 'coupon') score += 45;
    else if (role === 'form') score += 40;
    else score += 20;
  } else {
    if (role === 'form') score += 105;
    else if (role === 'event') score += 85;
    else if (role === 'sns') score += 75;
    else if (role === 'shop') score += 65;
    else if (role === 'coupon') score += 55;
    else score += 25;
  }
  if (cand.inBoth) score += 20;
  if (!cand.fromHeader) score += 8;
  if (cand.hasHumanLabel) score += 10;
  score += contextOverlapScore(titleTokens, cand);
  return score;
}

function defaultLabelForRole(role, url) {
  if (role === 'form') return /forms\.gle|docs\.google/i.test(url) ? '구글폼 응모하기' : /naver/i.test(url) ? '네이버폼 응모하기' : '응모 폼 열기';
  if (role === 'coupon') return '쿠폰·할인코드 받기';
  if (role === 'sns') {
    if (/instagram/i.test(url)) return '인스타그램 이벤트';
    if (/youtu/i.test(url)) return '유튜브 이벤트';
    if (/kakao/i.test(url)) return '카카오 채널';
    return 'SNS 안내 페이지';
  }
  if (role === 'ref') return /youtu/i.test(url) ? '유튜브 리뷰 보기' : /danawa/i.test(url) ? '다나와 스펙·가격' : '참고 링크';
  if (role === 'event') return '공식 이벤트 페이지';
  return '상품 바로가기';
}

// 4가지 패턴(모음글 / 단일상품+쿠폰 / 다단계 이벤트 / 단일링크) 통합 판정
export function resolveOutboundLinks(item, rawCandidates = []) {
  const isTechDeal = Boolean(item.isHotTechDeal || item.isTech);
  const preferShop = Boolean(item.isHotTechDeal && !item.isGifticon);
  const titleTokens = tokenizeKeywords(item.title || '');

  // 1) URL 단위 중복 병합 (가장 풍부한 라벨·가격·body 출처 보존)
  const byUrl = new Map();
  for (const raw of rawCandidates) {
    if (!raw?.url) continue;
    const role = classifyLinkRole(raw.url, raw.label || raw.contextText || '', { isTechDeal });
    if (!isValidEntryUrlForItem(item, raw.url, { allowMultiProduct: true, role })) continue;

    const prev = byUrl.get(raw.url);
    if (!prev) {
      byUrl.set(raw.url, {
        ...raw,
        role,
        seenHeader: Boolean(raw.fromHeader),
        seenBody: !raw.fromHeader,
      });
    } else {
      prev.seenHeader = prev.seenHeader || Boolean(raw.fromHeader);
      prev.seenBody = prev.seenBody || !raw.fromHeader;
      prev.fromHeader = prev.seenHeader && !prev.seenBody;
      prev.inBoth = prev.seenHeader && prev.seenBody;
      if ((raw.label || '').length > (prev.label || '').length) {
        prev.label = raw.label;
        prev.hasHumanLabel = true;
      }
      if (!prev.priceHint && raw.priceHint) prev.priceHint = raw.priceHint;
      if ((raw.contextText || '').length > (prev.contextText || '').length) prev.contextText = raw.contextText;
      // 쿠폰 라벨이 보강되면 역할 갱신
      prev.role = classifyLinkRole(prev.url, prev.label || prev.contextText || '', { isTechDeal });
    }
  }

  let list = [...byUrl.values()].map((c) => ({
    ...c,
    inBoth: Boolean(c.seenHeader && c.seenBody),
  }));

  if (!list.length) return { linkInfo: null, couponUrl: '', subLinks: [] };

  // 2) 헤더 링크 오염 차단: 본문에 서로 다른 상품 링크가 2개 이상인데 헤더에만 떠 있는 다른 상품 링크는 폐기 (보조배터리→헤드셋 원천 방지)
  const bodyShopLinks = list.filter((c) => c.role === 'shop' && c.seenBody);
  if (bodyShopLinks.length >= 2) {
    list = list.filter((c) => !(c.role === 'shop' && !c.seenBody));
  }

  const shopLinks = list.filter((c) => c.role === 'shop');
  const couponLinks = list.filter((c) => c.role === 'coupon');
  const formLinks = list.filter((c) => c.role === 'form');
  const snsLinks = list.filter((c) => c.role === 'sns');
  const eventLinks = list.filter((c) => c.role === 'event');
  const refLinks = list.filter((c) => c.role === 'ref');

  const firstCoupon = couponLinks[0]?.url || '';

  // 패턴 ①: 진짜 다중 상품 모음글 — 제목 자체가 여러 상품/가격을 묶어 소개하는 경우에만 아코디언 생성!
  // 단일 상품 제목(예: "원스탑 4000W 멀티탭(2.2만)")은 본문에 옵션/관련상품 링크가 있어도 아코디언으로 바꾸지 않고 제목과 가장 일치하는 1개 상품으로 직행!
  const titleIsMulti = isMultiProductTitle(item.title || '');
  const isRoundup = titleIsMulti && shopLinks.length + eventLinks.length >= 2;
  if (isRoundup) {
    const labeledShops = shopLinks.filter((c) => c.hasHumanLabel);
    const subLinks = [];

    for (const c of labeledShops.slice(0, 12)) {
      const entry = { t: c.label, u: c.url, r: 'shop' };
      if (c.priceHint) entry.p = c.priceHint;
      subLinks.push(entry);
    }
    if (couponLinks.length) {
      subLinks.push({
        t: couponLinks[0].label || defaultLabelForRole('coupon', couponLinks[0].url),
        u: couponLinks[0].url,
        r: 'coupon',
      });
    }

    return {
      linkInfo: null,
      couponUrl: firstCoupon,
      subLinks: subLinks.length >= 2 ? subLinks : [],
    };
  }

  // 패턴 ②: 다단계 이벤트 (응모폼 + SNS/공식안내 페이지 동시 존재)
  if (!preferShop && formLinks.length >= 1 && snsLinks.length + eventLinks.length >= 1) {
    formLinks.sort((a, b) => scoreCandidate(b, titleTokens, false) - scoreCandidate(a, titleTokens, false));
    const mainForm = formLinks[0];
    const info = classifyOutboundUrl(mainForm.url);
    const stepLinks = [];
    const guide = eventLinks[0] || snsLinks[0];
    if (guide) {
      stepLinks.push({ t: guide.label || defaultLabelForRole(guide.role, guide.url), u: guide.url, r: guide.role });
    }
    stepLinks.push({ t: mainForm.label || defaultLabelForRole('form', mainForm.url), u: mainForm.url, r: 'form' });

    return {
      linkInfo: { entryUrl: mainForm.url, formType: info.type, formLabel: info.label, entryCta: info.cta },
      couponUrl: firstCoupon,
      subLinks: stepLinks,
    };
  }

  // 패턴 ③ & ④: 단일 상품(+ 쿠폰/리뷰 보조링크) 또는 단일 이벤트 링크
  // 단일 상품 제목에 옵션/관련 링크가 여러 개 붙은 경우, 제목 키워드와 가장 일치하는 상품 링크가 확실할 때만 직행 (불확실하면 원문 유지)
  const primaryPool = list.filter((c) => c.role !== 'ref' && c.role !== 'coupon');
  const candidatesForPrimary = primaryPool.length ? primaryPool : list;
  candidatesForPrimary.sort((a, b) => scoreCandidate(b, titleTokens, preferShop) - scoreCandidate(a, titleTokens, preferShop));
  const best = candidatesForPrimary[0];
  const bestOverlap = best ? contextOverlapScore(titleTokens, best) : 0;
  const ambiguousSingle = shopLinks.length >= 2 && bestOverlap === 0 && !best?.inBoth;

  let linkInfo = null;
  if (best && !ambiguousSingle && isValidEntryUrlForItem(item, best.url, { allowMultiProduct: false, role: best.role })) {
    const info = classifyOutboundUrl(best.url);
    linkInfo = { entryUrl: best.url, formType: info.type, formLabel: info.label, entryCta: info.cta };
  }

  // 단일 상품에 쿠폰/리뷰 참고 링크가 함께 있으면 subLinks에도 정리 (상세 시트에서 바로 확인 가능)
  const extraSubs = [];
  if (linkInfo) {
    if (couponLinks.length && couponLinks[0].url !== linkInfo.entryUrl) {
      extraSubs.push({ t: couponLinks[0].label || defaultLabelForRole('coupon', couponLinks[0].url), u: couponLinks[0].url, r: 'coupon' });
    }
    if (refLinks.length && refLinks[0].url !== linkInfo.entryUrl) {
      extraSubs.push({ t: refLinks[0].label || defaultLabelForRole('ref', refLinks[0].url), u: refLinks[0].url, r: 'ref' });
    }
  }

  return {
    linkInfo,
    couponUrl: linkInfo && firstCoupon !== linkInfo.entryUrl ? firstCoupon : '',
    subLinks: extraSubs,
  };
}

// 링크를 찾으려고 연 상세 페이지의 본문. 요약에 다시 쓰고 저장하지는 않음
export const pageTexts = new Map();

async function extractDetailForItem(item) {
  const fetchWithRetry = async (...args) => {
    const html = await fetchPage(...args);
    pageTexts.set(item.id, readPageText(html, item.sourceId));
    return html;
  };
  let parsed = { candidates: [], thumb: '', ended: false };
  let fullTitle = '';

  if (item.sourceId.startsWith('ppomppu-')) {
    const html = await fetchWithRetry(item.url, { encoding: 'euc-kr', timeoutMs: 8000, retries: 1 });
    parsed = parsePpomppuDetail(html);
    fullTitle = parseFullTitle(html);
  } else if (item.sourceId === 'clien-jirum') {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 1 });
    parsed = parseClienDetail(html);
  } else if (item.sourceId === 'ruliweb-hotdeal') {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 1 });
    parsed = parseRuliwebDetail(html);
    fullTitle = parseFullTitle(html);
  } else if (item.sourceId.startsWith('dealbada-')) {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 1 });
    parsed = parseDealbadaDetail(html);
  } else if (item.sourceId === 'meeco-price') {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 0 });
    parsed = parseMeecoDetail(html);
  } else if (item.sourceId === 'gigglehd-hotdeal') {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 0 });
    parsed = parseGigglehdDetail(html);
    fullTitle = parseFullTitle(html);
  } else if (item.sourceId === 'eventskr-main') {
    const html = await fetchWithRetry(item.url, { encoding: 'utf-8', timeoutMs: 8000, retries: 1 });
    parsed = parseEventsKrDetail(html);
  }

  const { linkInfo, couponUrl, subLinks } = resolveOutboundLinks(item, parsed.candidates || []);
  return { linkInfo, couponUrl, subLinks, thumb: parsed.thumb || '', ended: Boolean(parsed.ended), info: parsed.info, fullTitle };
}

// 목록에서 "..."로 잘린 제목은 원문의 전체 제목으로 바꿈
const FULL_TITLE_SOURCE_RE = /^(?:ppomppu-|ruliweb-hotdeal$|gigglehd-hotdeal$)/;
export const isCutTitle = (title = '') => /(?:\.{3}|…)\s*$/.test(title);
const squash = (s) => s.replace(/\s+/g, '');
export function isFullTitleOf(full = '', cut = '') {
  const head = squash(cut.replace(/(?:\.{3}|…)\s*$/, ''));
  return head.length >= 5 && !isCutTitle(full) && squash(full).startsWith(head);
}

function parseFullTitle(html) {
  const og = (html.match(/property="og:title"\s+content="([^"]*)"\s*\/?>/i) || [])[1] || '';
  return decodeEntities(og).replace(/^기글하드웨어\s*-\s*/, '').replace(/\s+/g, ' ').trim();
}

// 상세 페이지에서 직행 링크를 뽑을 수 있는 소스
const DETAIL_SOURCE_RE = /^(?:ppomppu-|dealbada-|clien-jirum$|ruliweb-hotdeal$|meeco-price$|gigglehd-hotdeal$|eventskr-main$)/;
const MAX_ENTRY_TRIES = 3;
const RETRY_AFTER_MS = 6 * 3600 * 1000;
// 링크 판별을 고친 시각. 그 전에 "링크 없음"으로 끝난 글은 새 기준으로 다시 확인
const RESOLVER_FIXED_AT = Date.parse('2026-12-30T10:55:00+09:00');

function needsEntryLookup(it, now, wantSummary) {
  if (it.isEnded || !DETAIL_SOURCE_RE.test(it.sourceId)) return false;
  if (isCutTitle(it.title) && !it.titleChecked && FULL_TITLE_SOURCE_RE.test(it.sourceId)) return true;
  const isPriority = it.isHotTechDeal || it.isGifticon || it.sourceId === 'ppomppu-event' || isMultiProductTitle(it.title || '');
  // 확인했지만 링크가 없던 글이 매 주기 조회 한도를 차지하지 않도록 간격을 두고 최대 3번만 재시도
  const tries = Number(it.entryTriedAt || 0) < RESOLVER_FIXED_AT ? 0 : Number(it.entryTries || 0);
  if (it.entryTries && !tries && !it.entryUrl && !(it.subLinks || []).length) return true;
  if (it.sourceId === 'eventskr-main' && (!it.infoChecked || (wantSummary && !it.aiRead && Number(it.sumTries || 0) < 2))) return true;
  if ((it.subLinks || []).length >= 2 && Number(it.subVer || 0) < SUB_PRICE_VERSION && isMultiProductTitle(it.title || '')) return true;
  if (tries > 0 && !it.entryUrl && (tries >= MAX_ENTRY_TRIES || now - Number(it.entryTriedAt || 0) < RETRY_AFTER_MS)) return false;
  return !it.entryChecked || Number(it.linkVer || 0) < LINK_SCHEMA_VERSION || (!it.thumbnail && isPriority && !it.thumbChecked);
}

// 뽐뿌는 1분에 약 10건을 넘기면 429로 막히므로 목록 수집 뒤 1분 이상 쉬고 3건씩 천천히 조회
const PPOMPPU_START_DELAY_MS = 65000;
const PPOMPPU_GAP_MS = 20000;
const isPpomppu = (it) => it.sourceId.startsWith('ppomppu-');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function enrichEntryLinks(items, { maxLookups = 45, maxPpomppu = 15, maxMeeco = 1, wantSummary = false } = {}) {
  const now = Date.now();
  let ppomppuLeft = maxPpomppu; // 한 주기에 뽐뿌 상세를 너무 많이 열면 429가 발생하므로 상한을 두고 여러 주기에 나눠 처리
  let meecoLeft = maxMeeco; // meeco robots.txt의 Crawl-delay(20초)를 지키기 위해 주기당 1건
  const prio = (it) => (isMultiProductTitle(it.title || '') ? 4 : 0) + (it.isHotTechDeal ? 2 : it.isGifticon ? 1 : 0);
  const targets = items
    .filter((it) => needsEntryLookup(it, now, wantSummary))
    .sort((a, b) => prio(b) - prio(a) || new Date(b.publishedAt) - new Date(a.publishedAt))
    .filter((it) => it.sourceId !== 'meeco-price' || meecoLeft-- > 0)
    .filter((it) => !it.sourceId.startsWith('ppomppu-') || ppomppuLeft-- > 0)
    .slice(0, maxLookups)
    // 뽐뿌는 직전 목록 수집과 요청이 겹치지 않도록 맨 뒤에서 천천히 조회
    .sort((a, b) => Number(isPpomppu(a)) - Number(isPpomppu(b)));
  const startedAt = Date.now();
  const blockedHosts = new Set();

  if (!targets.length) return { checked: 0, found: 0, multiFound: 0, thumbsFound: 0, endedFound: 0, blockedHosts };

  let found = 0;
  let multiFound = 0;
  let thumbsFound = 0;
  let endedFound = 0;
  const chunkSize = 3;
  for (let i = 0; i < targets.length; i += chunkSize) {
    const batch = targets.slice(i, i + chunkSize);
    if (batch.some(isPpomppu) && !blockedHosts.has('www.ppomppu.co.kr')) {
      const untilStart = PPOMPPU_START_DELAY_MS - (Date.now() - startedAt);
      await sleep(Math.max(PPOMPPU_GAP_MS, untilStart));
    } else if (i > 0) {
      await sleep(250);
    }
    await Promise.all(
      batch.map(async (item) => {
        const host = new URL(item.url).hostname;
        if (blockedHosts.has(host)) return;
        try {
          const { linkInfo, couponUrl, subLinks, thumb, ended, info, fullTitle } = await extractDetailForItem(item);
          if (info) {
            item.infoChecked = true;
            item.winners = info.winners;
            item.announce = info.announce;
          }
          if (isCutTitle(item.title)) {
            item.titleChecked = true;
            if (isFullTitleOf(fullTitle, item.title)) {
              item.title = fullTitle;
              item.titleRestored = true;
            }
          }
          if (wantSummary) item.sumTries = Number(item.sumTries || 0) + 1;
          item.entryTriedAt = now;
          item.entryTries = linkInfo || subLinks.length >= 2 ? 0 : Number(item.entryTries || 0) + 1;
          item.entryChecked = true;
          item.thumbChecked = true;
          item.linkVer = LINK_SCHEMA_VERSION;
          if (ended) {
            item.isEnded = true;
            item.isExpired = true;
            endedFound++;
          }
          if (linkInfo) {
            if (!item.entryUrl || item.entryUrl !== linkInfo.entryUrl) found++;
            item.entryUrl = linkInfo.entryUrl;
            item.formType = linkInfo.formType;
            item.formLabel = linkInfo.formLabel;
            item.entryCta = linkInfo.entryCta;
          } else if (subLinks.length >= 2) {
            // 모음글로 확정되면 단일 직행 링크 비우고 멀티링크로 전환
            item.entryUrl = '';
            item.formType = '';
            item.formLabel = '';
            item.entryCta = '';
          }
          if (couponUrl) item.couponUrl = couponUrl;
          else delete item.couponUrl;
          if (subLinks.length) {
            item.subLinks = subLinks;
            item.subVer = SUB_PRICE_VERSION;
            if (subLinks.length >= 2) multiFound++;
          } else {
            delete item.subLinks;
          }
          if (thumb && !item.thumbnail) {
            item.thumbnail = thumb;
            thumbsFound++;
          }
        } catch (err) {
          // 원문이 지워진 글은 내림 (남겨 두면 매 주기 조회 한도를 차지함)
          if (/HTTP (?:404|410)/.test(err?.message || '')) {
            item.endReason = 'deleted';
            item.isEnded = true;
            item.isExpired = true;
            endedFound++;
          }
          // 429/403이면 이번 주기에는 해당 사이트 조회를 즉시 중단하고 다음 주기에 재시도
          if (/HTTP (?:429|403)/.test(err?.message || '') && !blockedHosts.has(host)) {
            blockedHosts.add(host);
            console.warn(`  ⚠️ ${host} 상세 조회 제한 감지(${err.message}) — 이번 주기 조회 중단`);
          }
        }
      })
    );
  }

  return { checked: targets.length, found, multiFound, thumbsFound, endedFound, blockedHosts };
}

const MAX_TALKED = 6;
const LIVENESS_SOURCES = ['ppomppu-', 'clien-jirum', 'dealbada-', 'ruliweb-hotdeal'];

// 이미 등록된 인기 IT 초특가 중 30분 이상 재확인 안 된 상위 딜의 원문·댓글을 주기적으로 재검사해 품절 즉시 제거
export async function recheckHotDealsLiveness(items, { maxRechecks = 12, intervalMs = 30 * 60 * 1000, readComments = false } = {}) {
  const now = Date.now();
  const hot = items
    .filter((it) => {
      if (it.isEnded || it.isExpired || !it.isHotTechDeal || !it.entryChecked) return false;
      if (!LIVENESS_SOURCES.some((p) => it.sourceId === p || it.sourceId.startsWith(p))) return false;
      const last = Number(it.lastLivenessAt || 0);
      return !last || now - last >= intervalMs;
    })
    .sort((a, b) => (Number(a.lastLivenessAt || 0) - Number(b.lastLivenessAt || 0)) || ((b.bargainScore || 0) - (a.bargainScore || 0)))
    .slice(0, maxRechecks);
  // 남는 자리로 댓글이 새로 달린 다른 딜도 다시 열어 봄. 한 주기 상한과 요청 간격은 그대로
  const talked = !readComments ? [] : items
    .filter((it) => !it.isEnded && !it.isHotTechDeal && !it.isNewsArticle && it.entryChecked && !pageTexts.has(it.id)
      && LIVENESS_SOURCES.some((p) => it.sourceId.startsWith(p))
      && (it.comments || 0) >= Number(it.endSeen || 0) + 2 && now - Number(it.lastLivenessAt || 0) >= intervalMs)
    .sort((a, b) => (b.comments - Number(b.endSeen || 0)) - (a.comments - Number(a.endSeen || 0)))
    .slice(0, Math.min(MAX_TALKED, maxRechecks - hot.length));
  const candidates = [...hot, ...talked];

  if (!candidates.length) return { rechecked: 0, soldOutFound: 0, limited: false };

  let soldOutFound = 0;
  const chunkSize = 3;
  let limited = false;
  for (let i = 0; i < candidates.length && !limited; i += chunkSize) {
    const batch = candidates.slice(i, i + chunkSize);
    await sleep(batch.some(isPpomppu) ? PPOMPPU_GAP_MS : 250);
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
          if (/HTTP (?:429|403)/.test(err?.message || '')) limited = true;
          if (/HTTP (?:404|410)/.test(err?.message || '')) {
            item.endReason = 'deleted';
            item.isEnded = true;
            item.isExpired = true;
            soldOutFound++;
          }
        }
      })
    );
  }

  return { rechecked: candidates.length, soldOutFound, limited };
}
