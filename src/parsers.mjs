import { decodeEntities, fetchWithRetry, makeStableId, normalizeUrl, parseDateSafe, stripHtml } from './utils.mjs';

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
      publishedAt: el.effectiveDate || new Date().toISOString(),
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

    const aMatch = row.match(/<a\s+href="(https:\/\/coolenjoy\.net\/bbs\/jirum\/\d+)"[^>]*class="na-subject"[^>]*>([\s\S]*?)<\/a>/i);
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
    const nearby = html.slice(Math.max(0, m.index - 450), Math.min(html.length, m.index + 650));

    const imgMatch = nearby.match(/(?:data-src|src)="(https:\/\/img\.danuri\.io\/[^"]+)"/i);
    const thumbnail = imgMatch ? imgMatch[1] : '';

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

function parseByType(text, source) {
  switch (source.type) {
    case 'ppomppu-rss':
      return parsePpomppuRss(text, source);
    case 'ppomppu-html':
      return parsePpomppuHtml(text, source);
    case 'danawa-html':
      return parseDanawaHtml(text, source);
    case 'upbit-event-json':
      return parseUpbitEventJson(text, source);
    case 'ruliweb-rss':
      return parseRuliwebRss(text, source);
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
    // 해외 IP(GitHub Actions)에서 뽐뿌 HTML이 403 차단될 때 공식 RSS로 자동 폴백
    if (source.fallbackRssUrl) {
      const rssText = await fetchWithRetry(source.fallbackRssUrl, { encoding: 'utf-8', timeoutMs: 11000, retries: 1 });
      return parsePpomppuRss(rssText, source);
    }
    throw err;
  }
}
