# 쌀먹 레이더 작업 안내 (AI 공용)

Claude와 Antigravity가 이 폴더를 번갈아 개발합니다. 두 도구 모두 이 파일을 자동으로 읽습니다. 규칙은 여기에만 적고, 한 일과 할 일은 [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md)에 적습니다. 사용자에게는 쉬운 한국어로 답합니다.

- 사이트: https://irotomokor-jpg.github.io/ssalmeok-radar/
- 핫딜, 기프티콘·경품 이벤트, 쌀먹 혜택을 모아 보여 주는 한국어 모바일 웹입니다. 서버 없이 GitHub Pages로 운영합니다.

## 교대 규칙

`main` 브랜치와 폴더 하나를 함께 쓰므로 **한 번에 한 AI만** 고칩니다.

**시작할 때**
1. DEVELOPMENT_LOG.md 맨 위 "지금 상태"를 읽습니다. "작업 중"에 다른 AI가 적혀 있으면 고치지 말고 사용자에게 묻습니다.
2. `git status -sb`를 봅니다. `src`, `test`, `config`에 내가 만들지 않은 변경이 있으면 지우거나 커밋하지 말고 사용자에게 묻습니다.
3. `git pull --no-rebase origin main`을 합니다.
4. "작업 중"에 내 이름, 시각, 고칠 파일을 적습니다.

**마칠 때**
1. 아래 "배포 전 검증"을 하고 커밋, 푸시합니다. 고치다 만 코드를 남기지 않습니다.
2. DEVELOPMENT_LOG.md에 한 일, 확인한 결과, 남은 일을 적고 "작업 중"을 "없음"으로 바꿔 함께 올립니다.

## 10분마다 도는 자동 수집

- PC에서 `auto_sync_github.bat`이 약 10분마다 `src/update.mjs`를 실행하고 `docs/`와 `README.md`를 커밋, 푸시합니다. **그때 폴더에 있는 `src`를 그대로 씁니다.** 고치다 만 코드가 있으면 라이브 사이트가 깨집니다.
- 여러 파일을 고칠 때는 `src`, `test`, `config`, `docs`, `package.json`을 임시 폴더에 복사해 고치고 시험한 뒤, 한 번에 옮깁니다.
- `git log -1`로 `chore: local auto-sync` 커밋이 막 올라온 것을 확인하고, 그 직후 몇 분 안에 옮겨 커밋, 푸시합니다.
- 커밋할 파일은 하나씩 지정합니다. `git add .`와 `git add -A`는 쓰지 않습니다. 추적되지 않는 `data/`는 다른 프로그램의 것이니 건드리지 않습니다.
- 강제 푸시와 rebase는 하지 않습니다. `docs/data.json`이나 `docs/index.html`이 충돌하면 줄 단위로 합치지 말고 한쪽을 통째로 씁니다.
- 자동 수집 창을 끄거나 하나 더 켜지 않습니다. `src/auto_sync.mjs`를 고치면 스스로 다시 시작합니다.
- GitHub Actions도 약 30분마다, 그리고 `src`나 `config`를 푸시할 때 수집합니다. Gemini 키가 없어 AI 기능은 PC에서만 새로 동작합니다.

## 사용자가 정한 규칙

**정책**
- Cloudflare, CAPTCHA 같은 차단을 우회하지 않습니다(퀘이사존, 펨코, 아카, 알구몬, 어미새, 슈투 등).
- 새 출처는 robots.txt와 이용약관을 모두 확인하고, 허용될 때만 넣습니다. 거부된 곳은 기록에 있습니다.
- 응모 도우미가 개인정보 동의 체크박스나 최종 제출, 구매 버튼을 자동으로 누르게 하지 않습니다.
- 폴센트, 역대가 같은 가격 추적 서비스의 데이터를 긁지 않습니다.

**링크**
- 단일 상품이나 이벤트 카드는 칸이나 제목을 누르면 바로 외부 링크로 갑니다. 상세 창은 상세 버튼과 지난 핫딜가 줄로만 엽니다.
- 제목 자체가 여러 상품 모음글일 때만 옆 버튼 없이 칸을 눌러 아코디언을 펼칩니다.
- 다시 생기면 안 되는 오류: 뽐뿌 사이드바 광고(`shop.coupang.com/belkin`)나 이벤트코리아 푸터(`chatgpt.com`) 연결, 제목의 쇼핑몰과 다른 도메인, `…`로 잘린 주소, `상품바로가기>>>` 문구, 가격이 한 칸씩 밀림.

**수집 속도**
- 뽐뿌는 요청이 몰리면 429로 막힙니다. `src/enricher.mjs`의 `chunkSize=3`과 `250ms`, `PPOMPPU_GAP_MS`, `src/ended.mjs`의 대기 시간을 줄이지 않습니다. 손으로 시험할 때도 10초에 한 번을 넘기지 않습니다.
- `src/backfill_prices.mjs`는 과거 글을 대량으로 요청하므로 실행하지 않습니다.
- Gemini 무료 등급은 분당 횟수가 적습니다. 새 글만 한 번씩 묻고 결과를 저장해 다시 묻지 않습니다.

**하지 않기로 한 것**
- 텔레그램 알림, 신고·제보·제안 기능, 쿨엔조이 수집.
- 탭 숫자는 오늘 올라온 글만 셉니다. 수집 시각이 아니라 게시일 기준이며, 끝난 글과 게시일이 없는 글은 뺍니다.
- 가격 기록은 지우지 않고 쌓습니다. 없는 날의 가격을 추정하지 않습니다.

**코드와 비밀값**
- 외부 npm 패키지 없이 Node.js ESM만 씁니다. 기존 기능을 깨뜨리지 않습니다.
- API 키, 이메일, 토큰을 코드, 커밋, 문서, 로그, 채팅에 넣지 않습니다. Gemini 키는 저장소 밖 `%USERPROFILE%\.ssalmeok-radar\gemini_key.txt`에 있으며 내용을 출력하지 않습니다.
- 유료 서비스를 쓰거나 GitHub 설정, `.github/workflows`를 바꾸는 일은 사용자에게 먼저 묻습니다.

## 배포 전 검증

1. `npm test`를 모두 통과해야 합니다. 화면 안 스크립트의 문법 검사도 들어 있습니다.
2. 분류, 가격, 링크를 고쳤으면 `docs/data.json`의 실제 글로 이전 결과와 비교해 바뀐 글을 모두 눈으로 봅니다. 오분류, 잘못된 링크, 깨진 문구가 0건이어야 합니다.
3. 화면을 고쳤으면 휴대폰(375px)과 PC(1440px) 크기에서 직접 봅니다. `docs/index.html`은 자동으로 만들어지니 `src/renderer.mjs`를 고칩니다.
4. 푸시하고 1~2분 뒤 라이브 사이트에서 확인하고, 다음 자동 수집 뒤에도 그대로인지 봅니다.

`node src/update.mjs`는 실제로 수집하고 `docs/`를 바꿉니다. 자동 수집과 겹치지 않게 하고, 화면만 볼 때는 실행하지 않습니다.

## 구조

수집은 `src/update.mjs`가 순서대로 부릅니다: 읽기, 분류, 중복 정리, 링크 찾기, 종료 확인, AI 정리, 가격 비교, 순위, 화면 만들기.

| 파일 | 하는 일 |
|---|---|
| `config/sources.json` | 수집 출처 37곳 |
| `src/parsers.mjs` | 출처별 목록 읽기 |
| `src/classifier.mjs` | 분류, 가격·배송비, 기한 읽기 |
| `src/enricher.mjs` | 원문에서 실제 상품 링크 찾기, 모음글 나누기 |
| `src/event_pages.mjs` | 이벤트 페이지 읽기 |
| `src/ended.mjs`, `src/ai_ended.mjs` | 품절·종료 추적 |
| `src/ai_titles.mjs`, `src/ai_summary.mjs`, `src/ai_picks.mjs` | Gemini 분류, 한 줄 요약, 오늘의 추천 |
| `src/past_prices.mjs` | 지난 핫딜가 누적과 비교 (`docs/past_deals.json`) |
| `src/history.mjs` | IT 가격 기록 (`docs/price_history.json`) |
| `src/unit.mjs`, `src/ranking.mjs`, `src/same_product.mjs` | 단가, 추천순, 같은 상품 묶기 |
| `src/renderer.mjs`, `src/ui/app.css`, `src/ui/app.js` | 화면 HTML 골격과 정적 CSS·JS (`docs/app.css`, `docs/app.js`로 출력) |
| `src/qa.mjs` | 링크·종료·배지·사진 품질 자동 점검 (`docs/qa.json`) |
| `src/auto_sync.mjs` | PC 자동 수집과 푸시 (실질 변화 시 즉시, 무변화 시 60분 하트비트) |
| `extension/` | 크롬 응모 도우미 |

제휴 키 등록 방법은 [API_SETUP.md](API_SETUP.md)에 있습니다.
