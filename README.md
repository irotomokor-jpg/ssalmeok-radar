# 쌀먹 레이더 (Ssalmeok Radar)

[![Update Ssalmeok Radar](https://github.com/irotomokor-jpg/ssalmeok-radar/actions/workflows/update-radar.yml/badge.svg)](https://github.com/irotomokor-jpg/ssalmeok-radar/actions/workflows/update-radar.yml)
[![Live Dashboard](https://img.shields.io/badge/Live-GitHub%20Pages-3182F6?logo=github)](https://irotomokor-jpg.github.io/ssalmeok-radar/)
[![RSS Feed](https://img.shields.io/badge/RSS-feed.xml-F26522?logo=rss)](https://irotomokor-jpg.github.io/ssalmeok-radar/feed.xml)

한국 주요 커뮤니티와 공식 API **37개 소스**에서 **IT·전자 초특가 · 기프티콘·경품 · 금융·코인 이벤트 · 무료 혜택**을 실시간 수집하고, 토스 스타일 모바일 PWA 대시보드(`docs/index.html`)와 공식 RSS 피드(`docs/feed.xml`)로 자동 발행하는 제로 디펜던시(Node.js 22+) 프로젝트입니다.

<!-- LIVE_BOARD_START -->
> **실시간 현황** · 마지막 갱신: `2027. 01. 02. 19:02` · 수집 소스 `30/37` 정상 · 라이브 `738건` (IT 초특가 `30` · 기프티콘 `49` · 금융·코인 `25`)
>
> 🔗 **[라이브 대시보드 바로가기](https://irotomokor-jpg.github.io/ssalmeok-radar/)** · 📡 **[RSS 피드 구독](https://irotomokor-jpg.github.io/ssalmeok-radar/feed.xml)**

### 지금 뜨는 IT 초특가 TOP 5

| 상품명 | 가격 · 할인 | 출처 |
|---|---|---|
| [[지구인샵] 소니 WH-1000XM6 노이즈캔슬링 헤드폰 (419,000원/무료)](https://jigooinshop.com/product/wiz020bt/145) | 419,000원 · 무료배송 | 루리웹 |
| [[역대급] 벤션 CCC인증 45W 2만mAh ($14) 베이스어스 미니 45W 1만mAh ($](https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu8&no=110621) | $14 · 무료배송 | 알리뽐뿌 |
| [[역대급] 벤션 CCC인증 45W 2만mAh ($13) 22.5W 1만mAh ($9) /무료](https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu8&no=110558) | $13 · 무료배송 | 알리뽐뿌 |
| [[지구인샵] 소니 WH-1000XM6 노이즈캔슬링 헤드폰 (419,000원/무료)](https://jigooinshop.com/product/wiz020bt/145) | 419,000원 · 무료배송 | 루리웹 |
| [[역대급] 벤션 CCC인증 45W 2만mAh ($14) 베이스어스 미니 45W 1만mAh ($](https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu8&no=110621) | $14 · 무료배송 | 알리뽐뿌 |
| [LED 차이슨 BLDC 13단계 온도조절 드라이기(31,700원/무료)](https://itempage3.auction.co.kr/detailview.aspx?itemno=F748963159) | 31,700원 · 무료배송 | 옥션 |
| [로지텍 MX Master 3S (68,800원/무료)](https://link.gmarket.co.kr/fXEpEmmUv) | 68,800원 · 무료배송 | 지마켓 |

### 추천 기프티콘 · 경품 TOP 5

| 이벤트명 | 경품 · 방식 | 마감 |
|---|---|---|
| [[Seagate] Seagate Expansion Desktop USB-C 댓글 이벤트! (~](https://event.danawa.com/seagate1_261231) | 네이버페이 포인트 1만원권 | ~1/6 |
| [[잘만테크] 잘만 ALPHA3 SE A36 (블랙) 룰렛! (~1/6)](https://event.danawa.com/zalmanc_261231) | CU 모바일 상품권 1만원권 | ~1/6 |
| [[잘만테크] 잘만 MegaMax II 700W 80PLUS브론즈 ATX3.1 룰렛! (~1/6](https://event.danawa.com/zalmanb_261231) | CU 모바일 상품권 1만원권 | ~1/6 |
| [[잘만테크] 잘만 CHRONIX V3 (블랙) 룰렛! (~1/6)](https://event.danawa.com/zalmana_261231) | CU 모바일 상품권 1만원권 | ~1/6 |
| [[디지털에볼루션] [질병청 #이벤트] 성장일기 10부 OX 퀴즈 이벤트 (~01/07)](https://youtu.be/Uo72zpqwnMk?si=cvVouxOaEGJcyfIn) | 20명 추첨 · 크리스피 크림 (오리지널 글레이즈드+아메리카노) | ~01/07 |
<!-- LIVE_BOARD_END -->

---

## 주요 기능 (v4.2)

- **37개 실시간 소스 통합 수집**: 뽐뿌(국내/해외/알리/이벤트/쿠폰/재테크), 클리앙, 루리웹, 딜바다(국내/해외/무료응모/쿠폰), 이벤트코리아(`events.kr`), 다나와 공식 이벤트 & DPG, 업비트·코인원 공식 이벤트 API, 에픽·스팀 공식 API 등
- **가격 분석 & 사기·낚시 방지**: 정가 대비 할인율(`%↓`), 적립·쿠폰 차감 체감가, **배송비 포함 총액**, 인라인 SVG **가격 추이 그래프**, 네이버 최저가·다나와 시세·유튜브 리뷰 원탭 비교
- **기프티콘·이벤트 정밀 필터**: 마감 **D-day 배지**, **경품·인원 한 줄 요약**, 참여 조건(`로그인 필요`, `구매 필요`, `본인인증·직접참여`, `보도자료·기사`), 폼·인스타·로그인별 필터, **완료 시 자동 숨김**, **새 항목만 보기** 토글
- **GitHub 네이티브 무료 백엔드 (서버비 0원)**:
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
