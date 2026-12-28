# 쌀먹 레이더 (Ssalmeok Radar)

[![Update Ssalmeok Radar](https://github.com/irotomokor-jpg/ssalmeok-radar/actions/workflows/update-radar.yml/badge.svg)](https://github.com/irotomokor-jpg/ssalmeok-radar/actions/workflows/update-radar.yml)
[![Live Dashboard](https://img.shields.io/badge/Live-GitHub%20Pages-3182F6?logo=github)](https://irotomokor-jpg.github.io/ssalmeok-radar/)
[![RSS Feed](https://img.shields.io/badge/RSS-feed.xml-F26522?logo=rss)](https://irotomokor-jpg.github.io/ssalmeok-radar/feed.xml)

한국 주요 커뮤니티와 공식 API **32개 소스**에서 **IT·전자 초특가 · 기프티콘·경품 · 금융·코인 이벤트 · 무료 혜택**을 실시간 수집하고, 토스 스타일 모바일 PWA 대시보드(`docs/index.html`)와 공식 RSS 피드(`docs/feed.xml`)로 자동 발행하는 제로 디펜던시(Node.js 22+) 프로젝트입니다.

<!-- LIVE_BOARD_START -->
> **실시간 현황** · 마지막 갱신: `2026. 12. 28. 21:58` · 수집 소스 `29/37` 정상 · 라이브 `572건` (IT 초특가 `37` · 기프티콘 `44` · 금융·코인 `9`)
>
> 🔗 **[라이브 대시보드 바로가기](https://irotomokor-jpg.github.io/ssalmeok-radar/)** · 📡 **[RSS 피드 구독](https://irotomokor-jpg.github.io/ssalmeok-radar/feed.xml)** · 📝 **[특가·이벤트 제보하기](https://github.com/irotomokor-jpg/ssalmeok-radar/issues/new?template=submit-deal.yml)**

### 지금 뜨는 IT 초특가 TOP 5

| 상품명 | 가격 · 할인 | 출처 |
|---|---|---|
| [SANDISK 512GB microSD Express 99.99...](https://www.amazon.com/gp/product/B0DTQ35NH6/ref=sw_img_1?smid=&th=1&linkCode=ll1&tag=ruliweb05-20) | - | 아마존 |
| [[ 카멜마운트 ] 겨울 가전 특별전! 모니터암·TV스탠드 최대 78% 할인 (~1/3) (53](https://bit.ly/3W8euEd) | 53,100원 · 78%↓ | 네이버 |
| [최저 높이 48cm부터! 좌식,소파 앞 활용 제닉스 듀얼핏 모션데스크 특가 134,00… (1](https://coolenjoy.net/bbs/jirum/3609953) | 134,000원 | 네이버 |
| [16인치 FHD 모니터($49.52/무료) 아무두 15.6 ($37.88/무료) 미지아 S50](https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu8&no=110124) | $49.52 · 무료배송 | 알리뽐뿌 |
| [레이저 블랙위도우V4 TKL 에바-02 에디션 (28980엔)](https://www.amazon.co.jp/dp/B0GMFSVNMP) | - | 아마존 |

### 추천 기프티콘 · 경품 TOP 5

| 이벤트명 | 경품 · 방식 | 마감 |
|---|---|---|
| [[보건복지부 / 한국건강증진개발원] 제16차 미래 건강전략 포럼 실시간 시청 & 사전등록 이벤](https://answer.moaform.com/answers/MPx30D) | 🎁사전등록 이벤트 테블릿PC 1명 / 디지털 혈압계 1명 / 기프트카드 1만원권 · 1명 추첨 | 진행중 |
| [[배스킨라빈스] 1만원 이상 구입시 50% 할인 해피앱 쿠폰 (12/28...](https://napi.happypointcard.com/page/event/event-view.spc?eventseq=ae6f4ca9a9a8aab6b1e327dd7d9aad85) | 배스킨라빈스 | 진행중 |
| [카카오페이 굿딜 아메리카노 100원 쿠폰 선착순](https://www.ppomppu.co.kr/zboard/view.php?id=money&no=551035) | 웹페이지 응모 | 진행중 |
| [[권리지켜] 전자문서 발송하면 스타벅스 상품권 (선착순 300장)](https://www.allrights.kr/encore-event/) | 스타벅스 5천원 상품권, 발송 1건당 1장 / ... · 선착순 300장 | 12.24 ~ 1.31 |
| [[주영통신(주)] COLORFUL BATTLE-AX B850M-PLUS S WIFI7 V14](https://event.danawa.com/colorfula_261222) | 키오시아 micro SD Exceria G3(128GB) | ~1/7 |
<!-- LIVE_BOARD_END -->

---

## 주요 기능 (v4.2)

- **32개 실시간 소스 통합 수집**: 뽐뿌(국내/해외/알리/이벤트/쿠폰/재테크), 쿨엔조이(지름·특가존), 클리앙, 루리웹, 딜바다(국내/해외/무료응모/쿠폰), 이벤트코리아(`events.kr`), 다나와 공식 이벤트 & DPG, 업비트·코인원 공식 이벤트 API, 에픽·스팀 공식 API, GitHub 커뮤니티 제보 등
- **가격 분석 & 사기·낚시 방지**: 정가 대비 할인율(`%↓`), 적립·쿠폰 차감 체감가, **배송비 포함 총액**, 인라인 SVG **가격 추이 그래프**, 네이버 최저가·다나와 시세·유튜브 리뷰 원탭 비교
- **기프티콘·이벤트 정밀 필터**: 마감 **D-day 배지**, **경품·인원 한 줄 요약**, 참여 조건(`로그인 필요`, `구매 필요`, `본인인증·직접참여`, `보도자료·기사`), 폼·인스타·로그인별 필터, **완료 시 자동 숨김**, **새 항목만 보기** 토글
- **GitHub 네이티브 무료 백엔드 (서버비 0원)**:
  - [특가·기프티콘 제보 양식](https://github.com/irotomokor-jpg/ssalmeok-radar/issues/new?template=submit-deal.yml) (`community-deal` 라벨 승인 시 사이트 자동 반영)
  - [품절·종료 신고 양식](https://github.com/irotomokor-jpg/ssalmeok-radar/issues/new?template=report-soldout.yml) (`sold-out` 라벨 시 전원 화면에서 자동 제거)
  - GitHub Actions 30분 자동 실행 + `$GITHUB_STEP_SUMMARY` 헬스 리포트 + 소스 장애 시 `source-alert` 이슈 자동 알림·복구 자동 종료
- **무설치 자동입력 & 기기 동기화**: 브라우저 북마클릿 자동입력 + Chrome 확장(`extension/`) + PC↔폰 `#sync=` 원클릭 동기화 + `에어팟<=150000` 목표가 지정 알림

---

## 로컬 실행 & 상시 자동 동기화

```bash
# 1회 수집 및 docs/index.html + docs/feed.xml + README.md 갱신
node src/update.mjs

# Windows 10분마다 자동 수집 & GitHub 푸시 (충돌 방지)
auto_sync_github.bat
```

> 참고: Cloudflare 봇 인증(Challenge)이 걸린 사이트는 안정성과 정책 준수를 위해 수집 대상에서 제외합니다.
