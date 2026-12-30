import fs from 'node:fs/promises';
import path from 'node:path';

export const SITE_URL = 'https://irotomokor-jpg.github.io/ssalmeok-radar/';
const KEEP_ENDED_DAYS = 14;
const DAY_MS = 24 * 3600 * 1000;

const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '')) ? String(u) : '');
const kstDate = (ts) => new Date(ts + 9 * 3600 * 1000).toISOString().slice(0, 10);

export function eventSlug(item) {
  return String(item.id || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

// 페이지를 따로 만들 만한 이벤트: 기사·종료·매일 바뀌는 퀴즈 글은 제외
export function isPageEvent(item) {
  if (item.isEnded || item.isExpired || item.isNewsArticle || item.isGame) return false;
  if (item.isPublicOrg) return true;
  if (item.primaryCategory === 'quiz' || item.quickAnswer) return false;
  return Boolean(item.isGifticon || item.isPublicOrg || (item.isSsalmeok && item.deadlineTs));
}

function layout({ title, desc, url, body, noindex = false }) {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
${noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${esc(url)}" />`}
<meta property="og:type" content="website" />
<meta property="og:site_name" content="쌀먹 레이더" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:image" content="${SITE_URL}og.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="../icon.svg" type="image/svg+xml" />
<link rel="stylesheet" href="./page.css" />
</head>
<body>
<header><a href="../">쌀먹 레이더</a></header>
<main>
${body}
</main>
</body>
</html>
`;
}

const PAGE_CSS = `:root{color-scheme:light dark;--bg:#f2f4f6;--card:#fff;--t1:#191f28;--t2:#4e5968;--line:#e5e8eb;--blue:#1b64da;--soft:#e8f3ff}
@media(prefers-color-scheme:dark){:root{--bg:#17171c;--card:#202027;--t1:#f2f4f6;--t2:#b0b8c1;--line:#33333d;--blue:#4593fc;--soft:#1f2d45}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--t1);font:16px/1.6 system-ui,"Malgun Gothic",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
header,main{max-width:640px;margin:0 auto;padding:16px}header a{color:var(--t1);font-weight:700;text-decoration:none}
.card{background:var(--card);border-radius:20px;padding:22px}h1{font-size:21px;line-height:1.4;margin:0 0 14px}
dl{margin:0 0 18px;display:grid;grid-template-columns:88px 1fr;gap:8px 12px}dt{color:var(--t2)}dd{margin:0;font-weight:600}
.btn{display:block;text-align:center;background:var(--blue);color:#fff;border-radius:14px;padding:14px;font-weight:700;text-decoration:none;margin-top:10px}
.btn.soft{background:var(--soft);color:var(--blue)}.ended{background:var(--line);border-radius:12px;padding:12px;margin:0 0 14px;font-weight:700}
.note{color:var(--t2);font-size:14px}ul{list-style:none;margin:0;padding:0}li{border-bottom:1px solid var(--line)}li:last-child{border:0}
li a{display:block;padding:13px 0;color:var(--t1);text-decoration:none;font-weight:600}li span{display:block;color:var(--t2);font-size:14px;font-weight:400}
`;

function renderEventPage(item) {
  const title = item.displayTitle || item.title;
  const until = item.deadlineTs ? kstDate(item.deadlineTs) : '';
  const rows = [
    ['마감', until || '원문에서 확인'],
    ['혜택', item.prizeSummary],
    ['응모 방법', item.entryMethodLabel],
    ['당첨 발표', item.announce],
    ['참여 방법', item.aiNote],
    ['참여 조건', (item.conditions || []).join(', ')],
    ['정보 출처', item.sourceShort || item.sourceName],
  ].filter(([, v]) => v);
  const desc = [until ? `${until} 마감` : '', item.prizeSummary, item.entryMethodLabel].filter(Boolean).join(' · ') || '응모 방법과 마감일을 확인하세요';
  const main = safeUrl(item.entryUrl) || safeUrl(item.url);
  const origin = safeUrl(item.url);
  const body = `<article class="card">
<h1>${esc(title)}</h1>
<dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
<a class="btn" href="${esc(main)}" target="_blank" rel="noopener noreferrer nofollow">응모 페이지 열기</a>
${origin && origin !== main ? `<a class="btn soft" href="${esc(origin)}" target="_blank" rel="noopener noreferrer nofollow">원문 보기</a>\n` : ''}<a class="btn soft" href="./">진행 중인 이벤트 모두 보기</a>
<p class="note">자동으로 모은 정보라 실제 조건과 다를 수 있습니다. 응모 전에 원문을 확인하세요.</p>
</article>`;
  return layout({ title: `${title} | 쌀먹 레이더`, desc, url: `${SITE_URL}e/${eventSlug(item)}.html`, body });
}

function renderIndexPage(events) {
  const body = `<section class="card">
<h1>진행 중인 이벤트 ${events.length}건</h1>
<ul>${events
    .map(
      (it) =>
        `<li><a href="./${eventSlug(it)}.html">${esc(it.displayTitle || it.title)}<span>${esc(
          [it.deadlineTs ? `${kstDate(it.deadlineTs)} 마감` : '', it.prizeSummary, it.sourceShort].filter(Boolean).join(' · ')
        )}</span></a></li>`
    )
    .join('\n')}</ul>
</section>`;
  return layout({
    title: '진행 중인 경품·기프티콘 이벤트 | 쌀먹 레이더',
    desc: '마감이 가까운 순서로 모아 본 경품, 기프티콘, 공공기관 이벤트',
    url: `${SITE_URL}e/`,
    body,
  });
}

async function writeIfChanged(file, content) {
  const old = await fs.readFile(file, 'utf-8').catch(() => null);
  if (old === null || old.replace(/\r\n/g, '\n') !== content) await fs.writeFile(file, content, 'utf-8');
}

// 이벤트별 페이지, 목록, 사이트맵 생성. 끝난 이벤트는 공유된 링크가 깨지지 않게 종료 안내로 바꿔 2주간 유지
export async function writeEventPages(docsDir, items, nowIso) {
  const dir = path.join(docsDir, 'e');
  const events = items
    .filter((it) => isPageEvent(it) && eventSlug(it) && (safeUrl(it.entryUrl) || safeUrl(it.url)))
    .sort((a, b) => (a.deadlineTs || 9e15) - (b.deadlineTs || 9e15) || new Date(b.publishedAt) - new Date(a.publishedAt));

  // GitHub Actions는 정해진 파일만 커밋하므로 페이지는 PC 자동 동기화에서만 갱신하고, 이미 있는 페이지만 연결
  if (process.env.GITHUB_ACTIONS) {
    const have = new Set(await fs.readdir(dir).catch(() => []));
    for (const it of events) if (have.has(`${eventSlug(it)}.html`)) it.hasPage = true;
    return { pages: 0, ended: 0 };
  }

  await fs.mkdir(dir, { recursive: true });
  const active = new Set(['index.html']);
  for (const it of events) {
    const name = `${eventSlug(it)}.html`;
    active.add(name);
    it.hasPage = true;
    await writeIfChanged(path.join(dir, name), renderEventPage(it));
  }
  await writeIfChanged(path.join(dir, 'index.html'), renderIndexPage(events));
  await writeIfChanged(path.join(dir, 'page.css'), PAGE_CSS);

  let ended = 0;
  const today = String(nowIso).slice(0, 10);
  for (const name of await fs.readdir(dir)) {
    if (!name.endsWith('.html') || active.has(name)) continue;
    const file = path.join(dir, name);
    const html = await fs.readFile(file, 'utf-8');
    const mark = html.match(/data-ended="(\d{4}-\d{2}-\d{2})"/);
    if (!mark) {
      const next = html
        .replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex" />')
        .replace(/<h1>/, () => `<p class="ended" data-ended="${today}">종료되었거나 목록에서 내려간 이벤트입니다.</p>\n<h1>`);
      await fs.writeFile(file, next, 'utf-8');
      ended++;
    } else if (Date.parse(today) - Date.parse(mark[1]) > KEEP_ENDED_DAYS * DAY_MS) {
      await fs.unlink(file);
    }
  }

  const urls = [SITE_URL, `${SITE_URL}e/`, ...events.map((it) => `${SITE_URL}e/${eventSlug(it)}.html`)];
  await writeIfChanged(
    path.join(docsDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`
  );
  return { pages: events.length, ended };
}
