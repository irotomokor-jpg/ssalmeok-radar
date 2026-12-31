import { formatKst } from './utils.mjs';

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
  <style>
    :root {
      --bg: #f2f4f6;
      --surface: #ffffff;
      --surface-sub: #f9fafb;
      --surface-press: #eef1f5;
      --divider: #f2f4f6;
      --border: rgba(0, 27, 55, 0.07);
      --text-1: #191f28;
      --text-2: #4e5968;
      --text-3: #667080;
      --blue: #3182f6;
      --blue-hover: #1b64da;
      --blue-soft: #e8f3ff;
      --red: #f04452;
      --red-soft: #ffeeee;
      --green: #00a86b;
      --green-soft: #e6f7f0;
      --purple: #7c3aed;
      --purple-soft: #f3e8ff;
      --amber: #d97706;
      --amber-soft: #fef3c7;
      --chip-bg: #f2f4f6;
      --chip-active-bg: #191f28;
      --chip-active-text: #ffffff;
      --card-shadow: 0 2px 12px rgba(15, 23, 42, 0.03);
      --shadow-sheet: 0 -10px 36px rgba(0, 0, 0, 0.14);
      --nav-bg: rgba(255, 255, 255, 0.92);
      --safe-bottom: env(safe-area-inset-bottom, 0px);
    }

    html[data-theme="dark"] {
      --bg: #101012;
      --surface: #17171c;
      --surface-sub: #1e1e25;
      --surface-press: #26262f;
      --divider: #22222a;
      --border: rgba(255, 255, 255, 0.07);
      --text-1: #f2f4f6;
      --text-2: #b0b8c1;
      --text-3: #8f99a5;
      --blue: #4593fc;
      --blue-hover: #3182f6;
      --blue-soft: rgba(69, 147, 252, 0.16);
      --red: #ff6b76;
      --red-soft: rgba(255, 107, 118, 0.16);
      --green: #20c997;
      --green-soft: rgba(32, 201, 151, 0.16);
      --purple: #a78bfa;
      --purple-soft: rgba(167, 139, 250, 0.16);
      --amber: #fbbf24;
      --amber-soft: rgba(251, 191, 36, 0.16);
      --chip-bg: #22222a;
      --chip-active-bg: #f2f4f6;
      --chip-active-text: #101012;
      --card-shadow: 0 2px 14px rgba(0, 0, 0, 0.28);
      --shadow-sheet: 0 -10px 36px rgba(0, 0, 0, 0.55);
      --nav-bg: rgba(23, 23, 28, 0.92);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }

    html { scroll-behavior: smooth; }

    body {
      font-family: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
      background: var(--bg);
      color: var(--text-1);
      line-height: 1.45;
      -webkit-font-smoothing: antialiased;
      font-feature-settings: "tnum";
      padding-bottom: 68px;
      overscroll-behavior-y: none;
    }

    a { color: inherit; text-decoration: none; }
    button { font-family: inherit; }

    .wrap {
      max-width: 740px;
      margin: 0 auto;
      padding: 0 18px;
    }

    /* Sticky Minimal Header */
    .header {
      position: sticky;
      top: 0;
      z-index: 30;
      background: color-mix(in srgb, var(--bg) 88%, transparent);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      padding-top: env(safe-area-inset-top, 0px);
    }

    .header-row {
      height: 56px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 9px;
      font-size: 19.5px;
      font-weight: 800;
      letter-spacing: -0.03em;
    }

    .brand-text { display: flex; flex-direction: column; line-height: 1.15; }
    .fresh-label {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: -0.01em;
      color: var(--text-3);
      white-space: nowrap;
    }
    .fresh-label.stale { color: var(--amber); font-weight: 700; }

    .brand-mark {
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: linear-gradient(135deg, #3b8bff 0%, #1b64da 100%);
      color: #fff;
      display: grid;
      place-items: center;
      box-shadow: 0 2px 8px rgba(49, 130, 246, 0.28);
      flex-shrink: 0;
    }

    .brand-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--green);
      box-shadow: 0 0 0 3px var(--green-soft);
      animation: livePulse 2.4s ease-in-out infinite;
    }

    @keyframes livePulse {
      0%, 100% { box-shadow: 0 0 0 2px var(--green-soft); }
      50% { box-shadow: 0 0 0 5px var(--green-soft); }
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 2px;
    }

    .circle-btn {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: none;
      background: transparent;
      color: var(--text-2);
      display: grid;
      place-items: center;
      cursor: pointer;
      position: relative;
      transition: background 0.14s, color 0.14s, transform 0.12s;
    }

    .alert-dot {
      position: absolute;
      top: 7px;
      right: 7px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--red);
      box-shadow: 0 0 0 2px var(--bg);
      display: none;
    }
    .alert-dot.show { display: block; }

    .circle-btn svg { width: 20px; height: 20px; display: block; }
    .circle-btn:hover { background: var(--surface); color: var(--text-1); }
    .circle-btn:active { transform: scale(0.9); }
    .circle-btn.is-on { color: var(--blue); background: var(--blue-soft); }
    .circle-btn .ico-sun { display: none; }
    html[data-theme="dark"] .circle-btn .ico-sun { display: block; }
    html[data-theme="dark"] .circle-btn .ico-moon { display: none; }

    /* Expandable Search Bar */
    .search-drawer {
      display: none;
      padding: 0 0 12px;
    }

    .search-drawer.open { display: block; animation: fadeIn 0.16s ease; }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .search-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .search-input {
      width: 100%;
      height: 44px;
      padding: 0 40px 0 16px;
      border-radius: 14px;
      border: none;
      background: var(--surface);
      color: var(--text-1);
      font-size: 15px;
      font-weight: 500;
      outline: none;
      box-shadow: var(--card-shadow);
    }

    .search-input::placeholder { color: var(--text-3); }
    .search-input:focus { box-shadow: 0 0 0 2px var(--blue); }

    .search-clear {
      position: absolute;
      right: 10px;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: none;
      background: var(--chip-bg);
      color: var(--text-3);
      font-size: 12px;
      display: none;
      place-items: center;
      cursor: pointer;
    }

    .search-clear.show { display: grid; }

    /* Desktop Underline Tabs (Auto-hidden on mobile where Bottom Nav takes over) */
    .tab-bar {
      display: flex;
      gap: 22px;
      border-bottom: 1px solid var(--border);
      overflow-x: auto;
      scrollbar-width: none;
    }
    .tab-bar::-webkit-scrollbar { display: none; }

    .tab-item {
      position: relative;
      padding: 12px 2px 13px;
      border: none;
      background: transparent;
      color: var(--text-3);
      font-size: 16px;
      font-weight: 700;
      letter-spacing: -0.02em;
      cursor: pointer;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: color 0.15s;
    }

    .tab-item svg { width: 16px; height: 16px; flex-shrink: 0; }

    .tab-item .num {
      font-size: 13px;
      font-weight: 600;
      margin-left: 4px;
      opacity: 0.72;
    }

    .tab-item.active { color: var(--text-1); }

    .tab-item.active::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: -1px;
      height: 2.5px;
      border-radius: 2px;
      background: var(--text-1);
    }

    /* Update Banner */
    .update-pill {
      display: none;
      margin: 14px 0 0;
      padding: 13px 18px;
      border-radius: 16px;
      background: var(--blue);
      color: #fff;
      font-size: 14px;
      font-weight: 700;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      transition: transform 0.12s;
    }
    .update-pill.show { display: flex; }
    .update-pill:active { transform: scale(0.985); }

    /* Hero Summary Card (Toss Benefit Style) */
    .hero-card {
      margin-top: 16px;
      padding: 20px 22px;
      border-radius: 24px;
      background: var(--surface);
      box-shadow: var(--card-shadow);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .hero-left { min-width: 0; }

    .hero-eyebrow {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text-3);
      margin-bottom: 4px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .hero-headline {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 1.32;
      color: var(--text-1);
    }

    .hero-headline strong { color: var(--blue); }

    .hero-cta {
      flex-shrink: 0;
      height: 40px;
      padding: 0 16px;
      border-radius: 12px;
      border: none;
      background: var(--blue);
      color: #fff;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.14s, transform 0.12s;
    }

    .hero-cta:hover { background: var(--blue-hover); }
    .hero-cta:active { transform: scale(0.95); }

    .hero-cta.soft {
      background: var(--blue-soft);
      color: var(--blue);
    }

    /* Today's Best Pick Mini Banner */
    .pick-bar {
      display: none;
      margin-top: 10px;
      padding: 13px 16px;
      border-radius: 18px;
      background: var(--surface);
      box-shadow: var(--card-shadow);
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      transition: transform 0.12s, background 0.14s;
    }

    .pick-bar.show { display: flex; }
    .pick-bar:hover { background: var(--surface-sub); }
    .pick-bar:active { transform: scale(0.985); }

    .pick-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .pick-tag {
      flex-shrink: 0;
      font-size: 11px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 7px;
      background: var(--red-soft);
      color: var(--red);
    }

    .pick-text {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--text-1);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .pick-arrow {
      flex-shrink: 0;
      font-size: 13px;
      font-weight: 700;
      color: var(--blue);
    }

    /* Horizontal Swipe Trending Carousel (Toss / Algumon Style) */
    .carousel-section {
      display: none;
      margin-top: 14px;
    }

    .carousel-section.show { display: block; }

    .carousel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 4px 8px;
      font-size: 13.5px;
      font-weight: 800;
      color: var(--text-2);
      letter-spacing: -0.02em;
    }

    .carousel-track {
      display: flex;
      gap: 10px;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
      padding: 2px 2px 4px;
    }
    .carousel-track::-webkit-scrollbar { display: none; }

    .trend-card {
      flex: 0 0 218px;
      scroll-snap-align: start;
      background: var(--surface);
      border-radius: 20px;
      padding: 13px;
      box-shadow: var(--card-shadow);
      display: flex;
      flex-direction: column;
      gap: 8px;
      cursor: pointer;
      border: none;
      text-align: left;
      transition: transform 0.14s, background 0.14s;
    }

    .trend-card:hover { background: var(--surface-sub); }
    .trend-card:active { transform: scale(0.96); }

    .trend-top {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .trend-thumb {
      width: 44px;
      height: 44px;
      border-radius: 13px;
      background: var(--bg);
      color: var(--text-2);
      flex-shrink: 0;
      overflow: hidden;
      display: grid;
      place-items: center;
    }

    .trend-thumb svg { width: 20px; height: 20px; display: block; }
    .trend-thumb.tone-tech { background: var(--blue-soft); color: var(--blue); }
    .trend-thumb.tone-gift { background: var(--purple-soft); color: var(--purple); }
    .trend-thumb.tone-free, .trend-thumb.tone-finance { background: var(--green-soft); color: var(--green); }
    .trend-thumb.tone-quiz { background: var(--amber-soft); color: var(--amber); }
    .trend-thumb.tone-game { background: var(--chip-bg); color: var(--text-2); }
    .trend-thumb.tone-food { background: var(--red-soft); color: var(--red); }

    .trend-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .trend-meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .trend-badge {
      display: inline-flex;
      align-self: flex-start;
      font-size: 10.5px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 6px;
      background: var(--red-soft);
      color: var(--red);
    }

    .trend-badge.green { background: var(--green-soft); color: var(--green); }
    .trend-badge.blue { background: var(--blue-soft); color: var(--blue); }

    .trend-shop {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text-3);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .trend-title {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--text-1);
      line-height: 1.35;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      min-height: 36px;
      word-break: keep-all;
    }

    .trend-price-row {
      display: flex;
      align-items: baseline;
      gap: 5px;
      flex-wrap: wrap;
    }

    .trend-price {
      font-size: 15px;
      font-weight: 800;
      color: var(--blue);
      letter-spacing: -0.02em;
    }

    .free-ship-tag {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-3);
    }

    /* Daily Progress Bar (Toss Stamp/Benefit Routine Style) */
    .progress-wrap {
      display: none;
      margin-top: 10px;
      padding: 13px 16px;
      border-radius: 18px;
      background: var(--surface);
      box-shadow: var(--card-shadow);
      flex-direction: column;
      gap: 8px;
    }

    .progress-wrap.show { display: flex; }

    .progress-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      font-weight: 700;
      color: var(--text-2);
    }

    .progress-left {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    .progress-left svg { width: 15px; height: 15px; color: var(--blue); flex-shrink: 0; }
    .progress-right { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .progress-top strong { color: var(--blue); }

    .benefit-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--green-soft);
      color: var(--green);
      font-size: 11.5px;
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .progress-track {
      height: 7px;
      border-radius: 999px;
      background: var(--chip-bg);
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--blue), #20c997);
      width: 0%;
      transition: width 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .disclosure {
      margin-top: 10px;
      text-align: center;
      font-size: 11px;
      color: var(--text-3);
      line-height: 1.5;
      padding: 0 12px;
    }

    /* Filter Chips (Single clean row) */
    .filter-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin: 14px 0 12px;
    }

    .chips {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      flex: 1;
      padding: 2px 0;
    }
    .chips::-webkit-scrollbar { display: none; }

    .chip {
      flex: 0 0 auto;
      height: 34px;
      padding: 0 13px;
      border-radius: 999px;
      border: none;
      background: var(--surface);
      color: var(--text-2);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
      transition: all 0.14s;
    }

    .chip:active { transform: scale(0.94); }

    .chip.active {
      background: var(--chip-active-bg);
      color: var(--chip-active-text);
    }

    .sort-btn {
      flex-shrink: 0;
      height: 34px;
      padding: 0 8px 0 10px;
      border-radius: 10px;
      border: none;
      background: transparent;
      color: var(--text-2);
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }

    .sort-btn:hover { color: var(--text-1); }

    /* Toss Grouped Feed Surface */
    .feed-card {
      background: var(--surface);
      border-radius: 24px;
      box-shadow: var(--card-shadow);
      overflow: hidden;
    }

    .feed-row {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      column-gap: 14px;
      row-gap: 0;
      padding: 18px 20px;
      position: relative;
      cursor: pointer;
      content-visibility: auto;
      contain-intrinsic-size: 0 112px;
      transition: background 0.14s, transform 0.12s;
    }

    .feed-row + .feed-row::before {
      content: "";
      position: absolute;
      top: 0;
      left: 20px;
      right: 20px;
      height: 1px;
      background: var(--divider);
    }

    .feed-row:hover { background: var(--surface-sub); }
    .feed-row.is-multi { cursor: pointer; }
    .feed-row.is-done { opacity: 0.42; }
    .feed-row.is-ended .thumb-box, .feed-row.is-ended .row-content { opacity: 0.5; }
    .feed-row.is-ended .row-title { text-decoration: line-through; text-decoration-thickness: 1px; }
    .ended-tag { font-weight: 800; color: var(--text-1); }
    .toss-cta.ended { background: var(--bg); color: var(--text-3); }

    /* Pastel Category Icon / Thumbnail Box */
    .thumb-box {
      width: 48px;
      height: 48px;
      border-radius: 16px;
      background: var(--bg);
      color: var(--text-2);
      flex-shrink: 0;
      overflow: hidden;
      display: grid;
      place-items: center;
      margin-top: 2px;
      position: relative;
    }

    .thumb-count {
      position: absolute;
      right: 3px;
      bottom: 3px;
      padding: 1px 5px;
      border-radius: 6px;
      background: rgba(25, 31, 40, 0.78);
      color: #ffffff;
      font-size: 9.5px;
      font-weight: 800;
      line-height: 1.3;
      letter-spacing: -0.02em;
      backdrop-filter: blur(4px);
    }

    .thumb-box svg { width: 22px; height: 22px; display: block; }
    .thumb-box.tone-tech { background: var(--blue-soft); color: var(--blue); }
    .thumb-box.tone-gift { background: var(--purple-soft); color: var(--purple); }
    .thumb-box.tone-free, .thumb-box.tone-finance { background: var(--green-soft); color: var(--green); }
    .thumb-box.tone-quiz { background: var(--amber-soft); color: var(--amber); }
    .thumb-box.tone-game { background: var(--chip-bg); color: var(--text-2); }
    .thumb-box.tone-food { background: var(--red-soft); color: var(--red); }

    .thumb-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    /* Row Center Content */
    .row-content {
      flex: 1;
      min-width: 0;
    }

    .row-meta {
      font-size: 12px;
      font-weight: 500;
      color: var(--text-3);
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
      margin-bottom: 3px;
    }

    .new-dot {
      color: var(--blue);
      font-weight: 800;
    }

    .row-title {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      font-size: 15.5px;
      font-weight: 600;
      color: var(--text-1);
      letter-spacing: -0.02em;
      line-height: 1.42;
      word-break: keep-all;
      overflow-wrap: anywhere;
    }

    .row-highlight {
      margin-top: 6px;
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
    }

    .price-strong {
      font-size: 15.5px;
      font-weight: 800;
      color: var(--text-1);
      letter-spacing: -0.02em;
    }

    .price-approx {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-3);
    }

    .shop-dot {
      color: var(--text-2);
      font-weight: 700;
    }

    .reason-pill {
      display: inline-flex;
      align-items: center;
      font-size: 11.5px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--red-soft);
      color: var(--red);
    }

    .reason-pill.blue { background: var(--blue-soft); color: var(--blue); }
    .reason-pill.green { background: var(--green-soft); color: var(--green); }
    .reason-pill.amber { background: var(--amber-soft); color: var(--amber); }
    .reason-pill.target { background: var(--green); color: #ffffff; }
    .reason-pill.hot { background: var(--blue); color: #ffffff; }
    .reason-pill.neutral { background: var(--chip-bg); color: var(--text-2); }

    /* v4 Utility Bar (New-only / Hide-Done / Hide-News / Quick Sort) */
    .util-bar {
      display: flex;
      align-items: center;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      margin: -4px 0 12px;
      padding: 2px 0;
    }
    .util-bar::-webkit-scrollbar { display: none; }

    .util-pill {
      flex: 0 0 auto;
      height: 29px;
      padding: 0 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-2);
      font-size: 12px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      cursor: pointer;
      transition: all 0.14s;
    }
    .util-pill:active { transform: scale(0.95); }
    .util-pill.on {
      border-color: var(--blue);
      background: var(--blue-soft);
      color: var(--blue);
    }
    .util-pill.ghost {
      background: transparent;
      border-color: transparent;
      color: var(--text-3);
      padding: 0 6px;
    }
    .util-pill.ghost:hover { color: var(--text-1); }
    .util-div { width: 1px; height: 14px; background: var(--border); flex-shrink: 0; margin: 0 2px; }

    /* Card v4 Details: D-day, Discount, Effective Price, Total w/ Shipping, Prize Summary, Conditions */
    .dday-pill {
      display: inline-flex;
      align-items: center;
      font-size: 11px;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 6px;
      background: var(--amber-soft);
      color: var(--amber);
      letter-spacing: -0.01em;
    }
    .dday-pill.urgent { background: var(--red); color: #fff; }

    .discount-pill {
      display: inline-flex;
      align-items: center;
      font-size: 12px;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 6px;
      background: var(--red-soft);
      color: var(--red);
    }

    .eff-price {
      font-size: 12.5px;
      font-weight: 800;
      color: var(--blue);
    }

    .ship-total {
      font-size: 11.5px;
      font-weight: 700;
      color: var(--amber);
      background: var(--amber-soft);
      padding: 1px 6px;
      border-radius: 6px;
    }

    .prize-line {
      margin-top: 5px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text-2);
      display: flex;
      align-items: center;
      gap: 5px;
      line-height: 1.35;
    }
    .prize-line svg { width: 13px; height: 13px; color: var(--purple); flex-shrink: 0; }

    /* 오늘의 추천 */
    .picks-bar {
      display: none;
      width: 100%;
      align-items: center;
      gap: 8px;
      margin-top: 10px;
      padding: 11px 14px;
      border: 0;
      border-radius: 14px;
      background: var(--blue-soft);
      color: var(--text-1);
      font-size: 13px;
      font-weight: 600;
      text-align: left;
      cursor: pointer;
    }
    .picks-bar.show { display: flex; }
    .picks-tag { color: var(--blue); font-weight: 700; flex-shrink: 0; }
    .picks-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .picks-more { color: var(--text-2); font-size: 12px; flex-shrink: 0; }
    .pick-row { display: flex; align-items: center; gap: 12px; padding: 11px 2px; }
    .pick-row + .pick-row { border-top: 1px solid var(--divider); }
    .pick-num { width: 20px; text-align: center; font-weight: 700; color: var(--blue); flex-shrink: 0; }
    .pick-main { flex: 1; min-width: 0; }
    .pick-title { font-size: 14px; font-weight: 600; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .pick-why { margin-top: 3px; font-size: 12.5px; color: var(--text-2); line-height: 1.4; }
    .pick-price { font-size: 13.5px; font-weight: 700; flex-shrink: 0; }

    /* 본문을 읽고 정리한 한 줄 */
    .note-line {
      margin-top: 4px;
      font-size: 12.5px;
      line-height: 1.4;
      color: var(--text-2);
    }
    .offers-line { display: block; margin-top: 4px; padding: 3px 0; border: 0; background: none; color: var(--blue); font-size: 12.5px; font-weight: 600; text-align: left; cursor: pointer; }
    .offers-line.past { color: var(--text-2); }
    .offers-line.past.good { color: var(--green); }
    .past-say { margin: 2px 0 8px; font-size: 14.5px; font-weight: 700; color: var(--text-1); }
    .past-say span { font-size: 12.5px; font-weight: 500; color: var(--text-2); }
    .past-row { display: grid; grid-template-columns: 58px 1fr auto; align-items: center; gap: 8px; padding: 5px 0; font-size: 13px; color: var(--text-2); text-decoration: none; }
    .past-row b { color: var(--text-1); font-weight: 600; }
    .past-row .past-shop { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
    .past-graph { display: block; width: 100%; max-width: 440px; height: auto; margin: 4px auto 8px; }
    .past-graph text { font-size: 11px; font-weight: 600; fill: var(--text-2); paint-order: stroke; stroke: var(--bg); stroke-width: 4px; stroke-linejoin: round; }
    .past-graph .axis { font-weight: 500; fill: var(--text-3); }
    .past-graph .base { stroke: var(--divider); }
    .past-graph .link { fill: none; stroke: var(--text-3); stroke-width: 1.5; stroke-dasharray: 3 3; opacity: .7; }
    .past-graph .floor { stroke: var(--green); stroke-width: 1; opacity: .55; }
    .past-graph circle { fill: var(--text-3); stroke: var(--bg); stroke-width: 2; }
    .past-graph .low { fill: var(--green); }
    .past-graph .now { fill: var(--blue); }
    .past-row.low b { color: var(--green); }
    .past-row.now b { color: var(--blue); }
    .offer-row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 2px; font-size: 13.5px; }
    .offer-row + .offer-row { border-top: 1px solid var(--divider); }
    .offer-row b { flex-shrink: 0; }
    .note-line.warn { color: var(--red); font-weight: 600; }

    .cond-row {
      margin-top: 5px;
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }
    .cond-pill {
      font-size: 11px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 5px;
      background: var(--bg);
      color: var(--text-3);
      border: 1px solid var(--border);
    }
    .cond-pill.warn {
      background: var(--amber-soft);
      color: var(--amber);
      border-color: transparent;
    }

    .answer-chip {
      margin-top: 8px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 11px;
      border-radius: 10px;
      border: none;
      background: var(--blue-soft);
      color: var(--blue);
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: transform 0.12s;
    }

    .answer-chip:active { transform: scale(0.95); }

    .row-sub-actions {
      margin-top: 8px;
      display: flex;
      align-items: center;
      gap: 6px;
      margin-left: -6px;
      font-size: 12px;
      color: var(--text-3);
    }

    .text-action {
      border: none;
      background: transparent;
      color: var(--text-3);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      min-height: 36px;
      padding: 0 6px;
      white-space: nowrap;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .text-action svg { width: 13px; height: 13px; flex-shrink: 0; }
    .text-action:hover { color: var(--text-1); }
    .text-action.active { color: var(--blue); }

    /* Right CTA Pill (Classic Toss Button) */
    .row-right {
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 6px;
      margin-top: 4px;
    }

    .toss-cta {
      height: 34px;
      padding: 0 13px;
      border-radius: 10px;
      border: none;
      background: var(--chip-bg);
      color: var(--text-2);
      font-size: 13px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
      cursor: pointer;
      transition: background 0.14s, transform 0.12s;
    }

    .toss-cta:hover { background: var(--surface-press); color: var(--text-1); }
    .toss-cta:active { transform: scale(0.94); }

    .toss-cta.primary {
      background: var(--blue-soft);
      color: var(--blue);
    }

    .toss-cta.primary:hover {
      background: var(--blue);
      color: #fff;
    }

    /* 모바일 목록 전용: 저장 + 상세 */
    .row-mini { display: none; }

    .toss-cta.coupon-mini {
      height: 26px;
      padding: 0 9px;
      border-radius: 8px;
      font-size: 11.5px;
      background: var(--amber-soft);
      color: var(--amber);
    }
    .toss-cta.coupon-mini:hover {
      background: var(--amber);
      color: #fff;
    }

    /* Minimal Toss Accordion Chevron (No side button — whole item row toggles) */
    .acc-chev {
      width: 28px;
      height: 28px;
      display: grid;
      place-items: center;
      color: var(--text-3);
      margin-top: 6px;
      transition: color 0.16s, transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .acc-chev svg {
      width: 18px;
      height: 18px;
      display: block;
    }
    .feed-row.is-multi:hover .acc-chev { color: var(--text-1); }
    .feed-row.is-multi.is-open .acc-chev {
      color: var(--blue);
      transform: rotate(180deg);
    }

    /* Full-Width Toss Accordion Drawer for Multi-Product / Multi-Step Posts (v5.5) */
    .sublink-drawer {
      display: none;
      flex: 0 0 100%;
      width: 100%;
      margin-top: 12px;
      padding: 4px 10px;
      border-radius: 16px;
      background: var(--bg);
      flex-direction: column;
    }
    .sublink-drawer.open { display: flex; }

    .sublink-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 4px;
      color: var(--text-1);
      text-decoration: none;
      transition: opacity 0.12s;
      min-width: 0;
    }
    .sublink-item + .sublink-item { border-top: 1px solid var(--divider); }
    .sublink-item:hover { opacity: 0.72; }
    .sublink-item:active { opacity: 0.5; }

    .sl-num {
      flex-shrink: 0;
      width: 20px;
      height: 20px;
      border-radius: 7px;
      background: var(--surface);
      color: var(--text-2);
      font-size: 11px;
      font-weight: 800;
      display: grid;
      place-items: center;
      font-variant-numeric: tabular-nums;
    }

    .sl-role {
      flex-shrink: 0;
      font-size: 10.5px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 6px;
      background: var(--blue-soft);
      color: var(--blue);
    }
    .sl-role.coupon { background: var(--amber-soft); color: var(--amber); }
    .sl-role.form { background: var(--green-soft); color: var(--green); }
    .sl-role.sns { background: rgba(139, 92, 246, 0.12); color: var(--purple); }
    .sl-role.ref { background: var(--chip-bg); color: var(--text-2); }
    .sl-role.event { background: var(--blue-soft); color: var(--blue); }

    .sl-title {
      flex: 1;
      min-width: 0;
      font-size: 13.5px;
      font-weight: 600;
      line-height: 1.38;
      color: var(--text-1);
      letter-spacing: -0.015em;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      word-break: keep-all;
    }
    .sl-price {
      flex-shrink: 0;
      font-size: 13px;
      font-weight: 800;
      color: var(--blue);
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.01em;
    }
    .sl-arr {
      flex-shrink: 0;
      color: var(--text-3);
      display: inline-flex;
      align-items: center;
    }
    .sl-arr svg { width: 14px; height: 14px; }

    .sublink-foot {
      padding: 9px 4px 7px;
      border-top: 1px solid var(--divider);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-3);
      text-decoration: none;
    }
    .sublink-foot:hover { color: var(--blue); }
    .sublink-foot svg { width: 13px; height: 13px; }

    .empty-box {
      padding: 64px 20px;
      text-align: center;
      color: var(--text-3);
    }

    .empty-box .em {
      width: 56px;
      height: 56px;
      border-radius: 18px;
      background: var(--bg);
      color: var(--text-3);
      display: grid;
      place-items: center;
      margin: 0 auto 12px;
    }
    .empty-box .em svg { width: 26px; height: 26px; }
    .empty-box .t1 { font-size: 16px; font-weight: 700; color: var(--text-2); margin-bottom: 4px; }
    .empty-box .t2 { font-size: 13.5px; }

    /* Scroll to top FAB */
    .top-fab {
      position: fixed;
      right: 18px;
      bottom: 24px;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-1);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
      display: grid;
      place-items: center;
      cursor: pointer;
      opacity: 0;
      pointer-events: none;
      transform: translateY(12px);
      transition: all 0.2s;
      z-index: 35;
    }
    .top-fab svg { width: 20px; height: 20px; }

    .top-fab.show {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0);
    }

    .top-fab:active { transform: scale(0.92); }

    /* Mobile Native Bottom Navigation Bar (Auto-shown <= 640px) */
    .mobile-nav {
      display: none;
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 45;
      background: var(--nav-bg);
      backdrop-filter: blur(22px);
      -webkit-backdrop-filter: blur(22px);
      border-top: 1px solid var(--border);
      padding: 6px 6px calc(6px + var(--safe-bottom));
      grid-template-columns: repeat(7, 1fr);
    }

    .mnav-btn {
      border: none;
      background: transparent;
      color: var(--text-3);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      padding: 4px 2px;
      border-radius: 12px;
      cursor: pointer;
      position: relative;
      transition: color 0.14s, transform 0.1s;
    }

    .mnav-btn:active { transform: scale(0.92); }
    .mnav-btn.active { color: var(--blue); }

    .mnav-ico {
      width: 24px;
      height: 24px;
      display: grid;
      place-items: center;
      position: relative;
    }

    .mnav-ico svg { width: 21px; height: 21px; display: block; }

    .mnav-badge {
      position: absolute;
      top: -4px;
      right: -13px;
      min-width: 16px;
      height: 16px;
      padding: 0 4px;
      border-radius: 999px;
      background: var(--chip-bg);
      color: var(--text-2);
      font-size: 9.5px;
      font-weight: 800;
      display: grid;
      place-items: center;
    }

    .mnav-btn.active .mnav-badge {
      background: var(--blue);
      color: #fff;
    }

    .mnav-label {
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    /* Footer caption */
    .foot {
      margin-top: 22px;
      text-align: center;
      font-size: 12px;
      color: var(--text-3);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .foot button {
      border: none;
      background: transparent;
      color: var(--text-2);
      font-size: 12px;
      font-weight: 600;
      text-decoration: underline;
      cursor: pointer;
    }

    /* Responsive Sheet / Modal (Desktop center modal, Mobile bottom sheet) */
    .sheet-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.45);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 60;
    }

    .sheet-backdrop.open { display: flex; }

    .sheet {
      width: 100%;
      max-width: 460px;
      background: var(--surface);
      border-radius: 24px;
      padding: 18px 20px 24px;
      box-shadow: var(--shadow-sheet);
      animation: popIn 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    @keyframes popIn {
      from { transform: scale(0.96) translateY(8px); opacity: 0; }
      to { transform: scale(1) translateY(0); opacity: 1; }
    }

    @keyframes slideUp {
      from { transform: translateY(48px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .sheet-handle {
      display: none;
      width: 38px;
      height: 4px;
      border-radius: 999px;
      background: var(--border);
      margin: 0 auto 14px;
    }

    .sheet-title {
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin-bottom: 14px;
    }

    .sheet-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-height: 55vh;
      overflow-y: auto;
    }

    .sheet-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 10px;
      border-radius: 12px;
      border: none;
      background: transparent;
      color: var(--text-1);
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      text-align: left;
    }

    .sheet-item:hover { background: var(--surface-sub); }
    .sheet-item .check { color: var(--blue); font-weight: 800; }
    .sheet-item .ok { font-size: 13px; color: var(--green); font-weight: 700; }
    .sheet-item .err { font-size: 13px; color: var(--red); font-weight: 700; }

    /* Settings Sheet Controls */
    .seg-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      padding: 4px;
      border-radius: 12px;
      background: var(--bg);
      margin-bottom: 14px;
    }

    .seg-btn {
      height: 34px;
      border: none;
      border-radius: 9px;
      background: transparent;
      color: var(--text-3);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }

    .seg-btn.active {
      background: var(--surface);
      color: var(--text-1);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
    }

    .sheet-pane { display: none; flex-direction: column; gap: 12px; max-height: 58vh; overflow-y: auto; }
    .sheet-pane.active { display: flex; }

    .field-group { display: flex; flex-direction: column; gap: 6px; }
    .field-label { font-size: 12.5px; font-weight: 700; color: var(--text-2); }
    .field-help { font-size: 11.5px; color: var(--text-3); line-height: 1.45; }

    .toss-input {
      width: 100%;
      height: 42px;
      padding: 0 12px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text-1);
      font-size: 14px;
      outline: none;
    }
    .toss-input:focus { border-color: var(--blue); }

    .btn-row { display: flex; gap: 8px; flex-wrap: wrap; }
    .btn-full {
      flex: 1;
      height: 42px;
      padding: 0 14px;
      border-radius: 12px;
      border: none;
      background: var(--blue);
      color: #fff;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .btn-row.compact { gap: 6px; }
    .btn-row.compact .btn-full { flex: 1 1 auto; padding: 0 9px; font-size: 13px; white-space: nowrap; }
    .btn-full:active { transform: scale(0.97); }
    .btn-full.soft { background: var(--blue-soft); color: var(--blue); }
    .btn-full.gray { background: var(--chip-bg); color: var(--text-2); }

    /* 세로로 쌓이는 설정 창에서는 버튼이 눌려 납작해지지 않게 높이 고정 */
    .sheet-pane > * { flex-shrink: 0; }
    .sheet-pane > .btn-full { flex: 0 0 auto; width: 100%; }

    .kw-preview { display: flex; flex-direction: column; gap: 5px; }
    .kw-preview:empty { display: none; }
    .kw-hit { display: flex; align-items: baseline; gap: 7px; font-size: 12px; color: var(--text-3); min-width: 0; }
    .kw-hit b { color: var(--text-1); font-weight: 700; flex-shrink: 0; max-width: 46%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .kw-hit .n { color: var(--blue); font-weight: 800; flex-shrink: 0; }
    .kw-hit .n.zero { color: var(--text-3); }
    .kw-hit .ex { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    /* 검색 중에는 탭 요약·추천·출석을 접고 결과만 보여줌 */
    .search-head { display: none; margin: 14px 2px 10px; font-size: 15px; font-weight: 700; color: var(--text-1); line-height: 1.45; }
    .search-head strong { color: var(--blue); }
    .search-head .also { display: block; font-size: 12px; font-weight: 600; color: var(--text-3); }
    body.searching .search-head { display: block; }
    body.searching :is(.picks-bar, .hero-card, .carousel-section, .progress-wrap, .daily-card, .filter-row, .util-bar) { display: none !important; }

    .bookmarklet-box {
      padding: 14px;
      border-radius: 14px;
      background: var(--bg);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .bookmarklet-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 16px;
      border-radius: 999px;
      background: var(--blue);
      color: #fff;
      font-size: 13.5px;
      font-weight: 800;
      cursor: grab;
      user-select: none;
    }

    /* Detail Quick-Peek Sheet */
    .detail-meta {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text-3);
      margin-bottom: 6px;
    }

    .detail-title {
      font-size: 17px;
      font-weight: 800;
      line-height: 1.42;
      color: var(--text-1);
      letter-spacing: -0.02em;
      word-break: keep-all;
      margin-bottom: 10px;
    }

    .detail-price-box {
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--bg);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }

    .detail-snippet {
      font-size: 13.5px;
      color: var(--text-2);
      line-height: 1.55;
      margin-bottom: 14px;
      word-break: keep-all;
    }

    /* Toss-style Inline SVG Price Trend Card */
    .chart-card {
      padding: 13px 14px 10px;
      border-radius: 16px;
      background: var(--bg);
      margin-bottom: 12px;
    }

    .chart-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 6px;
    }

    .chart-title {
      font-size: 12.5px;
      font-weight: 800;
      color: var(--text-2);
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .chart-title svg { width: 14px; height: 14px; color: var(--blue); }

    .chart-stats {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text-3);
    }

    .chart-stats b { color: var(--text-1); font-weight: 700; }

    .chart-svg {
      width: 100%;
      height: 92px;
      display: block;
      overflow: visible;
    }

    .chart-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 600;
      color: var(--text-3);
      margin-top: 2px;
    }

    .chart-baseline {
      font-size: 12px;
      color: var(--text-3);
      line-height: 1.45;
      margin-top: 4px;
    }

    /* 1-Tap Market & Review Comparison Bar */
    .compare-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      margin-bottom: 12px;
    }

    .compare-btn {
      height: 36px;
      padding: 0 8px;
      border-radius: 11px;
      background: var(--bg);
      color: var(--text-2);
      font-size: 12px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      white-space: nowrap;
      transition: background 0.14s, color 0.14s, transform 0.12s;
    }

    .compare-btn:hover { background: var(--surface-press); color: var(--text-1); }
    .compare-btn:active { transform: scale(0.96); }
    .compare-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
    .compare-dot.naver { background: #03c75a; }
    .compare-dot.danawa { background: #3182f6; }
    .compare-dot.yt { background: #ff0033; }

    /* Interactive SVG Chart Hit Target & Tooltip Readout */
    .pt-hit { cursor: pointer; }
    .chart-tip {
      font-size: 11.5px;
      font-weight: 700;
      color: var(--blue);
      background: var(--blue-soft);
      padding: 2px 8px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    /* Feature 1: Daily Attendance Routine Board (KST Midnight Reset) */
    .daily-card {
      display: none;
      margin-top: 10px;
      padding: 14px 16px;
      border-radius: 20px;
      background: var(--surface);
      box-shadow: var(--card-shadow);
    }
    .daily-card.show { display: block; }

    .daily-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .daily-title {
      font-size: 13.5px;
      font-weight: 800;
      color: var(--text-1);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .daily-title svg { width: 15px; height: 15px; color: var(--blue); }
    .daily-meta {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      font-weight: 700;
      color: var(--blue);
    }
    .daily-toggle {
      border: none;
      background: var(--chip-bg);
      color: var(--text-2);
      font-size: 11.5px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 8px;
      cursor: pointer;
    }

    .daily-body { margin-top: 10px; }
    .daily-body.collapsed { display: none; }

    .daily-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
    }

    .daily-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      height: 32px;
      padding: 0 11px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text-1);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.14s;
    }
    .daily-chip:hover { border-color: var(--blue); }
    .daily-chip.checked {
      background: var(--green-soft);
      border-color: transparent;
      color: var(--green);
      text-decoration: line-through;
    }
    .daily-chip .dx {
      font-size: 11px;
      opacity: 0.55;
      margin-left: 2px;
      padding: 0 2px;
    }
    .daily-chip .dx:hover { opacity: 1; color: var(--red); }

    .daily-add-row {
      margin-top: 10px;
      display: flex;
      gap: 6px;
    }
    .daily-add-row input {
      flex: 1;
      min-width: 0;
      height: 34px;
      padding: 0 10px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text-1);
      font-size: 12.5px;
      outline: none;
    }
    .daily-add-row button {
      flex-shrink: 0;
      height: 34px;
      padding: 0 12px;
      border-radius: 9px;
      border: none;
      background: var(--blue-soft);
      color: var(--blue);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
    }

    /* Feature 2: Gifticon Wallet Sheet */
    .wallet-form {
      display: grid;
      grid-template-columns: 1fr 132px;
      gap: 6px;
      margin-bottom: 10px;
    }
    .wallet-form .full { grid-column: 1 / -1; }
    .wallet-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 44vh;
      overflow-y: auto;
      margin-top: 10px;
    }
    .wallet-item {
      padding: 11px 12px;
      border-radius: 14px;
      background: var(--bg);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .wallet-item.used { opacity: 0.45; }
    .wallet-info { min-width: 0; }
    .wallet-name {
      font-size: 14px;
      font-weight: 700;
      color: var(--text-1);
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .wallet-sub { font-size: 12px; color: var(--text-3); margin-top: 2px; }
    .wallet-btns { display: flex; gap: 5px; flex-shrink: 0; }
    .mini-btn {
      height: 28px;
      padding: 0 9px;
      border-radius: 8px;
      border: none;
      background: var(--surface);
      color: var(--text-2);
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
    }
    .mini-btn.ok { background: var(--green-soft); color: var(--green); }
    .mini-btn.del { color: var(--red); }

    /* Feature 3: 180-Day Price DB Inline Banner & Lookup Sheet */
    .pricedb-banner {
      display: none;
      margin-bottom: 12px;
      padding: 13px 16px;
      border-radius: 20px;
      background: var(--surface);
      box-shadow: var(--card-shadow);
    }
    .pricedb-banner.show { display: block; }
    .pricedb-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      width: 100%;
      padding: 10px 8px;
      border: none;
      border-radius: 12px;
      background: transparent;
      color: var(--text-1);
      text-align: left;
      cursor: pointer;
    }
    .pricedb-row:hover { background: var(--bg); }
    .pricedb-name {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--text-1);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pricedb-meta { font-size: 11.5px; color: var(--text-3); margin-top: 2px; }
    .pricedb-price {
      flex-shrink: 0;
      text-align: right;
      font-size: 13.5px;
      font-weight: 800;
      color: var(--blue);
    }

    /* Toss Floating Toast */
    .toast {
      position: fixed;
      left: 50%;
      bottom: 24px;
      transform: translateX(-50%) translateY(16px);
      background: #191f28;
      color: #ffffff;
      padding: 12px 18px;
      border-radius: 999px;
      font-size: 13.5px;
      font-weight: 600;
      opacity: 0;
      pointer-events: none;
      transition: all 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
      z-index: 80;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
      white-space: nowrap;
      max-width: 90vw;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    html[data-theme="dark"] .toast {
      background: #f2f4f6;
      color: #191f28;
    }

    .toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    /* PC: 위쪽 배너와 추천을 한 줄로 줄이고 딜 목록을 두 줄로 배치 */
    @media (min-width: 641px) {
      .hero-card { margin-top: 10px; padding: 12px 18px; border-radius: 18px; }
      .hero-eyebrow { display: none; }
      .hero-headline { font-size: 18px; }
      .hero-cta { height: 38px; }
      .carousel-section { margin-top: 10px; }
      .carousel-head { display: none; }
      .trend-card { flex-basis: 250px; padding: 10px 12px; border-radius: 16px; display: grid; grid-template-columns: 38px 1fr; column-gap: 10px; row-gap: 1px; }
      .trend-top { display: contents; }
      .trend-thumb { width: 38px; height: 38px; border-radius: 11px; grid-row: 1 / span 2; }
      .trend-meta { display: none; }
      .trend-title { -webkit-line-clamp: 1; min-height: 0; font-size: 13px; }
      .trend-price-row { flex-wrap: nowrap; overflow: hidden; white-space: nowrap; }
      .trend-price { font-size: 14px; }
      .filter-row { margin: 10px 0 6px; }
      .util-bar { margin: 0 0 8px; }
      .row-sub-actions { display: none; }
      .row-mini { display: flex; align-items: center; justify-content: flex-end; }
      .feed-row { padding-top: 12px; padding-bottom: 10px; }
    }
    @media (min-width: 1100px) {
      .wrap { max-width: 1120px; }
      .feed-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-auto-flow: dense; }
      .feed-card > :not(.feed-row) { grid-column: 1 / -1; }
      .feed-row.is-open { grid-column: 1 / -1; }
    }

    /* ============================================================
       MOBILE AUTOMATIC NATIVE APP LAYOUT (<= 640px)
       ============================================================ */
    @media (max-width: 640px) {
      body {
        padding-bottom: calc(92px + var(--safe-bottom));
      }

      .wrap { padding: 0 14px; }

      .header-row { height: 52px; }
      .brand { font-size: 18.5px; }

      /* Hide top tab bar on mobile; bottom native nav bar takes over */
      .tab-bar { display: none; }
      .mobile-nav { display: grid; }

      /* 첫 화면에 딜이 2개 이상 보이도록 상단을 한 줄 요약 + 낮은 추천 카드로 압축 */
      .hero-card {
        margin-top: 4px;
        padding: 0 2px;
        border-radius: 0;
        background: transparent;
        box-shadow: none;
        gap: 10px;
      }
      .hero-eyebrow { display: none; }
      .hero-headline { font-size: 16.5px; }
      .hero-cta { height: 36px; padding: 0 12px; border-radius: 11px; font-size: 13px; }

      .carousel-section { margin-top: 6px; }
      .carousel-head { display: none; }
      .trend-card {
        flex-basis: 236px;
        padding: 9px 11px;
        border-radius: 16px;
        display: grid;
        grid-template-columns: 38px 1fr;
        column-gap: 10px;
        row-gap: 1px;
      }
      .trend-top { display: contents; }
      .trend-thumb { width: 38px; height: 38px; border-radius: 11px; grid-row: 1 / span 2; }
      .trend-meta { display: none; }
      .trend-title { -webkit-line-clamp: 1; min-height: 0; font-size: 13px; }
      .trend-price-row { flex-wrap: nowrap; overflow: hidden; white-space: nowrap; }
      .trend-price { font-size: 14px; }

      .filter-row { margin: 8px 0 6px; }
      .util-bar { margin: 0 0 8px; }
      /* 완료·공유·원문은 상세 창에 있으므로 목록에서는 저장과 상세만 남김 */
      .row-sub-actions { display: none; }
      .row-mini { display: flex; align-items: center; justify-content: flex-end; margin: -2px -5px 0 0; }
      .row-mini .text-action { min-height: 32px; padding: 0 6px; }
      .row-mini .text-action svg { width: 16px; height: 16px; }
      .row-right { margin-top: 0; gap: 2px; }
      .acc-chev { margin-top: 0; height: 32px; }
      /* 태그는 한 줄에 들어가는 만큼만 보여주고 나머지는 상세에서 확인 */
      .row-highlight { margin-top: 3px; gap: 4px 6px; height: 22px; overflow: hidden; }
      .row-highlight.has-fee { height: auto; min-height: 22px; }
      .row-meta { flex-wrap: nowrap; overflow: hidden; white-space: nowrap; margin-bottom: 1px; }
      .header { transition: transform 0.2s ease; }
      body.head-hidden .header { transform: translateY(-101%); }
      .mnav-label { font-size: 10.5px; }

      .feed-card { border-radius: 22px; }

      .feed-row {
        padding: 11px 14px 10px;
        contain-intrinsic-size: 0 96px;
        column-gap: 11px;
        row-gap: 0;
      }

      .feed-row + .feed-row::before { left: 14px; right: 14px; }
      .feed-row:active { background: var(--surface-press); }

      .thumb-box { width: 44px; height: 44px; border-radius: 14px; font-size: 20px; }
      .row-title { font-size: 14.5px; line-height: 1.36; }
      .price-strong { font-size: 15px; }

      .toss-cta {
        height: 32px;
        padding: 0 11px;
        font-size: 12.5px;
        border-radius: 9px;
      }

      /* Position FAB and Toast above Bottom Nav */
      .top-fab {
        right: 14px;
        bottom: calc(76px + var(--safe-bottom));
        width: 42px;
        height: 42px;
      }

      .toast {
        bottom: calc(78px + var(--safe-bottom));
      }

      /* Native Bottom Sheet on Mobile */
      .sheet-backdrop {
        align-items: flex-end;
        padding: 0;
      }

      .sheet {
        max-width: 100%;
        border-radius: 26px 26px 0 0;
        padding: 12px 18px calc(24px + var(--safe-bottom));
        animation: slideUp 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
      }

      .sheet-handle { display: block; }
    }
  </style>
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
    <div class="update-pill" id="updateBanner" onclick="location.reload()">
      <span>새로운 특가·이벤트가 도착했어요</span>
      <span>불러오기 ›</span>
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
  <script>
    (function () {
      let DATA = JSON.parse(document.getElementById('radar-data').textContent);
      let PRICE_DB = {};
      let activeDetailId = '';
      const DONE_KEY = 'ssalmeok_done_v1';
      const STAR_KEY = 'ssalmeok_star_v1';
      const HIDDEN_KEY = 'ssalmeok_hidden_v1';
      const RECENT_KEY = 'ssalmeok_recent_v1';
      const BENEFIT_KEY = 'ssalmeok_benefit_log_v1';
      const LAST_VISIT_KEY = 'ssalmeok_last_visit_v1';
      const UI_FLAGS_KEY = 'ssalmeok_ui_flags_v1';
      const ROUTINES_KEY = 'ssalmeok_routines_v1';
      const ROUTINE_DAY_KEY = 'ssalmeok_routine_day_v1';
      const WALLET_KEY = 'ssalmeok_wallet_v1';
      const THEME_KEY = 'ssalmeok_theme_v2';
      const NOTIFY_KEY = 'ssalmeok_browser_notify_v1';
      const PREF_KEY = 'ssalmeok_prefs_v1';
      const BM_KEY = 'ssalmeok_bm_profile_v1';

      const DEFAULT_ROUTINES = [
        { id: 'r_danawa', name: '다나와 출석체크', url: 'https://event.danawa.com/' },
        { id: 'r_npay', name: '네이버페이 혜택', url: 'https://new-m.pay.naver.com/pcpay/eventbenefit' },
        { id: 'r_kpay', name: '카카오페이 혜택', url: 'https://pay.kakao.com/' },
        { id: 'r_okcb', name: 'OK캐쉬백 오퀴즈', url: 'https://www.okcashbag.com/' },
        { id: 'r_oy', name: '올리브영 출석', url: 'https://www.oliveyoung.co.kr/' },
        { id: 'r_ppom', name: '뽐뿌 쿠폰·출첵', url: 'https://www.ppomppu.co.kr/zboard/zboard.php?id=coupon' },
      ];

      function getKstDateStr() {
        const d = new Date(Date.now() + 9 * 3600 * 1000);
        return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
      }

      const STAR_ITEMS_KEY = 'ssalmeok_star_items_v1';
      const loadSet = (k) => {
        try { return new Set(JSON.parse(localStorage.getItem(k) || '[]')); }
        catch { return new Set(); }
      };
      const saveSet = (k, s) => {
        try { localStorage.setItem(k, JSON.stringify([...s].slice(-500))); } catch {}
      };
      const loadJson = (k, fb) => {
        try { return JSON.parse(localStorage.getItem(k) || 'null') || fb; }
        catch { return fb; }
      };
      const saveJson = (k, v) => {
        try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
      };

      const prefs = loadJson(PREF_KEY, { watch: [], mute: [] });
      const bmProfile = loadJson(BM_KEY, { name: '', phone: '', email: '' });
      const uiFlags = loadJson(UI_FLAGS_KEY, { hideDone: true, hideNews: true, hideEnded: false, dailyCollapsed: true });
      const storedVisit = Number(localStorage.getItem(LAST_VISIT_KEY) || 0);
      const initialSinceTs = storedVisit > 0 ? storedVisit : (Date.now() - 6 * 3600 * 1000);
      try { localStorage.setItem(LAST_VISIT_KEY, String(Date.now())); } catch {}

      const todayKst = getKstDateStr();
      const savedDayState = loadJson(ROUTINE_DAY_KEY, { date: todayKst, checked: [] });
      const initialRoutineChecked = savedDayState.date === todayKst ? new Set(savedDayState.checked || []) : new Set();

      // 새로고침해도 보던 탭과 필터를 유지 (창을 닫으면 초기화)
      const VIEW_KEY = 'ssalmeok_view_v1';
      const savedView = (() => {
        try { return JSON.parse(sessionStorage.getItem(VIEW_KEY) || 'null') || {}; } catch { return {}; }
      })();
      const TAB_KEYS = ['tech', 'living', 'food', 'gifticon', 'ssalmeok', 'all', 'game'];

      const state = {
        tab: TAB_KEYS.includes(savedView.tab) ? savedView.tab : 'tech',
        chip: typeof savedView.chip === 'string' ? savedView.chip : 'all',
        source: 'all',
        search: '',
        sort: 'latest',
        pageSize: 40,
        onlyUnseen: false,
        sinceTs: initialSinceTs,
        hideDone: uiFlags.hideDone !== false,
        hideNews: uiFlags.hideNews !== false,
        hideEnded: uiFlags.hideEnded === true,
        dailyCollapsed: uiFlags.dailyCollapsed !== false,
        routines: loadJson(ROUTINES_KEY, DEFAULT_ROUTINES),
        routineChecked: initialRoutineChecked,
        wallet: loadJson(WALLET_KEY, []),
        done: loadSet(DONE_KEY),
        stars: loadSet(STAR_KEY),
        hidden: loadSet(HIDDEN_KEY),
        recent: loadJson(RECENT_KEY, []),
        benefitLog: loadJson(BENEFIT_KEY, {}),
        watch: prefs.watch || [],
        mute: prefs.mute || [],
      };

      function saveUiFlags() {
        saveJson(UI_FLAGS_KEY, { hideDone: state.hideDone, hideNews: state.hideNews, hideEnded: state.hideEnded, dailyCollapsed: state.dailyCollapsed });
      }

      function saveRoutineDay() {
        saveJson(ROUTINE_DAY_KEY, { date: getKstDateStr(), checked: [...state.routineChecked] });
      }

      const CAT_LABELS = { tech: 'IT·전자', appliance: '생활가전', food: '식품·음료', fashion: '패션·뷰티', living: '생활용품', hotdeal: '핫딜' };
      const FORM_METHODS = new Set(['naver-form', 'google-form', 'survey-form']);
      const SNS_METHODS = new Set(['insta', 'youtube', 'blog', 'kakao', 'comment']);

      // Perf optimization: hydrate compact fields & pre-index timestamps/search strings once per dataset load
      function indexItems(items, sources) {
        const srcMap = new Map((sources || DATA.sources || []).map((s) => [s.id, s]));
        for (const it of (items || [])) {
          const src = srcMap.get(it.sourceId);
          if (src) {
            if (!it.sourceName) it.sourceName = src.name;
            if (!it.sourceShort) it.sourceShort = src.shortName;
          }
          if (!it.generalCategoryLabel && it.generalCategory) it.generalCategoryLabel = CAT_LABELS[it.generalCategory] || '';
          if (!it.entryMethodGroup && it.entryMethod) {
            it.entryMethodGroup = FORM_METHODS.has(it.entryMethod) ? 'form' : SNS_METHODS.has(it.entryMethod) ? 'sns' : it.entryMethod;
          }
          it._ts = new Date(it.publishedAt || 0).getTime() || 0;
          it._seenTs = new Date(it.firstSeenAt || it.publishedAt || 0).getTime() || 0;
          it._hay = (it.title + ' ' + (it.snippet || '') + ' ' + (it.prizeSummary || '') + ' ' + (it.aiNote || '') + ' ' + (it.sourceName || '') + ' ' + (it.quickAnswer || '') + ' ' + (it.entryMethodLabel || '')).toLowerCase();
          it._watchHay = (it.title + ' ' + (it.snippet || '') + ' ' + (it.entryMethodLabel || '')).toLowerCase();
          const base = (it.effectivePriceKrw > 0 && it.effectivePriceKrw < it.priceKrw) ? it.effectivePriceKrw : (it.priceKrw || 0);
          it._sortPrice = base > 0 ? base + (it.shippingKrw || 0) : 0;
        }
      }
      indexItems(DATA.items, DATA.sources);
      indexItems(DATA.endedItems || [], DATA.sources);

      function isUnseenItem(item) {
        const ts = item._seenTs || new Date(item.firstSeenAt || item.publishedAt || 0).getTime();
        return !Number.isNaN(ts) && ts > state.sinceTs;
      }

      const PUBLIC_ORG_RE = /^\\[?(?:[가-힣A-Za-z·\\s]*(?:특별시|광역시|특별자치[시도]|시청|구청|군청|도청|교육청|공단|공사|진흥원|위원회|경찰청|소방청|국세청|병무청|질병관리청|기상청|박물관|도서관|보건소|재단|[가-힣]{2,}부)|서울시|정부24)[^\\]]{0,20}\\]/;
      function isPublicEvent(item) {
        return Boolean(item.isPublicOrg) || (Boolean(item.isGifticon || item.isSsalmeok) && PUBLIC_ORG_RE.test(item.title || ''));
      }

      // 서로 다른 날 가격이 3번 이상 쌓인 상품만 시세로 보여 줌
      const MIN_PRICE_DAYS = 3;
      function hasPriceTrend(rec) {
        return Boolean(rec && Array.isArray(rec.samples) && new Set(rec.samples.map((s) => s.t)).size >= MIN_PRICE_DAYS);
      }

      function calcDday(deadlineTs) {
        if (!deadlineTs || deadlineTs <= 0) return null;
        const nowKst = new Date(Date.now() + 9 * 3600 * 1000);
        const endKst = new Date(deadlineTs + 9 * 3600 * 1000);
        const todayStart = Date.UTC(nowKst.getUTCFullYear(), nowKst.getUTCMonth(), nowKst.getUTCDate());
        const endStart = Date.UTC(endKst.getUTCFullYear(), endKst.getUTCMonth(), endKst.getUTCDate());
        const days = Math.round((endStart - todayStart) / 86400000);
        if (days < 0) return null;
        if (days === 0) return { label: '오늘 마감', urgent: true };
        if (days === 1) return { label: '내일 마감', urgent: true };
        if (days <= 2) return { label: 'D-' + days, urgent: true };
        if (days <= 14) return { label: 'D-' + days, urgent: false };
        return null;
      }

      function itemEffectiveSortPrice(item) {
        const base = (item.effectivePriceKrw > 0 && item.effectivePriceKrw < item.priceKrw) ? item.effectivePriceKrw : (item.priceKrw || 0);
        if (base <= 0) return 0;
        return base + (item.shippingKrw || 0);
      }

      // Sleek Lucide/Toss-style SVG Icon Registry (zero raw emojis)
      const ICON_PATHS = {
        audio: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
        pc: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8m-4-4v4"/>',
        peripheral: '<rect width="20" height="12" x="2" y="6" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>',
        mobile: '<rect width="14" height="20" x="5" y="2" rx="2.5"/><path d="M12 18h.01"/>',
        appliance: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
        gifticon: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/>',
        finance: '<path d="M3 22h18M6 18v-7m4 7v-7m4 7v-7m4 7v-7M12 2 2 7h20z"/>',
        free: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
        quiz: '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
        point: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10m-3-7h4.5a2 2 0 0 1 0 4H9"/>',
        coupon: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2m0 10v2m0-8v2"/>',
        game: '<line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="4"/>',
        food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20m14-7V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
        fashion: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
        living: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
        life: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
        tech: '<rect width="18" height="12" x="3" y="4" rx="2"/><path d="M2 20h20"/>',
        bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
        share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/>',
        ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
        chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
        search: '<circle cx="11" cy="11" r="7.5"/><path d="m20 20-3.8-3.8"/>',
      };

      function svgIcon(key, size, fill) {
        const path = ICON_PATHS[key] || ICON_PATHS.bolt;
        const sz = size || 20;
        return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="' + (fill || 'none') + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
      }

      function pickIconKey(item) {
        if (item.isGame) return 'game';
        if (item.isFinance) return 'finance';
        if (item.isGifticon) return 'gifticon';
        if (item.techSub && ICON_PATHS[item.techSub]) return item.techSub;
        if (item.isTech) return 'tech';
        if (item.primaryCategory && ICON_PATHS[item.primaryCategory]) return item.primaryCategory;
        if (item.generalCategory && ICON_PATHS[item.generalCategory]) return item.generalCategory;
        return 'bolt';
      }

      // Graceful vector fallback whenever an external product image fails to load
      document.addEventListener('error', (e) => {
        const t = e.target;
        if (t && t.tagName === 'IMG' && t.dataset && t.dataset.fb) {
          const parent = t.parentElement;
          if (parent) parent.innerHTML = svgIcon(t.dataset.fb, Number(t.dataset.fbSize || 22));
        }
      }, true);

      function recordRecent(id) {
        if (!id) return;
        state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 30);
        saveJson(RECENT_KEY, state.recent);
      }

      function syncBenefitForItem(id, isDone) {
        if (!id) return;
        if (isDone) {
          const item = findItem(id);
          if (item && item.benefitKrw > 0) {
            state.benefitLog[id] = item.benefitKrw;
            saveJson(BENEFIT_KEY, state.benefitLog);
          }
        } else if (state.benefitLog[id]) {
          delete state.benefitLog[id];
          saveJson(BENEFIT_KEY, state.benefitLog);
        }
      }

      function getTotalBenefitKrw() {
        let sum = 0;
        const counted = new Set();
        for (const [id, val] of Object.entries(state.benefitLog || {})) {
          if (Number(val) > 0) {
            sum += Number(val);
            counted.add(id);
          }
        }
        for (const it of (DATA.items || [])) {
          if (state.done.has(it.id) && !counted.has(it.id) && it.benefitKrw > 0) {
            sum += it.benefitKrw;
          }
        }
        return sum;
      }

      function formatShortKrw(n) {
        if (!n || n <= 0) return '';
        if (n >= 10000) {
          const m = (n / 10000).toFixed(1).replace(/\\.0$/, '');
          return m + '만원';
        }
        return Number(n).toLocaleString() + '원';
      }

      let toastTimer;
      function showToast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
      }

      function applySyncCode(b64, silent = false) {
        try {
          const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
          const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
          const parsed = JSON.parse(new TextDecoder().decode(bytes));
          if (Array.isArray(parsed.stars)) parsed.stars.forEach((id) => state.stars.add(id));
          if (Array.isArray(parsed.done)) parsed.done.forEach((id) => state.done.add(id));
          if (Array.isArray(parsed.hidden)) parsed.hidden.forEach((id) => state.hidden.add(id));
          if (typeof parsed.hideDone === 'boolean') state.hideDone = parsed.hideDone;
          if (typeof parsed.hideNews === 'boolean') state.hideNews = parsed.hideNews;
          if (Array.isArray(parsed.watch)) state.watch = [...new Set([...state.watch, ...parsed.watch])];
          if (Array.isArray(parsed.mute)) state.mute = [...new Set([...state.mute, ...parsed.mute])];
          if (Array.isArray(parsed.routines) && parsed.routines.length) {
            state.routines = parsed.routines;
            saveJson(ROUTINES_KEY, state.routines);
          }
          if (Array.isArray(parsed.wallet) && parsed.wallet.length) {
            const existIds = new Set(state.wallet.map((w) => w.id));
            parsed.wallet.forEach((w) => { if (w && w.id && !existIds.has(w.id)) state.wallet.push(w); });
            saveJson(WALLET_KEY, state.wallet);
          }
          rebuildWatchCache();
          saveSet(STAR_KEY, state.stars);
          saveSet(DONE_KEY, state.done);
          saveSet(HIDDEN_KEY, state.hidden);
          saveUiFlags();
          saveJson(PREF_KEY, { watch: state.watch, mute: state.mute });
          if (!silent) showToast('내 설정(저장함·완료·지갑·루틴·키워드)을 불러왔어요!');
          return true;
        } catch {
          if (!silent) showToast('올바르지 않은 동기화 코드예요');
          return false;
        }
      }

      function exportSyncCode() {
        const payload = {
          stars: [...state.stars].slice(-120),
          done: [...state.done].slice(-150),
          hidden: [...state.hidden].slice(-80),
          hideDone: state.hideDone,
          hideNews: state.hideNews,
          routines: state.routines.slice(0, 20),
          wallet: state.wallet.slice(0, 40).map((w) => ({ id: w.id, name: w.name, expiry: w.expiry, used: Boolean(w.used) })),
          watch: state.watch.slice(0, 30),
          mute: state.mute.slice(0, 30),
        };
        const bytes = new TextEncoder().encode(JSON.stringify(payload));
        let bin = '';
        bytes.forEach((b) => { bin += String.fromCharCode(b); });
        return btoa(bin).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
      }

      if (location.hash && location.hash.startsWith('#sync=')) {
        const code = location.hash.slice(6);
        if (applySyncCode(code, true)) {
          history.replaceState(null, '', location.pathname + location.search);
          setTimeout(() => showToast('다른 기기의 내 설정을 동기화했어요!'), 300);
        }
      }

      let parsedWatchRules = [];
      let muteLowerList = [];

      function parseWatchRule(raw) {
        const s = String(raw || '').trim();
        if (!s) return null;
        const m = s.match(/^(.+?)\\s*(?:<=|이하\\s*)\\s*([0-9,]+(?:\\.[0-9]+)?)\\s*(만|만원|원)?$/i);
        if (m) {
          const kw = m[1].trim().toLowerCase();
          const num = Number(m[2].replace(/,/g, ''));
          const unit = (m[3] || '').toLowerCase();
          const maxPrice = unit.startsWith('만') ? Math.round(num * 10000) : Math.round(num);
          if (kw && maxPrice > 0) return { kw, maxPrice };
        }
        return { kw: s.toLowerCase(), maxPrice: 0 };
      }

      function rebuildWatchCache() {
        parsedWatchRules = (state.watch || []).map(parseWatchRule).filter(Boolean);
        muteLowerList = (state.mute || []).map((k) => String(k || '').trim().toLowerCase()).filter(Boolean);
      }
      rebuildWatchCache();

      function evalWatch(item) {
        if (!parsedWatchRules.length) return { matched: false, targetHit: false, targetPrice: 0 };
        const hay = item._watchHay || (item.title + ' ' + (item.snippet || '') + ' ' + (item.entryMethodLabel || '')).toLowerCase();
        let matched = false;
        let targetHit = false;
        let targetPrice = 0;
        for (const rule of parsedWatchRules) {
          if (!hay.includes(rule.kw)) continue;
          if (rule.maxPrice > 0) {
            if (item.priceKrw > 0 && item.priceKrw <= rule.maxPrice) {
              matched = true;
              targetHit = true;
              targetPrice = targetPrice ? Math.min(targetPrice, rule.maxPrice) : rule.maxPrice;
            }
          } else {
            matched = true;
          }
        }
        return { matched, targetHit, targetPrice };
      }

      function matchesWatch(item) {
        return evalWatch(item).matched;
      }

      function matchesMute(item) {
        if (!muteLowerList.length) return false;
        const hay = item._watchHay || (item.title + ' ' + (item.snippet || '')).toLowerCase();
        return muteLowerList.some((kw) => hay.includes(kw));
      }

      // Theme init (Toss clean light default)
      const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
      document.documentElement.setAttribute('data-theme', savedTheme);
      document.querySelector('meta[name="theme-color"]').setAttribute('content', savedTheme === 'dark' ? '#101012' : '#f2f4f6');

      document.getElementById('themeToggleBtn').addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        document.querySelector('meta[name="theme-color"]').setAttribute('content', next === 'dark' ? '#101012' : '#f2f4f6');
        localStorage.setItem(THEME_KEY, next);
      });

      const esc = (s = '') =>
        String(s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');

      // 마지막 수집 시각을 헤더에 항상 표시하고, 1시간 넘게 멈추면 색으로 알림
      function renderFreshness() {
        const el = document.getElementById('freshLabel');
        const ageMin = Math.floor((Date.now() - new Date(DATA.updatedAt).getTime()) / 60000);
        if (!el || Number.isNaN(ageMin)) return;
        const stale = ageMin >= 60;
        el.textContent = (ageMin < 1 ? '방금' : relTime(DATA.updatedAt)) + ' 갱신' + (stale ? ' · 지연' : '');
        el.classList.toggle('stale', stale);
      }

      const relTime = (iso) => {
        const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
        if (sec < 60) return '방금 전';
        const min = Math.floor(sec / 60);
        if (min < 60) return min + '분 전';
        const hr = Math.floor(min / 60);
        if (hr < 24) return hr + '시간 전';
        return Math.floor(hr / 24) + '일 전';
      };

      // 원문에 게시일이 없는 글은 수집 시각을 게시 시각처럼 보여주지 않음
      const postedLabel = (item) => (item.syntheticDate ? '게시일 미표기' : relTime(item.publishedAt));

      // 진짜 "방금 뜬 글": 실제 게시 시각이 현재 기준 2시간(120분) 이내인 글만
      const isNewItem = (item) => {
        if (item.syntheticDate) return false;
        const newMs = (DATA.newBadgeMinutes || 120) * 60 * 1000;
        const published = new Date(item.publishedAt).getTime();
        if (Number.isNaN(published)) return false;
        const age = Date.now() - published;
        return age >= -10 * 60 * 1000 && age <= newMs;
      };

      // 탭 갯수: 한국 시간으로 오늘 올라온 글만 셈. 게시일을 알 수 없는 글(공식 이벤트 목록 등)은 세지 않음
      const kstDay = (ts) => Math.floor((ts + 9 * 3600 * 1000) / 86400000);
      const isPostedToday = (item) => !item.syntheticDate && item._ts > 0 && kstDay(item._ts) === kstDay(Date.now());

      // IT 탭: IT 딜 전체. 커피머신·면도기 같은 생활가전은 생활용품 탭에서만 노출
      const isItDeal = (i) => Boolean(i.techSub) && !i.isGame && !i.isGifticon && !(i.techSub === 'appliance' && i.livingSub);

      // 패션·뷰티는 생활용품 탭에서 함께 노출
      const isLivingDeal = (i) => Boolean(i.livingSub) || (i.generalCategory === 'fashion' && !i.techSub && !i.isGame && !i.isGifticon);
      const isFoodDeal = (i) => i.generalCategory === 'food' && !i.isGame && !i.isGifticon && !i.isNewsArticle;
      const FOOD_SUBS = [
        ['health', '건강식품', /비타민|유산균|오메가|홍삼|콘드로|커큐민|영양제|프로바이오|이뮨|아르기닌|마그네슘|단백질|프로틴|추출물|글리세롤|뉴케어|호박즙|브로콜리즙|철분|버닝/],
        ['ready', '간편식', /국밥|갈비탕|곰탕|설렁탕|감자탕|곱도리탕|마라탕|북엇국|찌개|라면|스낵면|우동|만두|교자|햇반|즉석밥|볶음밥|덮밥|밀키트|돈까스|까스|떡볶이|쫄볶이|치킨|통닭|피자|버거|와퍼|족발|막창|낙곱새|감바스|떡국|파스타|쌀국수|김치|너겟|닭갈비|순대|어묵|찐빵|반찬|부각/],
        ['drink', '커피·음료', /커피|원두|생수|샘물|삼다수|백산수|아이시스|해양심층수|음료|탄산|사이다|펩시|콜라|두유|우유|주스|아메리카노|라떼|아이스티|홍차|에이드|소다|비타500|부스터|초록매실|스파클링|암바사/],
        ['snack', '간식·빵', /과자|초코|초콜릿|쿠키|빵|도넛|타르트|아이스크림|젤라또|끌레도르|설레임|구구콘|티코|스낵|칩|팝콘|케이크|브라우니|견과|아몬드|다이제|파이|와플|오란다|꼬북|땅콩|시리얼|그래놀라|죠리퐁|몽쉘|츄러스|프링글스|브이콘|쿠크다스|빼빼로|신짱|치즈샌드|붕어싸만코|호빵|요거트|비요뜨|꿀/],
        ['meat', '고기·수산', /한우|한돈|삼겹|목살|갈비|소고기|돼지|돈구이|닭|오리고기|생굴|굴 석화|통영|오징어|연어|숭어|방어|고등어|낙지|문어|과메기|게장|새우|채끝|살치|치마살|등심|국거리|소시지|스팸|햄|육포|유정란|반숙란|계란|미트볼|학센|캔김|곱창/],
        ['fresh', '과일·채소·쌀', /사과|감귤|귤|딸기|고구마|감자|당근|토마토|파인애플|아보카도|레드향|샐러드|마늘|천수무|현미|경기미|새청무|쌀|곶감|버섯|깻잎|우미부도|오일|카놀라유|버터/],
      ];
      const foodSub = (i) => (FOOD_SUBS.find((f) => f[2].test(i.title || '')) || ['etc', '기타 식품'])[0];
      const foodLabel = (i) => (FOOD_SUBS.find((f) => f[2].test(i.title || '')) || ['etc', '기타 식품'])[1];
      const FOOD_CHIPS = [
        { key: 'all', label: '전체 식품' },
        ...FOOD_SUBS.map((f) => ({ key: 'fd:' + f[0], label: f[1] })),
        { key: 'fd:etc', label: '기타 식품' },
        { key: 'under10k', label: '1만원 이하' },
        { key: 'freeship', label: '무료배송' },
        { key: 'recent', label: '최근 본' },
        { key: 'star', label: '저장함' },
      ];

      const TECH_CHIPS = [
        { key: 'all', label: '전체 IT' },
        { key: 'hot', label: '초특가만' },
        { key: 'lowest', label: '관측 최저가' },
        { key: 'ts:audio', label: '음향·이어폰' },
        { key: 'ts:pc', label: 'PC·모니터' },
        { key: 'ts:peripheral', label: '키보드·마우스' },
        { key: 'ts:mobile', label: '모바일·충전' },
        { key: 'ts:appliance', label: 'TV·카메라' },
        { key: 'shop:쿠팡', label: '쿠팡' },
        { key: 'shop:알리', label: '알리' },
        { key: 'shop:아마존', label: '아마존' },
        { key: 'shop:네이버', label: '네이버' },
        { key: 'under50k', label: '5만원 이하' },
        { key: 'recent', label: '최근 본' },
        { key: 'star', label: '저장함' },
      ];

      const LIVING_LABELS = { season: '난방·계절', appliance: '생활가전', kitchen: '주방', clean: '세제·욕실', home: '가구·침구', tool: '공구·차량', family: '육아·반려·문구', etc: '기타 생활' };
      const LIVING_CHIPS = [
        { key: 'all', label: '전체 생활' },
        ...Object.entries(LIVING_LABELS).map(([k, label]) => ({ key: 'lv:' + k, label })),
        { key: 'cat:fashion', label: '패션·뷰티' },
        { key: 'under10k', label: '1만원 이하' },
        { key: 'freeship', label: '무료배송' },
        { key: 'recent', label: '최근 본' },
        { key: 'star', label: '저장함' },
      ];

      const ALL_CHIPS = [
        { key: 'all', label: '전체' },
        { key: 'cat:tech', label: 'IT·전자' },
        { key: 'cat:appliance', label: '생활가전' },
        { key: 'cat:food', label: '식품·음료' },
        { key: 'cat:fashion', label: '패션·뷰티' },
        { key: 'cat:living', label: '생활용품' },
        { key: 'cat:hotdeal', label: '여행·티켓·상품권' },
        { key: 'finance', label: '금융·코인' },
        { key: 'shop:쿠팡', label: '쿠팡' },
        { key: 'shop:알리', label: '알리' },
        { key: 'shop:네이버', label: '네이버' },
        { key: 'recent', label: '최근 본' },
        { key: 'star', label: '저장함' },
      ];

      const DEFAULT_CHIPS = [
        { key: 'all', label: '전체' },
        { key: 'easy', label: '간단한 것만' },
        { key: 'finance', label: '금융·코인' },
        { key: 'public', label: '공공기관' },
        { key: 'em:form', label: '폼·설문' },
        { key: 'em:insta', label: '인스타·SNS' },
        { key: 'nologin', label: '로그인 불필요' },
        { key: 'free', label: '0원·무료' },
        { key: 'quiz', label: '퀴즈·출첵' },
        { key: 'point', label: '포인트' },
        { key: 'star', label: '저장함' },
      ];

      const GIFTICON_CHIPS = [
        { key: 'all', label: '전체 응모' },
        { key: 'easy', label: '간단한 것만' },
        { key: 'today', label: '오늘 마감' },
        { key: 'public', label: '공공기관' },
        { key: 'em:form', label: '폼·설문' },
        { key: 'em:insta', label: '인스타·SNS' },
        { key: 'nologin', label: '로그인 불필요' },
        { key: 'login', label: '로그인 필요' },
        { key: 'nopurchase', label: '구매 제외' },
        { key: 'em:youtube', label: '유튜브' },
        { key: 'em:blog', label: '블로그' },
        { key: 'em:kakao', label: '카톡·리뷰' },
        { key: 'em:app', label: '퀴즈·가입' },
        { key: 'recent', label: '최근 본' },
        { key: 'star', label: '저장함' },
      ];

      function renderChips() {
        const chips = [...(
          state.tab === 'tech'
            ? TECH_CHIPS.filter((c) => c.key !== 'lowest' || state.chip === 'lowest' || (DATA.items || []).some((i) => i.priceBadge && isItDeal(i)))
            : state.tab === 'living'
            ? LIVING_CHIPS
            : state.tab === 'food'
            ? FOOD_CHIPS
            : state.tab === 'gifticon'
              ? GIFTICON_CHIPS
              : state.tab === 'all'
                ? ALL_CHIPS
                : DEFAULT_CHIPS
        )];
        chips.splice(1, 0, { key: 'posted', label: '오늘 올라온 글' });
        if (!chips.some((c) => c.key === state.chip)) state.chip = 'all';
        try { sessionStorage.setItem(VIEW_KEY, JSON.stringify({ tab: state.tab, chip: state.chip })); } catch {}
        const el = document.getElementById('quickChips');
        el.innerHTML = chips.map((c) =>
          '<button class="chip ' + (state.chip === c.key ? 'active' : '') + '" data-chip="' + c.key + '">' + c.label + '</button>'
        ).join('');
      }

      function findItem(id) {
        return (DATA.items || []).find((i) => i.id === id) || (DATA.endedItems || []).find((i) => i.id === id) || goneStars().find((i) => i.id === id);
      }

      // 저장한 딜은 목록에서 내려간 뒤에도 볼 수 있게 이 기기에 내용을 함께 보관
      const STAR_FIELDS = ['id', 'sourceId', 'sourceShort', 'sourceName', 'title', 'displayTitle', 'url', 'entryUrl', 'priceText', 'priceKrw', 'approxKrw', 'shopName', 'thumbnail', 'publishedAt', 'deadline', 'deadlineTs', 'isFreeShipping', 'generalCategory', 'techSub', 'livingSub', 'isGifticon', 'isSsalmeok', 'isGame', 'prizeSummary', 'entryMethodLabel', 'endReason', 'endedAt'];
      let starItems = loadJson(STAR_ITEMS_KEY, {});
      function rememberStars() {
        const next = {};
        const listed = new Map([...(DATA.endedItems || []), ...(DATA.items || [])].map((i) => [i.id, i]));
        for (const id of state.stars) {
          const it = listed.get(id);
          if (it) next[id] = Object.fromEntries(STAR_FIELDS.filter((k) => it[k]).map((k) => [k, it[k]]));
          else if (starItems[id]) next[id] = starItems[id];
        }
        if (JSON.stringify(next) === JSON.stringify(starItems)) return;
        starItems = next;
        saveJson(STAR_ITEMS_KEY, starItems);
      }
      function goneStars() {
        if (DATA.isPartial) return [];
        const listed = new Set([...(DATA.items || []), ...(DATA.endedItems || [])].map((i) => i.id));
        const gone = Object.values(starItems)
          .filter((i) => state.stars.has(i.id) && !listed.has(i.id))
          .map((i) => ({ ...i, isEnded: true, endReason: i.endReason || (i.deadlineTs && i.deadlineTs < Date.now() ? 'period' : 'gone') }));
        indexItems(gone, DATA.sources);
        return gone;
      }

      // 끝난 글은 하루 동안 "종료"로 보여 줌. 화면을 켜 둔 사이 기한이 지난 글도 포함
      const END_LABELS = { period: '기간 종료', deleted: '원문 삭제', gone: '지난 딜' };
      const isPastDeadline = (item) => item.deadlineTs > 0 && Date.now() > item.deadlineTs;
      const isEndedItem = (item) => Boolean(item.isEnded) || isPastDeadline(item);
      const endLabel = (item) => END_LABELS[item.endReason] || (!item.endReason && isPastDeadline(item) ? '기간 종료' : '종료');
      function isShownEnded(item) {
        if (!isEndedItem(item) || state.hidden.has(item.id)) return false;
        const endedTs = item.endedAt ? Date.parse(item.endedAt) : item.deadlineTs;
        return Date.now() - endedTs < 24 * 3600 * 1000;
      }

      function isLiveItem(item) {
        if (item.isEnded || item.isExpired) return false;
        if (state.hidden.has(item.id)) return false;
        if (item.deadlineTs && item.deadlineTs > 0 && Date.now() > item.deadlineTs) return false;
        return true;
      }

      function renderUtilBar() {
        const tabPool = (DATA.items || []).filter((item) => {
          if (!isLiveItem(item) || matchesMute(item)) return false;
          if (state.tab === 'tech') return isItDeal(item);
          if (state.tab === 'living') return isLivingDeal(item);
          if (state.tab === 'food') return isFoodDeal(item);
          if (state.tab === 'gifticon') return item.isGifticon;
          if (state.tab === 'ssalmeok') return item.isSsalmeok && !item.isGame;
          if (state.tab === 'game') return item.isGame;
          return true;
        });
        const unseenNum = tabPool.filter(isUnseenItem).length;
        const unseenBtn = document.getElementById('onlyUnseenBtn');
        const markSeenBtn = document.getElementById('markSeenBtn');
        const hideDoneBtn = document.getElementById('hideDoneBtn');
        const hideNewsBtn = document.getElementById('hideNewsBtn');
        document.getElementById('unseenCnt').textContent = unseenNum;
        unseenBtn.classList.toggle('on', state.onlyUnseen);
        markSeenBtn.style.display = unseenNum > 0 ? 'inline-flex' : 'none';
        hideDoneBtn.classList.toggle('on', state.hideDone);
        const showNewsToggle = state.tab === 'gifticon' || state.tab === 'ssalmeok' || state.tab === 'all';
        document.getElementById('hideEndedBtn').classList.toggle('on', state.hideEnded);
        hideNewsBtn.style.display = showNewsToggle ? 'inline-flex' : 'none';
        hideNewsBtn.classList.toggle('on', state.hideNews);
        const priceDbBtn = document.getElementById('priceDbOpenBtn');
        if (priceDbBtn) priceDbBtn.style.display = (state.tab === 'tech' || state.tab === 'all') && Object.values(PRICE_DB).some(hasPriceTrend) ? 'inline-flex' : 'none';
        document.querySelectorAll('[data-qsort]').forEach((b) => {
          b.classList.toggle('on', b.dataset.qsort === state.sort);
        });
        // 식품·생활용품은 마감일이나 할인율이 적힌 글이 거의 없어 추천순과 가격순만 보여줌
        const isDaily = state.tab === 'food' || state.tab === 'living';
        document.querySelector('[data-qsort="deadline"]').style.display = isDaily && state.sort !== 'deadline' ? 'none' : '';
        document.querySelector('[data-qsort="discount"]').style.display = isDaily && state.sort !== 'discount' ? 'none' : '';
      }

      function renderOffersHtml(item) {
        const offers = otherOffers(item);
        if (!offers.length) return '';
        return '<div class="detail-meta" style="margin-top:4px;">같은 상품을 파는 다른 글</div><div style="margin-bottom:12px;">' + offers.map((o) =>
          '<a class="offer-row" href="' + esc(o.entryUrl || o.url) + '" target="_blank" rel="noopener noreferrer"><span>' + esc(offerPlace(o) + ' · ' + o.sourceShort + ' · ' + postedLabel(o)) + '</span><b>' + esc(o.priceText) + '</b></a>'
        ).join('') + '</div>';
      }

      const picksSheet = document.getElementById('picksSheet');
      function livePicks() {
        return ((DATA.picks && DATA.picks.items) || [])
          .map((p) => ({ why: p.why, item: (DATA.items || []).find((i) => i.id === p.id) }))
          .filter((p) => p.item && isLiveItem(p.item) && !matchesMute(p.item));
      }
      function renderPicks() {
        const picks = livePicks();
        const show = picks.length >= 3 && (state.tab === 'tech' || state.tab === 'all');
        document.getElementById('picksBar').classList.toggle('show', show);
        if (!picks.length) return;
        const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
        const [, m, d] = DATA.picks.date.split('-').map(Number);
        const label = (DATA.picks.date === today ? '오늘의 추천' : m + '월 ' + d + '일 추천') + ' ' + picks.length + '개';
        document.getElementById('picksTag').textContent = label;
        document.getElementById('picksTitle').textContent = label;
        document.getElementById('picksText').textContent = listTitle(picks[0].item, false);
        document.getElementById('picksList').innerHTML = picks.map(({ item, why }, n) =>
          '<a class="pick-row" href="' + esc(item.entryUrl || item.url) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="pick-num">' + (n + 1) + '</span>' +
            '<span class="pick-main"><span class="pick-title">' + esc(listTitle(item, false)) + '</span>' +
            (why ? '<span class="pick-why" style="display:block;">' + esc(why) + '</span>' : '') + '</span>' +
            (item.priceText ? '<span class="pick-price">' + esc(item.priceText) + '</span>' : '') +
          '</a>'
        ).join('');
      }
      document.getElementById('picksBar').addEventListener('click', () => picksSheet.classList.add('open'));
      picksSheet.addEventListener('click', (e) => { if (e.target === picksSheet) picksSheet.classList.remove('open'); });

      function renderHero() {
        renderPicks();
        const items = (DATA.items || []).filter(isLiveItem);
        const todayItems = items.filter((i) => isPostedToday(i) && !matchesMute(i));
        const totalTech = todayItems.filter(isItDeal).length;
        const totalGift = todayItems.filter((i) => i.isGifticon).length;
        const totalSsal = todayItems.filter((i) => i.isSsalmeok && !i.isGame).length;
        const totalGame = todayItems.filter((i) => i.isGame).length;
        const todayHeadline = (label, count) => count > 0
          ? '오늘 올라온 ' + label + ' <strong>' + count + '건</strong>'
          : '오늘 올라온 ' + label + ' 글이 아직 없어요';

        const techHotCount = items.filter((i) => isItDeal(i) && i.isHotTechDeal && !state.done.has(i.id)).length;
        const giftCount = items.filter((i) => i.isGifticon && !state.done.has(i.id)).length;
        const techNewCount = items.filter((i) => isItDeal(i) && isNewItem(i)).length;

        document.getElementById('cntTech').textContent = totalTech;
        const totalFood = todayItems.filter(isFoodDeal).length;
        document.getElementById('cntFood').textContent = totalFood;
        document.getElementById('mCntFood').textContent = totalFood;
        const totalLiving = todayItems.filter(isLivingDeal).length;
        document.getElementById('cntLiving').textContent = totalLiving;
        document.getElementById('mCntLiving').textContent = totalLiving;
        document.getElementById('cntGift').textContent = totalGift;
        document.getElementById('cntSsal').textContent = totalSsal;
        document.getElementById('cntAll').textContent = todayItems.length;
        document.getElementById('cntGame').textContent = totalGame;

        document.getElementById('mCntTech').textContent = totalTech;
        document.getElementById('mCntGift').textContent = totalGift;
        document.getElementById('mCntSsal').textContent = totalSsal;
        document.getElementById('mCntGame').textContent = totalGame;

        const headline = document.getElementById('heroHeadline');
        const eyebrow = document.getElementById('heroEyebrow');
        const cta = document.getElementById('heroCtaBtn');

        if (state.tab === 'gifticon') {
          eyebrow.textContent = '안 받은 이벤트 ' + giftCount + '개 · 자동입력 연동';
          headline.innerHTML = todayHeadline('기프티콘', totalGift);
          cta.textContent = '5개 한 번에 열기';
          cta.className = 'hero-cta';
          cta.onclick = () => openBatchGifticons(5);
        } else if (state.tab === 'tech') {
          eyebrow.textContent = '초특가 ' + techHotCount + '건 포함 · ' + (DATA.sources || []).length + '개 소스';
          headline.innerHTML = todayHeadline('IT·전자 딜', totalTech);
          cta.textContent = state.chip === 'new' ? '전체 보기' : '방금 뜬 글 ' + techNewCount;
          cta.className = 'hero-cta soft';
          cta.onclick = () => {
            state.chip = state.chip === 'new' ? 'all' : 'new';
            renderChips();
            renderHero();
            renderFeed();
          };
        } else if (state.tab === 'food') {
          eyebrow.textContent = '간편식 · 고기 · 과일 · 커피 · 간식';
          headline.innerHTML = todayHeadline('식품 특가', totalFood);
          cta.textContent = state.chip === 'under10k' ? '전체 보기' : '1만원 이하';
          cta.className = 'hero-cta soft';
          cta.onclick = () => {
            state.chip = state.chip === 'under10k' ? 'all' : 'under10k';
            renderChips();
            renderHero();
            renderFeed();
          };
        } else if (state.tab === 'living') {
          eyebrow.textContent = '주방 · 세제 · 난방 · 가구 · 공구';
          headline.innerHTML = todayHeadline('생활용품 특가', totalLiving);
          cta.textContent = state.chip === 'under10k' ? '전체 보기' : '1만원 이하';
          cta.className = 'hero-cta soft';
          cta.onclick = () => {
            state.chip = state.chip === 'under10k' ? 'all' : 'under10k';
            renderChips();
            renderHero();
            renderFeed();
          };
        } else if (state.tab === 'ssalmeok') {
          eyebrow.textContent = '금융·코인 · 무료 · 퀴즈 · 포인트';
          headline.innerHTML = todayHeadline('쌀먹 혜택', totalSsal);
          cta.textContent = state.chip === 'quiz' ? '전체 혜택' : '퀴즈만 보기';
          cta.className = 'hero-cta soft';
          cta.onclick = () => {
            state.chip = state.chip === 'quiz' ? 'all' : 'quiz';
            renderChips();
            renderHero();
            renderFeed();
          };
        } else if (state.tab === 'game') {
          eyebrow.textContent = '에픽 무료배포 · 스팀 · 콘솔';
          headline.innerHTML = todayHeadline('게임 무료·할인', totalGame);
          cta.textContent = state.chip === 'free' ? '전체 게임' : '무료만 보기';
          cta.className = 'hero-cta soft';
          cta.onclick = () => {
            state.chip = state.chip === 'free' ? 'all' : 'free';
            renderChips();
            renderHero();
            renderFeed();
          };
        } else {
          eyebrow.textContent = '최근 며칠 글까지 모두 ' + items.length + '건';
          headline.innerHTML = todayHeadline('핫딜', todayItems.length);
          cta.textContent = state.source === 'all' ? '사이트 선택' : '필터 해제';
          cta.className = 'hero-cta soft';
          cta.onclick = () => {
            if (state.source !== 'all') {
              state.source = 'all';
              renderHero();
              renderFeed();
            } else {
              openSourceSheet('filter');
            }
          };
        }

        // Horizontal Swipe Trending Carousel (Top 6 hottest deals for current tab)
        const carSec = document.getElementById('trendingCarousel');
        const carTrack = document.getElementById('carouselTrack');
        const carTitle = document.getElementById('carouselTitle');
        const pickPool = items.filter((it) => {
          if (state.done.has(it.id) || matchesMute(it)) return false;
          if (state.tab === 'tech') return it.isHotTechDeal && !it.isGame;
          if (state.tab === 'living') return isLivingDeal(it);
          if (state.tab === 'food') return isFoodDeal(it);
          if (state.tab === 'gifticon') return it.isGifticon;
          if (state.tab === 'ssalmeok') return it.isSsalmeok && !it.isGame;
          if (state.tab === 'game') return it.isGame;
          return it.isHotTechDeal || it.isFinance || it.isGifticon;
        });
        if (['tech', 'living', 'food'].includes(state.tab)) pickPool.sort((a, b) => dealRank(b) - dealRank(a) || (b._ts || 0) - (a._ts || 0));
        else pickPool.sort((a, b) => (dealRank(b) + (b.ssalmeokScore || 0)) - (dealRank(a) + (a.ssalmeokScore || 0)));
        const topCards = pickPool.slice(0, 6);
        if (topCards.length >= 2) {
          carTitle.textContent =
            state.tab === 'gifticon'
              ? '놓치면 아쉬운 기프티콘 TOP'
              : state.tab === 'living'
              ? '추천 생활용품 TOP'
              : state.tab === 'food'
              ? '추천 식품 TOP'
              : state.tab === 'ssalmeok'
                ? '오늘 인기 쌀먹·금융 TOP'
                : state.tab === 'game'
                  ? '인기 게임 무료·할인'
                  : '지금 제일 핫한 딜 TOP ' + topCards.length;

          carTrack.innerHTML = topCards.map((it) => {
            const fbKey = pickIconKey(it);
            const thumb = it.isGame
              ? svgIcon('game', 20)
              : it.thumbnail
                ? '<img src="' + esc(it.thumbnail) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fb="' + fbKey + '" data-fb-size="20" />'
                : svgIcon(fbKey, 20);
            const rawBadge = it.priceBadge || (it.unitCheapPct ? '단가 ' + it.unitCheapPct + '%↓' : '') || (it.isFinance ? '금융·코인' : state.tab === 'living' ? (LIVING_LABELS[it.livingSub] || '패션·뷰티') : state.tab === 'food' ? foodLabel(it) : it.entryMethodLabel || ((it.bargainReasons || [])[0] || '인기'));
            const badgeText = rawBadge.replace(/^[^가-힣A-Za-z0-9]+\\s*/, '') || rawBadge;
            const badgeCls = it.priceBadge || it.unitCheapPct ? 'green' : (it.isFinance || it.isGifticon) ? 'blue' : '';
            const shownTitle = it.displayTitle || it.title;
            return (
              '<button class="trend-card" data-peek-id="' + esc(it.id) + '">' +
                '<div class="trend-top">' +
                  '<div class="trend-thumb ' + pickToneClass(it) + '">' + thumb + '</div>' +
                  '<div class="trend-meta">' +
                    '<span class="trend-badge ' + badgeCls + '">' + esc(badgeText) + '</span>' +
                    '<span class="trend-shop">' + esc(it.shopName || it.sourceShort) + ' · ' + esc(postedLabel(it)) + '</span>' +
                  '</div>' +
                '</div>' +
                '<div class="trend-title">' + esc(shownTitle) + '</div>' +
                '<div class="trend-price-row">' +
                  (it.priceText ? '<span class="trend-price">' + esc(it.priceText) + '</span>' : '<span class="trend-price" style="font-size:13px;">혜택 확인 ›</span>') +
                  (it.approxKrw ? '<span class="price-approx">' + esc(it.approxKrw) + '</span>' : '') +
                  (it.isFreeShipping ? '<span class="free-ship-tag">무배</span>' : '') +
                '</div>' +
              '</button>'
            );
          }).join('');
          carSec.classList.add('show');
        } else {
          carSec.classList.remove('show');
        }

        // Daily Routine Progress Bar + Cumulative Benefit Calculator
        const progWrap = document.getElementById('routineProgress');
        const benefitEl = document.getElementById('routineBenefit');
        const totalSavedKrw = getTotalBenefitKrw();
        if (state.tab === 'gifticon' || state.tab === 'ssalmeok') {
          const pool = items.filter((i) => (state.tab === 'gifticon' ? i.isGifticon : (i.isSsalmeok && !i.isGame)));
          const doneNum = pool.filter((i) => state.done.has(i.id)).length;
          const totalNum = pool.length;
          const pct = totalNum > 0 ? Math.round((doneNum / totalNum) * 100) : 0;
          document.getElementById('routineLabel').textContent =
            state.tab === 'gifticon' ? '오늘 기프티콘 도장깨기' : '오늘 쌀먹·혜택 도장깨기';
          document.getElementById('routineCount').textContent = doneNum + ' / ' + totalNum + ' (' + pct + '%)';
          document.getElementById('routineFill').style.width = pct + '%';
          if (totalSavedKrw > 0) {
            benefitEl.textContent = '누적 +' + totalSavedKrw.toLocaleString() + '원';
            benefitEl.style.display = 'inline-flex';
          } else {
            benefitEl.style.display = 'none';
          }
          progWrap.classList.toggle('show', totalNum > 0);
        } else if (totalSavedKrw > 0) {
          document.getElementById('routineLabel').textContent = '내 누적 챙긴 혜택';
          document.getElementById('routineCount').textContent = '완료 ' + state.done.size + '건';
          document.getElementById('routineFill').style.width = Math.min(100, Math.max(12, Math.round((totalSavedKrw / 50000) * 100))) + '%';
          benefitEl.textContent = '+' + totalSavedKrw.toLocaleString() + '원';
          benefitEl.style.display = 'inline-flex';
          progWrap.classList.add('show');
        } else {
          progWrap.classList.remove('show');
        }
        renderUtilBar();
        renderDailyRoutines();
      }

      function openBatchGifticons(limit) {
        const candidates = getFilteredItems().filter((it) => it.isGifticon && !isEndedItem(it) && !state.done.has(it.id));
        candidates.sort((a, b) => (b.entryUrl ? 1 : 0) - (a.entryUrl ? 1 : 0));
        const picked = candidates.slice(0, limit);
        if (!picked.length) {
          showToast('선택한 조건의 미참여 기프티콘을 모두 확인했어요');
          return;
        }
        let opened = 0;
        for (const it of picked) {
          const w = window.open(it.entryUrl || it.url, '_blank', 'noopener,noreferrer');
          if (w) opened++;
          state.done.add(it.id);
          syncBenefitForItem(it.id, true);
        }
        saveSet(DONE_KEY, state.done);
        renderHero();
        renderFeed();
        showToast(opened < picked.length ? '팝업 차단을 허용하면 한 번에 열려요' : '기프티콘 ' + opened + '개를 새 탭으로 열었어요');
      }

      // 같은 뜻으로 쓰는 말끼리 묶음
      const SAME_WORDS = [
        ['휴지', '화장지', '두루마리'],
        ['티비', 'tv', '텔레비전'],
        ['노트북', '랩탑', 'laptop'],
        ['보조배터리', '파워뱅크', 'power bank'],
        ['이어폰', '이어버드', 'earbuds'],
        ['헤드폰', '헤드셋', 'headphone'],
        ['키보드', 'keyboard'],
        ['마우스', 'mouse'],
        ['모니터', 'monitor'],
        ['스피커', 'speaker'],
        ['핸드폰', '휴대폰', '스마트폰'],
        ['그래픽카드', '그래픽 카드', 'gpu'],
        ['아이폰', 'iphone'],
        ['아이패드', 'ipad'],
        ['에어팟', 'airpods'],
        ['갤럭시', 'galaxy'],
        ['삼성', 'samsung'],
        ['소니', 'sony'],
        ['로지텍', 'logitech'],
        ['앤커', 'anker'],
        ['샤오미', 'xiaomi'],
        ['샌디스크', 'sandisk'],
        ['레노버', 'lenovo'],
        ['스타벅스', '스벅'],
        ['올리브영', '올영'],
        ['배달의민족', '배민'],
        ['네이버페이', '네페', 'npay'],
        ['카카오페이', '카페이'],
        ['지마켓', 'g마켓', 'gmarket'],
        ['아마존', 'amazon'],
        ['알리익스프레스', '알리', 'aliexpress'],
        ['플레이스테이션', '플스', 'ps5'],
        ['엑스박스', '엑박', 'xbox'],
        ['에어프라이어', '에어프라이기'],
        ['선풍기', '써큘레이터', '서큘레이터'],
        ['기프티콘', '모바일쿠폰', '모바일 쿠폰'],
      ];
      // 넓은 말로 찾으면 대표 상품도 함께 (반대 방향은 넓히지 않음)
      const WIDER_WORDS = {
        '생수': ['삼다수', '아이시스', '백산수', '에비앙', '먹는샘물'],
        '커피': ['원두', '아메리카노', '카누', '맥심'],
        '라면': ['짜파게티', '불닭볶음면', '너구리'],
        '고기': ['한우', '한돈', '삼겹살', '목살', '갈비'],
        '이어폰': ['에어팟', 'airpods', '버즈'],
        '그래픽카드': ['rtx', '라데온', '지포스'],
        '램': ['ddr4', 'ddr5'],
      };
      const WORD_GROUP = new Map();
      SAME_WORDS.forEach((g) => g.forEach((w) => WORD_GROUP.set(w, g)));

      function hasWord(hay, w) {
        // 짧은 영문은 다른 단어 속에 섞여 걸리지 않게 앞뒤를 확인
        if (/^[a-z0-9]{2,3}$/.test(w)) return new RegExp('(?:^|[^a-z])' + w + '(?![a-z])').test(hay);
        // 두 글자 이하 한글도 다른 낱말의 일부면 제외 (멀티비타민의 티비, 인스타그램의 램)
        if (/^[가-힣]{1,2}$/.test(w)) return new RegExp('(?:^|[^가-힣])' + w).test(hay);
        return hay.includes(w);
      }
      const STRICT_WORDS = new Set(['티비', '램']);

      // 검색어 한 단어가 맞으면 1, 비슷한 말로 맞으면 2, 없으면 0
      function matchTerm(hay, term) {
        if (STRICT_WORDS.has(term) ? hasWord(hay, term) : hay.includes(term)) return 1;
        return expandTerm(term).some((w) => hasWord(hay, w)) ? 2 : 0;
      }
      const expandCache = new Map();
      function expandTerm(term) {
        if (expandCache.has(term)) return expandCache.get(term);
        const out = new Set([...(WORD_GROUP.get(term) || []), ...(WIDER_WORDS[term] || [])]);
        out.delete(term);
        const list = [...out];
        expandCache.set(term, list);
        return list;
      }

      // "1만원 이하", "3만원대", "5천원 미만"은 가격 조건으로 읽음
      function readPriceLimit(text) {
        const m = text.match(/(\\d+(?:[.,]\\d+)*)\\s*(만|천)?\\s*원?\\s*(이하|미만|아래|안쪽|까지|대)(?=\\s|$)/);
        if (!m || (!m[2] && !/원/.test(m[0]))) return { text, min: 0, max: 0 };
        const unit = m[2] === '만' ? 10000 : m[2] === '천' ? 1000 : 1;
        const base = Number(m[1].replace(/,/g, '')) * unit;
        return { text: text.replace(m[0], ' '), min: m[3] === '대' ? base : 0, max: m[3] === '대' ? base + unit * (unit === 10000 && base >= 100000 ? 10 : 1) - 1 : m[3] === '미만' ? base - 1 : base };
      }

      const isSearching = () => state.search.trim().length > 0;

      let searchPartial = false;
      function searchItems() {
        const limit = readPriceLimit(state.search.trim().toLowerCase());
        const terms = limit.text.split(/\\s+/).filter(Boolean);
        const joined = terms.join('');
        const hits = [];
        const near = []; // 낱말 일부만 맞는 딜. 다 맞는 딜이 없을 때만 보여줌
        searchPartial = false;
        for (const item of DATA.items || []) {
          if (!isLiveItem(item) || matchesMute(item)) continue;
          if (limit.max && !(item._sortPrice >= Math.max(1, limit.min) && item._sortPrice <= limit.max)) continue;
          const hay = item._hay || item.title.toLowerCase();
          let rank = 0;
          for (const t of terms) {
            const m = matchTerm(hay, t);
            if (!m) { rank = -1; break; }
            rank = Math.max(rank, m);
          }
          if (rank < 0 && terms.length > 1) {
            const got = terms.filter((t) => t.length > 1 && matchTerm(item.title.toLowerCase(), t)).length;
            if (got) near.push({ item, score: -got });
          }
          // 띄어쓰기가 달라도 찾기 (예: 보조 배터리, 보조배터리)
          if (rank < 0 && joined.length >= 3 && hay.replace(/\\s+/g, '').includes(joined)) rank = 1;
          if (rank < 0) continue;
          const title = item.title.toLowerCase();
          const inTitle = terms.every((t) => matchTerm(title, t));
          hits.push({ item, score: (inTitle ? 0 : 2) + (rank === 2 ? 1 : 0) });
        }
        if (!hits.length && near.length) {
          searchPartial = true;
          hits.push(...near);
        }
        // 제목에 있는 딜, 입력한 말 그대로인 딜, 최신 글 순서
        hits.sort((a, b) => a.score - b.score || (b.item._ts || 0) - (a.item._ts || 0));
        return hideGrouped(hits.map((h) => h.item));
      }

      // 같은 상품은 가장 싼 글만 보여 줌. 대표 글이 같은 목록에 없으면 그대로 둠
      function hideGrouped(list) {
        const shown = new Set(list.map((i) => i.id));
        return list.filter((i) => !i.groupOf || isEndedItem(i) || !shown.has(i.groupOf) || isEndedItem(findItem(i.groupOf)));
      }
      const otherOffers = (item) => (DATA.items || [])
        .filter((i) => i.groupOf === item.id && isLiveItem(i))
        .sort((a, b) => (a._sortPrice || 0) - (b._sortPrice || 0));
      const won = (n) => Number(n).toLocaleString() + '원';
      const shortDay = (t) => Number(t.slice(5, 7)) + '/' + Number(t.slice(8, 10));
      const dealCost = (i) => i.totalPriceKrw || i.priceKrw;
      const pastLow = (i) => i.past.reduce((a, b) => (b.p <= a.p ? b : a));
      // 목록에서는 비교할 지난 글이 있는 딜만 한 줄로 알려 줌
      function pastLineHtml(item) {
        if (!(item.past || []).length || !item.priceKrw) return '';
        const low = pastLow(item);
        const now = dealCost(item);
        const text = item.pastEnough
          ? '지난 핫딜 ' + item.past.length + '번 중 최저 ' + won(low.p) + '(' + shortDay(low.t) + ')' +
            (now < low.p ? ' · 지금이 더 싸요' : now === low.p ? ' · 지금과 같아요' : ' · 지금 ' + won(now - low.p) + ' 비싸요')
          : '지난 핫딜가 ' + won(low.p) + '(' + shortDay(low.t) + ') · 기록 ' + item.past.length + '번뿐';
        return '<button class="offers-line past' + (item.pastEnough && now <= low.p ? ' good' : '') + '" data-action="peek" data-id="' + esc(item.id) + '">' + esc(text) + ' ›</button>';
      }

      // 점은 글이 올라온 날의 가격. 글이 없던 날의 가격은 모르므로 점 사이는 점선으로만 이음
      function pastGraph(list, low, now) {
        const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
        const from = Date.parse(list[0].t);
        const span = Math.max(86400000, Date.parse(today) - from);
        const prices = [...list.map((d) => d.p), now];
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        const x = (t) => 14 + ((Date.parse(t) - from) / span) * 292;
        const y = (p) => (max === min ? 62 : 100 - ((p - min) / (max - min)) * 72);
        const dots = [...list.map((d) => ({ x: x(d.t), y: y(d.p), p: d.p, d })), { x: 306, y: y(now), p: now, now: true }];
        const me = dots[dots.length - 1];
        const label = (o, text, below, cls) => '<text class="' + cls + '" x="' + (o.x < 60 ? 6 : o.x > 260 ? 314 : o.x).toFixed(1) + '" y="' + (o.y + (below ? 17 : -9)).toFixed(1) +
          '" text-anchor="' + (o.x < 60 ? 'start' : o.x > 260 ? 'end' : 'middle') + '">' + text + '</text>';
        const lowDot = dots.find((o) => o.d === low);
        const high = dots.find((o) => o.p === max);
        const apart = (o) => Math.abs(o.x - me.x) > 150 || Math.abs(o.y - me.y) > 16;
        return '<svg class="past-graph" viewBox="0 0 320 140" role="img" aria-label="지난 핫딜가 그래프, 최저 ' + won(low.p) + ', 지금 ' + won(now) + '">' +
          '<line class="base" x1="6" x2="314" y1="122" y2="122"/>' +
          '<line class="floor" x1="6" x2="314" y1="' + lowDot.y.toFixed(1) + '" y2="' + lowDot.y.toFixed(1) + '"/>' +
          '<polyline class="link" points="' + dots.map((o) => o.x.toFixed(1) + ',' + o.y.toFixed(1)).join(' ') + '"/>' +
          dots.map((o) => '<circle class="' + (o.now ? 'now' : o.d === low ? 'low' : '') + '" cx="' + o.x.toFixed(1) + '" cy="' + o.y.toFixed(1) + '" r="' + (o.now || o.d === low ? 5.5 : 4.5) + '"/>').join('') +
          (now > low.p ? label(lowDot, '최저 ' + won(low.p), true, 'low') : '') +
          (max > now && max > low.p && apart(high) ? label(high, won(max), false, '') : '') +
          label(me, '지금 ' + won(now), now < low.p, 'now') +
          '<text class="axis" x="6" y="136">' + shortDay(list[0].t) + '</text><text class="axis" x="314" y="136" text-anchor="end">오늘</text></svg>';
      }

      // 상세 창의 가격 기록: 무엇과 비교했는지, 기록이 충분한지까지 보여 줌
      function renderPastHtml(item) {
        if (!item.priceKrw || item.isNewsArticle || item.isGame || item.isGifticon || (item.subLinks || []).length) return '';
        const since = DATA.pastSince ? DATA.pastSince.slice(0, 4) + '년 ' + Number(DATA.pastSince.slice(5, 7)) + '월 ' + Number(DATA.pastSince.slice(8, 10)) + '일' : '';
        const basis = '<div class="chart-baseline">뽐뿌·루리웹 등에 ' + (since ? since + ' 이후 ' : '') + '핫딜로 올라온 글의 가격이에요. 매일의 판매가나 쇼핑몰 전체 최저가는 아니고, 카드·멤버십 할인가가 섞여 있을 수 있어요.</div>';
        const list = item.past || [];
        const head = (right) => '<div class="chart-head"><span class="chart-title">' + svgIcon('chart', 14) + '지난 핫딜가</span><span class="chart-stats">' + right + '</span></div>';
        if (!list.length) {
          return '<div class="chart-card">' + head(item.pastChecked ? '기록 부족' : '확인 전') +
            '<div class="past-say">' + (item.pastChecked ? '같은 상품의 지난 글을 찾지 못해 비교할 수 없어요.' : '지난 글과 아직 비교하지 않았어요.') + '</div>' + basis + '</div>';
        }
        const low = pastLow(item);
        const now = dealCost(item);
        const say = now < low.p ? '지난 최저가보다 ' + won(low.p - now) + ' 싸요' : now === low.p ? '지난 최저가와 같아요' : '지난 최저가보다 ' + won(now - low.p) + ' 비싸요';
        const points = [...list, { t: '지금', p: now }];
        return '<div class="chart-card">' + head(item.pastEnough ? '글 ' + list.length + '개와 비교' : '기록 부족 · 글 ' + list.length + '개') +
          '<div class="past-say">' + esc(say) + (item.pastEnough ? '' : ' <span>기록이 적어 참고만 해 주세요</span>') + '</div>' + pastGraph(list, low, now) +
          points.slice().reverse().map((d) => {
            const isNow = d.t === '지금';
            const inner = '<span class="past-day">' + esc(isNow ? '지금' : d.t.slice(2).replace(/-/g, '.')) + '</span>' +
              '<span class="past-shop">' + esc(isNow ? item.shopName || '' : d.s) + '</span><b>' + won(d.p) + '</b>';
            const cls = 'past-row' + (isNow ? ' now' : '') + (!isNow && d === low ? ' low' : '');
            return d.u ? '<a class="' + cls + '" href="' + esc(d.u) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>' : '<div class="' + cls + '">' + inner + '</div>';
          }).join('') + basis + '</div>';
      }
      const offerPlace = (i) => i.shopName || (i.title.match(/^\\s*\\[([^\\]]{1,12})\\]/) || [])[1] || i.sourceShort;

      function renderSearchHead(count) {
        const on = isSearching();
        document.body.classList.toggle('searching', on);
        if (!on) return;
        const terms = readPriceLimit(state.search.trim().toLowerCase()).text.split(/\\s+/).filter(Boolean);
        const pool = count ? searchItems() : [];
        const also = [...new Set(terms.flatMap((t) => expandTerm(t).filter((w) => pool.some((i) => !i._hay.includes(t) && hasWord(i._hay, w)))))];
        document.getElementById('searchHead').innerHTML =
          '전체 탭에서 “' + esc(state.search.trim()) + '” <strong>' + count + '건</strong>' +
          (count && searchPartial ? '<span class="also">모두 맞는 딜은 없어서 일부만 맞는 딜을 보여드려요</span>' : '') +
          (also.length && !searchPartial ? '<span class="also">비슷한 말도 함께 찾았어요: ' + esc(also.slice(0, 5).join(', ')) + '</span>' : '');
      }

      function getFilteredItems() {
        if (isSearching()) return searchItems();
        // 저장·최근 본 목록에서는 숨김 설정과 상관없이 종료 여부를 알려 줌
        const withEnded = ['star', 'recent'].includes(state.chip) || (!state.hideEnded && !['posted', 'new', 'today'].includes(state.chip));
        const inStars = state.chip === 'star';
        let list = [...(DATA.items || []), ...(withEnded ? DATA.endedItems || [] : []), ...(inStars ? goneStars() : [])].filter((item) => {
          if (!isLiveItem(item) && !(withEnded && (isShownEnded(item) || (inStars && isEndedItem(item))))) return false;
          if (matchesMute(item)) return false;
          if (state.tab === 'tech' && !isItDeal(item)) return false;
          if (state.chip === 'hot' && !item.isHotTechDeal) return false;
          if (state.tab === 'living' && !isLivingDeal(item)) return false;
          if (state.tab === 'food' && !isFoodDeal(item)) return false;
          if (state.tab === 'gifticon' && !item.isGifticon) return false;
          if (state.tab === 'ssalmeok' && (!item.isSsalmeok || item.isGame)) return false;
          if (state.tab === 'game' && !item.isGame) return false;
          if (state.source !== 'all' && item.sourceId !== state.source) return false;

          if (state.onlyUnseen && !isUnseenItem(item)) return false;
          if (state.hideDone && state.done.has(item.id) && !['star', 'recent', 'posted'].includes(state.chip)) return false;
          if (state.hideNews && item.isNewsArticle && !['posted', 'star'].includes(state.chip)) return false;

          // 탭 숫자와 목록 갯수가 같도록 완료한 글과 기사도 함께 보여줌
          if (state.chip === 'posted' && !isPostedToday(item)) return false;

          if (state.chip === 'new' && !isNewItem(item)) return false;
          if (state.chip === 'star' && !state.stars.has(item.id)) return false;
          if (state.chip === 'recent' && !state.recent.includes(item.id)) return false;
          if (state.chip === 'undone' && state.done.has(item.id)) return false;
          if (state.chip === 'public' && !isPublicEvent(item)) return false;
          if (state.chip === 'today' && calcDday(item.deadlineTs)?.label !== '오늘 마감') return false;
          if (state.chip === 'easy' && item.aiEffort !== 'quick') return false;
          if (state.chip === 'nologin' && item.requiresLogin) return false;
          if (state.chip === 'login' && !item.requiresLogin) return false;
          if (state.chip === 'nopurchase' && item.requiresPurchase) return false;
          if (state.chip.startsWith('lv:') && item.livingSub !== state.chip.slice(3)) return false;
          if (state.chip === 'freeship' && !item.isFreeShipping) return false;
          if (state.chip === 'under10k') {
            const tot = itemEffectiveSortPrice(item);
            if (!(tot > 0 && tot <= 10000)) return false;
          }
          if (state.chip.startsWith('ts:') && item.techSub !== state.chip.slice(3)) return false;
          if (state.chip.startsWith('shop:') && item.shopName !== state.chip.slice(5)) return false;
          if (state.chip === 'lowest' && !item.priceBadge) return false;
          if (state.chip === 'under50k') {
            const tot = itemEffectiveSortPrice(item);
            if (!(tot > 0 && tot <= 50000)) return false;
          }
          if (state.chip === 'cat:tech' && item.generalCategory !== 'tech') return false;
          if (state.chip === 'cat:appliance' && item.generalCategory !== 'appliance') return false;
          if (state.chip === 'cat:food' && item.generalCategory !== 'food') return false;
          if (state.chip === 'cat:fashion' && item.generalCategory !== 'fashion') return false;
          if (state.chip === 'cat:living' && item.generalCategory !== 'living') return false;
          if (state.chip === 'cat:hotdeal' && (item.generalCategory !== 'hotdeal' || item.isGame || item.isGifticon || item.isSsalmeok || item.isNewsArticle)) return false;
          if (state.chip.startsWith('fd:') && foodSub(item) !== state.chip.slice(3)) return false;
          if (state.chip === 'em:form' && item.entryMethodGroup !== 'form') return false;
          if (state.chip === 'em:insta' && item.entryMethodGroup !== 'sns' && item.entryMethod !== 'insta') return false;
          if (state.chip === 'em:youtube' && item.entryMethod !== 'youtube') return false;
          if (state.chip === 'em:blog' && item.entryMethod !== 'blog') return false;
          if (state.chip === 'em:kakao' && !['kakao', 'review'].includes(item.entryMethod)) return false;
          if (state.chip === 'em:app' && !['quiz', 'signup', 'web-event', 'comment'].includes(item.entryMethod)) return false;
          if (['free', 'quiz', 'point', 'finance'].includes(state.chip)) {
            const has =
              (state.chip === 'finance' && item.isFinance) ||
              item.primaryCategory === state.chip ||
              (item.tags || []).some((t) => t.key === state.chip);
            if (!has) return false;
          }

          return true;
        });

        list.sort((a, b) => {
          // 최신순에서는 제자리에, 가격순·인기순 등에서는 끝난 글을 맨 뒤에 둠
          if (state.sort !== 'latest' && isEndedItem(a) !== isEndedItem(b)) return isEndedItem(a) ? 1 : -1;
          // '방금 뜬 글' 필터일 때는 무조건 최신 게시순으로 칼정렬
          if (state.chip === 'new') {
            return (b._ts || 0) - (a._ts || 0);
          }

          const wa = evalWatch(a);
          const wb = evalWatch(b);
          const wRankA = wa.targetHit ? 2 : wa.matched ? 1 : 0;
          const wRankB = wb.targetHit ? 2 : wb.matched ? 1 : 0;
          if (wRankB !== wRankA) return wRankB - wRankA;

          if (state.sort === 'deadline') {
            // 마감일이 없는 글끼리는 실제 응모 글을 기사보다 먼저
            if (!a.deadlineTs && !b.deadlineTs && Boolean(a.isNewsArticle) !== Boolean(b.isNewsArticle)) return a.isNewsArticle ? 1 : -1;
            const da = a.deadlineTs || 9e15;
            const db = b.deadlineTs || 9e15;
            if (da !== db) return da - db;
          } else if (state.sort === 'discount') {
            const dc = (b.discountPct || 0) - (a.discountPct || 0);
            if (dc !== 0) return dc;
            return (b.bargainScore || 0) - (a.bargainScore || 0);
          } else if (state.sort === 'price') {
            const pa = a._sortPrice || itemEffectiveSortPrice(a) || 9e12;
            const pb = b._sortPrice || itemEffectiveSortPrice(b) || 9e12;
            if (pa !== pb) return pa - pb;
          } else if (state.sort === 'bargain') {
            const sb = dealRank(b) + (b.isSsalmeok && !b.bargainRank ? Math.round((b.ssalmeokScore || 0) * 0.4) : 0);
            const sa = dealRank(a) + (a.isSsalmeok && !a.bargainRank ? Math.round((a.ssalmeokScore || 0) * 0.4) : 0);
            if (sb !== sa) return sb - sa;
          } else if (state.sort === 'popular') {
            const pb = (b.likes || 0) * 3 + (b.comments || 0);
            const pa = (a.likes || 0) * 3 + (a.comments || 0);
            if (pb !== pa) return pb - pa;
          } else if (state.tab === 'gifticon' || state.tab === 'ssalmeok') {
            // 기프티콘·쌀먹 기본 최신순에서는 뉴스 보도자료보다 실제 응모 링크를 살짝 우선
            const na = a.isNewsArticle ? 1 : 0;
            const nb = b.isNewsArticle ? 1 : 0;
            if (na !== nb) return na - nb;
          }
          return (b._ts || 0) - (a._ts || 0);
        });

        return ['star', 'recent', 'posted', 'new'].includes(state.chip) ? list : hideGrouped(list);
      }

      function pickPrimaryReason(item) {
        if (item.entryMethodLabel && (item.isGifticon || state.tab === 'gifticon' || ['naver-form', 'google-form', 'survey-form', 'insta', 'youtube', 'blog', 'kakao', 'review', 'signup', 'purchase', 'news'].includes(item.entryMethod))) {
          const isForm = ['naver-form', 'google-form', 'survey-form'].includes(item.entryMethod);
          const isWarn = item.entryMethod === 'purchase' || item.entryMethod === 'news';
          return { text: item.entryMethodLabel, cls: isForm ? 'green' : isWarn ? 'amber' : 'blue' };
        }
        if ((item.bargainReasons || []).length) {
          const r = item.bargainReasons[0].replace(/^[^\\s]+\\s*/, '');
          const cls = /무료|0원/.test(r) ? 'green' : /동시포착|반응|할인|역대가/.test(r) ? '' : 'blue';
          return { text: r, cls };
        }
        if (item.deadline) return { text: item.deadline, cls: 'neutral' };
        return null;
      }

      function pickToneClass(item) {
        if (item.isGame) return 'tone-game';
        if (item.isFinance) return 'tone-finance';
        if (item.isGifticon) return 'tone-gift';
        if (item.isHotTechDeal || item.isTech) return 'tone-tech';
        if (item.primaryCategory === 'free') return 'tone-free';
        if (item.primaryCategory === 'quiz') return 'tone-quiz';
        if (item.generalCategory === 'food') return 'tone-food';
        return '';
      }

      // 초특가는 수집 때 계산한 순위 점수, 나머지 IT 딜은 그 아래에 오도록 낮은 점수
      function dealRank(i) {
        return i.bargainRank || Math.min(20, Math.round((i.bargainScore || 0) * 0.3));
      }

      const expandedSubLinks = new Set();

      // 가격을 따로 크게 보여주는 딜은 제목 끝의 같은 가격 표기를 뺌. 화면에 없는 정보가 섞여 있으면 그대로 둠
      function listTitle(item, isMulti) {
        const title = item.displayTitle || item.title;
        if (isMulti || !item.priceText) return title;
        const m = title.match(/^(.{4,}?)\\s*[(\\[]\\s*((?:₩|\\$|US\\$|€|¥)?\\s*[\\d,.]+\\s*(?:만\\s*원?|천\\s*원|원|엔|달러|불)?)\\s*(?:[/,·]\\s*([^()\\[\\]/]{1,14}?))?\\s*[)\\]]\\s*$/);
        if (!m) return title;
        const digits = (s) => String(s || '').replace(/[^\\d.]/g, '');
        if (!digits(m[2]) || digits(m[2]) !== digits(item.priceText)) return title;
        const ship = (m[3] || '').trim();
        const isFree = /^(?:무료\\s*배송?|무료|무배|무료배송|free)$/i.test(ship);
        const isFee = item.shippingKrw > 0 && digits(ship) === String(item.shippingKrw);
        if (ship && !(isFree && item.isFreeShipping) && !isFee) return title;
        return m[1].trim();
      }

      function roleMeta(r) {
        if (r === 'coupon') return { text: '쿠폰', cls: 'coupon' };
        if (r === 'form') return { text: '응모', cls: 'form' };
        if (r === 'sns') return { text: 'SNS', cls: 'sns' };
        if (r === 'ref') return { text: '참고', cls: 'ref' };
        if (r === 'event') return { text: '안내', cls: 'event' };
        return { text: '상품', cls: 'shop' };
      }

      const CHEV_DOWN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
      const CHEV_RIGHT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';

      function cleanSubLabel(raw) {
        let s = String(raw || '').trim();
        if (!s || /(?:class|href|style)\s*=\s*["']/i.test(s)) return '';
        const edge = /^[\\s\\-=><»›➢➤➔→←▶▷►●•★☆※👉🔗·:|/]+|[\\s\\-=><»›➢➤➔→←▶▷►●•★☆※👉🔗·:|/]+$/g;
        s = s
          .replace(edge, '')
          .replace(/^(?:상품\\s*바로가기|구매\\s*바로가기|바로가기\\s*링크|바로가기|가기|구매\\s*링크|상품\\s*링크|링크|구매하기|보러가기|클릭)\\s*[:>\\-»›➢➤➔→★☆·]*\\s*/i, '')
          .replace(/\\s*[:>\\-»›➢➤➔→★☆·]*\\s*(?:상품\\s*바로가기|구매\\s*바로가기|바로가기\\s*링크|바로가기|구매\\s*링크|상품\\s*링크|링크|보러가기|클릭)\\s*[:>\\-»›➢➤➔→★☆·]*$/gi, '')
          .replace(/\\s*[★☆➢➤➔→]{1,}\\s*(?:바로가기|알급날|링크|클릭)?\\s*[★☆➢➤➔→]*$/g, '')
          .replace(edge, '')
          .trim();
        if (/^(?:알뜰마트|천원마트|코인딜|기획전|할인전|스토어|브랜드관|쿠폰함|홈|메인|바로가기|링크)$/.test(s)) return '';
        return s;
      }

      function renderSubLinksHtml(item, opts) {
        const subs = (item.subLinks || [])
          .map((sl) => ({ ...sl, t: cleanSubLabel(sl.t) }))
          .filter((sl) => sl.u && sl.t);
        const inDetail = Boolean(opts && opts.inDetail);
        // 피드 목록에서는 오직 진짜 다중 상품 모음글(!entryUrl && subs>=2)만 아코디언 표시
        if (!inDetail && (item.entryUrl || subs.length < 2)) return '';
        if (inDetail && subs.length < 1) return '';
        const isOpen = inDetail || expandedSubLinks.has(item.id);
        const shopCount = subs.filter((s) => s.r === 'shop').length;
        const isSteps = !shopCount && subs.some((s) => s.r === 'form');
        const heading = shopCount >= 2
          ? '포함된 상품 ' + shopCount + '종' + (subs.some((s) => s.r === 'coupon') ? ' · 쿠폰' : '')
          : isSteps
            ? '참여 단계 ' + subs.length + '개'
            : '관련 링크 ' + subs.length + '개';

        let shopIdx = 0;
        const rows = subs.map((sl) => {
          const rm = roleMeta(sl.r);
          const actAttr = inDetail ? 'data-dact="mark-open"' : 'data-action="mark-open"';
          const leadHtml = sl.r === 'shop' && shopCount >= 2
            ? '<span class="sl-num">' + (++shopIdx) + '</span>'
            : '<span class="sl-role ' + rm.cls + '">' + rm.text + '</span>';
          const cleanPrice = sl.p && !/^\\d{3,}만$/.test(sl.p) ? sl.p : '';
          return (
            '<a class="sublink-item" href="' + esc(sl.u) + '" target="_blank" rel="noopener noreferrer" ' + actAttr + ' data-id="' + esc(item.id) + '">' +
              leadHtml +
              '<span class="sl-title">' + esc(sl.t || '바로가기') + '</span>' +
              (cleanPrice ? '<span class="sl-price">' + esc(cleanPrice) + '</span>' : '') +
              '<span class="sl-arr">' + CHEV_RIGHT_SVG + '</span>' +
            '</a>'
          );
        }).join('');

        const foot = !inDetail
          ? '<a class="sublink-foot" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer"><span>할인코드·상세 조건 원문에서 보기</span>' + svgIcon('ext', 13) + '</a>'
          : '';

        if (inDetail) {
          return (
            '<div style="margin-bottom:12px;">' +
              '<div style="font-size:12px;font-weight:700;color:var(--text-2);margin-bottom:6px;">' + esc(heading) + '</div>' +
              '<div class="sublink-drawer open" style="margin-top:0;">' + rows + '</div>' +
            '</div>'
          );
        }

        return '<div class="sublink-drawer ' + (isOpen ? 'open' : '') + '">' + rows + foot + '</div>';
      }

      function renderFeed() {
        const container = document.getElementById('feedList');
        const list = getFilteredItems();
        const viewTab = isSearching() ? 'all' : state.tab;
        renderSearchHead(list.length);

        if (!list.length) {
          container.innerHTML =
            '<div class="empty-box">' +
              '<div class="em">' + svgIcon('search', 26) + '</div>' +
              '<div class="t1">' + (isSearching() ? '검색 결과가 없어요' : '조건에 맞는 혜택이 없어요') + '</div>' +
              '<div class="t2">' + (isSearching() ? '더 짧은 단어로 다시 찾아보세요.' : '다른 탭을 눌러보거나 필터를 해제해 보세요.') + '</div>' +
            '</div>';
          return;
        }

        const visibleList = list.slice(0, state.pageSize);
        const rowsHtml = visibleList.map((item) => {
          const done = state.done.has(item.id);
          const star = state.stars.has(item.id);
          const ended = isEndedItem(item);
          const isNew = !ended && isNewItem(item);
          const dday = calcDday(item.deadlineTs);
          const watchInfo = evalWatch(item);
          const reason = pickPrimaryReason(item);
          const subs = (item.subLinks || []).filter((sl) => sl && sl.u && cleanSubLabel(sl.t));
          const isMultiRoundup = !item.entryUrl && subs.length >= 2;
          const isSubOpen = expandedSubLinks.has(item.id);
          const shopSubCount = subs.filter((s) => s.r === 'shop').length;
          const directHref = item.entryUrl || item.url;
          const ctaLabel = ended && !isMultiRoundup
            ? '종료'
            : item.isNewsArticle
            ? '기사 보기'
            : isMultiRoundup
              ? (shopSubCount >= 2 ? shopSubCount + '종' : subs.length + '개')
              : item.requiresPurchase && !item.isHotTechDeal
                ? '상품 보기'
                : item.entryUrl
                  ? (item.formType === 'shop' || (item.priceKrw > 0 && !item.isGifticon) ? '사러가기' : '응모하기')
                  : (item.isGifticon ? '보러가기' : '보기');
          const ctaIsPrimary = !ended && !item.isNewsArticle && (isMultiRoundup || Boolean(item.entryUrl) || item.isGifticon || item.bargainScore >= 48 || watchInfo.targetHit);

          const sourcesText = (item.alsoOn || []).length
            ? item.sourceShort + ' 외 ' + item.alsoOn.length + '곳'
            : item.sourceShort;

          const metaParts = [];
          if (ended) metaParts.push('<span class="ended-tag">' + endLabel(item) + '</span>');
          if (item.shopName) metaParts.push('<span class="shop-dot">' + esc(item.shopName) + '</span>');
          metaParts.push(esc(sourcesText));
          metaParts.push(esc(postedLabel(item)));
          if (item.comments > 0) metaParts.push('댓글 ' + item.comments);
          if (item.likes > 0) metaParts.push('추천 ' + item.likes);

          const fbKey = pickIconKey(item);
          const thumbInner = item.isGame
            ? svgIcon('game', 22)
            : item.thumbnail
              ? '<img src="' + esc(item.thumbnail) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fb="' + fbKey + '" data-fb-size="22" />'
              : svgIcon(fbKey, 22);

          const highlightParts = [];
          if (dday && !ended) {
            highlightParts.push('<span class="dday-pill ' + (dday.urgent ? 'urgent' : '') + '">' + esc(dday.label) + '</span>');
          }
          if (watchInfo.targetHit) {
            highlightParts.push('<span class="reason-pill target">목표가 달성 (' + esc(formatShortKrw(watchInfo.targetPrice)) + '↓)</span>');
          } else if (watchInfo.matched) {
            highlightParts.push('<span class="reason-pill blue">내 관심</span>');
          }
          if (item.discountPct >= 10) {
            highlightParts.push('<span class="discount-pill">' + item.discountPct + '%↓</span>');
          }
          if (item.priceBadge) {
            const cleanPB = item.priceBadge.replace(/^[^가-힣A-Za-z0-9]+\\s*/, '') || item.priceBadge;
            highlightParts.push('<span class="reason-pill green">' + esc(cleanPB) + '</span>');
          }
          if (item.priceText) {
            highlightParts.push('<span class="price-strong">' + esc(item.priceText) + '</span>');
            if (item.approxKrw) highlightParts.push('<span class="price-approx">(' + esc(item.approxKrw) + ')</span>');
          }
          if (item.effectivePriceText) {
            highlightParts.push('<span class="eff-price">' + esc(item.effectivePriceText) + '</span>');
          }
          // 휴대폰에서는 한 줄만 보이므로 단가를 가격 바로 옆에 둠
          if (item.unitText) {
            highlightParts.push(item.unitCheapPct
              ? '<span class="reason-pill green">단가 ' + item.unitCheapPct + '%↓</span>'
              : '<span class="price-approx">' + esc(item.unitText) + '</span>');
          }
          if (item.shippingKrw > 0 && item.totalPriceKrw > 0) {
            highlightParts.push('<span class="ship-total">배송비 +' + item.shippingKrw.toLocaleString() + '원 · 총 ' + item.totalPriceKrw.toLocaleString() + '원</span>');
          } else if (item.isFreeShipping) {
            highlightParts.push('<span class="free-ship-tag">' + (item.unitText ? '무배' : '무료배송') + '</span>');
          } else if (item.shippingText) {
            highlightParts.push('<span class="free-ship-tag">' + esc(item.shippingText) + '</span>');
          }
          if (viewTab === 'tech' && item.isHotTechDeal) highlightParts.push('<span class="reason-pill hot">초특가</span>');
          if (item.techSubLabel && viewTab === 'tech') {
            highlightParts.push('<span class="reason-pill neutral">' + esc(item.techSubLabel) + '</span>');
          } else if (viewTab === 'living') {
            highlightParts.push('<span class="reason-pill neutral">' + esc(LIVING_LABELS[item.livingSub] || '패션·뷰티') + '</span>');
          } else if (viewTab === 'food') {
            highlightParts.push('<span class="reason-pill neutral">' + esc(foodLabel(item)) + '</span>');
          } else if (item.generalCategoryLabel && viewTab === 'all') {
            highlightParts.push('<span class="reason-pill neutral">' + esc(item.generalCategoryLabel) + '</span>');
          }
          if (reason) highlightParts.push('<span class="reason-pill ' + reason.cls + '">' + esc(reason.text) + '</span>');
          if (item.deadline && !dday && (!reason || reason.text !== item.deadline)) {
            highlightParts.push('<span class="reason-pill neutral">' + esc(item.deadline) + '</span>');
          }

          const condList = (item.conditions || []).filter((c) => !reason || c !== reason.text);
          // 참여 조건: 주의할 조건은 앞쪽에, 나머지는 태그 끝에 붙임
          if ((item.isGifticon || item.isSsalmeok || item.isFinance) && condList.length) {
            const isWarnCond = (c) => c === '구매 필요' || c === '기사 요약' || c === '본인인증·직접참여';
            const pill = (c) => '<span class="cond-pill ' + (isWarnCond(c) ? 'warn' : '') + '">' + esc(c) + '</span>';
            const shown = condList.slice(0, 3);
            highlightParts.splice(dday ? 1 : 0, 0, ...shown.filter(isWarnCond).map(pill));
            highlightParts.push(...shown.filter((c) => !isWarnCond(c)).map(pill));
          }

          const prizeHtml = item.prizeSummary
            ? '<div class="prize-line">' + svgIcon('free', 13) + '<span>' + esc(item.prizeSummary) + '</span></div>'
            : '';
          const doubt = !ended && (item.endDoubt || item.aiSoldOut);
          const noteText = doubt ? '종료 의심 · 댓글을 확인해 주세요' : item.quickAnswer && /정답/.test(item.aiNote || '') ? '' : item.aiNote;
          const offers = ended || state.chip === 'posted' ? [] : otherOffers(item);
          const offersHtml = offers.length ? '<button class="offers-line" data-action="peek" data-id="' + esc(item.id) + '">같은 상품 ' + offers.length + '곳 더 · ' + esc(offerPlace(offers[0]) + ' ' + offers[0].priceText) + ' ›</button>' : '';
          const noteHtml = noteText ? '<div class="note-line' + (doubt ? ' warn' : '') + '">' + esc(noteText) + '</div>' : '';

          const thumbCountHtml = isMultiRoundup
            ? '<span class="thumb-count">' + (shopSubCount >= 2 ? shopSubCount + '종' : '+' + subs.length) + '</span>'
            : '';

          const thumbLinkAttrs = isMultiRoundup
            ? 'href="' + esc(item.url) + '" data-action="toggle-sublinks" data-id="' + esc(item.id) + '"'
            : 'href="' + esc(directHref) + '" target="_blank" rel="noopener noreferrer" data-action="mark-open" data-id="' + esc(item.id) + '"';

          const rightCtaHtml = isMultiRoundup
            ? '<span class="acc-chev" aria-hidden="true">' + CHEV_DOWN_SVG + '</span>'
            : '<a class="toss-cta ' + (ended ? 'ended' : ctaIsPrimary ? 'primary' : '') + '" href="' + esc(directHref) + '" target="_blank" rel="noopener noreferrer" data-action="mark-open" data-id="' + esc(item.id) + '">' + ctaLabel + '</a>' +
              (item.entryUrl && item.couponUrl
                ? '<a class="toss-cta coupon-mini" href="' + esc(item.couponUrl) + '" target="_blank" rel="noopener noreferrer">쿠폰 받기</a>'
                : '');

          const titleHtml = isMultiRoundup
            ? '<a class="row-title" href="' + esc(item.url) + '" data-action="toggle-sublinks" data-id="' + esc(item.id) + '">' + esc(listTitle(item, true)) + '</a>'
            : '<a class="row-title" href="' + esc(directHref) + '" target="_blank" rel="noopener noreferrer" data-action="mark-open" data-id="' + esc(item.id) + '">' + esc(listTitle(item, false)) + '</a>';

          return (
            '<article class="feed-row ' + (isMultiRoundup ? 'is-multi ' : '') + (isMultiRoundup && isSubOpen ? 'is-open ' : '') + (done ? 'is-done ' : '') + (ended ? 'is-ended' : '') + '" data-row-id="' + esc(item.id) + '"' + (isMultiRoundup ? '' : ' data-href="' + esc(directHref) + '"') + '>' +
              '<a class="thumb-box ' + pickToneClass(item) + '" ' + thumbLinkAttrs + '>' + thumbInner + thumbCountHtml + '</a>' +
              '<div class="row-content">' +
                '<div class="row-meta">' +
                  (isNew ? '<span class="new-dot">NEW</span><span>·</span>' : '') +
                  metaParts.join('<span>·</span>') +
                '</div>' +
                titleHtml +
                prizeHtml +
                noteHtml +
                offersHtml +
                (ended ? '' : pastLineHtml(item)) +
                (highlightParts.length ? '<div class="row-highlight' + (item.shippingKrw > 0 && item.totalPriceKrw > 0 ? ' has-fee' : '') + '">' + highlightParts.join('') + '</div>' : '') +
                (item.quickAnswer
                  ? '<button class="answer-chip" data-action="copy-ans" data-ans="' + esc(item.quickAnswer) + '">정답: ' + esc(item.quickAnswer) + ' · 복사</button>'
                  : '') +
                '<div class="row-sub-actions">' +
                  '<button class="text-action ' + (done ? 'active' : '') + '" data-action="done" data-id="' + esc(item.id) + '">' + svgIcon('check', 13) + (done ? '완료함' : '완료') + '</button>' +
                  '<button class="text-action ' + (star ? 'active' : '') + '" data-action="star" data-id="' + esc(item.id) + '">' + svgIcon('star', 13, star ? 'currentColor' : 'none') + (star ? '저장됨' : '저장') + '</button>' +
                  '<button class="text-action" data-action="share" data-id="' + esc(item.id) + '">' + svgIcon('share', 13) + '공유</button>' +
                  '<button class="text-action" data-action="peek" data-id="' + esc(item.id) + '">' + ((item.past || []).length ? '시세·상세' : '상세') + '</button>' +
                  (item.entryUrl ? '<a class="text-action" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">' + svgIcon('ext', 12) + '원문</a>' : '') +
                '</div>' +
              '</div>' +
              '<div class="row-right">' + rightCtaHtml +
                '<div class="row-mini">' +
                  '<button class="text-action ' + (star ? 'active' : '') + '" data-action="star" data-id="' + esc(item.id) + '" aria-label="' + (star ? '저장 취소' : '저장') + '">' + svgIcon('star', 16, star ? 'currentColor' : 'none') + '</button>' +
                  '<button class="text-action" data-action="peek" data-id="' + esc(item.id) + '">' + ((item.past || []).length ? '시세·상세' : '상세') + '</button>' +
                '</div>' +
              '</div>' +
              renderSubLinksHtml(item) +
            '</article>'
          );
        }).join('');

        const moreHtml = list.length > state.pageSize
          ? '<button class="sheet-item" data-action="load-more" style="width:100%;justify-content:center;padding:16px;color:var(--blue);border-top:1px solid var(--divider);">더 보기 (' + visibleList.length + ' / ' + list.length + ')</button>'
          : '';
        container.innerHTML = rowsHtml + moreHtml;
      }

      function clearSearch(closeDrawer) {
        clearTimeout(searchTimer);
        searchInput.value = '';
        state.search = '';
        state.pageSize = 40;
        searchClear.classList.remove('show');
        if (closeDrawer) searchDrawer.classList.remove('open');
        syncLayers();
      }

      function markActiveTab() {
        document.querySelectorAll('#mainTabs .tab-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
        document.querySelectorAll('#mobileTabs .mnav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
      }

      function switchTab(nextTab) {
        if (isSearching()) clearSearch(true);
        state.tab = nextTab;
        state.chip = 'all';
        syncHotSort();
        state.pageSize = 40;
        markActiveTab();
        renderChips();
        renderHero();
        renderFeed();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      document.getElementById('mainTabs').addEventListener('click', (e) => {
        const btn = e.target.closest('.tab-item');
        if (btn) switchTab(btn.dataset.tab);
      });

      document.getElementById('mobileTabs').addEventListener('click', (e) => {
        const btn = e.target.closest('.mnav-btn');
        if (btn) switchTab(btn.dataset.tab);
      });

      // Chips
      document.getElementById('quickChips').addEventListener('click', (e) => {
        const btn = e.target.closest('.chip');
        if (!btn) return;
        state.chip = btn.dataset.chip;
        syncHotSort();
        renderChips();
        renderHero();
        renderFeed();
      });

      // Search drawer & clear
      const searchDrawer = document.getElementById('searchDrawer');
      const searchInput = document.getElementById('searchInput');
      const searchClear = document.getElementById('searchClearBtn');

      document.getElementById('searchToggleBtn').addEventListener('click', () => {
        const open = searchDrawer.classList.toggle('open');
        if (open) searchInput.focus();
        else if (state.search || searchInput.value) {
          clearSearch(false);
          renderPriceDbBanner();
          renderFeed();
        }
      });

      let searchTimer;
      searchInput.addEventListener('input', (e) => {
        const val = e.target.value;
        searchClear.classList.toggle('show', val.length > 0);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          state.search = val;
          state.pageSize = 40;
          syncLayers();
          renderPriceDbBanner();
          renderFeed();
        }, 120);
      });

      searchClear.addEventListener('click', () => {
        clearSearch(false);
        searchInput.focus();
        renderPriceDbBanner();
        renderFeed();
      });

      // Keyboard shortcuts (Desktop power UX: / to search, ESC to close sheets)
      document.addEventListener('keydown', (e) => {
        if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
          searchDrawer.classList.add('open');
          searchInput.focus();
        } else if (e.key === 'Escape') {
          document.querySelectorAll('.sheet-backdrop.open').forEach((s) => s.classList.remove('open'));
        }
      });

      // 휴대폰 뒤로 가기: 열린 창, 검색 순서로 하나씩 닫고 그다음에 사이트를 나감
      const sheetEls = [...document.querySelectorAll('.sheet-backdrop')];
      const isSheetOpen = () => sheetEls.some((s) => s.classList.contains('open'));
      const wantedLayers = () => (isSearching() ? 1 : 0) + (isSheetOpen() ? 1 : 0);
      const currentLayers = () => Number(history.state?.layer || 0);
      if (currentLayers()) history.replaceState(null, '');
      let layerTimer;
      function syncLayers() {
        clearTimeout(layerTimer);
        layerTimer = setTimeout(() => {
          const want = wantedLayers();
          const now = currentLayers();
          if (want > now) {
            for (let n = now + 1; n <= want; n++) history.pushState({ layer: n }, '');
          } else if (want < now) {
            history.go(want - now);
          }
        }, 0);
      }
      const sheetWatcher = new MutationObserver(syncLayers);
      sheetEls.forEach((s) => sheetWatcher.observe(s, { attributes: true, attributeFilter: ['class'] }));
      window.addEventListener('popstate', () => {
        const now = currentLayers();
        if (now < wantedLayers() && isSheetOpen()) {
          sheetEls.forEach((s) => s.classList.remove('open'));
          activeDetailId = '';
        }
        if (now < wantedLayers() && isSearching()) {
          clearSearch(true);
          renderPriceDbBanner();
          renderFeed();
        }
        if (now > wantedLayers()) syncLayers();
      });

      // 아래로 내리면 상단을 접고, 위로 올리면 다시 보여줌 (모바일)
      let lastScrollY = window.scrollY;
      window.addEventListener('scroll', () => {
        const y = window.scrollY;
        if (Math.abs(y - lastScrollY) < 8) return;
        const typing = document.activeElement === searchInput;
        document.body.classList.toggle('head-hidden', y > lastScrollY && y > 140 && !typing);
        lastScrollY = y;
      }, { passive: true });

      // Scroll-to-top FAB
      const topFab = document.getElementById('topFab');
      window.addEventListener('scroll', () => {
        topFab.classList.toggle('show', window.scrollY > 360);
      }, { passive: true });
      topFab.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

      // Toss-style Interactive Inline SVG Price Trend Graph (touch/hover point tooltips)
      function renderPriceChartFromSamples(samples, rec, fallbackPrice) {
        const clean = (samples || []).filter((s) => Number(s.p) > 0);
        if (!clean.length && fallbackPrice >= 3000) {
          clean.push({ p: fallbackPrice, t: '오늘' });
        }
        if (!clean.length) return '';

        if (clean.length < 2) {
          return (
            '<div class="chart-card">' +
              '<div class="chart-head">' +
                '<span class="chart-title">' + svgIcon('chart', 14) + '가격 추이 기록</span>' +
                '<span class="chart-stats">기준가 <b>' + clean[0].p.toLocaleString() + '원</b></span>' +
              '</div>' +
              '<svg class="chart-svg" style="height:36px;" viewBox="0 0 320 36">' +
                '<line x1="12" y1="18" x2="308" y2="18" stroke="var(--blue)" stroke-width="2" stroke-dasharray="4 4" opacity="0.45"/>' +
                '<circle cx="160" cy="18" r="5" fill="var(--blue)"/>' +
                '<circle cx="160" cy="18" r="9" fill="var(--blue)" opacity="0.16"/>' +
              '</svg>' +
              '<div class="chart-baseline">첫 관측 가격(' + esc((clean[0].t || '').slice(5) || '오늘') + ')을 저장했어요. 같은 제품이 다시 포착되면 자동으로 그래프가 그려져요.</div>' +
            '</div>'
          );
        }

        const prices = clean.map((s) => Number(s.p));
        const minP = Math.min(...prices);
        const maxP = Math.max(...prices);
        const span = Math.max(1, maxP - minP);
        const W = 320, H = 90, padL = 12, padR = 12, padT = 14, padB = 14;
        const innerW = W - padL - padR;
        const innerH = H - padT - padB;

        const pts = clean.map((s, idx) => {
          const x = padL + (idx / (clean.length - 1)) * innerW;
          const y = maxP === minP ? (padT + innerH / 2) : (padT + ((maxP - s.p) / span) * innerH);
          return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), p: s.p, t: s.t || '' };
        });

        const linePoints = pts.map((pt) => pt.x + ',' + pt.y).join(' ');
        const areaPath = 'M ' + pts[0].x + ',' + (H - padB) + ' L ' + pts.map((pt) => pt.x + ',' + pt.y).join(' L ') + ' L ' + pts[pts.length - 1].x + ',' + (H - padB) + ' Z';
        const minY = Number((maxP === minP ? padT + innerH / 2 : padT + innerH).toFixed(1));
        const lastPt = pts[pts.length - 1];
        const firstDate = (clean[0].t || '').slice(5) || '시작';
        const lastDate = (clean[clean.length - 1].t || '').slice(5) || '현재';
        const avgP = rec && rec.avgPrice ? rec.avgPrice : Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
        const vsAvgPct = avgP > 0 && lastPt.p < avgP ? Math.round(((avgP - lastPt.p) / avgP) * 100) : 0;

        const dotsHtml = pts.map((pt, i) => {
          const isLast = i === pts.length - 1;
          const dateLabel = (pt.t || '').slice(5) || '관측';
          return (
            (isLast
              ? '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="8" fill="var(--blue)" opacity="0.18"/><circle cx="' + pt.x + '" cy="' + pt.y + '" r="4" fill="var(--blue)" stroke="var(--surface)" stroke-width="2"/>'
              : '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="3.2" fill="var(--blue)" opacity="0.78"/>') +
            '<circle class="pt-hit" cx="' + pt.x + '" cy="' + pt.y + '" r="12" fill="transparent" data-pt-date="' + esc(dateLabel) + '" data-pt-price="' + pt.p + '"/>'
          );
        }).join('');

        return (
          '<div class="chart-card">' +
            '<div class="chart-head">' +
              '<span class="chart-title">' + svgIcon('chart', 14) + '가격 추이 (' + clean.length + '회 관측)</span>' +
              '<span class="chart-stats">최저 <b>' + minP.toLocaleString() + '원</b> · 평균 ' + avgP.toLocaleString() + '원</span>' +
            '</div>' +
            '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '">' +
              '<defs><linearGradient id="ptGrad" x1="0" y1="0" x2="0" y2="1">' +
                '<stop offset="0%" stop-color="var(--blue)" stop-opacity="0.22"/>' +
                '<stop offset="100%" stop-color="var(--blue)" stop-opacity="0.01"/>' +
              '</linearGradient></defs>' +
              '<line x1="' + padL + '" y1="' + minY + '" x2="' + (W - padR) + '" y2="' + minY + '" stroke="var(--green)" stroke-width="1" stroke-dasharray="3 3" opacity="0.6"/>' +
              '<path d="' + areaPath + '" fill="url(#ptGrad)"/>' +
              '<polyline fill="none" stroke="var(--blue)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="' + linePoints + '"/>' +
              dotsHtml +
            '</svg>' +
            '<div class="chart-foot">' +
              '<span>' + esc(firstDate) + '</span>' +
              '<span class="chart-tip" data-chart-tip>' + esc(lastDate) + ' · ' + lastPt.p.toLocaleString() + '원' + (vsAvgPct >= 5 ? ' (-' + vsAvgPct + '%)' : '') + '</span>' +
              '<span>' + esc(lastDate) + '</span>' +
            '</div>' +
          '</div>'
        );
      }

      function renderPriceChartHtml(item) {
        if (!item.priceKrw || item.priceKrw < 3000) return '';
        const rec = item.productKey ? PRICE_DB[item.productKey] : null;
        if (!hasPriceTrend(rec)) return '';
        const samples = rec.samples.slice();
        if (samples[samples.length - 1].p !== item.priceKrw) {
          samples.push({ p: item.priceKrw, t: '현재' });
        }
        return renderPriceChartFromSamples(samples, rec, item.priceKrw);
      }

      // Interactive point tap/hover handler for any SVG price chart
      function handleChartPointInteract(e) {
        const pt = e.target.closest && e.target.closest('.pt-hit');
        if (!pt) return;
        const card = pt.closest('.chart-card');
        const tip = card && card.querySelector('[data-chart-tip]');
        if (tip) {
          const dt = pt.getAttribute('data-pt-date') || '';
          const pr = Number(pt.getAttribute('data-pt-price') || 0);
          tip.textContent = dt + ' · ' + pr.toLocaleString() + '원';
        }
      }
      document.addEventListener('mouseover', handleChartPointInteract);
      document.addEventListener('click', handleChartPointInteract);

      // 1-Tap Market & Review Comparison Bar
      function renderCompareBarHtml(item) {
        const q = (item.searchQuery || '').trim();
        if (!q || (!item.isTech && !item.priceKrw)) return '';
        const encQ = encodeURIComponent(q);
        const ytQ = encodeURIComponent(q + ' 리뷰');
        return (
          '<div class="compare-row">' +
            '<a class="compare-btn" href="https://search.shopping.naver.com/search/all?query=' + encQ + '" target="_blank" rel="noopener noreferrer"><span class="compare-dot naver"></span>네이버 최저가</a>' +
            '<a class="compare-btn" href="https://search.danawa.com/dsearch.php?query=' + encQ + '" target="_blank" rel="noopener noreferrer"><span class="compare-dot danawa"></span>다나와 시세</a>' +
            '<a class="compare-btn" href="https://www.youtube.com/results?search_query=' + ytQ + '" target="_blank" rel="noopener noreferrer"><span class="compare-dot yt"></span>유튜브 리뷰</a>' +
          '</div>'
        );
      }

      // Detail Quick-Peek Bottom Sheet
      const detailSheet = document.getElementById('detailSheet');
      const detailBody = document.getElementById('detailBody');

      function openDetailSheet(id) {
        const item = findItem(id);
        if (!item) return;
        activeDetailId = id;
        recordRecent(id);
        const directHref = item.entryUrl || item.url;
        const primaryLabel = item.isNewsArticle
          ? '기사 원문 보기'
          : item.entryUrl
            ? (item.entryCta ? item.entryCta.replace(/^[^가-힣A-Za-z0-9]+\\s*/, '') : (item.formType === 'shop' ? '상품 바로가기' : '바로 응모하기'))
            : ((item.subLinks || []).length >= 2 ? '할인코드·원문 게시글 열기' : '원문 페이지 열기');
        const done = state.done.has(item.id);
        const star = state.stars.has(item.id);
        const dday = calcDday(item.deadlineTs);
        const watchInfo = evalWatch(item);

        const meta = [item.shopName, item.sourceName, postedLabel(item), item.comments ? '댓글 ' + item.comments : '', item.likes ? '추천 ' + item.likes : '']
          .filter(Boolean)
          .join(' · ');

        const badges = [];
        if (isEndedItem(item)) badges.push('<span class="reason-pill amber">' + endLabel(item) + '</span>');
        else if (dday) badges.push('<span class="dday-pill ' + (dday.urgent ? 'urgent' : '') + '">' + esc(dday.label) + '</span>');
        if (watchInfo.targetHit) badges.push('<span class="reason-pill target">목표가 달성 (' + esc(formatShortKrw(watchInfo.targetPrice)) + '↓)</span>');
        if (item.discountPct >= 10) badges.push('<span class="discount-pill">' + item.discountPct + '%↓</span>');
        if (item.techSubLabel) badges.push('<span class="reason-pill neutral">' + esc(item.techSubLabel) + '</span>');
        if (item.entryMethodLabel) badges.push('<span class="reason-pill ' + (item.isNewsArticle || item.requiresPurchase ? 'amber' : 'green') + '">' + esc(item.entryMethodLabel) + '</span>');
        if (item.priceBadge) badges.push('<span class="reason-pill green">' + esc(item.priceBadge.replace(/^[^가-힣A-Za-z0-9]+\\s*/, '') || item.priceBadge) + '</span>');
        if (item.deadline) badges.push('<span class="reason-pill blue">마감 ' + esc(item.deadline) + '</span>');
        (item.conditions || []).forEach((c) => badges.push('<span class="cond-pill ' + (c === '구매 필요' || c === '기사 요약' || c === '본인인증·직접참여' ? 'warn' : '') + '">' + esc(c) + '</span>'));
        (item.bargainReasons || []).forEach((r) => badges.push('<span class="reason-pill">' + esc(r.replace(/^[^가-힣A-Za-z0-9]+\\s*/, '') || r) + '</span>'));

        const officialSearchBtn = item.isNewsArticle && item.searchQuery
          ? '<a class="btn-full soft" href="https://search.naver.com/search.naver?query=' + encodeURIComponent(item.searchQuery + ' 이벤트') + '" target="_blank" rel="noopener noreferrer">공식 이벤트 페이지 검색</a>'
          : '';

        detailBody.innerHTML =
          '<div class="detail-meta">' + esc(meta) + '</div>' +
          '<div class="detail-title">' + esc(item.title) + '</div>' +
          (item.prizeSummary ? '<div class="prize-line" style="margin:0 0 10px;">' + svgIcon('free', 14) + '<span>' + esc(item.prizeSummary) + '</span></div>' : '') +
          (item.aiNote ? '<div class="note-line" style="margin:0 0 10px;font-size:13.5px;">' + esc(item.aiNote) + '</div>' : '') +
          (!isEndedItem(item) && (item.endDoubt || item.aiSoldOut) ? '<div class="note-line warn" style="margin:0 0 10px;">종료 의심: 끝났거나 가격이 올랐다는 댓글이 있어요. 원문에서 확인해 주세요.</div>' : '') +
          (item.announce ? '<div class="detail-meta">당첨 발표 ' + esc(item.announce) + '</div>' : '') +
          (badges.length ? '<div class="row-highlight" style="margin-bottom:12px;">' + badges.join('') + '</div>' : '') +
          (item.priceText
            ? '<div class="detail-price-box">' +
                '<div><span class="price-strong" style="font-size:18px;">' + esc(item.priceText) + '</span>' +
                (item.approxKrw ? ' <span class="price-approx">(' + esc(item.approxKrw) + ')</span>' : '') +
                (item.effectivePriceText ? ' <span class="eff-price">' + esc(item.effectivePriceText) + '</span>' : '') +
                (item.shippingKrw > 0 && item.totalPriceKrw > 0
                  ? ' <span class="ship-total">배송비 +' + item.shippingKrw.toLocaleString() + '원 · 총 ' + item.totalPriceKrw.toLocaleString() + '원</span>'
                  : item.isFreeShipping
                    ? ' <span class="free-ship-tag">무료배송</span>'
                    : item.shippingText ? ' <span class="free-ship-tag">' + esc(item.shippingText) + '</span>' : '') + '</div>' +
                (item.unitText ? '<div class="price-approx">' + esc(item.unitText + (item.unitNote ? ' · ' + item.unitNote : '')) + '</div>' : '') +
              '</div>'
            : '') +
          renderPastHtml(item) +
          renderOffersHtml(item) +
          renderCompareBarHtml(item) +
          (item.quickAnswer
            ? '<button class="answer-chip" style="margin:0 0 12px;" data-dact="copy-ans" data-ans="' + esc(item.quickAnswer) + '">정답: ' + esc(item.quickAnswer) + ' · 탭해서 복사</button>'
            : '') +
          renderSubLinksHtml(item, { open: true, inDetail: true }) +
          (item.snippet ? '<div class="detail-snippet">' + esc(item.snippet) + '</div>' : '') +
          '<div class="btn-row" style="margin-bottom:8px;">' +
            '<a class="btn-full" href="' + esc(directHref) + '" target="_blank" rel="noopener noreferrer" data-dact="mark-open" data-id="' + esc(item.id) + '">' + esc(primaryLabel) + '</a>' +
            (item.couponUrl && item.couponUrl !== directHref
              ? '<a class="btn-full soft" href="' + esc(item.couponUrl) + '" target="_blank" rel="noopener noreferrer">쿠폰 받기</a>'
              : '') +
            officialSearchBtn +
          '</div>' +
          '<div class="btn-row compact">' +
            (item.entryUrl ? '<a class="btn-full gray" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">원문</a>' : '') +
            '<button class="btn-full soft" data-dact="share" data-id="' + esc(item.id) + '">' + svgIcon('share', 14) + '공유</button>' +
            '<button class="btn-full gray" data-dact="star" data-id="' + esc(item.id) + '">' + svgIcon('star', 14, star ? 'currentColor' : 'none') + (star ? '저장됨' : '저장') + '</button>' +
            '<button class="btn-full gray" data-dact="done" data-id="' + esc(item.id) + '">' + svgIcon('check', 14) + (done ? '완료됨' : '완료') + '</button>' +
            '<button class="btn-full gray" data-dact="hide" data-id="' + esc(item.id) + '">숨기기</button>' +
          '</div>';
        detailSheet.classList.add('open');
      }

      detailSheet.addEventListener('click', (e) => {
        if (e.target === detailSheet) { detailSheet.classList.remove('open'); activeDetailId = ''; return; }
        const btn = e.target.closest('[data-dact]');
        if (!btn) return;
        const act = btn.dataset.dact;
        const id = btn.dataset.id;
        if (act === 'copy-ans') {
          const ans = btn.dataset.ans || '';
          navigator.clipboard?.writeText(ans).then(() => showToast('정답 "' + ans + '" 복사했어요'));
        } else if (act === 'share') {
          shareItemById(id);
        } else if (act === 'star') {
          if (state.stars.has(id)) state.stars.delete(id); else state.stars.add(id);
          saveSet(STAR_KEY, state.stars);
          rememberStars();
          renderFeed();
          openDetailSheet(id);
        } else if (act === 'done') {
          const nextDone = !state.done.has(id);
          if (nextDone) state.done.add(id); else state.done.delete(id);
          syncBenefitForItem(id, nextDone);
          saveSet(DONE_KEY, state.done);
          renderHero();
          renderFeed();
          if (nextDone && state.hideDone) {
            detailSheet.classList.remove('open');
            activeDetailId = '';
            showToast('완료 처리되어 목록에서 숨겼어요');
          } else {
            openDetailSheet(id);
          }
        } else if (act === 'hide') {
          state.hidden.add(id);
          saveSet(HIDDEN_KEY, state.hidden);
          detailSheet.classList.remove('open');
          activeDetailId = '';
          renderHero();
          renderFeed();
          showToast('내 목록에서 숨겼어요');
        } else if (act === 'mark-open') {
          state.done.add(id);
          syncBenefitForItem(id, true);
          saveSet(DONE_KEY, state.done);
          detailSheet.classList.remove('open');
          activeDetailId = '';
          setTimeout(() => { renderHero(); renderFeed(); }, 250);
        }
      });

      function shareItemById(id) {
        const item = findItem(id);
        if (!item) return;
        const tag = item.isHotTechDeal ? '[IT 초특가]' : item.isGifticon ? '[기프티콘]' : item.isFinance ? '[금융·코인]' : '[쌀먹]';
        const priceBit = item.priceText ? ' (' + item.priceText + (item.approxKrw ? ' / ' + item.approxKrw : '') + ')' : '';
        const link = item.entryUrl || item.url;
        const siteUrl = location.origin && location.origin !== 'null' ? (location.origin + location.pathname) : 'https://irotomokor-jpg.github.io/ssalmeok-radar/';
        const slug = String(item.id || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
        const text = item.hasPage
          ? tag + ' ' + item.title + '\\n' + siteUrl.replace(/index\\.html$/, '') + 'e/' + slug + '.html'
          : tag + ' ' + item.title + priceBit + '\\n바로가기: ' + link + '\\n더 많은 특가: ' + siteUrl;
        if (navigator.share) {
          navigator.share({ title: item.title, text }).catch(() => {});
        } else {
          navigator.clipboard?.writeText(text).then(() => showToast('단톡방 공유용 1줄 복사 완료!')).catch(() => showToast('복사에 실패했어요'));
        }
      }

      document.getElementById('carouselTrack').addEventListener('click', (e) => {
        const card = e.target.closest('[data-peek-id]');
        if (card) openDetailSheet(card.dataset.peekId);
      });

      function toggleRowAccordion(row, id) {
        if (!row || !id) return;
        const drawer = row.querySelector('.sublink-drawer');
        const stepBtn = row.querySelector('.text-action[data-action="toggle-sublinks"]');
        if (expandedSubLinks.has(id)) {
          expandedSubLinks.delete(id);
          row.classList.remove('is-open');
          if (drawer) drawer.classList.remove('open');
          if (stepBtn) stepBtn.classList.remove('active');
        } else {
          expandedSubLinks.add(id);
          row.classList.add('is-open');
          if (drawer) drawer.classList.add('open');
          if (stepBtn) stepBtn.classList.add('active');
        }
      }

      // Feed item actions
      document.getElementById('feedList').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) {
          if (e.target.closest('a, button, .sublink-drawer')) return;
          const multiRow = e.target.closest('.feed-row.is-multi');
          if (multiRow) {
            toggleRowAccordion(multiRow, multiRow.dataset.rowId);
            return;
          }
          const directRow = e.target.closest('.feed-row[data-href]');
          if (directRow) {
            const rowId = directRow.dataset.rowId;
            const href = directRow.dataset.href;
            if (href) {
              window.open(href, '_blank', 'noopener,noreferrer');
              recordRecent(rowId);
              state.done.add(rowId);
              syncBenefitForItem(rowId, true);
              saveSet(DONE_KEY, state.done);
              setTimeout(() => { renderHero(); renderFeed(); }, 250);
            }
          }
          return;
        }
        const action = btn.dataset.action;
        const id = btn.dataset.id;

        if (action === 'peek') {
          e.preventDefault();
          openDetailSheet(id);
          return;
        }
        if (action === 'toggle-sublinks') {
          e.preventDefault();
          toggleRowAccordion(btn.closest('.feed-row'), id);
          return;
        }
        if (action === 'load-more') {
          state.pageSize += 40;
          renderFeed();
          return;
        }
        if (action === 'copy-ans') {
          const ans = btn.dataset.ans || '';
          navigator.clipboard?.writeText(ans).then(() => showToast('정답 "' + ans + '" 복사했어요')).catch(() => showToast('정답: ' + ans));
          return;
        }
        if (action === 'share') {
          shareItemById(id);
          return;
        }
        if (action === 'done') {
          const nextDone = !state.done.has(id);
          if (nextDone) state.done.add(id); else state.done.delete(id);
          syncBenefitForItem(id, nextDone);
          saveSet(DONE_KEY, state.done);
          if (nextDone && state.hideDone) showToast('완료 처리되어 목록에서 숨겼어요');
          renderHero();
          renderFeed();
        } else if (action === 'star') {
          if (state.stars.has(id)) state.stars.delete(id); else state.stars.add(id);
          saveSet(STAR_KEY, state.stars);
          rememberStars();
          showToast(state.stars.has(id) ? '저장함에 담았어요' : '저장을 취소했어요');
          renderFeed();
        } else if (action === 'mark-open') {
          recordRecent(id);
          state.done.add(id);
          syncBenefitForItem(id, true);
          saveSet(DONE_KEY, state.done);
          setTimeout(() => { renderHero(); renderFeed(); }, 250);
        }
      });

      // Sort Bottom Sheet & Quick Utility Toolbar
      const sortSheet = document.getElementById('sortSheet');
      const SORT_LABELS = { latest: '최신순', deadline: '마감임박', discount: '할인율순', price: '낮은가격', bargain: '추천순', popular: '인기순' };

      // 기프티콘 탭은 마감 임박순, '초특가만'을 고르면 추천순으로 보여 주고, 벗어나면 원래 최신순으로 되돌림 (직접 고른 정렬은 유지)
      function syncHotSort() {
        const want = state.tab === 'gifticon' ? 'deadline' : state.tab === 'tech' && state.chip === 'hot' ? 'bargain' : 'latest';
        if (state.sort === want || (state.sort !== 'latest' && !state.autoSort) || (want !== 'latest' && state.keepLatest)) return;
        state.sort = want;
        state.autoSort = want !== 'latest';
        showSortLabel();
        renderUtilBar();
      }

      function showSortLabel() {
        document.getElementById('sortLabel').textContent = SORT_LABELS[state.sort] || '최신순';
        document.querySelectorAll('[data-check]').forEach((c) => {
          c.textContent = c.dataset.check === state.sort ? '✓' : '';
        });
      }

      function applySort(nextSort) {
        state.sort = nextSort;
        state.autoSort = false;
        state.keepLatest = nextSort === 'latest';
        showSortLabel();
        renderUtilBar();
        renderFeed();
      }

      document.getElementById('sortOpenBtn').addEventListener('click', () => sortSheet.classList.add('open'));
      sortSheet.addEventListener('click', (e) => {
        if (e.target === sortSheet) { sortSheet.classList.remove('open'); return; }
        const item = e.target.closest('[data-sort]');
        if (!item) return;
        sortSheet.classList.remove('open');
        applySort(item.dataset.sort);
      });

      document.getElementById('onlyUnseenBtn').addEventListener('click', () => {
        state.onlyUnseen = !state.onlyUnseen;
        renderUtilBar();
        renderFeed();
      });

      document.getElementById('markSeenBtn').addEventListener('click', () => {
        state.sinceTs = Date.now();
        state.onlyUnseen = false;
        try { localStorage.setItem(LAST_VISIT_KEY, String(state.sinceTs)); } catch {}
        renderUtilBar();
        renderFeed();
        showToast('현재까지 올라온 항목을 모두 읽음 처리했어요');
      });

      document.getElementById('hideDoneBtn').addEventListener('click', () => {
        state.hideDone = !state.hideDone;
        saveUiFlags();
        renderUtilBar();
        renderFeed();
        showToast(state.hideDone ? '완료한 항목을 목록에서 숨겨요' : '완료한 항목도 함께 표시해요');
      });

      document.getElementById('hideEndedBtn').addEventListener('click', () => {
        state.hideEnded = !state.hideEnded;
        saveUiFlags();
        renderUtilBar();
        renderFeed();
        showToast(state.hideEnded ? '끝난 딜과 이벤트를 숨겨요' : '끝난 딜과 이벤트도 종료로 표시해요');
      });

      document.getElementById('hideNewsBtn').addEventListener('click', () => {
        state.hideNews = !state.hideNews;
        saveUiFlags();
        renderUtilBar();
        renderFeed();
        showToast(state.hideNews ? '보도자료·기사 링크를 제외했어요' : '보도자료·기사도 함께 표시해요');
      });

      document.getElementById('utilBar').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-qsort]');
        if (!btn) return;
        const target = btn.dataset.qsort;
        applySort(state.sort === target ? 'latest' : target);
      });

      // Settings Bottom Sheet (Keywords / Bookmarklet / Sync)
      const settingsSheet = document.getElementById('settingsSheet');
      const watchInput = document.getElementById('watchKwInput');
      const muteInput = document.getElementById('muteKwInput');
      const bmName = document.getElementById('bmName');
      const bmPhone = document.getElementById('bmPhone');
      const bmEmail = document.getElementById('bmEmail');
      const bmLink = document.getElementById('bookmarkletLink');

      function buildBookmarkletHref(p) {
        const cfg = JSON.stringify({ n: p.name || '', p: p.phone || '', e: p.email || '' });
        const fn = "(function(c){var f=0,d=(c.p||'').replace(/\\\\D/g,'');document.querySelectorAll('input,textarea').forEach(function(el){if(el.disabled||el.readOnly||['hidden','submit','button','checkbox','radio','password','file'].indexOf((el.type||'text').toLowerCase())>-1)return;var box=el.closest('[role=listitem],.question_box,.form-group,tr,li'),ctx=[el.name,el.id,el.placeholder,el.getAttribute('aria-label'),box?box.textContent.slice(0,100):''].join(' '),v='';if(el.type==='email'||/이메일|e-?mail/i.test(ctx))v=c.e;else if(el.type==='tel'||/휴대폰|핸드폰|전화|연락처|phone|mobile/i.test(ctx))v=/없이|숫자만/i.test(ctx)?d:c.p;else if(/성함|성명|이름|응모자|수령인|\\\\bname\\\\b/i.test(ctx)&&!/회사|소속|닉네임/i.test(ctx))v=c.n;if(v){var proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,s=Object.getOwnPropertyDescriptor(proto,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.style.boxShadow='0 0 0 2px #3182f6';f++;}});alert(f>0?'🌾 '+f+'개 항목 입력 완료! 개인정보 동의와 제출 버튼을 확인 후 클릭하세요.':'입력할 수 있는 이름/연락처/이메일 칸을 찾지 못했어요.');})(" + cfg + ");";
        return 'javascript:' + encodeURIComponent(fn);
      }

      function refreshBookmarklet() {
        const p = { name: bmName.value.trim(), phone: bmPhone.value.trim(), email: bmEmail.value.trim() };
        saveJson(BM_KEY, p);
        bmLink.setAttribute('href', buildBookmarkletHref(p));
      }

      // 키워드마다 지금 목록에서 몇 건이 걸리는지 미리 보여줌
      function renderKeywordPreview() {
        const live = (DATA.items || []).filter(isLiveItem);
        const hayOf = (i) => i._watchHay || i.title.toLowerCase();
        const split = (v) => [...new Set(v.split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 12);
        const row = (label, count, unit, sample) =>
          '<div class="kw-hit"><b>' + esc(label) + '</b><span class="n ' + (count ? '' : 'zero') + '">' + count + unit + '</span>' +
          '<span class="ex">' + esc(sample) + '</span></div>';
        const muted = split(muteInput.value).map((k) => k.toLowerCase());
        const visible = live.filter((i) => !muted.some((k) => hayOf(i).includes(k)));
        document.getElementById('watchPreview').innerHTML = split(watchInput.value).map((raw) => {
          const rule = parseWatchRule(raw);
          if (!rule) return '';
          const named = visible.filter((i) => hayOf(i).includes(rule.kw));
          const hits = rule.maxPrice ? named.filter((i) => i.priceKrw > 0 && i.priceKrw <= rule.maxPrice) : named;
          const sample = hits.length
            ? hits[0].displayTitle || hits[0].title
            : named.length ? '이름이 맞는 딜은 ' + named.length + '건, 목표가 이하는 아직 없어요' : '지금은 맞는 딜이 없어요';
          return row(raw, hits.length, '건', sample);
        }).join('');
        document.getElementById('mutePreview').innerHTML = split(muteInput.value).map((raw) => {
          const hits = live.filter((i) => hayOf(i).includes(raw.toLowerCase()));
          return row(raw, hits.length, '건 숨김', hits.length ? hits[0].displayTitle || hits[0].title : '');
        }).join('');
      }
      let kwTimer;
      [watchInput, muteInput].forEach((inp) => inp.addEventListener('input', () => {
        clearTimeout(kwTimer);
        kwTimer = setTimeout(renderKeywordPreview, 150);
      }));

      document.getElementById('settingsOpenBtn').addEventListener('click', () => {
        watchInput.value = state.watch.join(', ');
        muteInput.value = state.mute.join(', ');
        renderKeywordPreview();
        bmName.value = bmProfile.name || '';
        bmPhone.value = bmProfile.phone || '';
        bmEmail.value = bmProfile.email || '';
        refreshBookmarklet();
        settingsSheet.classList.add('open');
      });

      settingsSheet.addEventListener('click', (e) => {
        if (e.target === settingsSheet) settingsSheet.classList.remove('open');
      });

      document.getElementById('settingsTabs').addEventListener('click', (e) => {
        const btn = e.target.closest('.seg-btn');
        if (!btn) return;
        document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.sheet-pane').forEach((p) => p.classList.toggle('active', p.id === btn.dataset.pane));
      });

      document.getElementById('saveKeywordsBtn').addEventListener('click', () => {
        state.watch = watchInput.value.split(',').map((s) => s.trim()).filter(Boolean);
        state.mute = muteInput.value.split(',').map((s) => s.trim()).filter(Boolean);
        rebuildWatchCache();
        saveJson(PREF_KEY, { watch: state.watch, mute: state.mute });
        settingsSheet.classList.remove('open');
        renderHero();
        renderFeed();
        showToast('관심·제외 키워드를 저장했어요');
      });

      // ============================================================
      // Feature 1: Daily Attendance Routine Board (KST Midnight Reset)
      // ============================================================
      function renderDailyRoutines() {
        const card = document.getElementById('dailyRoutineCard');
        const show = state.tab === 'ssalmeok' || state.tab === 'gifticon';
        card.classList.toggle('show', show);
        if (!show) return;

        // KST 자정 넘어가면 자동 초기화
        const nowDay = getKstDateStr();
        const stored = loadJson(ROUTINE_DAY_KEY, { date: nowDay, checked: [] });
        if (stored.date && stored.date !== nowDay) {
          state.routineChecked = new Set();
          saveRoutineDay();
        }

        const total = state.routines.length;
        const done = state.routines.filter((r) => state.routineChecked.has(r.id)).length;
        document.getElementById('dailyCount').textContent = done + ' / ' + total;
        document.getElementById('dailyBody').classList.toggle('collapsed', state.dailyCollapsed);
        document.getElementById('dailyToggleBtn').textContent = state.dailyCollapsed ? '펼치기' : '접기';

        document.getElementById('dailyGrid').innerHTML = state.routines.map((r) => {
          const isChecked = state.routineChecked.has(r.id);
          return (
            '<button class="daily-chip ' + (isChecked ? 'checked' : '') + '" data-rid="' + esc(r.id) + '">' +
              '<span>' + (isChecked ? '✓ ' : '') + esc(r.name) + '</span>' +
              '<span class="dx" data-rdel="' + esc(r.id) + '" title="삭제">✕</span>' +
            '</button>'
          );
        }).join('');
      }

      document.getElementById('dailyToggleBtn').addEventListener('click', () => {
        state.dailyCollapsed = !state.dailyCollapsed;
        saveUiFlags();
        renderDailyRoutines();
      });

      document.getElementById('dailyGrid').addEventListener('click', (e) => {
        const del = e.target.closest('[data-rdel]');
        if (del) {
          e.stopPropagation();
          const rid = del.dataset.rdel;
          state.routines = state.routines.filter((r) => r.id !== rid);
          state.routineChecked.delete(rid);
          saveJson(ROUTINES_KEY, state.routines);
          saveRoutineDay();
          renderDailyRoutines();
          return;
        }
        const chip = e.target.closest('[data-rid]');
        if (!chip) return;
        const rid = chip.dataset.rid;
        const item = state.routines.find((r) => r.id === rid);
        if (!item) return;
        const willCheck = !state.routineChecked.has(rid);
        if (willCheck) {
          state.routineChecked.add(rid);
          if (item.url && /^https?:\\/\\//i.test(item.url)) {
            window.open(item.url, '_blank', 'noopener,noreferrer');
          }
        } else {
          state.routineChecked.delete(rid);
        }
        saveRoutineDay();
        renderDailyRoutines();
      });

      document.getElementById('dailyAddBtn').addEventListener('click', () => {
        const nameEl = document.getElementById('dailyAddName');
        const urlEl = document.getElementById('dailyAddUrl');
        const name = nameEl.value.trim();
        const url = urlEl.value.trim();
        if (!name) { showToast('출석체크 사이트명을 입력해 주세요'); return; }
        state.routines.push({ id: 'r_' + Date.now(), name, url: /^https?:\\/\\//i.test(url) ? url : '' });
        saveJson(ROUTINES_KEY, state.routines);
        nameEl.value = '';
        urlEl.value = '';
        renderDailyRoutines();
        showToast('매일 루틴에 추가했어요');
      });

      // ============================================================
      // Feature 2: Gifticon Wallet (Expiry D-day Alerts)
      // ============================================================
      const walletSheet = document.getElementById('walletSheet');
      const walletDot = document.getElementById('walletDot');

      function calcWalletDays(expiryStr) {
        if (!expiryStr) return 9999;
        const endTs = new Date(expiryStr + 'T23:59:59+09:00').getTime();
        if (Number.isNaN(endTs)) return 9999;
        const nowKst = new Date(Date.now() + 9 * 3600 * 1000);
        const endKst = new Date(endTs + 9 * 3600 * 1000);
        const todayStart = Date.UTC(nowKst.getUTCFullYear(), nowKst.getUTCMonth(), nowKst.getUTCDate());
        const endStart = Date.UTC(endKst.getUTCFullYear(), endKst.getUTCMonth(), endKst.getUTCDate());
        return Math.round((endStart - todayStart) / 86400000);
      }

      function updateWalletDot() {
        const hasSoon = (state.wallet || []).some((w) => !w.used && calcWalletDays(w.expiry) <= 7);
        walletDot.classList.toggle('show', hasSoon);
      }
      updateWalletDot();

      function renderWallet() {
        const listEl = document.getElementById('walletList');
        const items = (state.wallet || []).slice().sort((a, b) => {
          if (Boolean(a.used) !== Boolean(b.used)) return a.used ? 1 : -1;
          return calcWalletDays(a.expiry) - calcWalletDays(b.expiry);
        });
        if (!items.length) {
          listEl.innerHTML = '<div class="field-help" style="text-align:center;padding:18px 0;">보관 중인 기프티콘이 없어요. 당첨되거나 사둔 쿠폰을 등록해 두면 만료 전에 알려드려요!</div>';
          return;
        }
        listEl.innerHTML = items.map((w) => {
          const days = calcWalletDays(w.expiry);
          let badge = '';
          if (w.used) badge = '<span class="reason-pill neutral">사용완료</span>';
          else if (days < 0) badge = '<span class="reason-pill neutral">만료됨</span>';
          else if (days === 0) badge = '<span class="dday-pill urgent">오늘 만료</span>';
          else if (days <= 3) badge = '<span class="dday-pill urgent">D-' + days + '</span>';
          else if (days <= 7) badge = '<span class="dday-pill">D-' + days + '</span>';
          else if (days < 9999) badge = '<span class="reason-pill blue">D-' + days + '</span>';
          return (
            '<div class="wallet-item ' + (w.used ? 'used' : '') + '">' +
              '<div class="wallet-info">' +
                '<div class="wallet-name">' + badge + '<span>' + esc(w.name) + '</span></div>' +
                '<div class="wallet-sub">' + esc([w.expiry ? '만료 ' + w.expiry : '', w.memo].filter(Boolean).join(' · ') || '유효기간 미지정') + '</div>' +
              '</div>' +
              '<div class="wallet-btns">' +
                '<button class="mini-btn ok" data-wuse="' + esc(w.id) + '">' + (w.used ? '복구' : '사용함') + '</button>' +
                '<button class="mini-btn del" data-wdel="' + esc(w.id) + '">삭제</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');
        updateWalletDot();
      }

      document.getElementById('walletOpenBtn').addEventListener('click', () => {
        renderWallet();
        walletSheet.classList.add('open');
      });
      walletSheet.addEventListener('click', (e) => {
        if (e.target === walletSheet) { walletSheet.classList.remove('open'); return; }
        const useBtn = e.target.closest('[data-wuse]');
        if (useBtn) {
          const w = state.wallet.find((x) => x.id === useBtn.dataset.wuse);
          if (w) { w.used = !w.used; saveJson(WALLET_KEY, state.wallet); renderWallet(); }
          return;
        }
        const delBtn = e.target.closest('[data-wdel]');
        if (delBtn) {
          state.wallet = state.wallet.filter((x) => x.id !== delBtn.dataset.wdel);
          saveJson(WALLET_KEY, state.wallet);
          renderWallet();
        }
      });

      document.getElementById('walletAddBtn').addEventListener('click', () => {
        const nameEl = document.getElementById('walletName');
        const expEl = document.getElementById('walletExpiry');
        const memoEl = document.getElementById('walletMemo');
        const name = nameEl.value.trim();
        if (!name) { showToast('기프티콘 상품명을 입력해 주세요'); return; }
        state.wallet.push({ id: 'w_' + Date.now(), name, expiry: expEl.value || '', memo: memoEl.value.trim(), used: false });
        saveJson(WALLET_KEY, state.wallet);
        nameEl.value = '';
        expEl.value = '';
        memoEl.value = '';
        renderWallet();
        showToast('기프티콘을 지갑에 담았어요');
      });

      // ============================================================
      // Feature 3: 180-Day Price DB Search Banner & Lookup Sheet
      // ============================================================
      const priceDbSheet = document.getElementById('priceDbSheet');
      const priceDbInput = document.getElementById('priceDbInput');
      const priceDbList = document.getElementById('priceDbList');
      const priceDbDetail = document.getElementById('priceDbDetail');

      function searchPriceDb(query) {
        const q = (query || '').trim().toLowerCase();
        const entries = Object.entries(PRICE_DB || {}).filter(([, rec]) => hasPriceTrend(rec)).map(([key, rec]) => ({ key, ...rec }));
        const matched = q
          ? entries.filter((e) => (e.label + ' ' + e.key).toLowerCase().includes(q))
          : entries;
        matched.sort((a, b) => ((b.samples || []).length - (a.samples || []).length) || String(b.lastSeenAt || '').localeCompare(String(a.lastSeenAt || '')));
        return matched;
      }

      function renderPriceDbBanner() {
        const banner = document.getElementById('priceDbBanner');
        const q = state.search.trim();
        if (!q || q.length < 2) {
          banner.classList.remove('show');
          return;
        }
        const hits = searchPriceDb(q).slice(0, 4);
        if (!hits.length) {
          banner.classList.remove('show');
          return;
        }
        banner.innerHTML =
          '<div class="carousel-head" style="padding:0 4px 6px;">' +
            '<span>과거 180일 가격 시세 DB (' + hits.length + '건)</span>' +
            '<button class="daily-toggle" data-pdb-all="' + esc(q) + '">전체 보기</button>' +
          '</div>' +
          hits.map((h) =>
            '<button class="pricedb-row" data-pdb-key="' + esc(h.key) + '">' +
              '<div style="min-width:0;">' +
                '<div class="pricedb-name">' + esc(h.label) + '</div>' +
                '<div class="pricedb-meta">관측 ' + (h.samples || []).length + '회 · 최근 ' + esc((h.lastSeenAt || '').slice(0, 10)) + '</div>' +
              '</div>' +
              '<div class="pricedb-price">최저 ' + Number(h.minPrice || 0).toLocaleString() + '원</div>' +
            '</button>'
          ).join('');
        banner.classList.add('show');
      }

      function renderPriceDbSheetList(q, selectedKey) {
        const hits = searchPriceDb(q).slice(0, 40);
        if (selectedKey && PRICE_DB[selectedKey]) {
          const rec = PRICE_DB[selectedKey];
          const cleanQ = (rec.label || selectedKey).replace(/\\[[^\\]]*\\]/g, '').trim().split(/\\s+/).slice(0, 4).join(' ');
          priceDbDetail.innerHTML =
            '<div style="font-size:14.5px;font-weight:800;margin-bottom:8px;color:var(--text-1);">' + esc(rec.label) + '</div>' +
            renderPriceChartFromSamples(rec.samples || [], rec, rec.lastPrice) +
            renderCompareBarHtml({ searchQuery: cleanQ, isTech: true, priceKrw: rec.lastPrice });
        } else {
          priceDbDetail.innerHTML = '';
        }
        if (!hits.length) {
          priceDbList.innerHTML = '<div class="field-help" style="text-align:center;padding:18px 0;">일치하는 과거 가격 기록이 없어요.</div>';
          return;
        }
        priceDbList.innerHTML = hits.map((h) =>
          '<button class="pricedb-row" data-pdb-pick="' + esc(h.key) + '">' +
            '<div style="min-width:0;">' +
              '<div class="pricedb-name">' + esc(h.label) + '</div>' +
              '<div class="pricedb-meta">관측 ' + (h.samples || []).length + '회 · 평균 ' + Number(h.avgPrice || h.minPrice || 0).toLocaleString() + '원</div>' +
            '</div>' +
            '<div class="pricedb-price">최저 ' + Number(h.minPrice || 0).toLocaleString() + '원</div>' +
          '</button>'
        ).join('');
      }

      function openPriceDbSheet(q, selectedKey) {
        priceDbInput.value = q || '';
        renderPriceDbSheetList(q || '', selectedKey || '');
        priceDbSheet.classList.add('open');
      }

      document.getElementById('priceDbOpenBtn').addEventListener('click', () => openPriceDbSheet('', ''));
      document.getElementById('priceDbBanner').addEventListener('click', (e) => {
        const allBtn = e.target.closest('[data-pdb-all]');
        if (allBtn) { openPriceDbSheet(allBtn.dataset.pdbAll, ''); return; }
        const row = e.target.closest('[data-pdb-key]');
        if (row) openPriceDbSheet(state.search, row.dataset.pdbKey);
      });
      let pdbTimer;
      priceDbInput.addEventListener('input', (e) => {
        clearTimeout(pdbTimer);
        pdbTimer = setTimeout(() => renderPriceDbSheetList(e.target.value, ''), 100);
      });
      priceDbSheet.addEventListener('click', (e) => {
        if (e.target === priceDbSheet) { priceDbSheet.classList.remove('open'); return; }
        const row = e.target.closest('[data-pdb-pick]');
        if (row) renderPriceDbSheetList(priceDbInput.value, row.dataset.pdbPick);
      });

      [bmName, bmPhone, bmEmail].forEach((inp) => inp.addEventListener('input', refreshBookmarklet));

      document.getElementById('copyPhoneBtn').addEventListener('click', () => {
        const v = bmPhone.value.trim();
        if (!v) { showToast('먼저 휴대폰 번호를 입력해 주세요'); return; }
        navigator.clipboard?.writeText(v).then(() => showToast('휴대폰 번호를 복사했어요'));
      });
      document.getElementById('copyEmailBtn').addEventListener('click', () => {
        const v = bmEmail.value.trim();
        if (!v) { showToast('먼저 이메일을 입력해 주세요'); return; }
        navigator.clipboard?.writeText(v).then(() => showToast('이메일을 복사했어요'));
      });

      document.getElementById('copySyncUrlBtn').addEventListener('click', () => {
        const base = location.origin && location.origin !== 'null' ? (location.origin + location.pathname) : 'https://irotomokor-jpg.github.io/ssalmeok-radar/';
        const url = base + '#sync=' + exportSyncCode();
        navigator.clipboard?.writeText(url).then(() => showToast('전용 동기화 링크를 복사했어요! 폰에서 열어보세요'));
      });
      document.getElementById('copySyncCodeBtn').addEventListener('click', () => {
        navigator.clipboard?.writeText(exportSyncCode()).then(() => showToast('동기화 코드를 복사했어요'));
      });
      document.getElementById('importSyncCodeBtn').addEventListener('click', () => {
        const code = prompt('다른 기기에서 복사한 동기화 코드를 붙여넣어 주세요:');
        if (code && applySyncCode(code.trim())) {
          settingsSheet.classList.remove('open');
          renderHero();
          renderFeed();
        }
      });

      // Source Filter / Status Bottom Sheet
      const sourceSheet = document.getElementById('sourceSheet');
      function openSourceSheet(mode) {
        const titleEl = document.getElementById('sourceSheetTitle');
        const listEl = document.getElementById('sourceSheetList');
        if (mode === 'status') {
          titleEl.textContent = '커뮤니티 수집 상태';
          listEl.innerHTML = (DATA.sources || []).map((s) =>
            '<div class="sheet-item" style="cursor:default;">' +
              '<span>' + esc(s.name) + '</span>' +
              '<span class="' + (s.ok ? 'ok' : 'err') + '">' + (s.ok ? s.kept + '건 정상' : '실패') + '</span>' +
            '</div>'
          ).join('');
        } else {
          titleEl.textContent = '커뮤니티 선택';
          const allSources = [{ id: 'all', name: '전체 커뮤니티' }, ...(DATA.sources || [])];
          listEl.innerHTML = allSources.map((s) =>
            '<button class="sheet-item" data-pick-source="' + esc(s.id) + '">' +
              '<span>' + esc(s.name) + '</span>' +
              '<span class="check">' + (state.source === s.id ? '✓' : '') + '</span>' +
            '</button>'
          ).join('');
        }
        sourceSheet.classList.add('open');
      }

      document.getElementById('sourceSheetBtn').addEventListener('click', () => openSourceSheet('status'));
      document.getElementById('sourceFilterBtn').addEventListener('click', () => openSourceSheet('filter'));
      sourceSheet.addEventListener('click', (e) => {
        if (e.target === sourceSheet) { sourceSheet.classList.remove('open'); return; }
        const btn = e.target.closest('[data-pick-source]');
        if (!btn) return;
        state.source = btn.dataset.pickSource;
        sourceSheet.classList.remove('open');
        renderHero();
        renderFeed();
      });

      // Browser Notifications
      const notifyBtn = document.getElementById('notifyToggleBtn');
      const seenIds = new Set((DATA.items || []).map((i) => i.id));
      let notifyOn = localStorage.getItem(NOTIFY_KEY) === '1' && ('Notification' in window) && Notification.permission === 'granted';

      function syncNotify() { notifyBtn.classList.toggle('is-on', notifyOn); }
      syncNotify();

      notifyBtn.addEventListener('click', async () => {
        if (!('Notification' in window)) {
          showToast('이 브라우저는 알림을 지원하지 않아요');
          return;
        }
        if (notifyOn) {
          notifyOn = false;
          localStorage.setItem(NOTIFY_KEY, '0');
          syncNotify();
          showToast('알림을 껐어요');
          return;
        }
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          notifyOn = true;
          localStorage.setItem(NOTIFY_KEY, '1');
          syncNotify();
          showToast('새 IT 초특가·기프티콘 알림을 켰어요');
          new Notification('쌀먹 레이더 알림 켜짐', { body: '새 특가가 뜨면 바로 알려드릴게요.' });
        } else {
          showToast('브라우저 설정에서 알림을 허용해 주세요');
        }
      });

      if (location.protocol.startsWith('http')) {
        setInterval(async () => {
          try {
            const res = await fetch('./data.json', { cache: 'no-cache' });
            if (!res.ok) return;
            const latest = await res.json();
            if (latest.updatedAt && latest.updatedAt !== DATA.updatedAt) {
              document.getElementById('updateBanner').classList.add('show');
              if (notifyOn && 'Notification' in window && Notification.permission === 'granted') {
                const fresh = (latest.items || []).filter(
                  (it) => !seenIds.has(it.id) && !it.isEnded && !matchesMute(it) && (matchesWatch(it) || it.isHotTechDeal || it.isGifticon)
                );
                fresh.sort((a, b) => (evalWatch(b).targetHit ? 1 : 0) - (evalWatch(a).targetHit ? 1 : 0));
                for (const it of fresh.slice(0, 3)) {
                  seenIds.add(it.id);
                  const w = evalWatch(it);
                  const prefix = w.targetHit ? '목표가 달성 · ' : it.isHotTechDeal ? 'IT 초특가 · ' : '기프티콘 · ';
                  const n = new Notification(prefix + it.title, {
                    body: [it.priceText, ...(it.bargainReasons || [])].filter(Boolean).join(' · ') || it.sourceName,
                  });
                  n.onclick = () => window.open(it.entryUrl || it.url, '_blank', 'noopener,noreferrer');
                }
              }
            }
          } catch {}
        }, 5 * 60 * 1000);
      }

      markActiveTab();
      syncHotSort();
      renderChips();
      renderHero();
      renderFeed();
      renderFreshness();
      let shownDay = kstDay(Date.now());
      setInterval(() => {
        renderFreshness();
        // 켜 둔 채 자정이 지나면 오늘 갯수를 다시 셈
        if (kstDay(Date.now()) !== shownDay) {
          shownDay = kstDay(Date.now());
          renderHero();
          renderFeed();
        }
      }, 60 * 1000);

      // 앱을 다시 열었을 때 화면이 오래됐으면 새 목록으로 바꿈. 보던 중이면 안내 띠만 표시
      const RELOAD_KEY = 'ssalmeok_reload_at';
      async function refreshIfStale() {
        if (document.visibilityState !== 'visible' || !location.protocol.startsWith('http')) return;
        if (Date.now() - Date.parse(DATA.updatedAt) < 12 * 60 * 1000) return;
        try {
          const res = await fetch('./data.json', { cache: 'no-cache' });
          if (!res.ok) return;
          const latest = await res.json();
          if (!latest.updatedAt || latest.updatedAt <= DATA.updatedAt) return;
          const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
          const isBusy = isSearching() || isSheetOpen() || window.scrollY > 200;
          if (isBusy || Date.now() - last < 3 * 60 * 1000) {
            document.getElementById('updateBanner').classList.add('show');
            return;
          }
          sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
          location.reload();
        } catch {}
      }
      document.addEventListener('visibilitychange', refreshIfStale);
      window.addEventListener('pageshow', refreshIfStale);

      // 'no-cache': 서버에 바뀌었는지만 묻고, 그대로면 다시 받지 않음 (배포되면 서버 캐시는 바로 비워짐)
      // Hybrid v3.5 loader: HTML ships fast, full data.json & price_history.json hydrate silently
      if (location.protocol.startsWith('http')) {
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
        }
        fetch('./price_history.json', { cache: 'no-cache' })
          .then((r) => (r.ok ? r.json() : null))
          .then((hist) => {
            if (!hist || typeof hist.products !== 'object') return;
            PRICE_DB = hist.products;
            renderPriceDbBanner();
            if (Object.values(PRICE_DB).some(hasPriceTrend)) { renderUtilBar(); renderFeed(); }
            if (activeDetailId && detailSheet.classList.contains('open')) {
              openDetailSheet(activeDetailId);
            }
          })
          .catch(() => {});
        if (DATA.isPartial) {
          fetch('./data.json', { cache: 'no-cache' })
            .then((r) => (r.ok ? r.json() : null))
            .then((full) => {
              if (!full || !Array.isArray(full.items)) return;
              indexItems(full.items, full.sources);
              indexItems(full.endedItems || [], full.sources);
              DATA = full;
              rememberStars();
              full.items.forEach((i) => seenIds.add(i.id));
              renderChips();
              renderHero();
              renderFeed();
              renderFreshness();
            })
            .catch(() => {});
        }
      }
    })();
  </script>
</body>
</html>
`;
}
