import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const INTERVAL_MIN = Math.max(3, Number(process.env.INTERVAL_MIN || 10));

async function runCmd(bin, args) {
  const { stdout, stderr } = await execFileAsync(bin, args, { cwd: ROOT_DIR, windowsHide: true });
  return (stdout || stderr || '').trim();
}

async function runGit(args) {
  return runCmd('git', args);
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

const SELF_PATH = fileURLToPath(import.meta.url);
const RESTART_EXIT_CODE = 75; // auto_sync_github.bat이 이 코드를 받으면 새 코드로 다시 실행
const ALREADY_RUNNING_EXIT_CODE = 76; // 이미 켜져 있으면 bat 창도 바로 닫힘
const ALERT_AFTER_FAILURES = 3;
const GENERATED = ['docs/data.json', 'docs/version.json', 'docs/qa.json', 'docs/index.html', 'docs/app.css', 'docs/app.js', 'docs/feed.xml', 'docs/manifest.json', 'docs/price_history.json', 'docs/past_deals.json', 'docs/sw.js', 'docs/icon.svg', 'docs/sitemap.xml', 'docs/e', 'README.md'];
const selfMtime = (await fs.stat(SELF_PATH)).mtimeMs;

let running = false;
let failures = 0;

// 푸시가 연속 실패하면 창을 최소화해 둔 상태에서도 알 수 있도록 윈도우 알림을 1회 표시
async function alertUser(message) {
  if (process.platform !== 'win32') return;
  const script =
    "Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $n = New-Object System.Windows.Forms.NotifyIcon; " +
    "$n.Icon = [System.Drawing.SystemIcons]::Warning; $n.Visible = $true; " +
    "$n.ShowBalloonTip(10000, 'Ssalmeok Radar', $env:RADAR_ALERT, 'Warning'); Start-Sleep 8; $n.Dispose()";
  await execFileAsync('powershell.exe', ['-NoProfile', '-Command', script], {
    windowsHide: true,
    env: { ...process.env, RADAR_ALERT: message },
  }).catch(() => {});
}

// 원격(main)과 병합. 생성 파일은 줄 단위로 섞이면 깨지므로 항상 방금 만든 로컬 버전을 통째로 유지
async function mergeRemote() {
  await runGit(['fetch', 'origin', 'main']);
  const [behind] = (await runGit(['rev-list', '--count', 'HEAD..origin/main'])).split(/\s+/);
  if (Number(behind) === 0) return;
  const ours = await runGit(['rev-parse', 'HEAD']);
  try {
    await runGit(['merge', '-X', 'ours', '--no-edit', 'origin/main']);
  } catch (err) {
    await runGit(['merge', '--abort']).catch(() => {});
    throw new Error(`원격 병합 실패: ${(err.stderr || err.message || '').trim().slice(0, 300)}`);
  }
  await runGit(['checkout', ours, '--', ...GENERATED]);
  const restored = await runGit(['diff', '--cached', '--name-only']);
  if (restored) await runGit(['commit', '--amend', '--no-edit']);
}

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

    // 1) 매 주기마다 새 Node 프로세스로 실행해 코드 수정 시 재시작 없이도 항상 최신 로직 반영
    const out = await runCmd(process.execPath, [path.join(ROOT_DIR, 'src', 'update.mjs')]);
    if (out) console.log(out);

    // 2) docs/ 또는 README.md 변경사항이 있으면 커밋 & 푸시
    const status = await runGit(['status', '--porcelain', 'docs/', 'README.md']);
    if (status) {
      // 생성 파일만 커밋 (작업 중인 소스 수정이 자동 커밋에 섞이지 않게 경로를 지정)
      await runGit(['add', ...GENERATED]);
      await runGit(['commit', '-m', `chore: local auto-sync (${nowKstLabel()} KST)`, '--', ...GENERATED]);
    }

    // 3) 커밋을 먼저 해 작업 폴더를 비운 뒤 원격 변경을 병합하고 푸시. 그 사이 원격이 또 바뀌면 한 번 더 시도
    await mergeRemote();
    try {
      await runGit(['push', 'origin', 'main']);
    } catch {
      await mergeRemote();
      await runGit(['push', 'origin', 'main']);
    }
    const ahead = await runGit(['rev-list', '--count', 'origin/main..HEAD']);
    if (Number(ahead) > 0) throw new Error(`푸시 후에도 로컬 커밋 ${ahead}개가 올라가지 않았습니다.`);
    failures = 0;

    console.log(`[${nowKstLabel()}] ✅ GitHub 자동 푸시 완료! (https://irotomokor-jpg.github.io/ssalmeok-radar/)`);
  } catch (err) {
    failures++;
    console.error(`[${nowKstLabel()}] ⚠️ 동기화 실패 ${failures}회 연속 (다음 주기에 자동 재시도):`, (err.stderr || err.message || '').trim());
    if (failures === ALERT_AFTER_FAILURES) {
      await alertUser(`GitHub 동기화가 ${failures}회 연속 실패했습니다. 라이브 사이트가 갱신되지 않고 있어요. 자동 동기화 창을 확인해 주세요.`);
    }
  } finally {
    running = false;
    const changed = (await fs.stat(SELF_PATH).catch(() => null))?.mtimeMs;
    if (changed && changed !== selfMtime) {
      console.log('♻️  auto_sync.mjs가 수정되어 새 코드로 다시 시작합니다.');
      process.exit(RESTART_EXIT_CODE);
    }
    console.log(`⏱️  다음 자동 갱신: ${INTERVAL_MIN}분 뒤... (종료: Ctrl+C)`);
  }
}

// 로그인 자동 실행과 바탕화면 아이콘이 겹쳐도 하나만 돌도록 이름 있는 파이프를 잠금으로 사용
if (process.platform === 'win32') {
  const lock = net.createServer();
  await new Promise((resolve) => {
    lock.once('error', () => {
      console.log('이미 자동 동기화가 실행 중입니다.');
      process.exit(ALREADY_RUNNING_EXIT_CODE);
    });
    lock.listen(process.env.RADAR_LOCK || '\\\\.\\pipe\\ssalmeok-radar-sync', resolve);
  });
}

console.log('==============================================================');
console.log('  🌾 쌀먹 레이더 상시 자동 갱신 & GitHub 동기화 모드 (충돌방지 v3)');
console.log(`  주기: ${INTERVAL_MIN}분마다 (창을 최소화해 두면 계속 자동 업데이트됩니다)`);
console.log('==============================================================');

await syncOnce();
setInterval(syncOnce, INTERVAL_MIN * 60 * 1000);
