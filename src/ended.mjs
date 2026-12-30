import { fetchSourceItems } from './parsers.mjs';
import { fetchWithRetry } from './utils.mjs';

const DAY_MS = 24 * 3600 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 끝난 글을 화면에 "종료"로 남겨 두는 시간. 그 뒤에는 원문이 목록에서 사라질 때까지 기록만 유지(다시 새 글로 들어오지 않게)
export const SHOW_ENDED_MS = DAY_MS;

export function markEnded(item, reason, nowMs = Date.now()) {
  const byPeriod = reason === 'period' && item.deadlineTs > 0 && item.deadlineTs < nowMs;
  return { ...item, isEnded: true, isExpired: true, endReason: reason, endedAt: new Date(byPeriod ? item.deadlineTs : nowMs).toISOString() };
}

export function shouldKeepEnded(item, retentionHours, nowMs = Date.now()) {
  const endedTs = Date.parse(item.endedAt) || 0;
  const pubTs = Date.parse(item.publishedAt) || 0;
  return nowMs < Math.max(endedTs + SHOW_ENDED_MS, pubTs + (item.syntheticDate ? 0 : retentionHours * 3600 * 1000));
}

// 뽐뿌 목록 한 쪽에 글 20~30개의 종료 표시가 함께 나오므로, 글을 하나씩 열지 않고 지난 쪽을 돌아가며 확인
// first: 매 주기 수집이 이미 읽는 쪽 다음부터 (RSS로 모으는 게시판은 1쪽부터)
const BOARDS = {
  ppomppu: { rows: 20, first: 3, maxPage: 30 },
  ppomppu8: { rows: 25, first: 3, maxPage: 15 },
  coupon: { rows: 30, first: 1, maxPage: 5 },
  money: { rows: 30, first: 1, maxPage: 5 },
  event2: { rows: 30, first: 1, maxPage: 5 },
};
const PAGES_PER_BATCH = 3;
const BATCH_GAP_MS = 20000;

function postKey(url = '') {
  const m = url.match(/[?&]id=(\w+)&no=(\d+)/);
  return m ? { board: m[1], no: Number(m[2]) } : null;
}

export async function trackPpomppuEnded(items, track = {}, { maxPages = 6 } = {}) {
  const byBoard = new Map();
  for (const item of items) {
    const key = item.sourceId?.startsWith('ppomppu-') ? postKey(item.url) : null;
    if (!key || !BOARDS[key.board] || item.isEnded) continue;
    if (!byBoard.has(key.board)) byBoard.set(key.board, new Map());
    byBoard.get(key.board).set(key.no, item);
  }

  const pages = [];
  for (const [board, posts] of byBoard) {
    const { rows, first, maxPage } = BOARDS[board];
    const nos = [...posts.keys()];
    const last = Math.min(maxPage, Math.ceil((Math.max(...nos) - Math.min(...nos)) / rows) + 1);
    for (let p = first; p <= last; p++) pages.push({ board, page: p, key: `${board}:${p}` });
  }
  const nextTrack = Object.fromEntries(pages.map(({ key }) => [key, Number(track[key] || 0)]));
  const plan = pages.sort((a, b) => nextTrack[a.key] - nextTrack[b.key]).slice(0, maxPages);

  const suspects = [];
  let checked = 0;
  let endedFound = 0;
  let limited = false;
  for (let i = 0; i < plan.length && !limited; i += PAGES_PER_BATCH) {
    await sleep(BATCH_GAP_MS);
    await Promise.all(
      plan.slice(i, i + PAGES_PER_BATCH).map(async ({ board, page, key }) => {
        try {
          const rows = await fetchSourceItems({
            id: 'track', type: 'ppomppu-html', encoding: 'euc-kr', limit: 40,
            url: `https://www.ppomppu.co.kr/zboard/zboard.php?id=${board}&page=${page}`,
          });
          if (rows.length < 10) return;
          nextTrack[key] = Date.now();
          const posts = byBoard.get(board);
          const seen = new Set();
          for (const row of rows) {
            const no = postKey(row.url)?.no;
            seen.add(no);
            const item = posts.get(no);
            if (!item || item.isEnded) continue;
            checked++;
            item.comments = Math.max(item.comments || 0, row.comments || 0); // 새 댓글이 달린 글을 다시 열어 보는 기준
            if (row.isEnded) {
              item.isEnded = true;
              item.endReason = 'track';
              endedFound++;
            }
          }
          // 앞뒤 글은 있는데 목록에서 빠진 글은 지워졌을 수 있어 원문을 직접 확인
          const lo = Math.min(...seen);
          const hi = Math.max(...seen);
          if (hi - lo < 200) {
            for (const [no, item] of posts) if (no > lo && no < hi && !seen.has(no) && !item.isEnded) suspects.push(item);
          }
        } catch (err) {
          if (/HTTP (?:429|403)/.test(err?.message || '')) limited = true;
        }
      })
    );
  }

  if (suspects.length && !limited) {
    await sleep(BATCH_GAP_MS);
    await Promise.all(
      suspects.slice(0, PAGES_PER_BATCH).map(async (item) => {
        try {
          await fetchWithRetry(item.url, { encoding: 'euc-kr', timeoutMs: 8000, retries: 0 });
        } catch (err) {
          if (!/HTTP (?:404|410)/.test(err?.message || '')) return;
          item.isEnded = true;
          item.endReason = 'deleted';
          endedFound++;
        }
      })
    );
  }
  return { pages: plan.length, checked, endedFound, limited, track: nextTrack };
}
