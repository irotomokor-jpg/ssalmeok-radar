import crypto from 'node:crypto';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatKst } from './utils.mjs';

const UI_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ui');
const hash8 = (text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 8);

export function loadUiAssets() {
  const css = fs.readFileSync(path.join(UI_DIR, 'app.css'), 'utf-8');
  const js = fs.readFileSync(path.join(UI_DIR, 'app.js'), 'utf-8');
  return { css, js, cssHash: hash8(css), jsHash: hash8(js) };
}

export async function writeUiAssets(docsDir) {
  const { css, js, cssHash, jsHash } = loadUiAssets();
  await fsPromises.writeFile(path.join(docsDir, 'app.css'), css, 'utf-8');
  await fsPromises.writeFile(path.join(docsDir, 'app.js'), js, 'utf-8');
  return { cssHash, jsHash };
}


function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function pickInitialPayload(payload) {
  const all = payload.items || [];
  const picked = [];
  const seen = new Set();
  const push = (it) => {
    if (!it || seen.has(it.id)) return;
    seen.add(it.id);
    picked.push(it);
  };
  // 첫 화면 즉각 렌더링용 핵심 60건만 인라인 (나머지 전체는 웹에서 data.json 비동기 로드)
  all.filter((i) => i.isHotTechDeal && !i.isGame).slice(0, 25).forEach(push);
  all.filter((i) => i.techSub && !i.isGame && !i.isGifticon && !(i.techSub === 'appliance' && i.livingSub)).slice(0, 25).forEach(push);
  all.filter((i) => i.isGifticon).slice(0, 15).forEach(push);
  all.filter((i) => i.isSsalmeok && !i.isGame).slice(0, 15).forEach(push);
  all.filter((i) => i.livingSub).slice(0, 15).forEach(push);
  all.filter((i) => i.generalCategory === 'food').slice(0, 15).forEach(push);
  all.filter((i) => i.isGame).slice(0, 8).forEach(push);
  all.slice(0, 20).forEach(push);
  return {
    ...payload,
    isPartial: picked.length < all.length,
    endedItems: [],
    endedTrack: undefined,
    units: undefined,
    items: picked,
  };
}

export function renderHtml(payload) {
  const updatedKst = formatKst(payload.updatedAt);
  const embeddedData = safeJsonForScript(pickInitialPayload(payload));
  const { cssHash, jsHash } = loadUiAssets();

  return `<!DOCTYPE html>
<html lang="ko" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <title>쌀먹 레이더 | IT 초특가·기프티콘 이벤트 모음</title>
  <meta name="description" content="IT·전자 초특가와 기프티콘·무료 혜택을 한눈에 모아보는 실시간 피드" />
  <meta name="theme-color" content="#f2f4f6" />
  <link rel="canonical" href="https://irotomokor-jpg.github.io/ssalmeok-radar/" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="쌀먹 레이더" />
  <meta property="og:title" content="쌀먹 레이더" />
  <meta property="og:description" content="IT·전자 초특가와 기프티콘·무료 혜택을 한눈에 모아보는 실시간 피드" />
  <meta property="og:url" content="https://irotomokor-jpg.github.io/ssalmeok-radar/" />
  <meta property="og:image" content="https://irotomokor-jpg.github.io/ssalmeok-radar/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="manifest" href="./manifest.json" />
  <link rel="alternate" type="application/rss+xml" title="쌀먹 레이더 RSS" href="./feed.xml" />
  <link rel="apple-touch-icon" href="./icon.svg" />
  <link rel="stylesheet" as="style" crossorigin href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
  <link rel="icon" href="./icon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="./app.css?v=${cssHash}" />
</head>
<body>
  <header class="header">
    <div class="wrap">
      <div class="header-row">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor" stroke="none"/></svg>
          </span>
          <span class="brand-text">
            <span>쌀먹 레이더</span>
            <span class="fresh-label" id="freshLabel">${updatedKst} 갱신</span>
          </span>
        </div>
        <div class="header-actions">
          <button class="circle-btn" id="searchToggleBtn" title="검색 (/)" aria-label="검색">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><path d="m20 20-3.8-3.8"/></svg>
          </button>
          <button class="circle-btn" id="walletOpenBtn" title="내 기프티콘 지갑 (유효기간 D-day)" aria-label="기프티콘 지갑">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>
            <span class="alert-dot" id="walletDot"></span>
          </button>
          <button class="circle-btn" id="notifyToggleBtn" title="새 딜 알림 켜기" aria-label="알림">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
          </button>
          <button class="circle-btn" id="settingsOpenBtn" title="키워드·목표가·자동입력 설정" aria-label="설정">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/><circle cx="9" cy="6" r="2" fill="var(--bg)"/><circle cx="15" cy="12" r="2" fill="var(--bg)"/><circle cx="10" cy="18" r="2" fill="var(--bg)"/></svg>
          </button>
          <button class="circle-btn" id="themeToggleBtn" title="다크/라이트 전환" aria-label="테마">
            <svg class="ico-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
            <svg class="ico-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
          </button>
        </div>
      </div>

      <div class="search-drawer" id="searchDrawer">
        <div class="search-wrap">
          <input class="search-input" type="search" id="searchInput" placeholder="모든 탭에서 상품명, 브랜드, 이벤트 검색" />
          <button class="search-clear" id="searchClearBtn" aria-label="검색어 지우기">✕</button>
        </div>
      </div>

      <nav class="tab-bar" id="mainTabs">
        <button class="tab-item active" data-tab="tech">IT·전자<span class="num" id="cntTech">0</span></button>
        <button class="tab-item" data-tab="living">생활용품<span class="num" id="cntLiving">0</span></button>
        <button class="tab-item" data-tab="food">식품<span class="num" id="cntFood">0</span></button>
        <button class="tab-item" data-tab="gifticon">기프티콘<span class="num" id="cntGift">0</span></button>
        <button class="tab-item" data-tab="ssalmeok">쌀먹·혜택<span class="num" id="cntSsal">0</span></button>
        <button class="tab-item" data-tab="all">전체<span class="num" id="cntAll">0</span></button>
        <button class="tab-item" data-tab="game"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="4"/></svg>게임<span class="num" id="cntGame">0</span></button>
      </nav>
    </div>
  </header>

  <main class="wrap">
    <div class="update-pill" id="updateBanner" role="button" tabindex="0">
      <span>새로운 특가·이벤트가 도착했어요</span>
      <span>불러오기 ›</span>
    </div>

    <div class="star-alert-bar" id="starAlertBar">
      <button class="star-alert-main" id="starAlertBtn" type="button">
        <span class="star-alert-tag">저장함 알림</span>
        <span class="star-alert-text" id="starAlertText"></span>
        <span class="star-alert-more">보기 ›</span>
      </button>
      <button class="star-alert-close" id="starAlertClose" type="button" aria-label="알림 닫기">×</button>
    </div>

    <button class="picks-bar" id="picksBar">
      <span class="picks-tag" id="picksTag">오늘의 추천</span>
      <span class="picks-text" id="picksText"></span>
      <span class="picks-more">모두 보기 ›</span>
    </button>

    <section class="hero-card" id="heroCard">
      <div class="hero-left">
        <div class="hero-eyebrow" id="heroEyebrow">실시간 감시 · ${updatedKst}</div>
        <div class="hero-headline" id="heroHeadline">지금 <strong>0건</strong>의 혜택을 발견했어요</div>
      </div>
      <button class="hero-cta" id="heroCtaBtn">확인하기</button>
    </section>

    <section class="carousel-section" id="trendingCarousel">
      <div class="carousel-head">
        <span id="carouselTitle">지금 제일 핫한 딜</span>
        <span style="font-size:11.5px;font-weight:600;color:var(--text-3);">옆으로 넘겨보기 ›</span>
      </div>
      <div class="carousel-track" id="carouselTrack"></div>
    </section>

    <div class="progress-wrap" id="routineProgress">
      <div class="progress-top">
        <span class="progress-left">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
          <span id="routineLabel">오늘 챙긴 혜택</span>
        </span>
        <span class="progress-right">
          <span class="benefit-pill" id="routineBenefit" style="display:none;">+0원</span>
          <strong id="routineCount">0 / 0</strong>
        </span>
      </div>
      <div class="progress-track"><div class="progress-fill" id="routineFill"></div></div>
    </div>

    <section class="daily-card" id="dailyRoutineCard">
      <div class="daily-head">
        <span class="daily-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/></svg>
          매일 출석체크 루틴
        </span>
        <span class="daily-meta">
          <span id="dailyCount">0 / 0</span>
          <button class="daily-toggle" id="dailyToggleBtn">접기</button>
        </span>
      </div>
      <div class="daily-body" id="dailyBody">
        <div class="daily-grid" id="dailyGrid"></div>
        <div class="daily-add-row">
          <input id="dailyAddName" placeholder="사이트명 (예: 토스 만보기)" />
          <input id="dailyAddUrl" placeholder="링크 (선택, https://...)" />
          <button id="dailyAddBtn">+ 추가</button>
        </div>
      </div>
    </section>

    <div class="filter-row">
      <div class="chips" id="quickChips"></div>
      <button class="sort-btn" id="sortOpenBtn"><span id="sortLabel">최신순</span> ▾</button>
    </div>

    <div class="util-bar" id="utilBar">
      <button class="util-pill" id="onlyUnseenBtn">새 항목만 <span id="unseenCnt">0</span></button>
      <button class="util-pill ghost" id="markSeenBtn" style="display:none;">읽음 처리</button>
      <button class="util-pill" id="hideDoneBtn">완료 숨김</button>
      <button class="util-pill" id="hideEndedBtn">종료 숨김</button>
      <button class="util-pill" id="hideNewsBtn" style="display:none;">기사 제외</button>
      <button class="util-pill" id="priceDbOpenBtn" style="display:none;">180일 시세 DB</button>
      <span class="util-div"></span>
      <button class="util-pill" data-qsort="bargain">추천순</button>
      <button class="util-pill" data-qsort="deadline">마감임박</button>
      <button class="util-pill" data-qsort="discount">할인율순</button>
      <button class="util-pill" data-qsort="price">가격순</button>
    </div>

    <section class="pricedb-banner" id="priceDbBanner"></section>
    <div class="search-head" id="searchHead" aria-live="polite"></div>
    <section class="feed-card" id="feedList"></section>

    <footer class="foot">
      <span>마지막 갱신 ${updatedKst}</span>
      <span>·</span>
      <button id="sourceSheetBtn">수집 상태</button>
      <span>·</span>
      <button id="sourceFilterBtn">사이트 선택</button>
      <span>·</span>
      <a href="./e/" style="color:var(--text-2);font-weight:600;text-decoration:underline;">이벤트 목록</a>
      <span>·</span>
      <a href="./feed.xml" target="_blank" rel="noopener noreferrer" style="color:var(--text-2);font-weight:600;text-decoration:underline;">RSS</a>
    </footer>
    <p class="disclosure">
      본 페이지는 공개 커뮤니티의 가격·이벤트 정보를 요약 안내하며, 일부 상품 링크에는 제휴 마케팅(쿠팡 파트너스·알리·아마존 어소시에이트 등) 링크가 포함되어 이에 따른 일정액의 수수료를 제공받을 수 있습니다.
    </p>
  </main>

  <button class="top-fab" id="topFab" aria-label="맨 위로">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
  </button>

  <!-- Mobile Auto Bottom Tab Bar -->
  <nav class="mobile-nav" id="mobileTabs" aria-label="모바일 하단 메뉴">
    <button class="mnav-btn active" data-tab="tech">
      <span class="mnav-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="12" x="3" y="4" rx="2"/><path d="M2 20h20"/></svg><span class="mnav-badge" id="mCntTech">0</span></span>
      <span class="mnav-label">IT</span>
    </button>
    <button class="mnav-btn" data-tab="living">
      <span class="mnav-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg><span class="mnav-badge" id="mCntLiving">0</span></span>
      <span class="mnav-label">생활</span>
    </button>
    <button class="mnav-btn" data-tab="food">
      <span class="mnav-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg><span class="mnav-badge" id="mCntFood">0</span></span>
      <span class="mnav-label">식품</span>
    </button>
    <button class="mnav-btn" data-tab="gifticon">
      <span class="mnav-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg><span class="mnav-badge" id="mCntGift">0</span></span>
      <span class="mnav-label">기프티콘</span>
    </button>
    <button class="mnav-btn" data-tab="ssalmeok">
      <span class="mnav-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg><span class="mnav-badge" id="mCntSsal">0</span></span>
      <span class="mnav-label">쌀먹</span>
    </button>
    <button class="mnav-btn" data-tab="all">
      <span class="mnav-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/></svg></span>
      <span class="mnav-label">전체</span>
    </button>
    <button class="mnav-btn" data-tab="game">
      <span class="mnav-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="4"/></svg><span class="mnav-badge" id="mCntGame">0</span></span>
      <span class="mnav-label">게임</span>
    </button>
  </nav>

  <!-- Sort Bottom Sheet -->
  <div class="sheet-backdrop" id="picksSheet">
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div class="sheet-title" id="picksTitle">오늘의 추천</div>
      <div class="sheet-list" id="picksList"></div>
    </div>
  </div>

  <div class="sheet-backdrop" id="sortSheet">
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div class="sheet-title">정렬 기준</div>
      <div class="sheet-list" id="sortOptions">
        <button class="sheet-item" data-sort="latest"><span>최신순 (방금 뜬 순)</span><span class="check" data-check="latest">✓</span></button>
        <button class="sheet-item" data-sort="deadline"><span>마감 임박순 (D-day)</span><span class="check" data-check="deadline"></span></button>
        <button class="sheet-item" data-sort="discount"><span>할인율 높은순</span><span class="check" data-check="discount"></span></button>
        <button class="sheet-item" data-sort="price"><span>낮은 가격순 (배송비 포함)</span><span class="check" data-check="price"></span></button>
        <button class="sheet-item" data-sort="bargain"><span>추천순 (싸고 반응 좋은 순)</span><span class="check" data-check="bargain"></span></button>
        <button class="sheet-item" data-sort="popular"><span>댓글·추천 많은순</span><span class="check" data-check="popular"></span></button>
      </div>
    </div>
  </div>

  <!-- Settings Bottom Sheet (Keywords / Bookmarklet Autofill / Device Sync) -->
  <div class="sheet-backdrop" id="settingsSheet">
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div class="sheet-title">내 맞춤 설정</div>
      <div class="seg-tabs" id="settingsTabs">
        <button class="seg-btn active" data-pane="paneKeywords">키워드 필터</button>
        <button class="seg-btn" data-pane="paneBookmarklet">무설치 자동입력</button>
        <button class="seg-btn" data-pane="paneSync">PC↔폰 동기화</button>
      </div>

      <div class="sheet-pane active" id="paneKeywords">
        <div class="field-group">
          <label class="field-label" for="watchKwInput">관심 키워드 · 목표가 지정 (쉼표로 구분)</label>
          <input class="toss-input" id="watchKwInput" placeholder="예: 에어팟<=150000, SSD<=10만, 모니터, 스타벅스" />
          <div class="field-help"><b>키워드<=가격</b>으로 적으면 목표가 이하로 떨어졌을 때만 초록 <b>목표가 달성</b> 배지와 최우선 알림이 울려요.</div>
          <div class="kw-preview" id="watchPreview" aria-live="polite"></div>
        </div>
        <div class="field-group">
          <label class="field-label" for="muteKwInput">숨길(제외) 키워드 (쉼표로 구분)</label>
          <input class="toss-input" id="muteKwInput" placeholder="예: 의자, 리필, 키즈폰" />
          <div class="field-help">불필요한 상품군을 피드에서 자동으로 가려줘요.</div>
          <div class="kw-preview" id="mutePreview" aria-live="polite"></div>
        </div>
        <button class="btn-full" id="saveKeywordsBtn">키워드 저장하기</button>
      </div>

      <div class="sheet-pane" id="paneBookmarklet">
        <div class="field-help">확장프로그램 설치 없이 <b>맥북(사파리·크롬·아크)과 윈도우 모든 브라우저</b>에서 100% 동작해요. 입력 정보는 내 기기에만 저장돼요.</div>
        <div class="field-group">
          <input class="toss-input" id="bmName" placeholder="이름 (예: 홍길동)" autocomplete="off" />
          <input class="toss-input" id="bmPhone" placeholder="휴대폰 번호 (예: 010-1234-5678)" autocomplete="off" />
          <input class="toss-input" id="bmEmail" placeholder="이메일 (예: me@gmail.com)" autocomplete="off" />
        </div>
        <div class="bookmarklet-box">
          <a class="bookmarklet-link" id="bookmarkletLink" href="#" onclick="event.preventDefault();alert('이 버튼을 브라우저 즐겨찾기 바(북마크 바)로 끌어다 놓으세요!');"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor" stroke="none"/></svg>응모 자동 채우기</a>
          <div class="field-help">위 파란 버튼을 <b>브라우저 즐겨찾기 바</b>로 드래그해 두면, 구글폼·네이버폼에서 클릭 한 번으로 자동 입력돼요!</div>
        </div>
        <div class="btn-row">
          <button class="btn-full soft" id="copyPhoneBtn">번호 복사 (모바일용)</button>
          <button class="btn-full gray" id="copyEmailBtn">이메일 복사</button>
        </div>
      </div>

      <div class="sheet-pane" id="paneSync">
        <div class="field-help">저장함·완료목록·키워드는 기본적으로 <b>기기마다 따로 저장</b>돼요. PC와 스마트폰을 맞추고 싶을 때 아래 버튼으로 1초 만에 옮길 수 있어요. (개인정보인 연락처·이메일은 동기화 링크에 포함되지 않아 안전해요!)</div>
        <div class="btn-row">
          <button class="btn-full" id="copySyncUrlBtn"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>내 전용 동기화 링크 복사</button>
        </div>
        <div class="btn-row">
          <button class="btn-full soft" id="copySyncCodeBtn">동기화 코드 복사</button>
          <button class="btn-full gray" id="importSyncCodeBtn">코드 불러오기</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Source Filter / Status Bottom Sheet -->
  <div class="sheet-backdrop" id="sourceSheet">
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div class="sheet-title" id="sourceSheetTitle">커뮤니티 선택</div>
      <div class="sheet-list" id="sourceSheetList"></div>
    </div>
  </div>

  <!-- Detail Quick-Peek Bottom Sheet -->
  <div class="sheet-backdrop" id="detailSheet">
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div id="detailBody"></div>
    </div>
  </div>

  <!-- Gifticon Wallet Bottom Sheet (Feature 2) -->
  <div class="sheet-backdrop" id="walletSheet">
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div class="sheet-title">내 기프티콘 지갑</div>
      <div class="field-help" style="margin:-8px 0 12px;">만료 7일 이내 기프티콘은 상단 지갑 아이콘에 빨간 점으로 알려드려요. (내 기기 로컬 저장)</div>
      <div class="wallet-form">
        <input class="toss-input" id="walletName" placeholder="예: 스타벅스 아메리카노 T" />
        <input class="toss-input" id="walletExpiry" type="date" aria-label="유효기간" />
        <input class="toss-input full" id="walletMemo" placeholder="메모 / 사용처 (선택, 예: 카톡 선물함)" />
      </div>
      <button class="btn-full" id="walletAddBtn">기프티콘 추가하기</button>
      <div class="wallet-list" id="walletList"></div>
    </div>
  </div>

  <!-- 180-Day Price History DB Search Bottom Sheet (Feature 3) -->
  <div class="sheet-backdrop" id="priceDbSheet">
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div class="sheet-title">180일 IT 가격 시세 DB</div>
      <input class="toss-input" id="priceDbInput" type="search" placeholder="상품명 검색 (예: 에어팟, 9070XT, SSD, 앤커, 모니터)" style="margin-bottom:10px;" />
      <div id="priceDbDetail"></div>
      <div class="sheet-list" id="priceDbList" style="max-height:46vh;"></div>
    </div>
  </div>

  <div class="toast" id="toast"></div>

  <script id="radar-data" type="application/json">${embeddedData}</script>
  <script defer src="./app.js?v=${jsHash}"></script>
</body>
</html>
`;
}
