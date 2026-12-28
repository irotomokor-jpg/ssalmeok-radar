// 공식 제휴(어필리에이트) 링크 자동 변환 엔진
// 환경변수(GitHub Secrets 또는 로컬 .env)에 본인 키가 설정된 플랫폼만 자동으로 변환하며,
// 미설정 시 원본 URL을 그대로 유지합니다.
//
// 지원 환경변수:
// - COUPANG_ACCESS_KEY, COUPANG_SECRET_KEY (쿠팡 파트너스 공식 HMAC-SHA256 Deeplink API)
// - AMAZON_US_TAG (예: mytag-20), AMAZON_JP_TAG (예: mytag-22)
// - ALI_AFFILIATE_PARAM (선택: 알리 어필리에이트 파라미터)

import crypto from 'node:crypto';

function signCoupangHmac(method, pathWithQuery, secretKey, accessKey) {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const mi = String(now.getUTCMinutes()).padStart(2, '0');
  const ss = String(now.getUTCSeconds()).padStart(2, '0');
  const datetime = `${yy}${mm}${dd}T${hh}${mi}${ss}Z`;

  const [pathOnly, query = ''] = pathWithQuery.split('?');
  const message = `${datetime}${method}${pathOnly}${query}`;
  const signature = crypto.createHmac('sha256', secretKey).update(message).digest('hex');
  return `CEA algorithm=HmacSHA256, access-key=${accessKey}, signed-date=${datetime}, signature=${signature}`;
}

async function convertCoupangDeeplinks(urls, accessKey, secretKey) {
  if (!urls.length) return new Map();
  const apiPath = '/v2/providers/affiliate_open_api/apis/openapi/v1/deeplink';
  const auth = signCoupangHmac('POST', apiPath, secretKey, accessKey);

  const res = await fetch(`https://api-gateway.coupang.com${apiPath}`, {
    method: 'POST',
    headers: {
      Authorization: auth,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ coupangUrls: urls }),
  });

  if (!res.ok) {
    throw new Error(`Coupang API HTTP ${res.status}`);
  }
  const json = await res.json();
  const map = new Map();
  for (const row of json?.data || []) {
    if (row.originalUrl && (row.shortenUrl || row.landingUrl)) {
      map.set(row.originalUrl, row.shortenUrl || row.landingUrl);
    }
  }
  return map;
}

export function attachAmazonTag(rawUrl, usTag, jpTag) {
  try {
    const u = new URL(rawUrl);
    if (/amazon\.com$/i.test(u.hostname) && usTag) {
      u.searchParams.set('tag', usTag);
      return u.toString();
    }
    if (/amazon\.co\.jp$/i.test(u.hostname) && jpTag) {
      u.searchParams.set('tag', jpTag);
      return u.toString();
    }
  } catch {
    // ignore malformed URL
  }
  return rawUrl;
}

export async function applyAffiliateLinks(items) {
  const coupangAccess = process.env.COUPANG_ACCESS_KEY?.trim() || '';
  const coupangSecret = process.env.COUPANG_SECRET_KEY?.trim() || '';
  const amazonUsTag = process.env.AMAZON_US_TAG?.trim() || '';
  const amazonJpTag = process.env.AMAZON_JP_TAG?.trim() || '';

  let convertedCount = 0;
  const activeProviders = [];

  // 1) Amazon US / JP tag attachment (instant, no API call needed)
  if (amazonUsTag || amazonJpTag) {
    activeProviders.push('amazon');
    for (const item of items) {
      if (!item.entryUrl || item.affiliateConverted) continue;
      if (/amazon\.(?:com|co\.jp)/i.test(item.entryUrl)) {
        const nextUrl = attachAmazonTag(item.entryUrl, amazonUsTag, amazonJpTag);
        if (nextUrl !== item.entryUrl) {
          item.entryUrl = nextUrl;
          item.affiliateConverted = true;
          item.isAffiliate = true;
          convertedCount++;
        }
      }
    }
  }

  // 2) Coupang Partners official Deeplink API (batch up to 20 URLs per call)
  if (coupangAccess && coupangSecret) {
    activeProviders.push('coupang');
    const targets = items
      .filter((it) => it.entryUrl && !it.affiliateConverted && /coupang\.com/i.test(it.entryUrl) && !/link\.coupang\.com/i.test(it.entryUrl))
      .slice(0, 20);

    if (targets.length) {
      try {
        const uniqueUrls = [...new Set(targets.map((t) => t.entryUrl))];
        const convertedMap = await convertCoupangDeeplinks(uniqueUrls, coupangAccess, coupangSecret);
        for (const item of targets) {
          const shortUrl = convertedMap.get(item.entryUrl);
          if (shortUrl) {
            item.entryUrl = shortUrl;
            item.affiliateConverted = true;
            item.isAffiliate = true;
            convertedCount++;
          }
        }
      } catch (err) {
        console.warn(`  ⚠️ 쿠팡 파트너스 링크 변환 스킵: ${err.message}`);
      }
    }
  }

  return {
    active: activeProviders.length > 0,
    providers: activeProviders,
    convertedCount,
  };
}
