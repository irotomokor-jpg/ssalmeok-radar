const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
};

export async function fetchWithRetry(url, { encoding = 'utf-8', timeoutMs = 12000, retries = 2 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { headers: DEFAULT_HEADERS, signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const buf = await res.arrayBuffer();
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      const enc = ct.includes('euc-kr') || ct.includes('ks_c_5601') ? 'euc-kr' : encoding;
      return new TextDecoder(enc).decode(buf);
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      // 접속 제한 응답에 곧바로 재시도하면 제한이 길어지므로 즉시 중단
      if (/HTTP (?:429|403)/.test(err?.message || '')) break;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

export function decodeEntities(str = '') {
  if (!str) return '';
  const named = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    middot: '·',
    lsquo: '‘',
    rsquo: '’',
    ldquo: '“',
    rdquo: '”',
    hellip: '…',
    mdash: '—',
    ndash: '–',
  };
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return '';
      }
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      try {
        return String.fromCodePoint(parseInt(dec, 10));
      } catch {
        return '';
      }
    })
    .replace(/&([a-zA-Z]+);/g, (m, name) => (named[name] !== undefined ? named[name] : m));
}

export function stripHtml(str = '') {
  return decodeEntities(str)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeUrl(url = '') {
  const cleaned = decodeEntities(url).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (cleaned.startsWith('//')) return 'https:' + cleaned;
  if (cleaned.startsWith('http://www.ppomppu.co.kr') || cleaned.startsWith('http://cdn.dealbada.com')) {
    return cleaned.replace(/^http:\/\//, 'https://');
  }
  return cleaned;
}

const BAD_IMG_RE = /(?:noimage|hLD9hzI|end_icon|pop_icon|favicon|avatar|profile|level_|emoticon|emoji|spacer|blank|transparent|1x1|banner_|ad_banner|quasarzone\.com)/i;

export function sanitizeThumbnailUrl(raw = '') {
  if (!raw) return '';
  let url = decodeEntities(String(raw)).trim();
  if (url.startsWith('//')) url = 'https:' + url;
  if (url.startsWith('http://')) url = url.replace(/^http:\/\//, 'https://');
  if (!/^https:\/\//i.test(url)) return '';
  if (BAD_IMG_RE.test(url)) return '';
  if (/\.(?:gif|svg)(?:\?|$)/i.test(url)) return '';
  return url;
}

export function parseDateSafe(raw, fallbackIso = new Date().toISOString()) {
  if (!raw) return fallbackIso;
  const trimmed = raw.trim().replace(/\.$/, '');

  // "방금 전", "29분 전", "12시간 전", "2일 전" (상대 시각)
  if (/^방금/.test(trimmed)) return new Date(Date.now() - 30000).toISOString();
  const rel = trimmed.match(/^(\d+)\s*(초|분|시간|일)\s*전$/);
  if (rel) {
    const unitMs = { 초: 1000, 분: 60000, 시간: 3600000, 일: 86400000 }[rel[2]];
    return new Date(Date.now() - Math.max(Number(rel[1]) * unitMs, 30000)).toISOString();
  }

  // YY.MM.DD (날짜만 있는 목록, KST 정오로 간주하되 미래가 되지 않게 제한)
  const ymdShort = trimmed.match(/^(\d{2})[./-](\d{2})[./-](\d{2})$/);
  if (ymdShort) {
    const dt = new Date(`20${ymdShort[1]}-${ymdShort[2]}-${ymdShort[3]}T12:00:00+09:00`);
    if (!Number.isNaN(dt.getTime())) return new Date(Math.min(dt.getTime(), Date.now())).toISOString();
  }

  // YY.MM.DD HH:mm:ss (Ppomppu HTML title attribute, KST)
  const kstShort = trimmed.match(/^(\d{2})[./-](\d{2})[./-](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (kstShort) {
    const [, yy, m, d, hh, mm, ss = '00'] = kstShort;
    const dt = new Date(`20${yy}-${m}-${d}T${hh}:${mm}:${ss}+09:00`);
    if (!Number.isNaN(dt.getTime())) return dt.toISOString();
  }

  // YYYY-MM-DD HH:mm:ss (KST assumed for Korean boards without timezone)
  const kstFull = trimmed.match(/^(\d{4})[./-](\d{2})[./-](\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (kstFull) {
    const [, y, m, d, hh = '12', mm = '00', ss = '00'] = kstFull;
    const dt = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}+09:00`);
    if (!Number.isNaN(dt.getTime())) return dt.toISOString();
  }

  // HH:mm (today in KST)
  const hmOnly = trimmed.match(/^(\d{2}):(\d{2})$/);
  if (hmOnly) {
    const nowKst = new Date(Date.now() + 9 * 3600 * 1000);
    const y = nowKst.getUTCFullYear();
    const m = String(nowKst.getUTCMonth() + 1).padStart(2, '0');
    const d = String(nowKst.getUTCDate()).padStart(2, '0');
    const dt = new Date(`${y}-${m}-${d}T${hmOnly[1]}:${hmOnly[2]}:00+09:00`);
    if (!Number.isNaN(dt.getTime())) {
      // If parsed time is >10 min in the future, it was probably yesterday
      if (dt.getTime() > Date.now() + 10 * 60 * 1000) {
        dt.setUTCDate(dt.getUTCDate() - 1);
      }
      return dt.toISOString();
    }
  }

  // MM-DD (current year in KST)
  const mdOnly = trimmed.match(/^(\d{2})-(\d{2})$/);
  if (mdOnly) {
    const nowKst = new Date(Date.now() + 9 * 3600 * 1000);
    let y = nowKst.getUTCFullYear();
    const dt = new Date(`${y}-${mdOnly[1]}-${mdOnly[2]}T12:00:00+09:00`);
    if (!Number.isNaN(dt.getTime())) {
      if (dt.getTime() > Date.now() + 2 * 24 * 3600 * 1000) {
        dt.setUTCFullYear(y - 1);
      }
      return dt.toISOString();
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  return fallbackIso;
}

export function formatKst(isoString) {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '';
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dt);
}

export function makeStableId(sourceId, url) {
  // Prefer numeric post ID in URL so query params (page, divpage) don't duplicate items
  const patterns = [
    /[?&]no=(\d+)/i,
    /[?&]wr_id=(\d+)/i,
    /\/read\/(\d+)/i,
    /\/jirum\/(\d+)/i,
    /\/(\d+)(?:\?|$)/,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) return `${sourceId}:${m[1]}`;
  }
  return `${sourceId}:${url.replace(/^https?:\/\//, '').slice(0, 100)}`;
}
