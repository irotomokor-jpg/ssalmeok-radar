// GitHub Actions 요약 리포트와 수집 장애 알림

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

// 1) GitHub Actions 실행 요약 대시보드 ($GITHUB_STEP_SUMMARY) 작성
export async function writeGithubStepSummary(payload) {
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
- **가격 히스토리 DB**: \`${payload.trackedPrices || 0}\`개 상품 추적 중

<details>
<summary>전체 소스 상세 현황 (${sources.length}개)</summary>

| 상태 | 소스명 | 수집 | 반영 | 소요 | 비고 |
|---|---|---:|---:|---:|---|
${rows}

</details>
`;

  await fs.appendFile(summaryPath, md, 'utf-8').catch(() => {});
}

// 2) GitHub Actions 전용: 2개 이상 소스 장애 시 'source-alert' 이슈 자동 생성/업데이트, 복구 시 자동 종료
export async function syncSourceHealthIssue(payload) {
  if (!process.env.GITHUB_ACTIONS || !process.env.GITHUB_TOKEN) return;
  const repo = DEFAULT_REPO;
  const headers = buildHeaders();
  const sources = payload.sources || [];
  const failed = sources.filter((s) => !s.ok);

  try {
    // 필요한 라벨 자동 생성 (이미 있으면 422 무시)
    for (const [name, color, desc] of [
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
