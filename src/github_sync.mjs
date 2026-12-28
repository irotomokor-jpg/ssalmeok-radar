// GitHub Issues 기반 무료 커뮤니티 DB (유저 제보 / 품절 신고) + Actions 요약 리포트 & 장애 알림 엔진

import fs from 'node:fs/promises';
import { formatKst } from './utils.mjs';

const DEFAULT_REPO = process.env.GITHUB_REPOSITORY || 'irotomokor-jpg/ssalmeok-radar';

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ssalmeok-radar-bot',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

function parseIssueFormField(body = '', label) {
  const re = new RegExp(`###\\s*${label}[^\\r\\n]*\\r?\\n+([\\s\\S]*?)(?=\\r?\\n###\\s|$)`, 'i');
  const m = body.match(re);
  if (!m) return '';
  const val = m[1].trim();
  return /^_?No response_?$/i.test(val) ? '' : val;
}

// 1) 'sold-out' 라벨로 신고된 오픈 이슈에서 품절/종료 항목 ID 및 URL 수집
export async function fetchSoldOutReports(repo = DEFAULT_REPO) {
  try {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 7000);
    const res = await fetch(
      `https://api.github.com/repos/${repo}/issues?state=open&labels=sold-out&per_page=50`,
      { headers: buildHeaders(), signal: ac.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return { ids: new Set(), urls: new Set() };
    const issues = await res.json();
    const ids = new Set();
    const urls = new Set();
    for (const iss of issues || []) {
      if (iss.pull_request) continue;
      const body = iss.body || '';
      const id = parseIssueFormField(body, '항목 ID');
      const url = parseIssueFormField(body, '항목 링크');
      if (id) ids.add(id.trim());
      if (url && /^https?:\/\//i.test(url)) urls.add(url.trim());
    }
    return { ids, urls };
  } catch {
    return { ids: new Set(), urls: new Set() };
  }
}

// 2) 'community-deal' 라벨이 붙은 승인된 유저 제보 이슈를 피드 항목으로 변환
export function parseGithubIssuesJson(rawJson, source) {
  const issues = JSON.parse(rawJson);
  if (!Array.isArray(issues)) return [];
  const items = [];

  for (const iss of issues.slice(0, source.limit || 20)) {
    if (iss.pull_request) continue;
    const body = iss.body || '';
    const rawTitle = (iss.title || '').replace(/^\[제보\]\s*/i, '').trim();
    if (!rawTitle) continue;

    const category = parseIssueFormField(body, '분류');
    const url = parseIssueFormField(body, '이벤트 / 상품 바로가기 링크') || iss.html_url;
    const priceOrPrize = parseIssueFormField(body, '가격\\(배송비 포함\\) 또는 경품·인원');
    const deadline = parseIssueFormField(body, '마감일');
    const note = parseIssueFormField(body, '참여 조건 / 체감가 팁');

    const title = [rawTitle, priceOrPrize ? `(${priceOrPrize})` : '', deadline ? `(${deadline})` : '']
      .filter(Boolean)
      .join(' ');
    const snippet = [priceOrPrize ? `경품: ${priceOrPrize}` : '', note, `제보: @${iss.user?.login || 'community'}`]
      .filter(Boolean)
      .join(' · ');

    items.push({
      id: `gh-issue:${iss.number}`,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceColor: source.color,
      title,
      url: iss.html_url,
      entryUrl: /^https?:\/\//i.test(url) ? url : iss.html_url,
      entryCta: '제보 링크 열기',
      formType: 'event-page',
      entryChecked: true,
      snippet,
      author: iss.user?.login || 'community',
      thumbnail: '',
      boardCategory: category || '유저제보',
      publishedAt: iss.created_at || new Date().toISOString(),
      comments: iss.comments || 0,
      likes: (iss.reactions?.total_count || 0) + 2,
      views: 0,
      isEnded: false,
    });
  }
  return items;
}

// 3) GitHub Actions 실행 요약 대시보드 ($GITHUB_STEP_SUMMARY) 작성
export async function writeGithubStepSummary(payload, extra = {}) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;

  const sources = payload.sources || [];
  const okList = sources.filter((s) => s.ok);
  const failList = sources.filter((s) => !s.ok);
  const rows = sources
    .map((s) => `| ${s.ok ? '✅' : '❌'} | ${s.name} | ${s.fetched} | ${s.kept} | ${s.durationMs}ms | ${s.error || '-'} |`)
    .join('\n');

  const md = `## 🌾 쌀먹 레이더 수집 리포트 (${formatKst(payload.updatedAt)})

- **소스 상태**: \`${okList.length} / ${sources.length}\` 정상 ${failList.length ? `(⚠️ 실패 ${failList.length}건)` : '(전원 정상)'}
- **라이브 딜**: 총 \`${payload.totalCount}건\` (IT 초특가 \`${payload.techHotCount}\` · 기프티콘 \`${payload.gifticonCount}\` · 금융·코인 \`${payload.financeCount}\` · 게임 \`${payload.gameCount}\`)
- **가격 히스토리 DB**: \`${payload.trackedPrices || 0}\`개 상품 추적 중${extra.soldOutRemoved ? ` · 품절 신고 반영 \`${extra.soldOutRemoved}건\`` : ''}

<details>
<summary>전체 소스 상세 현황 (${sources.length}개)</summary>

| 상태 | 소스명 | 수집 | 반영 | 소요 | 비고 |
|---|---|---:|---:|---:|---|
${rows}

</details>
`;

  await fs.appendFile(summaryPath, md, 'utf-8').catch(() => {});
}

// 4) GitHub Actions 전용: 2개 이상 소스 장애 시 'source-alert' 이슈 자동 생성/업데이트, 복구 시 자동 종료
export async function syncSourceHealthIssue(payload) {
  if (!process.env.GITHUB_ACTIONS || !process.env.GITHUB_TOKEN) return;
  const repo = DEFAULT_REPO;
  const headers = buildHeaders();
  const sources = payload.sources || [];
  const failed = sources.filter((s) => !s.ok && s.id !== 'github-community-deals');

  try {
    // 필요한 라벨 자동 생성 (이미 있으면 422 무시)
    for (const [name, color, desc] of [
      ['community-deal', '00a86b', '승인된 커뮤니티 제보 특가·이벤트 (사이트 자동 반영)'],
      ['deal-submission', '3182f6', '사용자 신규 제보 대기'],
      ['sold-out', 'f04452', '품절·종료 신고 (사이트 자동 숨김)'],
      ['source-alert', 'd97706', '자동 수집 소스 장애 감지 알림'],
    ]) {
      await fetch(`https://api.github.com/repos/${repo}/labels`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, color, description: desc }),
      }).catch(() => {});
    }

    const listRes = await fetch(
      `https://api.github.com/repos/${repo}/issues?state=open&labels=source-alert&per_page=5`,
      { headers }
    );
    if (!listRes.ok) return;
    const existing = (await listRes.json()).filter((i) => !i.pull_request);

    if (failed.length >= 2) {
      const title = `[자동감지] 수집 소스 ${failed.length}곳 장애 발생`;
      const body = `마지막 확인: **${formatKst(payload.updatedAt)}**\n\n아래 소스에서 수집 오류가 감지되었습니다:\n\n${failed
        .map((s) => `- **${s.name}** (\`${s.id}\`): \`${s.error || 'unknown'}\``)
        .join('\n')}\n\n> 정상 복구되면 이 이슈는 GitHub Actions가 자동으로 닫습니다.`;

      if (existing.length > 0) {
        await fetch(`https://api.github.com/repos/${repo}/issues/${existing[0].number}`, {
          method: 'PATCH',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, body }),
        });
      } else {
        await fetch(`https://api.github.com/repos/${repo}/issues`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, body, labels: ['source-alert'] }),
        });
      }
    } else if (existing.length > 0) {
      for (const iss of existing) {
        await fetch(`https://api.github.com/repos/${repo}/issues/${iss.number}/comments`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ body: `✅ **${formatKst(payload.updatedAt)}** 기준 모든 수집 소스가 정상 복구되어 이슈를 자동 종료합니다.` }),
        });
        await fetch(`https://api.github.com/repos/${repo}/issues/${iss.number}`, {
          method: 'PATCH',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: 'closed' }),
        });
      }
    }
  } catch {
    // Non-fatal in CI
  }
}
