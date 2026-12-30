# 쌀먹 레이더 (Ssalmeok Radar)

[![Update Ssalmeok Radar](https://github.com/irotomokor-jpg/ssalmeok-radar/actions/workflows/update-radar.yml/badge.svg)](https://github.com/irotomokor-jpg/ssalmeok-radar/actions/workflows/update-radar.yml)
[![Live Dashboard](https://img.shields.io/badge/Live-GitHub%20Pages-3182F6?logo=github)](https://irotomokor-jpg.github.io/ssalmeok-radar/)
[![RSS Feed](https://img.shields.io/badge/RSS-feed.xml-F26522?logo=rss)](https://irotomokor-jpg.github.io/ssalmeok-radar/feed.xml)

한국 주요 커뮤니티와 공식 API **38개 소스**에서 **IT·전자 초특가 · 기프티콘·경품 · 금융·코인 이벤트 · 무료 혜택**을 실시간 수집하고, 토스 스타일 모바일 PWA 대시보드(`docs/index.html`)와 공식 RSS 피드(`docs/feed.xml`)로 자동 발행하는 제로 디펜던시(Node.js 22+) 프로젝트입니다.

<!-- LIVE_BOARD_START -->
> **실시간 현황** · 마지막 갱신: `2026. 12. 30. 12:57` · 수집 소스 `31/38` 정상 · 라이브 `802건` (IT 초특가 `13` · 기프티콘 `58` · 금융·코인 `18`)
>
> 🔗 **[라이브 대시보드 바로가기](https://irotomokor-jpg.github.io/ssalmeok-radar/)** · 📡 **[RSS 피드 구독](https://irotomokor-jpg.github.io/ssalmeok-radar/feed.xml)** · 📝 **[특가·이벤트 제보하기](https://github.com/irotomokor-jpg/ssalmeok-radar/issues/new?template=submit-deal.yml)**

### 지금 뜨는 IT 초특가 TOP 5

| 상품명 | 가격 · 할인 | 출처 |
|---|---|---|
| [SANDISK 512GB microSD Express 99.99...](https://www.amazon.com/gp/product/B0DTQ35NH6/ref=sw_img_1?smid=&th=1&linkCode=ll1&tag=ruliweb05-20) | $99.99 | 아마존 |
| [로지텍 MX Keys S 무선 저소음 키보드(84,900원/무료)](https://item.gmarket.co.kr/Item?goodscode=4863698269) | 84,900원 · 무료배송 | 지마켓 |
| [[보조배터리 특가] 벤션 65W 2만 ($22) CCC인증 22.5W 1만 ($9) 45W 2](https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu8&no=110138) | $22 | 알리뽐뿌 |
| [벤션 CCC인증 22.5W 1만 ($9) 45W 2만mAh ($18) 3만 ($15) /무료](https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu8&no=110283) | $9 · 무료배송 | 알리뽐뿌 |
| [Baseus Bowie MC2 AIR 클립형 이어폰 ($23) 무배](https://s.click.aliexpress.com/e/./_c3ZIAPoc?aff_fcid=fa95f529f9eb4b7f9d567f3a3a2b5116-1775885332894-04464-_c43ZTv5&aff_fsk=_c43ZTv5&aff_platform=api-new-link-generate&sk=_c43ZTv5&aff_trace_key=fa95f529f9eb4b7f9d567f3a3a2b5116-1775885332894-04464-_c43ZTv5&terminal_id=b5d4d337f09b44b8bae43f5c32932b1f) | $23 · 무료배송 | 알리 |

### 추천 기프티콘 · 경품 TOP 5

| 이벤트명 | 경품 · 방식 | 마감 |
|---|---|---|
| [[카카오페이] 선착순 2천원 할인 타겟쿠폰 (12/30)](https://bbs.ruliweb.com/market/board/1020/read/110273) | 웹페이지 응모 | 진행중 |
| [카카오페이 결제 탭 편의점 2천원 쿠폰 99%(선착순 3만명) 쿠폰 2개 있네요 타겟 가능](https://www.ppomppu.co.kr/zboard/view.php?id=money&no=551095) | 웹페이지 응모 | 진행중 |
| [[배스킨라빈스] 1만원 이상 구입시 50% 할인 해피앱 쿠폰 (12/28...](https://napi.happypointcard.com/page/event/event-view.spc?eventseq=ae6f4ca9a9a8aab6b1e327dd7d9aad85) | 배스킨라빈스 | 진행중 |
| [[샌디스크] Sandisk Optimus GX 7100 M.2 NVMe OX 퀴즈 이벤트! (](https://event.danawa.com/sandisk1_261224) | 문화상품권 1만원권 | ~12/30 |
| [[얼티메이크] PCCOOLER CPS DV360 ARGB DISPLAY (화이트) 룰렛! (~](https://event.danawa.com/ultimakea_261229) | 네이버페이 포인트 2만원권 | ~1/4 |
<!-- LIVE_BOARD_END -->

---

## 주요 기능 (v4.2)

- **38개 실시간 소스 통합 수집**: 뽐뿌(국내/해외/알리/이벤트/쿠폰/재테크), 클리앙, 루리웹, 딜바다(국내/해외/무료응모/쿠폰), 이벤트코리아(`events.kr`), 다나와 공식 이벤트 & DPG, 업비트·코인원 공식 이벤트 API, 에픽·스팀 공식 API, GitHub 커뮤니티 제보 등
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

# 바탕화면 아이콘 + 윈도우 로그인 시 자동 실행 등록 (다른 PC는 Node.js·Git 설치 후 저장소를 받아 실행, 해제는 -Remove)
install_windows.bat
```

> 참고: Cloudflare 봇 인증(Challenge)이 걸린 사이트는 안정성과 정책 준수를 위해 수집 대상에서 제외합니다.
