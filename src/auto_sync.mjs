import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { runUpdate } from './update.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const INTERVAL_MIN = Math.max(3, Number(process.env.INTERVAL_MIN || 10));

async function runGit(args) {
  const { stdout, stderr } = await execFileAsync('git', args, { cwd: ROOT_DIR, windowsHide: true });
  return (stdout || stderr || '').trim();
}

function nowKstLabel() {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());
}

let running = false;

async function healGitState() {
  // 혹시 이전 실행에서 rebase/merge가 꼬여있으면 자동으로 main 브랜치로 안전 복구
  await runGit(['rebase', '--abort']).catch(() => {});
  await runGit(['merge', '--abort']).catch(() => {});
  await runGit(['checkout', 'main']).catch(() => {});
}

async function syncOnce() {
  if (running) return;
  running = true;
  console.log(`\n[${nowKstLabel()}] 🔄 자동 수집 및 GitHub 동기화 시작...`);

  try {
    await healGitState();

    // 1) 원격 변경사항(GitHub Actions 커밋 등) 먼저 충돌 없이 병합 (-X ours로 rebase 멈춤 원천 차단)
    await runGit(['fetch', 'origin', 'main']).catch(() => {});
    await runGit(['merge', '-X', 'ours', '--no-edit', 'origin/main']).catch(() => {});

    // 2) 25개 소스 수집 + 유효기간 지난 글 자동 삭제 + 가격 DB 갱신 + HTML 생성
    await runUpdate();

    // 3) docs/ 변경사항이 있으면 커밋 & 푸시
    const status = await runGit(['status', '--porcelain', 'docs/']);
    if (!status) {
      console.log(`[${nowKstLabel()}] ℹ️ 변경된 항목이 없어 푸시를 건너뜁니다.`);
      return;
    }

    await runGit(['add', 'docs/data.json', 'docs/index.html', 'docs/manifest.json', 'docs/price_history.json']);
    await runGit(['commit', '-m', `chore: local auto-sync (${nowKstLabel()} KST)`]);

    // 푸시 직전 원격에 새 커밋이 생겼더라도 충돌 없이 자동 병합 후 푸시
    await runGit(['fetch', 'origin', 'main']).catch(() => {});
    await runGit(['merge', '-X', 'ours', '--no-edit', 'origin/main']).catch(() => {});
    await runGit(['push', 'origin', 'main']);

    console.log(`[${nowKstLabel()}] ✅ GitHub 자동 푸시 완료! (https://irotomokor-jpg.github.io/ssalmeok-radar/)`);
  } catch (err) {
    console.error(`[${nowKstLabel()}] ⚠️ 동기화 중 오류 (다음 주기에 자동 재시도):`, err.message);
  } finally {
    running = false;
    console.log(`⏱️  다음 자동 갱신: ${INTERVAL_MIN}분 뒤... (종료: Ctrl+C)`);
  }
}

console.log('==============================================================');
console.log('  🌾 쌀먹 레이더 상시 자동 갱신 & GitHub 동기화 모드 (충돌방지 v2)');
console.log(`  주기: ${INTERVAL_MIN}분마다 (창을 최소화해 두면 계속 자동 업데이트됩니다)`);
console.log('==============================================================');

await syncOnce();
setInterval(syncOnce, INTERVAL_MIN * 60 * 1000);
