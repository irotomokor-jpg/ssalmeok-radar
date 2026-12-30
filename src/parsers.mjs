import { parseGithubIssuesJson } from './github_sync.mjs';
import { decodeEntities, fetchWithRetry, makeStableId, normalizeUrl, parseDateSafe, sanitizeThumbnailUrl, stripHtml } from './utils.mjs';

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? m[1] : '';
}

function parsePpomppuRss(xml, source) {
  const items = [];
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];

  for (const block of itemMatches.slice(0, source.limit || 30)) {
    const title = stripHtml(extractTag(block, 'title'));
    const rawLink = stripHtml(extractTag(block, 'link'));
    if (!title || !rawLink) continue;

    const url = normalizeUrl(rawLink);
    const description = stripHtml(extractTag(block, 'description')).slice(0, 180);
    const author = stripHtml(extractTag(block, 'author'));
    const pubDateRaw = stripHtml(extractTag(block, 'pubDate'));
    const hitsRaw = stripHtml(extractTag(block, 'hits'));

    let comments = 0;
    let views = 0;
    let likes = 0;
    const hitMatch = hitsRaw.match(/\[(\d+)\|(\d+)\|(\d+)\|(\d+)\]/);
    if (hitMatch) {
      comments = Number(hitMatch[1]) || 0;
      views = Number(hitMatch[2]) || 0;
      likes = Number(hitMatch[3]) || 0;
    }

    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      snippet: description,
      author,
      thumbnail: '',
      boardCategory: source.defaultBoardCategory || '',
      publishedAt: parseDateSafe(pubDateRaw),
      comments,
      likes,
      views,
    });
  }
  return items;
}

function parseRuliwebRss(xml, source) {
  const items = [];
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];

  for (const block of itemMatches.slice(0, source.limit || 30)) {
    const title = stripHtml(extractTag(block, 'title'));
    const rawLink = stripHtml(extractTag(block, 'link'));
    if (!title || !rawLink) continue;

    const url = normalizeUrl(rawLink);
    const descRaw = decodeEntities(extractTag(block, 'description'));
    const imgMatch = descRaw.match(/<img[^>]+src=["']([^"']+)["']/i);
    const thumbnail = imgMatch ? normalizeUrl(imgMatch[1]) : '';
    const snippet = stripHtml(descRaw).slice(0, 160);
    const boardCategory = stripHtml(extractTag(block, 'category')) || source.defaultBoardCategory || '';
    const author = stripHtml(extractTag(block, 'author'));
    const pubDateRaw = stripHtml(extractTag(block, 'pubDate'));

    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      snippet,
      author,
      thumbnail,
      boardCategory,
      publishedAt: parseDateSafe(pubDateRaw),
      comments: 0,
      likes: 0,
      views: 0,
    });
  }
  return items;
}

function parseGoogleNewsRss(xml, source) {
  const items = [];
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];

  for (const block of itemMatches.slice(0, source.limit || 25)) {
    const rawTitle = stripHtml(extractTag(block, 'title'));
    const rawLink = stripHtml(extractTag(block, 'link'));
    if (!rawTitle || !rawLink) continue;

    // Strip trailing " - 언론사명" cleanly
    const parts = rawTitle.split(/\s+-\s+/);
    const press = parts.length > 1 ? parts.pop() : '';
    const title = parts.join(' - ').trim() || rawTitle;

    const url = normalizeUrl(rawLink);
    const snippet = press ? `출처: ${press}` : '';
    const pubDateRaw = stripHtml(extractTag(block, 'pubDate'));

    items.push({
      id: `${source.id}:${url.slice(-36)}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      snippet,
      author: press,
      thumbnail: '',
      boardCategory: source.defaultBoardCategory || '',
      publishedAt: parseDateSafe(pubDateRaw),
      comments: 0,
      likes: 0,
      views: 0,
    });
  }
  return items;
}

function parseEpicFreeJson(rawJson, source) {
  const items = [];
  const data = JSON.parse(rawJson);
  const elements = data?.data?.Catalog?.searchStore?.elements || [];

  for (const el of elements) {
    const discountPrice = el?.price?.totalPrice?.discountPrice;
    const origPrice = el?.price?.totalPrice?.originalPrice || 0;
    const isCurrentFree = discountPrice === 0 && (origPrice > 0 || /mystery|free/i.test(el.title || '') === false);
    if (!isCurrentFree) continue;
    if (/mystery game/i.test(el.title || '')) continue;
    // effectiveDate는 2060년 같은 자리표시 값이 섞여 있어, 실제 진행 중인 무료 배포 기간(startDate~endDate)만 신뢰
    const nowTs = Date.now();
    const offer = (el.promotions?.promotionalOffers || [])
      .flatMap((g) => g.promotionalOffers || [])
      .find((o) => o.discountSetting?.discountPercentage === 0 && Date.parse(o.startDate) <= nowTs && nowTs < Date.parse(o.endDate));
    if (!offer) continue;

    const slug = el.productSlug || el.catalogNs?.mappings?.[0]?.pageSlug || el.urlSlug || '';
    const url = slug ? `https://store.epicgames.com/ko/p/${slug.replace(/\/home$/, '')}` : 'https://store.epicgames.com/ko/free-games';
    const thumb = (el.keyImages || []).find((k) => k.type === 'Thumbnail' || k.type === 'OfferImageWide')?.url || '';

    items.push({
      id: `epic-free:${el.id || slug}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title: `[에픽게임즈] ${el.title} (무료 배포)`,
      url,
      entryUrl: url,
      entryCta: '🛒 에픽 무료받기',
      formType: 'shop',
      entryChecked: true,
      snippet: (el.description || '').slice(0, 140),
      author: 'Epic Games',
      thumbnail: thumb,
      boardCategory: '게임',
      publishedAt: new Date(offer.startDate).toISOString(),
      offerEndsTs: Date.parse(offer.endDate),
      comments: 0,
      likes: 5,
      views: 0,
    });
  }
  return items;
}

function parseClienHtml(html, source) {
  const items = [];
  const chunks = html.split(/<div class="list_item\s+/i).slice(1);

  for (const chunk of chunks) {
    if (items.length >= (source.limit || 30)) break;
    if (/^notice\b/i.test(chunk)) continue;

    const subjMatch = chunk.match(
      /<span class="list_subject"[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i
    );
    if (!subjMatch) continue;

    const href = subjMatch[1];
    if (!href.includes('/service/board/jirum/')) continue;

    const titleAttrMatch = chunk.match(/<span class="list_subject"[^>]*title="([^"]+)"/i);
    const title = stripHtml(titleAttrMatch ? titleAttrMatch[1] : subjMatch[2]);
    if (!title) continue;

    const isEnded = /icon_soldout|품절|종료됨/i.test(chunk.slice(0, 900));
    const url = href.startsWith('http') ? href : `https://www.clien.net${href.split('?')[0]}`;
    const catMatch = chunk.match(/<span class="icon_keyword[^"]*">([\s\S]*?)<\/span>/i);
    const boardCategory = catMatch ? stripHtml(catMatch[1]) : '';

    const thumbMatch = chunk.match(/class="list_thumbnail"[\s\S]*?<img[^>]+src="([^"]+)"/i);
    let thumbnail = thumbMatch ? normalizeUrl(thumbMatch[1]) : '';
    if (thumbnail.includes('noimage')) thumbnail = '';

    const previewMatch = chunk.match(/<div class="list_preview"><pre>([\s\S]*?)<\/pre>/i);
    const snippet = previewMatch ? stripHtml(previewMatch[1]).slice(0, 160) : '';

    const replyMatch = chunk.match(/<span class="rSymph05">(\d+)<\/span>/i);
    const comments = replyMatch ? Number(replyMatch[1]) || 0 : 0;

    const likeMatch = chunk.match(/<div class="list_symph[^"]*">[\s\S]*?<span>(\d+)<\/span>/i);
    const likes = likeMatch ? Number(likeMatch[1]) || 0 : 0;

    const tsMatch = chunk.match(/<span class="timestamp">([\d:\-\s]+)<\/span>/i);
    const publishedAt = parseDateSafe(tsMatch ? tsMatch[1] : '');

    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title: isEnded ? `[종료] ${title}` : title,
      url,
      snippet,
      author: '',
      thumbnail,
      boardCategory,
      publishedAt,
      comments,
      likes,
      views: 0,
      isEnded,
    });
  }

  return items;
}

function parseDealbadaHtml(html, source) {
  const items = [];
  const rows = html.match(/<tr class="">[\s\S]*?<\/tr>/gi) || [];

  for (const row of rows) {
    if (items.length >= (source.limit || 25)) break;
    if (/bo_notice|공지/.test(row.slice(0, 400))) continue;

    const subjTd = row.match(/<td class="td_subject"[^>]*>([\s\S]*?)<\/td>/i);
    if (!subjTd) continue;

    const aMatch = subjTd[1].match(/<a[^>]+href="([^"]+wr_id=\d+[^"]*)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!aMatch) continue;

    const url = normalizeUrl(aMatch[1]).replace(/&page=\d+/i, '');
    const anchorInner = aMatch[2];
    const cmtMatch = anchorInner.match(/<span class="cnt_cmt">(\d+)<\/span>/i);
    const comments = cmtMatch ? Number(cmtMatch[1]) || 0 : 0;
    const title = stripHtml(
      anchorInner
        .replace(/<span class="sound_only">[\s\S]*?<\/span>/gi, '')
        .replace(/<span class="cnt_cmt">[\s\S]*?<\/span>/gi, '')
    );
    if (!title) continue;

    const catMatch = row.match(/<a[^>]+class="bo_cate_link"[^>]*>([\s\S]*?)<\/a>/i);
    const boardCategory = catMatch ? stripHtml(catMatch[1]) : '';

    const imgMatch = row.match(/<td class="td_img">[\s\S]*?<img[^>]+src=['"]([^'"]+)['"]/i);
    let thumbnail = imgMatch ? normalizeUrl(imgMatch[1]) : '';
    if (thumbnail.includes('noimage') || thumbnail.includes('hLD9hzI')) thumbnail = '';

    const dateMatch = row.match(/<td class="td_date"[^>]*>([\s\S]*?)<\/td>/i);
    const publishedAt = parseDateSafe(dateMatch ? stripHtml(dateMatch[1]) : '');

    const likeMatch = row.match(/<td class="td_num_g"[^>]*>[\s\S]*?<span[^>]*>(\d+)<\/span>/i);
    const likes = likeMatch ? Number(likeMatch[1]) || 0 : 0;

    const isEnded = /line-through|종료|품절/i.test(subjTd[1]);

    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      snippet: '',
      author: '',
      thumbnail,
      boardCategory,
      publishedAt,
      comments,
      likes,
      views: 0,
      isEnded,
    });
  }

  return items;
}

function parseCoolenjoyHtml(html, source) {
  const items = [];
  const rows = html.split(/<li class="d-md-table-row/i).slice(1);

  for (const row of rows) {
    if (items.length >= (source.limit || 30)) break;
    if (/bg-light|공지/.test(row.slice(0, 260))) continue;

    const aMatch = row.match(/<a\s+href="(https:\/\/coolenjoy\.net\/bbs\/(?:jirum|29|daybook)\/\d+)"[^>]*class="na-subject"[^>]*>([\s\S]*?)<\/a>/i);
    if (!aMatch) continue;

    const url = aMatch[1];
    const title = stripHtml(aMatch[2]);
    if (!title) continue;

    const catMatch = row.match(/<div id="abcd">([\s\S]*?)<\/div>/i);
    const boardCategory = catMatch ? stripHtml(catMatch[1]) : 'PC/IT';

    const cmtMatch = row.match(/view_comment_f\.php[^>]+>(\d+)<\/a>/i);
    const comments = cmtMatch ? Number(cmtMatch[1]) || 0 : 0;

    const priceMatch = row.match(/<span class="sr-only">가격<\/span>[\s\S]*?<font[^>]*>([\s\S]*?)<\/font>/i);
    const priceSnippet = priceMatch ? stripHtml(priceMatch[1]) : '';

    const dateMatch = row.match(/<span class="sr-only">등록일<\/span>\s*([\d:.\-]+)/i);
    const publishedAt = parseDateSafe(dateMatch ? dateMatch[1].replace(/\./g, '-') : '');

    const likeMatch = row.match(/<span class="sr-only">추천<\/span>\s*(\d+)/i);
    const likes = likeMatch ? Number(likeMatch[1]) || 0 : 0;

    const isEnded = /line-through|종료|품절/i.test(row.slice(0, 900));

    const hasPriceInTitle = /\d{1,3}(?:,\d{3})+\s*원|\d+(?:\.\d+)?\s*만\s*원|\$\s*\d+/i.test(title);
    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title: priceSnippet && !hasPriceInTitle && !title.includes(priceSnippet) ? `${title} (${priceSnippet})` : title,
      url,
      snippet: '',
      author: '',
      thumbnail: '',
      boardCategory,
      publishedAt,
      comments,
      likes,
      views: 0,
      isEnded,
    });
  }

  if (items.length === 0) {
    // 쿨엔조이 특가존(bbs/29) 갤러리 카드 레이아웃 지원
    const seen = new Set();
    const cardRe = /<a\s+href="(https:\/\/coolenjoy\.net\/bbs\/29\/(\d+))"[^>]*>\s*<img[^>]+src="([^"]+)"[^>]+alt="([^"]+)"/gi;
    for (const m of html.matchAll(cardRe)) {
      if (items.length >= (source.limit || 20)) break;
      const [, url, id, thumb, rawTitle] = m;
      if (seen.has(id)) continue;
      seen.add(id);
      const title = stripHtml(rawTitle);
      if (!title || title.length < 4) continue;
      const near = html.slice(m.index, Math.min(html.length, m.index + 900));
      const isEnded = /종료|마감|완료/i.test(near.slice(0, 650));
      items.push({
        id: makeStableId(source.id, url),
        sourceId: source.id,
        sourceName: source.name,
        sourceShort: source.shortName,
        sourceColor: source.color,
        title,
        url,
        snippet: '쿨엔조이 공식 특가존',
        author: '',
        thumbnail: sanitizeThumbnailUrl(thumb),
        boardCategory: 'PC/IT',
        publishedAt: new Date().toISOString(),
        syntheticDate: true,
        comments: 0,
        likes: 3,
        views: 0,
        isEnded,
      });
    }
  }

  return items;
}

function parseFmkoreaHtml(html, source) {
  const items = [];
  const blocks = html.split(/<li class="li\s+/i).slice(1);

  for (const block of blocks) {
    if (items.length >= (source.limit || 25)) break;

    const aMatch = block.match(/<a\s+href="(\/\d+)"[^>]*class="[^"]*hotdeal_var8[^"]*"[^>]*>([\s\S]*?)<\/a>/i);
    if (!aMatch) continue;

    const url = `https://www.fmkorea.com${aMatch[1]}`;
    const rawTitle = stripHtml(aMatch[2]);
    if (!rawTitle) continue;

    const shopMatch = block.match(/쇼핑몰:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
    const priceMatch = block.match(/가격:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
    const shipMatch = block.match(/배송:\s*<a[^>]*>([\s\S]*?)<\/a>/i);
    const shop = shopMatch ? stripHtml(shopMatch[1]) : '';
    const price = priceMatch ? stripHtml(priceMatch[1]) : '';
    const ship = shipMatch ? stripHtml(shipMatch[1]) : '';

    let title = rawTitle;
    if (shop && !title.includes(shop)) title = `[${shop}] ${title}`;
    if (price && !title.includes(price)) title = `${title} (${price}${ship ? '/' + ship : ''})`;

    const catMatch = block.match(/<span class="category">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i);
    const boardCategory = catMatch ? stripHtml(catMatch[1]) : '';

    const thumbMatch = block.match(/data-original="([^"]+)"/i);
    const thumbnail = thumbMatch ? normalizeUrl(thumbMatch[1]) : '';

    const dateMatch = block.match(/<span class="regdate">\s*([\d:.\-]+)/i);
    const publishedAt = parseDateSafe(dateMatch ? dateMatch[1].replace(/\./g, '-') : '');

    const cmtMatch = block.match(/<span class="comment_count">\[(\d+)\]<\/span>/i);
    const comments = cmtMatch ? Number(cmtMatch[1]) || 0 : 0;

    const likeMatch = block.match(/<span class="count">(\d+)<\/span>/i);
    const likes = likeMatch ? Number(likeMatch[1]) || 0 : 0;

    const isEnded = /hotdeal_var8Y|종료|품절/i.test(block.slice(0, 700));

    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      snippet: '',
      author: '',
      thumbnail,
      boardCategory,
      publishedAt,
      comments,
      likes,
      views: 0,
      isEnded,
    });
  }

  return items;
}

function parsePpomppuHtml(html, source) {
  const items = [];
  const rows = html.match(/<tr[^>]*class="baseList[\s\S]*?<\/tr>/gi) || [];

  for (const row of rows) {
    if (items.length >= (source.limit || 30)) break;
    if (/baseList-notice|공지|hotpop_bg_color/i.test(row.slice(0, 140))) continue;

    const aMatch = row.match(/<a\s+class="baseList-title([^"]*)"\s+href="(view\.php\?[^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!aMatch) continue;

    const titleClasses = aMatch[1] || '';
    const href = decodeEntities(aMatch[2]);
    const idMatch = href.match(/id=([a-z0-9_]+)/i);
    const noMatch = href.match(/no=(\d+)/i);
    const url = idMatch && noMatch
      ? `https://www.ppomppu.co.kr/zboard/view.php?id=${idMatch[1]}&no=${noMatch[1]}`
      : `https://www.ppomppu.co.kr/zboard/${href}`;

    const title = stripHtml(aMatch[3]);
    if (!title) continue;

    const isEnded = /\bend2\b/i.test(titleClasses) || /end_icon\.(?:png|gif)/i.test(row);

    const thumbMatch = row.match(/class="baseList-thumb"[\s\S]*?<img[^>]+src="([^"]+)"/i);
    let thumbnail = thumbMatch ? normalizeUrl(thumbMatch[1]) : '';
    if (thumbnail.includes('noimage')) thumbnail = '';

    const catMatch = row.match(/<small class="baseList-small">\[?([^\]]+)\]?<\/small>/i);
    const boardCategory = catMatch ? stripHtml(catMatch[1]) : source.defaultBoardCategory || '';

    const cmtMatch = row.match(/<span class="baseList-c"[^>]*>(\d+)<\/span>/i);
    const comments = cmtMatch ? Number(cmtMatch[1]) || 0 : 0;

    const timeTitleMatch = row.match(/title="(\d{2}\.\d{2}\.\d{2}\s+\d{2}:\d{2}:\d{2})"/i);
    const timeTextMatch = row.match(/<time class="baseList-time">([\s\S]*?)<\/time>/i);
    const rawTime = timeTitleMatch ? timeTitleMatch[1] : timeTextMatch ? stripHtml(timeTextMatch[1]) : '';
    const publishedAt = parseDateSafe(rawTime);

    const recMatch = row.match(/class="[^"]*baseList-rec[^"]*"[^>]*>\s*(\d+)/i);
    const likes = recMatch ? Number(recMatch[1]) || 0 : 0;

    const viewMatch = row.match(/class="[^"]*baseList-views[^"]*"[^>]*>\s*(\d+)/i);
    const views = viewMatch ? Number(viewMatch[1]) || 0 : 0;

    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      snippet: '',
      author: '',
      thumbnail,
      boardCategory,
      publishedAt,
      comments,
      likes,
      views,
      isEnded,
    });
  }

  return items;
}

function parseDanawaHtml(html, source) {
  const items = [];
  // Matches both standard DPG list items & dasale items
  const linkMatches = [...html.matchAll(/<a[^>]+href="(\/bbs\/(?:dasale\/)?view\?[^"]*listSeq=(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)];
  const seen = new Set();

  for (const m of linkMatches) {
    if (items.length >= (source.limit || 25)) break;
    const seq = m[2];
    if (seen.has(seq)) continue;

    const rawText = stripHtml(m[3]);
    if (!rawText || rawText.length < 6 || /^(?:댓글|이전|다음|\d+)$/.test(rawText)) continue;

    seen.add(seq);
    const url = `https://dpg.danawa.com${decodeEntities(m[1])}`;
    // 이웃 항목 썸네일이 섞이지 않도록 현재 <li> 블록 내부로만 엄격히 제한
    const liStart = html.lastIndexOf('<li', m.index);
    const liEnd = html.indexOf('</li>', m.index);
    const nearby = (liStart > -1 && liEnd > m.index && (liEnd - liStart) < 3500)
      ? html.slice(liStart, liEnd)
      : html.slice(Math.max(0, m.index - 220), Math.min(html.length, m.index + 320));

    const imgMatch = nearby.match(/(?:data-src|src)="(https?:\/\/img\.danuri\.io\/[^"]+)"/i);
    const thumbnail = imgMatch ? sanitizeThumbnailUrl(imgMatch[1]) : '';

    const dateMatch = nearby.match(/(\d{4}[./-]\d{2}[./-]\d{2})/);
    const publishedAt = parseDateSafe(dateMatch ? dateMatch[1] : '');
    const isEnded = /종료|마감됨|품절/i.test(rawText);

    items.push({
      id: `${source.id}:${seq}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title: rawText.slice(0, 110),
      url,
      snippet: '',
      author: '',
      thumbnail,
      boardCategory: source.defaultBoardCategory || 'IT',
      publishedAt,
      comments: 0,
      likes: 0,
      views: 0,
      isEnded,
    });
  }

  return items;
}

function parseUpbitEventJson(rawJson, source) {
  const items = [];
  const parsed = JSON.parse(rawJson);
  const notices = parsed?.data?.notices || [];

  for (const n of notices.slice(0, source.limit || 15)) {
    const title = (n.title || '').trim();
    if (!title || !n.id) continue;
    const isEnded = /이벤트\s*종료|종료됨|마감/i.test(title);
    const url = `https://upbit.com/service_center/notice?id=${n.id}`;

    items.push({
      id: `upbit:${n.id}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      entryUrl: url,
      entryCta: '🏦 업비트 바로가기',
      formType: 'event-page',
      entryChecked: true,
      snippet: '업비트 공식 이벤트 공지',
      author: '업비트',
      thumbnail: '',
      boardCategory: '금융·코인',
      publishedAt: parseDateSafe(n.listed_at || n.first_listed_at),
      comments: 0,
      likes: 6,
      views: 0,
      isEnded,
    });
  }
  return items;
}

function parseEventsKrHtml(html, source) {
  const items = [];
  const rows = html.split(/<tr[^>]*class="[^"]*-row[^"]*"[^>]*>/i).slice(1);
  const seen = new Set();

  for (const row of rows) {
    if (items.length >= (source.limit || 30)) break;
    const tr = row.split(/<\/tr>/i)[0] || '';
    const linkMatch = tr.match(/href=["'](event\.php\?id=(\d+))["']/i);
    if (!linkMatch) continue;
    const evId = linkMatch[2];
    if (seen.has(evId)) continue;
    seen.add(evId);

    const url = `https://www.events.kr/event.php?id=${evId}`;
    const catMatch = tr.match(/class="category-badge"[^>]*>([\s\S]*?)<\/span>/i);
    const cat = catMatch ? stripHtml(catMatch[1]) : '';
    const hostMatch = tr.match(/class="[^"]*event-host[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    const host = hostMatch ? stripHtml(hostMatch[1]) : '';
    const titleMatch = tr.match(/class="event-title-text"[^>]*>([\s\S]*?)<\/strong>/i);
    const rawTitle = titleMatch ? stripHtml(titleMatch[1]) : '';
    if (!rawTitle) continue;

    const prizeMatch = tr.match(/class="prize-tooltip"[^>]*>([\s\S]*?)<\/span>/i);
    const prize = prizeMatch ? stripHtml(prizeMatch[1]) : '';
    // 세미나/취업특강/인플루언서 모집 등 기프티콘·경품과 무관한 글 필터링
    if (!prize && /(?:세미나|취업\s*준비|직무|인플루언서\s*모집|서포터즈\s*모집|온라인\s*강의)/i.test(rawTitle)) continue;

    const dlLabelMatch = tr.match(/마감\s*[:：]\s*(\d{1,2}[./]\d{1,2})/);
    const dateMatch = tr.match(/(\d{4}[./-]\d{2}[./-]\d{2})|(\d{1,2}[./]\d{1,2}\s*~\s*\d{1,2}[./]\d{1,2})|(\d{1,2}[./]\d{1,2}\s*마감)/);
    const ddayMatch = tr.match(/D-(\d+|DAY)/i);
    let deadlineNote = '';
    if (dlLabelMatch) {
      deadlineNote = `~${dlLabelMatch[1].replace(/\./g, '/')}`;
    } else if (dateMatch) {
      const m = dateMatch[0];
      const ymd = m.match(/^(\d{4})[./-](\d{2})[./-](\d{2})$/);
      deadlineNote = ymd ? `~${Number(ymd[2])}/${Number(ymd[3])}` : m;
    } else if (ddayMatch) {
      const d = ddayMatch[1].toUpperCase() === 'DAY' ? 0 : Number(ddayMatch[1]);
      const target = new Date(Date.now() + (d * 86400000) + 9 * 3600000);
      deadlineNote = `~${target.getUTCMonth() + 1}/${target.getUTCDate()}`;
    }

    const fullTitle = `${host ? `${host} ` : ''}${rawTitle}${deadlineNote && !rawTitle.includes(deadlineNote) ? ` (${deadlineNote})` : ''}`;
    const snippetParts = [];
    if (prize) snippetParts.push(`경품: ${prize}`);
    if (cat) snippetParts.push(`방식: ${cat}`);

    items.push({
      id: `eventskr:${evId}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title: fullTitle,
      url,
      snippet: snippetParts.join(' · '),
      author: host.replace(/^\[|\]$/g, ''),
      thumbnail: '',
      boardCategory: cat || '경품이벤트',
      publishedAt: new Date().toISOString(),
      syntheticDate: true,
      comments: 0,
      likes: 2,
      views: 0,
      isEnded: /마감됨|종료됨/i.test(tr),
    });
  }
  return items;
}

function parseDanawaOfficialHtml(html, source) {
  const items = [];
  const unescaped = html.replace(/\\"/g, '"');
  const seen = new Set();

  // 각 개별 JSON 객체({...}) 단위로 정확히 파싱해 인접 이벤트 썸네일 오매칭 원천 차단
  for (const m of unescaped.matchAll(/\{"eventSeq":(\d+),[^{}]+\}/g)) {
    if (items.length >= (source.limit || 20)) break;
    const seq = m[1];
    if (seen.has(seq)) continue;
    let obj;
    try {
      obj = JSON.parse(m[0]);
    } catch {
      continue;
    }
    if (!obj || !obj.eventId || !obj.title) continue;
    if (obj.stateBadge === 'end' || obj.stateBadge === 'close') continue;
    seen.add(seq);

    const url = `https://event.danawa.com/${obj.eventId}`;
    let deadlineNote = '';
    const dMatch = String(obj.dDay || '').match(/D-(\d+|DAY)|오늘\s*마감/i);
    if (dMatch) {
      const days = !dMatch[1] || dMatch[1].toUpperCase() === 'DAY' ? 0 : Number(dMatch[1]);
      const dt = new Date(Date.now() + days * 86400000 + 9 * 3600000);
      deadlineNote = `~${dt.getUTCMonth() + 1}/${dt.getUTCDate()}`;
    }

    const sponsor = obj.sponsorName ? decodeEntities(obj.sponsorName) : '';
    const prize = obj.prizeName ? decodeEntities(obj.prizeName) : '';
    const title = `${sponsor ? `[${sponsor}] ` : ''}${decodeEntities(obj.title)}${deadlineNote ? ` (${deadlineNote})` : ''}`;
    const snippet = [prize ? `경품: ${prize}` : '', obj.typeBadge === 'exp' ? '체험단' : '다나와 공식 이벤트']
      .filter(Boolean)
      .join(' · ');

    // 정사각형 제품/경품 이미지(giftImage)를 최우선으로, 없으면 이벤트 배너(thumbnail) 사용
    const thumbnail = sanitizeThumbnailUrl(obj.giftImage || obj.thumbnail || '');

    items.push({
      id: `danawa-official:${seq}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      entryUrl: url,
      entryCta: '다나와 공식 응모',
      formType: 'event-page',
      entryChecked: true,
      snippet,
      author: sponsor || '다나와',
      thumbnail,
      boardCategory: obj.typeBadge === 'exp' ? '체험단' : '공식이벤트',
      publishedAt: new Date().toISOString(),
      syntheticDate: true,
      comments: 0,
      likes: 3,
      views: 0,
      isEnded: false,
    });
  }
  return items;
}

// 'YYYY.MM.DD'의 그날 끝(KST) 시각
function kstDayEnd(ymd) {
  const m = String(ymd || '').match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
  return m ? Date.parse(`${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}T23:59:59+09:00`) : 0;
}

function publicEventItem(source, { key, title, url, org, endTs, snippet }) {
  return {
    id: `${source.id}:${key}`,
    sourceId: source.id,
    sourceName: source.name,
    sourceShort: source.shortName,
    sourceColor: source.color,
    title,
    url,
    entryUrl: url,
    entryCta: '공식 페이지',
    formType: 'event-page',
    entryChecked: true,
    snippet,
    author: org,
    thumbnail: '',
    boardCategory: '공공기관',
    publishedAt: new Date().toISOString(),
    syntheticDate: true,
    offerEndsTs: endTs,
    isPublicOrg: true,
    comments: 0,
    likes: 0,
    views: 0,
    isEnded: false,
  };
}

// 정책브리핑 '별별이벤트' (진행 중 목록). 이미지는 저작권 때문에 쓰지 않고, 위원·기자단 모집 같은 글은 제외
function parseKoreaKrEventHtml(html, source) {
  const items = [];
  for (const m of html.matchAll(/<a href="(https?:[^"]+)"[^>]*>(?:(?!<\/a>)[\s\S])*?<strong>([^<]+)<\/strong>(?:(?!<\/a>)[\s\S])*?기간\s*:\s*([\d.]+)\s*~\s*([\d.]+)/g)) {
    const title = stripHtml(m[2]);
    if (!/이벤트|경품|퀴즈|추첨|상품권|챌린지|공모전|경진대회|설문|체험단|한마디|첫\s*문장|투표/.test(title)) continue;
    if (/자문단|기자단|서포터즈|패널|논문|지방정부|지자체/.test(title)) continue;
    const endTs = kstDayEnd(m[4]);
    if (!endTs || endTs < Date.now()) continue;
    const url = normalizeUrl(decodeEntities(m[1]));
    items.push(
      publicEventItem(source, {
        key: makeStableId('k', url).split(':').pop(),
        title,
        url,
        org: (title.match(/^\[([^\]]+)\]/) || [])[1] || '정책브리핑',
        endTs,
        snippet: '정부 부처 공식 · 출처: 정책브리핑(korea.kr)',
      })
    );
  }
  return items;
}

// 서울시 '내 손안에 서울' 이벤트 (완료 표시가 없는 진행 중 이벤트만)
function parseSeoulEventHtml(html, source) {
  const items = [];
  const seen = new Set();
  for (const block of html.split(/<a href="(?=\/missions\/\d+")/).slice(1)) {
    const key = block.match(/^\/missions\/(\d+)/)[1];
    const title = stripHtml((block.match(/class="tit">([^<]+)<\/p>/) || [])[1] || '');
    const text = stripHtml(block);
    const period = text.match(/이벤트기간\s*(\d{4}\.\d{1,2}\.\d{1,2})\.?\s*~\s*(\d{4}\.\d{1,2}\.\d{1,2})/);
    if (!title || !period || seen.has(key) || /flag_md closed/.test(block.split('</p>')[0])) continue;
    const endTs = kstDayEnd(period[2]);
    if (endTs < Date.now()) continue;
    seen.add(key);
    const target = (text.match(/참여대상\s*(.{2,40}?)\s*(?:문의|누리집|$)/) || [])[1] || '';
    items.push(
      publicEventItem(source, {
        key,
        title: `[서울시] ${title}`,
        url: `https://mediahub.seoul.go.kr/missions/${key}`,
        org: '서울시',
        endTs,
        snippet: ['서울시 공식', target ? `대상: ${target}` : ''].filter(Boolean).join(' · '),
      })
    );
  }
  return items;
}

function parseCoinoneNoticeJson(rawJson, source) {
  const items = [];
  const parsed = JSON.parse(rawJson);
  const rows = parsed?.result || [];

  for (const r of rows) {
    if (items.length >= (source.limit || 15)) break;
    const title = (r.title || '').trim();
    if (!title || !r.id) continue;
    if (!/이벤트|에어드랍|페스타|리워드|지급|증정|캐시백|미션|퀴즈|혜택|수수료\s*무료/i.test(title)) continue;
    if (/종료|결과\s*안내|당첨자|지급\s*완료/i.test(title)) continue;

    const url = r.get_absolute_url
      ? `https://coinone.co.kr${r.get_absolute_url}`
      : `https://coinone.co.kr/talk/notice/detail/${r.id}`;

    items.push({
      id: `coinone:${r.id}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      entryUrl: url,
      entryCta: '코인원 바로가기',
      formType: 'event-page',
      entryChecked: true,
      snippet: '코인원 공식 이벤트 공지',
      author: '코인원',
      thumbnail: '',
      boardCategory: '금융·코인',
      publishedAt: parseDateSafe(r.created_at),
      comments: 0,
      likes: 5,
      views: 0,
      isEnded: false,
    });
  }
  return items;
}

function parseSteamSpecialsJson(rawJson, source) {
  const items = [];
  const data = JSON.parse(rawJson);
  const specials = data?.specials?.items || [];

  for (const el of specials) {
    if (items.length >= (source.limit || 12)) break;
    const pct = Number(el.discount_percent || 0);
    if (pct < 40 || !el.id || !el.name) continue;
    const finalKrw = Math.round((Number(el.final_price || 0)) / 100);
    const origKrw = Math.round((Number(el.original_price || 0)) / 100);
    const url = `https://store.steampowered.com/app/${el.id}/`;
    const priceLabel = finalKrw === 0 ? '무료' : `${finalKrw.toLocaleString()}원`;
    const title = `[스팀] ${el.name} (${priceLabel}, ${pct}% 할인)`;
    const snippet = origKrw > finalKrw ? `정가 ${origKrw.toLocaleString()}원 → ${priceLabel}` : '스팀 공식 특가';

    items.push({
      id: `steam:${el.id}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      entryUrl: url,
      entryCta: '스팀 바로가기',
      formType: 'shop',
      entryChecked: true,
      snippet,
      author: 'Steam',
      thumbnail: el.large_capsule_image || el.header_image || '',
      boardCategory: '게임',
      publishedAt: new Date().toISOString(),
      syntheticDate: true,
      comments: 0,
      likes: 4,
      views: 0,
      isEnded: false,
    });
  }
  return items;
}

// 기글하드웨어 핫딜 게시판 (XE/Rhymix 목록)
function parseGigglehdHtml(html, source) {
  const items = [];
  for (const row of html.split(/<tr data-gg-block-kind="entry">/i).slice(1)) {
    if (items.length >= (source.limit || 20)) break;
    const aMatch = row.match(/<a href="\/gg\/bbs\/(\d+)[^"]*" class="hx"[^>]*>([\s\S]*?)<\/a>/i);
    if (!aMatch) continue;
    const title = stripHtml(aMatch[2]);
    if (!title) continue;
    const url = `https://gigglehd.com/gg/bbs/${aMatch[1]}`;
    // title 속성: 24시간 이내는 "13시간 전", 그 이후는 "HH:mm"
    const time = row.match(/class="time" title="([^"]*)">\s*(\d{4}\.\d{2}\.\d{2})/i);
    const rawDate = !time ? '' : /전$/.test(time[1]) ? time[1] : `${time[2]} ${time[1]}`;
    const cmtMatch = row.match(/class="replyNum"[^>]*>\s*(\d+)/i);
    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      snippet: '',
      author: '',
      thumbnail: '',
      boardCategory: '',
      publishedAt: parseDateSafe(rawDate),
      comments: cmtMatch ? Number(cmtMatch[1]) || 0 : 0,
      likes: 0,
      views: 0,
      isEnded: /종료|품절|마감|쿠폰\s*소진/.test(title),
      ...(time ? {} : { syntheticDate: true }),
    });
  }
  return items;
}

function parseMeecoHtml(html, source) {
  const items = [];
  const listSection = html.split(/<ul class="list-doc/i)[1] || html;
  // 작성 시각이 제목과 다른 <li>에 있어 글 단위(ldd-title)로 잘라야 날짜를 읽을 수 있음
  const rows = listSection.split(/<div class="ldd-title">/i).slice(1);
  const seen = new Set();

  for (const row of rows) {
    if (items.length >= (source.limit || 25)) break;
    const aMatch = row.match(/<a\s+href="(\/Price\/(\d+))"[^>]*class="title"[^>]*>([\s\S]*?)<\/a>/i);
    if (!aMatch) continue;
    const docId = aMatch[2];
    if (seen.has(docId)) continue;
    seen.add(docId);

    const url = `https://meeco.kr/Price/${docId}`;
    const title = stripHtml(aMatch[3]);
    if (!title) continue;

    const catMatch = row.match(/class="ldd-ctg[^"]*"[^>]*>([\s\S]*?)<\/a>/i);
    const boardCategory = catMatch ? stripHtml(catMatch[1]) : 'IT';
    const cmtMatch = row.match(/class="[^"]*cmt[^"]*"[^>]*>\s*\[?(\d+)\]?/i);
    const comments = cmtMatch ? Number(cmtMatch[1]) || 0 : 0;
    const likeMatch = row.match(/class="[^"]*vote[^"]*"[^>]*>\s*(\d+)/i);
    const likes = likeMatch ? Number(likeMatch[1]) || 0 : 0;
    const dateMatch = row.match(/<li class="num">\s*([^<]+?)\s*<\/li>/i);
    const publishedAt = parseDateSafe(dateMatch ? dateMatch[1] : '');
    const isEnded = /line-through|종료|품절|마감/i.test(row.slice(0, 600));

    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      snippet: '',
      author: '',
      thumbnail: '',
      boardCategory,
      publishedAt,
      comments,
      likes,
      views: 0,
      isEnded,
      ...(dateMatch ? {} : { syntheticDate: true }),
    });
  }
  return items;
}

function parseRuliwebHtml(html, source) {
  const items = [];
  const rows = html.split(/<tr[^>]*class="[^"]*table_body\s+blocktarget[^"]*"[^>]*>/i).slice(1);
  const seen = new Set();

  for (const row of rows) {
    if (items.length >= (source.limit || 30)) break;
    const tr = row.split(/<\/tr>/i)[0] || '';
    if (/notice|best_tr/i.test(tr.slice(0, 120))) continue;

    const linkMatch = tr.match(/<a[^>]+class="subject_link[^"]*"[^>]+href="(https:\/\/bbs\.ruliweb\.com\/market\/board\/1020\/read\/(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!linkMatch) continue;
    const postId = linkMatch[2];
    if (seen.has(postId)) continue;
    seen.add(postId);

    const url = `https://bbs.ruliweb.com/market/board/1020/read/${postId}`;
    const rawInner = linkMatch[3];
    const cmtMatch = rawInner.match(/<span class="num_reply"[^>]*>\s*\((\d+)\)\s*<\/span>/i);
    const comments = cmtMatch ? Number(cmtMatch[1]) || 0 : 0;
    const title = stripHtml(rawInner.replace(/<span class="num_reply"[\s\S]*?<\/span>/gi, ''));
    if (!title) continue;

    const catMatch = tr.match(/<td class="divsn[^"]*"[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i);
    const boardCategory = catMatch ? stripHtml(catMatch[1]) : '';
    const recMatch = tr.match(/<td class="recomd[^"]*"[^>]*>\s*(\d+)/i);
    const likes = recMatch ? Number(recMatch[1]) || 0 : 0;
    const timeMatch = tr.match(/<td class="time[^"]*"[^>]*>([\s\S]*?)<\/td>/i);
    const publishedAt = parseDateSafe(timeMatch ? stripHtml(timeMatch[1]) : '');
    const isEnded = /line-through|종료|품절|마감/i.test(tr.slice(0, 900));

    items.push({
      id: makeStableId(source.id, url),
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      snippet: '',
      author: '',
      thumbnail: '',
      boardCategory,
      publishedAt,
      comments,
      likes,
      views: 0,
      isEnded,
    });
  }
  return items;
}

function parseGopaxNoticeJson(rawJson, source) {
  const items = [];
  const rows = JSON.parse(rawJson);
  if (!Array.isArray(rows)) return items;

  for (const r of rows) {
    if (items.length >= (source.limit || 15)) break;
    const title = (r.title || '').trim();
    if (!title || !r.id) continue;
    if (!/이벤트|에어드랍|리워드|지급|증정|캐시백|미션|퀴즈|혜택|수수료\s*무료|거래왕/i.test(title)) continue;
    if (/종료|결과\s*안내|당첨자|지급\s*완료/i.test(title)) continue;

    const url = `https://www.gopax.co.kr/notice/${r.id}`;
    items.push({
      id: `gopax:${r.id}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url,
      entryUrl: url,
      entryCta: '고팍스 바로가기',
      formType: 'event-page',
      entryChecked: true,
      snippet: '고팍스 공식 이벤트 공지',
      author: '고팍스',
      thumbnail: '',
      boardCategory: '금융·코인',
      publishedAt: parseDateSafe(r.createdAt),
      comments: 0,
      likes: 4,
      views: 0,
      isEnded: false,
    });
  }
  return items;
}

function parseSteamFreeJson(rawJson, source) {
  const items = [];
  const data = JSON.parse(rawJson);
  const rows = data?.items || [];

  for (const el of rows.slice(0, source.limit || 10)) {
    const name = (el.name || '').trim();
    if (!name) continue;
    const appMatch = (el.logo || '').match(/\/apps\/(\d+)\//);
    const appId = appMatch ? appMatch[1] : '';
    const url = appId ? `https://store.steampowered.com/app/${appId}/` : 'https://store.steampowered.com/search/?maxprice=free&specials=1';
    items.push({
      id: `steam-free:${appId || name.slice(0, 24)}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title: `[스팀] ${name} (무료 배포)`,
      url,
      entryUrl: url,
      entryCta: '스팀 무료받기',
      formType: 'shop',
      entryChecked: true,
      snippet: '스팀 기간한정 100% 무료 배포',
      author: 'Steam',
      thumbnail: el.logo || '',
      boardCategory: '게임',
      publishedAt: new Date().toISOString(),
      syntheticDate: true,
      comments: 0,
      likes: 5,
      views: 0,
      isEnded: false,
    });
  }
  return items;
}

function parseByType(text, source) {
  switch (source.type) {
    case 'ppomppu-rss':
      return parsePpomppuRss(text, source);
    case 'ppomppu-html':
      return parsePpomppuHtml(text, source);
    case 'danawa-html':
      return parseDanawaHtml(text, source);
    case 'danawa-official-html':
      return parseDanawaOfficialHtml(text, source);
    case 'koreakr-event-html':
      return parseKoreaKrEventHtml(text, source);
    case 'seoul-event-html':
      return parseSeoulEventHtml(text, source);
    case 'eventskr-html':
      return parseEventsKrHtml(text, source);
    case 'upbit-event-json':
      return parseUpbitEventJson(text, source);
    case 'coinone-notice-json':
      return parseCoinoneNoticeJson(text, source);
    case 'gopax-notice-json':
      return parseGopaxNoticeJson(text, source);
    case 'steam-specials-json':
      return parseSteamSpecialsJson(text, source);
    case 'steam-free-json':
      return parseSteamFreeJson(text, source);
    case 'github-issues-json':
      return parseGithubIssuesJson(text, source);
    case 'ruliweb-rss':
      return parseRuliwebRss(text, source);
    case 'ruliweb-html':
      return parseRuliwebHtml(text, source);
    case 'meeco-html':
      return parseMeecoHtml(text, source);
    case 'gigglehd-html':
      return parseGigglehdHtml(text, source);
    case 'google-news-rss':
      return parseGoogleNewsRss(text, source);
    case 'epic-free-json':
      return parseEpicFreeJson(text, source);
    case 'clien-html':
      return parseClienHtml(text, source);
    case 'dealbada-html':
      return parseDealbadaHtml(text, source);
    case 'coolenjoy-html':
      return parseCoolenjoyHtml(text, source);
    case 'fmkorea-html':
      return parseFmkoreaHtml(text, source);
    default:
      throw new Error(`Unsupported source type: ${source.type}`);
  }
}

export async function fetchSourceItems(source) {
  const urls = Array.isArray(source.urls) && source.urls.length ? source.urls : [source.url];
  const all = [];
  const seen = new Set();

  try {
    for (const url of urls) {
      const text = await fetchWithRetry(url, { encoding: source.encoding || 'utf-8', timeoutMs: 11000, retries: 1 });
      const parsed = parseByType(text, source);
      for (const item of parsed) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          all.push(item);
        }
      }
    }
    return all;
  } catch (err) {
    // 해외 IP(GitHub Actions)에서 HTML이 차단될 때 공식 RSS로 자동 폴백
    if (source.fallbackRssUrl) {
      const rssText = await fetchWithRetry(source.fallbackRssUrl, { encoding: 'utf-8', timeoutMs: 11000, retries: 1 });
      return source.type === 'ruliweb-html' ? parseRuliwebRss(rssText, source) : parsePpomppuRss(rssText, source);
    }
    throw err;
  }
}
