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
  all.filter((i) => i.isGifticon).slice(0, 15).forEach(push);
  all.filter((i) => i.isSsalmeok && !i.isGame).slice(0, 15).forEach(push);
  all.filter((i) => i.isGame).slice(0, 8).forEach(push);
  all.slice(0, 20).forEach(push);
  return {
    ...payload,
    isPartial: picked.length < all.length,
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
  <title>쌀먹 레이더</title>
  <meta name="description" content="IT·전자 초특가와 기프티콘·무료 혜택을 한눈에 모아보는 실시간 피드" />
  <meta name="theme-color" content="#f2f4f6" />
  <link rel="manifest" href="./manifest.json" />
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
      --text-3: #8b95a1;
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
      --text-3: #78828e;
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
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.03em;
    }

    .brand-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--blue);
      box-shadow: 0 0 0 4px var(--blue-soft);
      animation: livePulse 2.4s ease-in-out infinite;
    }

    @keyframes livePulse {
      0%, 100% { box-shadow: 0 0 0 3px var(--blue-soft); }
      50% { box-shadow: 0 0 0 6px var(--blue-soft); }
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
      font-size: 18px;
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: background 0.14s, transform 0.12s;
    }

    .circle-btn:hover { background: var(--surface); }
    .circle-btn:active { transform: scale(0.9); }
    .circle-btn.is-on { color: var(--blue); background: var(--blue-soft); }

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
      transition: color 0.15s;
    }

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
      flex-shrink: 0;
      overflow: hidden;
      display: grid;
      place-items: center;
      font-size: 20px;
    }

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
      font-size: 13px;
      font-weight: 700;
      color: var(--text-2);
    }

    .progress-top strong { color: var(--blue); }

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
      align-items: flex-start;
      gap: 14px;
      padding: 18px 20px;
      position: relative;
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
    .feed-row.is-done { opacity: 0.42; }
    .feed-row.is-ended { opacity: 0.45; }

    /* Pastel Category Icon / Thumbnail Box */
    .thumb-box {
      width: 48px;
      height: 48px;
      border-radius: 16px;
      background: var(--bg);
      flex-shrink: 0;
      overflow: hidden;
      display: grid;
      place-items: center;
      font-size: 22px;
      margin-top: 2px;
    }

    .thumb-box.tone-tech { background: var(--blue-soft); }
    .thumb-box.tone-gift { background: var(--purple-soft); }
    .thumb-box.tone-free { background: var(--green-soft); }
    .thumb-box.tone-quiz { background: var(--amber-soft); }
    .thumb-box.tone-game { background: var(--chip-bg); }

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
    .reason-pill.neutral { background: var(--chip-bg); color: var(--text-2); }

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
      gap: 14px;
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
      padding: 2px 0;
    }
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

    .empty-box {
      padding: 64px 20px;
      text-align: center;
      color: var(--text-3);
    }

    .empty-box .em { font-size: 36px; margin-bottom: 10px; }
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
      font-size: 18px;
      font-weight: 800;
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
      grid-template-columns: repeat(5, 1fr);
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
      font-size: 20px;
      line-height: 1.1;
      position: relative;
    }

    .mnav-badge {
      position: absolute;
      top: -4px;
      right: -12px;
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
    .btn-full:active { transform: scale(0.97); }
    .btn-full.soft { background: var(--blue-soft); color: var(--blue); }
    .btn-full.gray { background: var(--chip-bg); color: var(--text-2); }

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

      .hero-card {
        margin-top: 10px;
        padding: 18px;
        border-radius: 22px;
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
      }

      .hero-headline { font-size: 18.5px; }
      .hero-cta { width: 100%; height: 44px; border-radius: 14px; font-size: 14.5px; }

      .filter-row { margin: 12px 0 10px; }

      .feed-card { border-radius: 22px; }

      .feed-row {
        padding: 15px 14px;
        gap: 11px;
      }

      .feed-row + .feed-row::before { left: 14px; right: 14px; }
      .feed-row:active { background: var(--surface-press); }

      .thumb-box { width: 44px; height: 44px; border-radius: 14px; font-size: 20px; }
      .row-title { font-size: 14.5px; line-height: 1.38; }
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
          <span class="brand-dot"></span>
          쌀먹 레이더
        </div>
        <div class="header-actions">
          <button class="circle-btn" id="searchToggleBtn" title="검색 (/)" aria-label="검색">🔍</button>
          <button class="circle-btn" id="notifyToggleBtn" title="새 딜 알림 켜기" aria-label="알림">🔔</button>
          <button class="circle-btn" id="settingsOpenBtn" title="키워드·자동입력·동기화 설정" aria-label="설정">⚙️</button>
          <button class="circle-btn" id="themeToggleBtn" title="다크/라이트 전환" aria-label="테마">🌓</button>
        </div>
      </div>

      <div class="search-drawer" id="searchDrawer">
        <div class="search-wrap">
          <input class="search-input" type="search" id="searchInput" placeholder="상품명, 브랜드, 기프티콘, 응모 방식 검색" />
          <button class="search-clear" id="searchClearBtn" aria-label="검색어 지우기">✕</button>
        </div>
      </div>

      <nav class="tab-bar" id="mainTabs">
        <button class="tab-item active" data-tab="tech">IT 초특가<span class="num" id="cntTech">0</span></button>
        <button class="tab-item" data-tab="gifticon">기프티콘<span class="num" id="cntGift">0</span></button>
        <button class="tab-item" data-tab="ssalmeok">쌀먹·혜택<span class="num" id="cntSsal">0</span></button>
        <button class="tab-item" data-tab="all">전체<span class="num" id="cntAll">0</span></button>
        <button class="tab-item" data-tab="game">🎮 게임<span class="num" id="cntGame">0</span></button>
      </nav>
    </div>
  </header>

  <main class="wrap">
    <div class="update-pill" id="updateBanner" onclick="location.reload()">
      <span>새로운 특가·이벤트가 도착했어요</span>
      <span>불러오기 ›</span>
    </div>

    <section class="hero-card" id="heroCard">
      <div class="hero-left">
        <div class="hero-eyebrow" id="heroEyebrow">실시간 감시 · ${updatedKst}</div>
        <div class="hero-headline" id="heroHeadline">지금 <strong>0건</strong>의 혜택을 발견했어요</div>
      </div>
      <button class="hero-cta" id="heroCtaBtn">확인하기</button>
    </section>

    <section class="carousel-section" id="trendingCarousel">
      <div class="carousel-head">
        <span id="carouselTitle">🔥 지금 제일 핫한 딜</span>
        <span style="font-size:11.5px;font-weight:600;color:var(--text-3);">옆으로 넘겨보기 ›</span>
      </div>
      <div class="carousel-track" id="carouselTrack"></div>
    </section>

    <div class="progress-wrap" id="routineProgress">
      <div class="progress-top">
        <span id="routineLabel">오늘 챙긴 혜택</span>
        <strong id="routineCount">0 / 0</strong>
      </div>
      <div class="progress-track"><div class="progress-fill" id="routineFill"></div></div>
    </div>

    <div class="filter-row">
      <div class="chips" id="quickChips"></div>
      <button class="sort-btn" id="sortOpenBtn"><span id="sortLabel">최신순</span> ▾</button>
    </div>

    <section class="feed-card" id="feedList"></section>

    <footer class="foot">
      <span>마지막 갱신 ${updatedKst}</span>
      <span>·</span>
      <button id="sourceSheetBtn">수집 상태</button>
      <span>·</span>
      <button id="sourceFilterBtn">사이트 선택</button>
    </footer>
    <p class="disclosure">
      본 페이지는 공개 커뮤니티의 가격·이벤트 정보를 요약 안내하며, 일부 상품 링크에는 제휴 마케팅(쿠팡 파트너스·알리·아마존 어소시에이트 등) 링크가 포함되어 이에 따른 일정액의 수수료를 제공받을 수 있습니다.
    </p>
  </main>

  <button class="top-fab" id="topFab" aria-label="맨 위로">↑</button>

  <!-- Mobile Auto Bottom Tab Bar -->
  <nav class="mobile-nav" id="mobileTabs" aria-label="모바일 하단 메뉴">
    <button class="mnav-btn active" data-tab="tech">
      <span class="mnav-ico">💻<span class="mnav-badge" id="mCntTech">0</span></span>
      <span class="mnav-label">IT특가</span>
    </button>
    <button class="mnav-btn" data-tab="gifticon">
      <span class="mnav-ico">☕<span class="mnav-badge" id="mCntGift">0</span></span>
      <span class="mnav-label">기프티콘</span>
    </button>
    <button class="mnav-btn" data-tab="ssalmeok">
      <span class="mnav-ico">🎁<span class="mnav-badge" id="mCntSsal">0</span></span>
      <span class="mnav-label">쌀먹</span>
    </button>
    <button class="mnav-btn" data-tab="all">
      <span class="mnav-ico">📋</span>
      <span class="mnav-label">전체</span>
    </button>
    <button class="mnav-btn" data-tab="game">
      <span class="mnav-ico">🎮<span class="mnav-badge" id="mCntGame">0</span></span>
      <span class="mnav-label">게임</span>
    </button>
  </nav>

  <!-- Sort Bottom Sheet -->
  <div class="sheet-backdrop" id="sortSheet">
    <div class="sheet">
      <div class="sheet-handle"></div>
      <div class="sheet-title">정렬 기준</div>
      <div class="sheet-list" id="sortOptions">
        <button class="sheet-item" data-sort="latest"><span>최신순 (방금 뜬 순)</span><span class="check" data-check="latest">✓</span></button>
        <button class="sheet-item" data-sort="bargain"><span>초특가·인기순</span><span class="check" data-check="bargain"></span></button>
        <button class="sheet-item" data-sort="deadline"><span>마감 임박순</span><span class="check" data-check="deadline"></span></button>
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
          <label class="field-label" for="watchKwInput">강조할 관심 키워드 (쉼표로 구분)</label>
          <input class="toss-input" id="watchKwInput" placeholder="예: 에어팟, SSD, 모니터, 스타벅스" />
          <div class="field-help">매칭된 글은 파란 '내 관심' 배지와 함께 최상단에 노출되고 알림이 우선 발송돼요.</div>
        </div>
        <div class="field-group">
          <label class="field-label" for="muteKwInput">숨길(제외) 키워드 (쉼표로 구분)</label>
          <input class="toss-input" id="muteKwInput" placeholder="예: 의자, 리필, 키즈폰" />
          <div class="field-help">불필요한 상품군을 피드에서 자동으로 가려줘요.</div>
        </div>
        <button class="btn-full" id="saveKeywordsBtn">키워드 저장하기</button>
      </div>

      <div class="sheet-pane" id="paneBookmarklet">
        <div class="field-help">확장프로그램 설치 없이 <b>모든 PC 브라우저(크롬·엣지·웨일·사파리)</b>에서 동작해요. 입력 정보는 내 기기에만 저장돼요.</div>
        <div class="field-group">
          <input class="toss-input" id="bmName" placeholder="이름 (예: 홍길동)" autocomplete="off" />
          <input class="toss-input" id="bmPhone" placeholder="휴대폰 번호 (예: 010-1234-5678)" autocomplete="off" />
          <input class="toss-input" id="bmEmail" placeholder="이메일 (예: me@gmail.com)" autocomplete="off" />
        </div>
        <div class="bookmarklet-box">
          <a class="bookmarklet-link" id="bookmarkletLink" href="#" onclick="event.preventDefault();alert('이 버튼을 브라우저 즐겨찾기 바(북마크 바)로 끌어다 놓으세요!');">🌾 응모 채우기</a>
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
          <button class="btn-full" id="copySyncUrlBtn">🔗 내 전용 동기화 링크 복사</button>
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

  <div class="toast" id="toast"></div>

  <script id="radar-data" type="application/json">${embeddedData}</script>
  <script>
    (function () {
      let DATA = JSON.parse(document.getElementById('radar-data').textContent);
      const DONE_KEY = 'ssalmeok_done_v1';
      const STAR_KEY = 'ssalmeok_star_v1';
      const RECENT_KEY = 'ssalmeok_recent_v1';
      const THEME_KEY = 'ssalmeok_theme_v2';
      const NOTIFY_KEY = 'ssalmeok_browser_notify_v1';
      const PREF_KEY = 'ssalmeok_prefs_v1';
      const BM_KEY = 'ssalmeok_bm_profile_v1';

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

      const state = {
        tab: 'tech',
        chip: 'all',
        source: 'all',
        search: '',
        sort: 'latest',
        pageSize: 40,
        done: loadSet(DONE_KEY),
        stars: loadSet(STAR_KEY),
        recent: loadJson(RECENT_KEY, []),
        watch: prefs.watch || [],
        mute: prefs.mute || [],
      };

      function recordRecent(id) {
        if (!id) return;
        state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 30);
        saveJson(RECENT_KEY, state.recent);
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
          if (Array.isArray(parsed.watch)) state.watch = [...new Set([...state.watch, ...parsed.watch])];
          if (Array.isArray(parsed.mute)) state.mute = [...new Set([...state.mute, ...parsed.mute])];
          saveSet(STAR_KEY, state.stars);
          saveSet(DONE_KEY, state.done);
          saveJson(PREF_KEY, { watch: state.watch, mute: state.mute });
          if (!silent) showToast('내 설정(저장함·키워드·완료)을 불러왔어요!');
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

      function matchesWatch(item) {
        if (!state.watch.length) return false;
        const hay = (item.title + ' ' + (item.snippet || '') + ' ' + (item.entryMethodLabel || '')).toLowerCase();
        return state.watch.some((kw) => kw && hay.includes(kw.toLowerCase()));
      }

      function matchesMute(item) {
        if (!state.mute.length) return false;
        const hay = (item.title + ' ' + (item.snippet || '')).toLowerCase();
        return state.mute.some((kw) => kw && hay.includes(kw.toLowerCase()));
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

      const relTime = (iso) => {
        const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
        if (sec < 60) return '방금 전';
        const min = Math.floor(sec / 60);
        if (min < 60) return min + '분 전';
        const hr = Math.floor(min / 60);
        if (hr < 24) return hr + '시간 전';
        return Math.floor(hr / 24) + '일 전';
      };

      // 진짜 "방금 뜬 글": 실제 게시 시각이 현재 기준 2시간(120분) 이내인 글만
      const isNewItem = (item) => {
        const newMs = (DATA.newBadgeMinutes || 120) * 60 * 1000;
        const published = new Date(item.publishedAt).getTime();
        if (Number.isNaN(published)) return false;
        const age = Date.now() - published;
        return age >= -10 * 60 * 1000 && age <= newMs;
      };

      const TECH_CHIPS = [
        { key: 'all', label: '전체 IT' },
        { key: 'ts:audio', label: '🎧 음향·이어폰' },
        { key: 'ts:pc', label: '🖥️ PC·모니터' },
        { key: 'ts:peripheral', label: '⌨️ 키보드·마우스' },
        { key: 'ts:mobile', label: '📱 모바일·충전' },
        { key: 'ts:appliance', label: '🏠 스마트가전' },
        { key: 'shop:쿠팡', label: '쿠팡' },
        { key: 'shop:알리', label: '알리' },
        { key: 'shop:아마존', label: '아마존' },
        { key: 'shop:네이버', label: '네이버' },
        { key: 'under50k', label: '5만원 이하' },
        { key: 'recent', label: '최근 본' },
        { key: 'star', label: '저장함' },
      ];

      const ALL_CHIPS = [
        { key: 'all', label: '전체' },
        { key: 'new', label: '방금 뜬 글' },
        { key: 'shop:쿠팡', label: '쿠팡' },
        { key: 'shop:알리', label: '알리' },
        { key: 'shop:네이버', label: '네이버' },
        { key: 'cat:tech', label: '💻 IT·전자' },
        { key: 'finance', label: '🏦 금융·코인' },
        { key: 'cat:food', label: '🍔 식품·음료' },
        { key: 'cat:life', label: '🛍️ 생활·패션' },
        { key: 'recent', label: '최근 본' },
        { key: 'star', label: '저장함' },
      ];

      const DEFAULT_CHIPS = [
        { key: 'all', label: '전체' },
        { key: 'finance', label: '🏦 금융·코인' },
        { key: 'new', label: '방금 뜬 글' },
        { key: 'free', label: '0원·무료' },
        { key: 'quiz', label: '퀴즈·출첵' },
        { key: 'point', label: '포인트' },
        { key: 'star', label: '저장함' },
        { key: 'undone', label: '안 본 것만' },
      ];

      const GIFTICON_CHIPS = [
        { key: 'all', label: '전체 응모' },
        { key: 'em:form', label: '폼·설문 응모' },
        { key: 'em:insta', label: '인스타 팔로우·댓글' },
        { key: 'em:youtube', label: '유튜브 댓글' },
        { key: 'em:blog', label: '블로그 이웃' },
        { key: 'em:kakao', label: '카톡·리뷰' },
        { key: 'em:app', label: '퀴즈·가입' },
        { key: 'undone', label: '안 본 것만' },
      ];

      function renderChips() {
        const chips =
          state.tab === 'tech'
            ? TECH_CHIPS
            : state.tab === 'gifticon'
              ? GIFTICON_CHIPS
              : state.tab === 'all'
                ? ALL_CHIPS
                : DEFAULT_CHIPS;
        if (!chips.some((c) => c.key === state.chip)) state.chip = 'all';
        const el = document.getElementById('quickChips');
        el.innerHTML = chips.map((c) =>
          '<button class="chip ' + (state.chip === c.key ? 'active' : '') + '" data-chip="' + c.key + '">' + c.label + '</button>'
        ).join('');
      }

      function isLiveItem(item) {
        if (item.isEnded || item.isExpired) return false;
        if (item.deadlineTs && item.deadlineTs > 0 && Date.now() > item.deadlineTs) return false;
        return true;
      }

      function renderHero() {
        const items = (DATA.items || []).filter(isLiveItem);
        const totalTech = items.filter((i) => i.isHotTechDeal && !i.isGame).length;
        const totalGift = items.filter((i) => i.isGifticon).length;
        const totalSsal = items.filter((i) => i.isSsalmeok && !i.isGame).length;
        const totalGame = items.filter((i) => i.isGame).length;

        const techCount = items.filter((i) => i.isHotTechDeal && !i.isGame && !state.done.has(i.id)).length;
        const giftCount = items.filter((i) => i.isGifticon && !state.done.has(i.id)).length;
        const ssalCount = items.filter((i) => i.isSsalmeok && !i.isGame && !state.done.has(i.id)).length;
        const techNewCount = items.filter((i) => i.isHotTechDeal && !i.isGame && isNewItem(i)).length;

        document.getElementById('cntTech').textContent = totalTech;
        document.getElementById('cntGift').textContent = totalGift;
        document.getElementById('cntSsal').textContent = totalSsal;
        document.getElementById('cntAll').textContent = items.length;
        document.getElementById('cntGame').textContent = totalGame;

        document.getElementById('mCntTech').textContent = totalTech;
        document.getElementById('mCntGift').textContent = totalGift;
        document.getElementById('mCntSsal').textContent = totalSsal;
        document.getElementById('mCntGame').textContent = totalGame;

        const headline = document.getElementById('heroHeadline');
        const eyebrow = document.getElementById('heroEyebrow');
        const cta = document.getElementById('heroCtaBtn');

        if (state.tab === 'gifticon') {
          eyebrow.textContent = '응모 방식별 필터 · 자동입력 연동';
          headline.innerHTML = giftCount > 0
            ? '안 받은 기프티콘 <strong>' + giftCount + '개</strong>가 있어요'
            : '오늘 기프티콘을 모두 확인했어요';
          cta.textContent = '5개 한 번에 열기';
          cta.className = 'hero-cta';
          cta.onclick = () => openBatchGifticons(5);
        } else if (state.tab === 'tech') {
          eyebrow.textContent = '키워드 없이 자동 선별 · ' + (DATA.sources || []).length + '개 소스';
          headline.innerHTML = '지금 싼 IT·전자기기 <strong>' + techCount + '건</strong>';
          cta.textContent = state.chip === 'new' ? '전체 보기' : '방금 뜬 글 ' + techNewCount;
          cta.className = 'hero-cta soft';
          cta.onclick = () => {
            state.chip = state.chip === 'new' ? 'all' : 'new';
            renderChips();
            renderHero();
            renderFeed();
          };
        } else if (state.tab === 'ssalmeok') {
          eyebrow.textContent = '금융·코인 · 무료 · 퀴즈 · 포인트';
          headline.innerHTML = '바로 챙길 쌀먹 혜택 <strong>' + ssalCount + '건</strong>';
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
          headline.innerHTML = '🎮 게임 무료·할인 <strong>' + totalGame + '건</strong>';
          cta.textContent = state.chip === 'free' ? '전체 게임' : '무료만 보기';
          cta.className = 'hero-cta soft';
          cta.onclick = () => {
            state.chip = state.chip === 'free' ? 'all' : 'free';
            renderChips();
            renderHero();
            renderFeed();
          };
        } else {
          eyebrow.textContent = '전체 커뮤니티 실시간 피드';
          headline.innerHTML = '총 <strong>' + items.length + '건</strong>의 핫딜이 모여 있어요';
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
          if (state.tab === 'gifticon') return it.isGifticon;
          if (state.tab === 'ssalmeok') return it.isSsalmeok && !it.isGame;
          if (state.tab === 'game') return it.isGame;
          return it.isHotTechDeal || it.isFinance || it.isGifticon;
        });
        pickPool.sort((a, b) => ((b.bargainScore || 0) + (b.ssalmeokScore || 0) + (b.priceBadge ? 20 : 0)) - ((a.bargainScore || 0) + (a.ssalmeokScore || 0) + (a.priceBadge ? 20 : 0)));
        const topCards = pickPool.slice(0, 6);
        if (topCards.length >= 2) {
          carTitle.textContent =
            state.tab === 'gifticon'
              ? '☕ 놓치면 아쉬운 기프티콘 TOP'
              : state.tab === 'ssalmeok'
                ? '🎁 오늘 인기 쌀먹·금융 TOP'
                : state.tab === 'game'
                  ? '🎮 인기 게임 무료·할인'
                  : '🔥 지금 제일 핫한 딜 TOP ' + topCards.length;

          carTrack.innerHTML = topCards.map((it) => {
            const thumb = it.isGame
              ? '🎮'
              : it.thumbnail
                ? '<img src="' + esc(it.thumbnail) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.textContent=\\\'' + esc(it.primaryCategoryEmoji || '⚡') + '\\\'" />'
                : esc(it.primaryCategoryEmoji || '⚡');
            const badgeText = it.priceBadge || (it.isFinance ? '금융·코인' : it.entryMethodLabel || ((it.bargainReasons || [])[0] ? it.bargainReasons[0].replace(/^[^\\s]+\\s*/, '') : '인기'));
            const badgeCls = it.priceBadge ? 'green' : (it.isFinance || it.isGifticon) ? 'blue' : '';
            const shownTitle = it.displayTitle || it.title;
            return (
              '<button class="trend-card" data-peek-id="' + esc(it.id) + '">' +
                '<div class="trend-top">' +
                  '<div class="trend-thumb ' + pickToneClass(it) + '">' + thumb + '</div>' +
                  '<div class="trend-meta">' +
                    '<span class="trend-badge ' + badgeCls + '">' + esc(badgeText) + '</span>' +
                    '<span class="trend-shop">' + esc(it.shopName || it.sourceShort) + ' · ' + esc(relTime(it.publishedAt)) + '</span>' +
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

        // Daily Routine Progress Bar on Gifticon / Ssalmeok tabs
        const progWrap = document.getElementById('routineProgress');
        if (state.tab === 'gifticon' || state.tab === 'ssalmeok') {
          const pool = items.filter((i) => (state.tab === 'gifticon' ? i.isGifticon : (i.isSsalmeok && !i.isGame)));
          const doneNum = pool.filter((i) => state.done.has(i.id)).length;
          const totalNum = pool.length;
          const pct = totalNum > 0 ? Math.round((doneNum / totalNum) * 100) : 0;
          document.getElementById('routineLabel').textContent =
            state.tab === 'gifticon' ? '☕ 오늘 기프티콘 도장깨기' : '🎁 오늘 쌀먹·혜택 도장깨기';
          document.getElementById('routineCount').textContent = doneNum + ' / ' + totalNum + ' (' + pct + '%)';
          document.getElementById('routineFill').style.width = pct + '%';
          progWrap.classList.toggle('show', totalNum > 0);
        } else {
          progWrap.classList.remove('show');
        }
      }

      function openBatchGifticons(limit) {
        const candidates = getFilteredItems().filter((it) => it.isGifticon && !it.isEnded && !state.done.has(it.id));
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
        }
        saveSet(DONE_KEY, state.done);
        renderHero();
        renderFeed();
        showToast(opened < picked.length ? '팝업 차단을 허용하면 한 번에 열려요' : '기프티콘 ' + opened + '개를 새 탭으로 열었어요');
      }

      function getFilteredItems() {
        const q = state.search.trim().toLowerCase();
        let list = (DATA.items || []).filter((item) => {
          if (!isLiveItem(item)) return false;
          if (matchesMute(item)) return false;
          if (state.tab === 'tech' && (!item.isHotTechDeal || item.isGame)) return false;
          if (state.tab === 'gifticon' && !item.isGifticon) return false;
          if (state.tab === 'ssalmeok' && (!item.isSsalmeok || item.isGame)) return false;
          if (state.tab === 'game' && !item.isGame) return false;
          if (state.source !== 'all' && item.sourceId !== state.source) return false;

          if (state.chip === 'new' && !isNewItem(item)) return false;
          if (state.chip === 'star' && !state.stars.has(item.id)) return false;
          if (state.chip === 'recent' && !state.recent.includes(item.id)) return false;
          if (state.chip === 'undone' && state.done.has(item.id)) return false;
          if (state.chip.startsWith('ts:') && item.techSub !== state.chip.slice(3)) return false;
          if (state.chip.startsWith('shop:') && item.shopName !== state.chip.slice(5)) return false;
          if (state.chip === 'under50k' && !(item.priceKrw > 0 && item.priceKrw <= 50000)) return false;
          if (state.chip === 'cat:tech' && !item.isTech) return false;
          if (state.chip === 'cat:food' && item.generalCategory !== 'food') return false;
          if (state.chip === 'cat:life' && item.generalCategory !== 'life') return false;
          if (state.chip === 'em:form' && item.entryMethodGroup !== 'form') return false;
          if (state.chip === 'em:insta' && item.entryMethod !== 'insta') return false;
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

          if (q) {
            const hay = (item.title + ' ' + (item.snippet || '') + ' ' + item.sourceName + ' ' + (item.quickAnswer || '') + ' ' + (item.entryMethodLabel || '')).toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        list.sort((a, b) => {
          // '방금 뜬 글' 필터일 때는 무조건 최신 게시순으로 칼정렬
          if (state.chip === 'new') {
            return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
          }

          const watchDiff = (matchesWatch(b) ? 1 : 0) - (matchesWatch(a) ? 1 : 0);
          if (watchDiff !== 0) return watchDiff;

          if (state.sort === 'deadline') {
            const da = a.deadlineTs || 9e15;
            const db = b.deadlineTs || 9e15;
            if (da !== db) return da - db;
          } else if (state.sort === 'bargain') {
            const sb = (b.bargainScore || 0) + (b.isSsalmeok ? Math.round((b.ssalmeokScore || 0) * 0.4) : 0);
            const sa = (a.bargainScore || 0) + (a.isSsalmeok ? Math.round((a.ssalmeokScore || 0) * 0.4) : 0);
            if (sb !== sa) return sb - sa;
          } else if (state.sort === 'popular') {
            const pb = (b.likes || 0) * 3 + (b.comments || 0);
            const pa = (a.likes || 0) * 3 + (a.comments || 0);
            if (pb !== pa) return pb - pa;
          }
          return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
        });

        return list;
      }

      function pickPrimaryReason(item) {
        if (item.entryMethodLabel && (item.isGifticon || state.tab === 'gifticon' || ['naver-form', 'google-form', 'survey-form', 'insta', 'youtube', 'blog', 'kakao', 'review', 'signup'].includes(item.entryMethod))) {
          const isForm = ['naver-form', 'google-form', 'survey-form'].includes(item.entryMethod);
          return { text: item.entryMethodLabel, cls: isForm ? 'green' : 'blue' };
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
        if (item.isGifticon) return 'tone-gift';
        if (item.isHotTechDeal || item.isTech) return 'tone-tech';
        if (item.primaryCategory === 'free') return 'tone-free';
        if (item.primaryCategory === 'quiz') return 'tone-quiz';
        return '';
      }

      function renderFeed() {
        const container = document.getElementById('feedList');
        const list = getFilteredItems();

        if (!list.length) {
          container.innerHTML =
            '<div class="empty-box">' +
              '<div class="em">🔍</div>' +
              '<div class="t1">조건에 맞는 혜택이 없어요</div>' +
              '<div class="t2">다른 탭을 눌러보거나 필터를 해제해 보세요.</div>' +
            '</div>';
          return;
        }

        const visibleList = list.slice(0, state.pageSize);
        const rowsHtml = visibleList.map((item) => {
          const done = state.done.has(item.id);
          const star = state.stars.has(item.id);
          const isNew = isNewItem(item);
          const reason = pickPrimaryReason(item);
          const directHref = item.entryUrl || item.url;
          const ctaLabel = item.entryUrl
            ? (item.formType === 'shop' ? '사러가기' : '응모하기')
            : (item.isGifticon ? '보러가기' : '보기');
          const ctaIsPrimary = Boolean(item.entryUrl) || item.isGifticon || item.bargainScore >= 48;

          const sourcesText = (item.alsoOn || []).length
            ? item.sourceShort + ' 외 ' + item.alsoOn.length + '곳'
            : item.sourceShort;

          const metaParts = [];
          if (item.shopName) metaParts.push('<span class="shop-dot">' + esc(item.shopName) + '</span>');
          metaParts.push(esc(sourcesText));
          metaParts.push(esc(relTime(item.publishedAt)));
          if (item.comments > 0) metaParts.push('댓글 ' + item.comments);
          if (item.likes > 0) metaParts.push('추천 ' + item.likes);

          const thumbInner = item.isGame
            ? '🎮'
            : item.thumbnail
              ? '<img src="' + esc(item.thumbnail) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.textContent=\\\'' + esc(item.primaryCategoryEmoji || '⚡') + '\\\'" />'
              : esc(item.primaryCategoryEmoji || '⚡');

          const highlightParts = [];
          if (matchesWatch(item)) highlightParts.push('<span class="reason-pill blue">★ 내 관심</span>');
          if (item.priceBadge) highlightParts.push('<span class="reason-pill green">' + esc(item.priceBadge) + '</span>');
          if (item.priceText) {
            highlightParts.push('<span class="price-strong">' + esc(item.priceText) + '</span>');
            if (item.approxKrw) highlightParts.push('<span class="price-approx">(' + esc(item.approxKrw) + ')</span>');
          }
          if (item.isFreeShipping) highlightParts.push('<span class="free-ship-tag">무료배송</span>');
          if (item.priceNote) highlightParts.push('<span class="price-approx">· ' + esc(item.priceNote) + '</span>');
          if (item.techSubLabel && state.tab === 'tech') {
            highlightParts.push('<span class="reason-pill neutral">' + esc(item.techSubLabel) + '</span>');
          }
          if (reason) highlightParts.push('<span class="reason-pill ' + reason.cls + '">' + esc(reason.text) + '</span>');
          if (item.deadline && (!reason || reason.text !== item.deadline)) {
            highlightParts.push('<span class="reason-pill neutral">' + esc(item.deadline) + '</span>');
          }

          return (
            '<article class="feed-row ' + (done ? 'is-done ' : '') + (item.isEnded ? 'is-ended' : '') + '">' +
              '<a class="thumb-box ' + pickToneClass(item) + '" href="' + esc(directHref) + '" target="_blank" rel="noopener noreferrer" data-action="mark-open" data-id="' + esc(item.id) + '">' + thumbInner + '</a>' +
              '<div class="row-content">' +
                '<div class="row-meta">' +
                  (isNew ? '<span class="new-dot">NEW</span><span>·</span>' : '') +
                  metaParts.join('<span>·</span>') +
                '</div>' +
                '<a class="row-title" href="' + esc(item.url) + '" data-action="peek" data-id="' + esc(item.id) + '">' + esc(item.displayTitle || item.title) + '</a>' +
                (highlightParts.length ? '<div class="row-highlight">' + highlightParts.join('') + '</div>' : '') +
                (item.quickAnswer
                  ? '<button class="answer-chip" data-action="copy-ans" data-ans="' + esc(item.quickAnswer) + '">정답: ' + esc(item.quickAnswer) + ' · 복사</button>'
                  : '') +
                '<div class="row-sub-actions">' +
                  '<button class="text-action ' + (done ? 'active' : '') + '" data-action="done" data-id="' + esc(item.id) + '">' + (done ? '✓ 완료함' : '완료 표시') + '</button>' +
                  '<button class="text-action ' + (star ? 'active' : '') + '" data-action="star" data-id="' + esc(item.id) + '">' + (star ? '★ 저장됨' : '☆ 저장') + '</button>' +
                  '<button class="text-action" data-action="share" data-id="' + esc(item.id) + '">공유</button>' +
                  (item.entryUrl ? '<a class="text-action" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">원문 글</a>' : '') +
                '</div>' +
              '</div>' +
              '<div class="row-right">' +
                '<a class="toss-cta ' + (ctaIsPrimary ? 'primary' : '') + '" href="' + esc(directHref) + '" target="_blank" rel="noopener noreferrer" data-action="mark-open" data-id="' + esc(item.id) + '">' + ctaLabel + '</a>' +
              '</div>' +
            '</article>'
          );
        }).join('');

        const moreHtml = list.length > state.pageSize
          ? '<button class="sheet-item" data-action="load-more" style="width:100%;justify-content:center;padding:16px;color:var(--blue);border-top:1px solid var(--divider);">더 보기 (' + visibleList.length + ' / ' + list.length + ')</button>'
          : '';
        container.innerHTML = rowsHtml + moreHtml;
      }

      function switchTab(nextTab) {
        state.tab = nextTab;
        state.chip = 'all';
        state.pageSize = 40;
        document.querySelectorAll('#mainTabs .tab-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === nextTab));
        document.querySelectorAll('#mobileTabs .mnav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === nextTab));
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
        else if (state.search) {
          searchInput.value = '';
          state.search = '';
          searchClear.classList.remove('show');
          renderFeed();
        }
      });

      searchInput.addEventListener('input', (e) => {
        state.search = e.target.value;
        searchClear.classList.toggle('show', state.search.length > 0);
        renderFeed();
      });

      searchClear.addEventListener('click', () => {
        searchInput.value = '';
        state.search = '';
        searchClear.classList.remove('show');
        searchInput.focus();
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

      // Scroll-to-top FAB
      const topFab = document.getElementById('topFab');
      window.addEventListener('scroll', () => {
        topFab.classList.toggle('show', window.scrollY > 360);
      }, { passive: true });
      topFab.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

      // Detail Quick-Peek Bottom Sheet
      const detailSheet = document.getElementById('detailSheet');
      const detailBody = document.getElementById('detailBody');

      function openDetailSheet(id) {
        const item = (DATA.items || []).find((i) => i.id === id);
        if (!item) return;
        recordRecent(id);
        const directHref = item.entryUrl || item.url;
        const primaryLabel = item.entryUrl
          ? (item.entryCta || (item.formType === 'shop' ? '🛒 상품 바로가기' : '🚀 바로 응모하기'))
          : '원문 페이지 열기';
        const done = state.done.has(item.id);
        const star = state.stars.has(item.id);

        const meta = [item.shopName, item.sourceName, relTime(item.publishedAt), item.comments ? '댓글 ' + item.comments : '', item.likes ? '추천 ' + item.likes : '']
          .filter(Boolean)
          .join(' · ');

        const badges = [];
        if (item.techSubLabel) badges.push('<span class="reason-pill neutral">' + esc(item.techSubEmoji + ' ' + item.techSubLabel) + '</span>');
        if (item.entryMethodLabel) badges.push('<span class="reason-pill green">' + esc(item.entryMethodLabel) + '</span>');
        if (item.priceBadge) badges.push('<span class="reason-pill green">' + esc(item.priceBadge) + '</span>');
        if (item.deadline) badges.push('<span class="reason-pill blue">마감 ' + esc(item.deadline) + '</span>');
        (item.bargainReasons || []).forEach((r) => badges.push('<span class="reason-pill">' + esc(r) + '</span>'));

        detailBody.innerHTML =
          '<div class="detail-meta">' + esc(meta) + '</div>' +
          '<div class="detail-title">' + esc(item.title) + '</div>' +
          (badges.length ? '<div class="row-highlight" style="margin-bottom:12px;">' + badges.join('') + '</div>' : '') +
          (item.priceText
            ? '<div class="detail-price-box">' +
                '<div><span class="price-strong" style="font-size:18px;">' + esc(item.priceText) + '</span>' +
                (item.approxKrw ? ' <span class="price-approx">(' + esc(item.approxKrw) + ')</span>' : '') + '</div>' +
                (item.priceNote ? '<span class="price-approx">' + esc(item.priceNote) + '</span>' : '') +
              '</div>'
            : '') +
          (item.quickAnswer
            ? '<button class="answer-chip" style="margin:0 0 12px;" data-dact="copy-ans" data-ans="' + esc(item.quickAnswer) + '">💡 정답: ' + esc(item.quickAnswer) + ' · 탭해서 복사</button>'
            : '') +
          (item.snippet ? '<div class="detail-snippet">' + esc(item.snippet) + '</div>' : '') +
          '<div class="btn-row" style="margin-bottom:8px;">' +
            '<a class="btn-full" href="' + esc(directHref) + '" target="_blank" rel="noopener noreferrer" data-dact="mark-open" data-id="' + esc(item.id) + '">' + esc(primaryLabel) + '</a>' +
          '</div>' +
          '<div class="btn-row">' +
            (item.entryUrl ? '<a class="btn-full gray" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">커뮤니티 원문</a>' : '') +
            '<button class="btn-full soft" data-dact="share" data-id="' + esc(item.id) + '">공유</button>' +
            '<button class="btn-full gray" data-dact="star" data-id="' + esc(item.id) + '">' + (star ? '★ 저장됨' : '☆ 저장') + '</button>' +
            '<button class="btn-full gray" data-dact="done" data-id="' + esc(item.id) + '">' + (done ? '✓ 완료됨' : '완료') + '</button>' +
          '</div>';
        detailSheet.classList.add('open');
      }

      detailSheet.addEventListener('click', (e) => {
        if (e.target === detailSheet) { detailSheet.classList.remove('open'); return; }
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
          renderFeed();
          openDetailSheet(id);
        } else if (act === 'done') {
          if (state.done.has(id)) state.done.delete(id); else state.done.add(id);
          saveSet(DONE_KEY, state.done);
          renderHero();
          renderFeed();
          openDetailSheet(id);
        } else if (act === 'mark-open') {
          state.done.add(id);
          saveSet(DONE_KEY, state.done);
          detailSheet.classList.remove('open');
          setTimeout(() => { renderHero(); renderFeed(); }, 250);
        }
      });

      function shareItemById(id) {
        const item = (DATA.items || []).find((i) => i.id === id);
        if (!item) return;
        const tag = item.isHotTechDeal ? '[IT 초특가]' : item.isGifticon ? '[기프티콘]' : item.isFinance ? '[금융·코인]' : '[쌀먹]';
        const priceBit = item.priceText ? ' (' + item.priceText + (item.approxKrw ? ' / ' + item.approxKrw : '') + ')' : '';
        const link = item.entryUrl || item.url;
        const siteUrl = location.origin && location.origin !== 'null' ? (location.origin + location.pathname) : 'https://irotomokor-jpg.github.io/ssalmeok-radar/';
        const text = tag + ' ' + item.title + priceBit + '\\n바로가기: ' + link + '\\n더 많은 특가: ' + siteUrl;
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

      // Feed item actions
      document.getElementById('feedList').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        const id = btn.dataset.id;

        if (action === 'peek') {
          e.preventDefault();
          openDetailSheet(id);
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
          if (state.done.has(id)) state.done.delete(id); else state.done.add(id);
          saveSet(DONE_KEY, state.done);
          renderHero();
          renderFeed();
        } else if (action === 'star') {
          if (state.stars.has(id)) state.stars.delete(id); else state.stars.add(id);
          saveSet(STAR_KEY, state.stars);
          showToast(state.stars.has(id) ? '저장함에 담았어요' : '저장을 취소했어요');
          renderFeed();
        } else if (action === 'mark-open') {
          recordRecent(id);
          state.done.add(id);
          saveSet(DONE_KEY, state.done);
          setTimeout(() => { renderHero(); renderFeed(); }, 250);
        }
      });

      // Sort Bottom Sheet
      const sortSheet = document.getElementById('sortSheet');
      const SORT_LABELS = { bargain: '추천순', deadline: '마감임박', latest: '최신순', popular: '인기순' };
      document.getElementById('sortOpenBtn').addEventListener('click', () => sortSheet.classList.add('open'));
      sortSheet.addEventListener('click', (e) => {
        if (e.target === sortSheet) { sortSheet.classList.remove('open'); return; }
        const item = e.target.closest('[data-sort]');
        if (!item) return;
        state.sort = item.dataset.sort;
        document.getElementById('sortLabel').textContent = SORT_LABELS[state.sort];
        document.querySelectorAll('[data-check]').forEach((c) => {
          c.textContent = c.dataset.check === state.sort ? '✓' : '';
        });
        sortSheet.classList.remove('open');
        renderFeed();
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
        const fn = "(function(c){var s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set,f=0,d=(c.p||'').replace(/\\\\D/g,'');document.querySelectorAll('input,textarea').forEach(function(el){if(el.disabled||el.readOnly||['hidden','submit','button','checkbox','radio','password','file'].indexOf((el.type||'text').toLowerCase())>-1)return;var box=el.closest('[role=listitem],.question_box,.form-group,tr,li'),ctx=[el.name,el.id,el.placeholder,el.getAttribute('aria-label'),box?box.textContent.slice(0,100):''].join(' '),v='';if(el.type==='email'||/이메일|e-?mail/i.test(ctx))v=c.e;else if(el.type==='tel'||/휴대폰|핸드폰|전화|연락처|phone|mobile/i.test(ctx))v=/없이|숫자만/i.test(ctx)?d:c.p;else if(/성함|성명|이름|응모자|수령인|\\\\bname\\\\b/i.test(ctx)&&!/회사|소속|닉네임/i.test(ctx))v=c.n;if(v){s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.style.boxShadow='0 0 0 2px #3182f6';f++;}});alert(f>0?'🌾 '+f+'개 항목 입력 완료! 개인정보 동의와 제출 버튼을 확인 후 클릭하세요.':'입력할 수 있는 이름/연락처/이메일 칸을 찾지 못했어요.');})(" + cfg + ");";
        return 'javascript:' + encodeURIComponent(fn);
      }

      function refreshBookmarklet() {
        const p = { name: bmName.value.trim(), phone: bmPhone.value.trim(), email: bmEmail.value.trim() };
        saveJson(BM_KEY, p);
        bmLink.setAttribute('href', buildBookmarkletHref(p));
      }

      document.getElementById('settingsOpenBtn').addEventListener('click', () => {
        watchInput.value = state.watch.join(', ');
        muteInput.value = state.mute.join(', ');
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
        saveJson(PREF_KEY, { watch: state.watch, mute: state.mute });
        settingsSheet.classList.remove('open');
        renderHero();
        renderFeed();
        showToast('관심·제외 키워드를 저장했어요');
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
            const res = await fetch('./data.json?t=' + Date.now(), { cache: 'no-store' });
            if (!res.ok) return;
            const latest = await res.json();
            if (latest.updatedAt && latest.updatedAt !== DATA.updatedAt) {
              document.getElementById('updateBanner').classList.add('show');
              if (notifyOn && 'Notification' in window && Notification.permission === 'granted') {
                const fresh = (latest.items || []).filter(
                  (it) => !seenIds.has(it.id) && !it.isEnded && !matchesMute(it) && (matchesWatch(it) || it.isHotTechDeal || it.isGifticon)
                );
                for (const it of fresh.slice(0, 3)) {
                  seenIds.add(it.id);
                  const n = new Notification((it.isHotTechDeal ? 'IT 초특가 · ' : '기프티콘 · ') + it.title, {
                    body: [it.priceText, ...(it.bargainReasons || [])].filter(Boolean).join(' · ') || it.sourceName,
                  });
                  n.onclick = () => window.open(it.entryUrl || it.url, '_blank', 'noopener,noreferrer');
                }
              }
            }
          } catch {}
        }, 5 * 60 * 1000);
      }

      renderChips();
      renderHero();
      renderFeed();

      // Hybrid v3 loader: HTML ships fast (~100KB), full data.json hydrates silently in background
      if (location.protocol.startsWith('http')) {
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.register('./sw.js').catch(() => {});
        }
        if (DATA.isPartial) {
          fetch('./data.json?t=' + Date.now(), { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((full) => {
              if (!full || !Array.isArray(full.items)) return;
              DATA = full;
              full.items.forEach((i) => seenIds.add(i.id));
              renderHero();
              renderFeed();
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
