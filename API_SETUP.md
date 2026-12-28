# 🔑 쌀먹 레이더 API · 수익화 연동 3분 체크리스트

코드 연동은 **이미 100% 완료**되어 있습니다. 아래에서 원하는 플랫폼 키만 발급받아 GitHub 저장소의 **Settings → Secrets and variables → Actions → New repository secret**에 등록하시면 코드 수정 없이 다음 갱신부터 자동으로 켜집니다!

> 저장소 Secrets 바로가기: https://github.com/irotomokor-jpg/ssalmeok-radar/settings/secrets/actions

---

## 1. 네이버 쇼핑 시세 비교 API (무료 · 2분 즉시 발급 ⭐)
IT 초특가 상품의 네이버 실시간 최저가를 조회해 **`🔥 시세대비 -28%`** 배지를 자동으로 붙여줍니다.

1. https://developers.naver.com 로그인 → **Application → 애플리케이션 등록**
2. 사용 API: **검색** 체크 / 환경: **WEB** (`https://irotomokor-jpg.github.io/ssalmeok-radar/`)
3. 발급된 값을 GitHub Secrets에 등록:
   - `NAVER_CLIENT_ID`
   - `NAVER_CLIENT_SECRET`

---

## 2. 아마존 어소시에이트 (미국/일본 직구 제휴 · 가입 즉시 발급 ⭐)
해외뽐뿌·클리앙에서 수집되는 아마존 링크 뒤에 자동으로 본인 제휴 태그를 붙여줍니다.

1. 미국: https://affiliate-program.amazon.com / 일본: https://affiliate.amazon.co.jp 가입 (사이트 URL에 `https://irotomokor-jpg.github.io/ssalmeok-radar/` 입력)
2. 발급받은 Tracking ID(예: `myid-20`)를 GitHub Secrets에 등록:
   - `AMAZON_US_TAG`
   - `AMAZON_JP_TAG`

---

## 3. 쿠팡 파트너스 API (핵심 수익원 · 누적 판매 15만 원 달성 후 해금)
수집된 모든 쿠팡 상품 링크를 공식 HMAC-SHA256 Deeplink API로 자동 변환합니다.

1. https://partners.coupang.com 가입 (웹사이트 주소에 `https://irotomokor-jpg.github.io/ssalmeok-radar/` 등록)
2. 초기 수동 링크로 누적 판매금액 **15만 원 달성 → 최종 승인** 완료
3. **[추가 기능 → 파트너스 API]**에서 키 발급 후 GitHub Secrets에 등록:
   - `COUPANG_ACCESS_KEY`
   - `COUPANG_SECRET_KEY`

---

## 4. 디스코드 / 텔레그램 실시간 초특가 푸시 알람 (무료 · 1분)
신규 IT 초특가·기프티콘이 감지되면 스마트폰으로 즉시 알림을 보냅니다.

- **디스코드**: 서버 채널 설정 → 연동 → 웹후크 만들기 → URL 복사 → Secret **`DISCORD_WEBHOOK_URL`** 등록
- **텔레그램**: `@BotFather`에서 봇 생성 → 토큰과 채팅 ID를 **`TELEGRAM_BOT_TOKEN`**, **`TELEGRAM_CHAT_ID`** 등록
- *(선택)* **`RADAR_PAGES_URL`**: `https://irotomokor-jpg.github.io/ssalmeok-radar/`

---

## ⚠️ 주의사항
- 쿠팡·알리·아마존 모두 **본인/가족 계정의 자가구매**는 계정 정지 사유이므로 절대 금지하세요.
- 대시보드 하단에 제휴 마케팅 고지 문구가 이미 포함되어 있으니 삭제하지 말고 유지하세요.
