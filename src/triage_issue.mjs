// GitHub Issues 무인 심사 · 즉시 반영 트리거 · 만료 이슈 자동 정리 봇
// - deal-submission ([제보]): URL 유효성·접속 가능성·스팸/중복 검사 후 자동 'community-deal' 승인 라벨 부착
// - sold-out ([품절]): 항목 ID/링크 확인 후 즉시 반영 트리거
// - cleanup (매일 새벽 03:00 KST): 5일 지난 sold-out 이슈 및 14일 지난 community-deal 이슈 자동 종료

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT_DIR, 'docs', 'data.json');

const REPO = process.env.GITHUB_REPOSITORY || 'irotomokor-jpg/ssalmeok-radar';
const TOKEN = process.env.GITHUB_TOKEN || '';
const MODE = process.argv[2] || 'triage';

const SPAM_RE = /(?:카지노|토토|바카라|슬롯|도박|성인|대출|불법|텔레그램\s*홍보|bit\.ly\/spam|viagra|casino)/i;

function ghHeaders() {
  const h = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ssalmeok-radar-triage-bot',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  return h;
}

async function ghApi(endpoint, { method = 'GET', body } = {}) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${endpoint}`, {
    method,
    headers: ghHeaders(),
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`GitHub API ${method} ${endpoint} -> ${res.status}: ${txt.slice(0, 200)}`);
  }
  return res.status === 204 ? null : res.json();
}

export function parseIssueField(body = '', label) {
  const re = new RegExp(`###\\s*${label}[^\\r\\n]*\\r?\\n+([\\s\\S]*?)(?=\\r?\\n###\\s|$)`, 'i');
  const m = body.match(re);
  if (!m) return '';
  const val = m[1].trim();
  return /^_?No response_?$/i.test(val) ? '' : val;
}

async function setOutput(key, value) {
  if (process.env.GITHUB_OUTPUT) {
    await fs.appendFile(process.env.GITHUB_OUTPUT, `${key}=${value}\n`, 'utf-8');
  }
}

async function checkUrlReachable(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return { ok: false, reason: '올바른 URL 형식이 아닙니다.' };
  }
  if (!['http:', 'https:'].includes(u.protocol)) {
    return { ok: false, reason: 'http 또는 https 링크만 등록할 수 있습니다.' };
  }
  if (/^(?:localhost|127\.|10\.|192\.168\.|169\.254\.)/i.test(u.hostname)) {
    return { ok: false, reason: '내부 네트워크 주소는 등록할 수 없습니다.' };
  }

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 7000);
  try {
    const res = await fetch(u.toString(), {
      method: 'GET',
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SsalmeokRadar/1.0)' },
      signal: ac.signal,
    });
    clearTimeout(timer);
    // 200~399 또는 봇 차단 403/405는 실제 존재하는 외부 페이지로 인정, 404/410/5xx만 거부
    if (res.status >= 400 && res.status !== 403 && res.status !== 405) {
      return { ok: false, reason: `링크에 접속할 수 없습니다 (HTTP ${res.status}).` };
    }
    return { ok: true, status: res.status };
  } catch (err) {
    clearTimeout(timer);
    return { ok: false, reason: `링크 응답 확인 실패 (${err.message}).` };
  }
}

async function isDuplicateUrl(targetUrl) {
  try {
    const data = JSON.parse(await fs.readFile(DATA_PATH, 'utf-8'));
    const clean = targetUrl.replace(/\/+$/, '').toLowerCase();
    return (data.items || []).some((it) => {
      const u1 = (it.url || '').replace(/\/+$/, '').toLowerCase();
      const u2 = (it.entryUrl || '').replace(/\/+$/, '').toLowerCase();
      return u1 === clean || (u2 && u2 === clean);
    });
  } catch {
    return false;
  }
}

async function handleTriageEvent() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) {
    console.log('ℹ️ GITHUB_EVENT_PATH 미설정 — 로컬 테스트 모드');
    return;
  }
  const event = JSON.parse(await fs.readFile(eventPath, 'utf-8'));
  const issue = event.issue;
  if (!issue || issue.pull_request) return;

  const num = issue.number;
  const title = issue.title || '';
  const body = issue.body || '';
  const labels = (issue.labels || []).map((l) => l.name);

  // 1) 품절 신고 처리
  if (labels.includes('sold-out') || /^\[품절\]/i.test(title)) {
    const itemId = parseIssueField(body, '항목 ID');
    const itemUrl = parseIssueField(body, '항목 링크');
    if (!itemId && !itemUrl) {
      await ghApi(`/issues/${num}/comments`, {
        method: 'POST',
        body: { body: '⚠️ **항목 ID** 또는 **항목 링크**가 비어 있어 자동 처리할 수 없습니다. 앱의 상세 시트 하단 `GitHub 전체 품절 제보` 링크를 통해 접수해 주세요.' },
      });
      await setOutput('should_rebuild', 'false');
      return;
    }
    if (!labels.includes('sold-out')) {
      await ghApi(`/issues/${num}/labels`, { method: 'POST', body: { labels: ['sold-out'] } });
    }
    await ghApi(`/issues/${num}/comments`, {
      method: 'POST',
      body: { body: `✅ **품절 신고가 자동 접수되었습니다.**\n\n- 대상: \`${itemId || itemUrl}\`\n- 지금 즉시 대시보드를 다시 빌드해 모든 사용자 화면에서 제거합니다. (5일 후 이 이슈는 자동 종료됩니다)` },
    });
    await setOutput('should_rebuild', 'true');
    return;
  }

  // 2) 신규 특가·기프티콘 제보 자동 심사
  if (labels.includes('deal-submission') || /^\[제보\]/i.test(title)) {
    if (labels.includes('community-deal')) {
      await setOutput('should_rebuild', 'true');
      return;
    }

    const url = parseIssueField(body, '이벤트 / 상품 바로가기 링크');
    const combined = `${title} ${body}`;

    if (SPAM_RE.test(combined)) {
      await ghApi(`/issues/${num}/comments`, {
        method: 'POST',
        body: { body: '🚫 자동 심사 기준(스팸/부적절 키워드)에 걸려 자동 승인되지 않았습니다.' },
      });
      await ghApi(`/issues/${num}`, { method: 'PATCH', body: { state: 'closed' } });
      await setOutput('should_rebuild', 'false');
      return;
    }

    if (!url) {
      await ghApi(`/issues/${num}/comments`, {
        method: 'POST',
        body: { body: '⚠️ **바로가기 링크(URL)**를 입력해 주시면 자동 심사 후 바로 사이트에 반영됩니다!' },
      });
      await setOutput('should_rebuild', 'false');
      return;
    }

    if (await isDuplicateUrl(url)) {
      await ghApi(`/issues/${num}/comments`, {
        method: 'POST',
        body: { body: 'ℹ️ 이미 쌀먹 레이더에 등록되어 있는 링크입니다! 제보해 주셔서 감사합니다.' },
      });
      await ghApi(`/issues/${num}`, { method: 'PATCH', body: { state: 'closed' } });
      await setOutput('should_rebuild', 'false');
      return;
    }

    const reach = await checkUrlReachable(url);
    if (!reach.ok) {
      await ghApi(`/issues/${num}/comments`, {
        method: 'POST',
        body: { body: `⚠️ 링크 자동 확인에 실패했어요: **${reach.reason}**\n주소를 수정해 주시면 다시 자동으로 심사합니다.` },
      });
      await setOutput('should_rebuild', 'false');
      return;
    }

    await ghApi(`/issues/${num}/labels`, { method: 'POST', body: { labels: ['community-deal'] } });
    await ghApi(`/issues/${num}/comments`, {
      method: 'POST',
      body: {
        body: `✅ **자동 심사 통과! 제보 감사합니다.**\n\n- 링크 정상 확인 완료 (\`${url}\`)\n- \`community-deal\` 라벨을 부착했고, **지금 바로 대시보드에 자동 반영**합니다! (약 1분 후 사이트에 노출됩니다)`,
      },
    });
    await setOutput('should_rebuild', 'true');
  }
}

async function handleCleanup() {
  const now = Date.now();
  const soldOutCutoff = now - 5 * 24 * 3600 * 1000;
  const dealCutoff = now - 14 * 24 * 3600 * 1000;
  let closedCount = 0;

  for (const [label, cutoff, daysLabel] of [
    ['sold-out', soldOutCutoff, '5일'],
    ['community-deal', dealCutoff, '14일'],
  ]) {
    const issues = await ghApi(`/issues?state=open&labels=${encodeURIComponent(label)}&per_page=50`);
    for (const iss of issues || []) {
      if (iss.pull_request) continue;
      const createdTs = new Date(iss.created_at).getTime();
      if (!Number.isNaN(createdTs) && createdTs < cutoff) {
        await ghApi(`/issues/${iss.number}/comments`, {
          method: 'POST',
          body: { body: `🧹 등록 후 ${daysLabel}이 경과하여 자동 정리(종료) 처리되었습니다.` },
        });
        await ghApi(`/issues/${iss.number}`, { method: 'PATCH', body: { state: 'closed' } });
        closedCount++;
      }
    }
  }
  console.log(`🧹 만료 이슈 자동 정리 완료: ${closedCount}건 종료`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const fn = MODE === 'cleanup' ? handleCleanup : handleTriageEvent;
  fn().catch((err) => {
    console.error('❌ 이슈 봇 오류:', err);
    process.exit(1);
  });
}
