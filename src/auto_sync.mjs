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

async function syncOnce() {
  if (running) return;
  running = true;
  console.log(`\n[${nowKstLabel()}] 🔄 자동 수집 및 GitHub 동기화 시작...`);

  try {
    // 1) 원격 변경사항(GitHub Actions가 올린 커밋 등) 먼저 안전하게 동기화
    await runGit(['pull', '--rebase', '--autostash', 'origin', 'main']).catch(() => {});

    // 2) 17개 소스 수집 + 유효기간 지난 글 자동 삭제 + HTML 생성
    await runUpdate();

    // 3) docs/ 변경사항이 있으면 커밋 & 푸시
    const status = await runGit(['status', '--porcelain', 'docs/']);
    if (!status) {
      console.log(`[${nowKstLabel()}] ℹ️ 변경된 항목이 없어 푸시를 건너뜁니다.`);
      return;
    }

    await runGit(['add', 'docs/data.json', 'docs/index.html', 'docs/manifest.json', 'docs/price_history.json']);
    await runGit(['commit', '-m', `chore: local auto-sync (${nowKstLabel()} KST)`]);
    await runGit(['pull', '--rebase', 'origin', 'main']).catch(() => {});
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
console.log('  🌾 쌀먹 레이더 상시 자동 갱신 & GitHub 동기화 모드');
console.log(`  주기: ${INTERVAL_MIN}분마다 (창을 최소화해 두면 계속 자동 업데이트됩니다)`);
console.log('==============================================================');

await syncOnce();
setInterval(syncOnce, INTERVAL_MIN * 60 * 1000);
