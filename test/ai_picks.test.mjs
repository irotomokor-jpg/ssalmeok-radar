import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDailyPicks } from '../src/ai_picks.mjs';

const now = Date.parse('2026-12-31T08:00:00+09:00');
const items = Array.from({ length: 12 }, (_, i) => ({ id: `d${i}`, title: `상품 ${i}`, priceText: '9,900원', bargainRank: 50 - i, isHotTechDeal: i < 6, generalCategory: i < 6 ? 'tech' : 'food', publishedAt: '2026-12-31T05:00:00+09:00' }));
const reply = (rows) => async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(rows) }] } }] }) });
const rows = items.slice(0, 10).map((_, i) => ({ n: i + 1, why: i ? '9,900원에 살 수 있음' : '역대 최저가 상품' }));

test('하루 한 번만 고르고, 근거 없는 최저가 주장은 지움', async () => {
  const got = await makeDailyPicks(items, { date: '2026-12-30', items: [] }, { key: 'k', now, fetchImpl: reply(rows) });
  assert.equal(got.picks.date, '2026-12-31');
  assert.equal(got.picks.items.length, 10);
  assert.equal(got.picks.items[0].why, '');
  assert.equal(got.picks.items[1].why, '9,900원에 살 수 있음');
  const again = await makeDailyPicks(items, got.picks, { key: 'k', now, fetchImpl: async () => assert.fail('다시 묻지 않아야 함') });
  assert.equal(again.made, false);
});

test('아침 7시 전이나 실패했을 때는 어제 추천을 유지', async () => {
  const prev = { date: '2026-12-30', items: [{ id: 'x', why: '' }] };
  const early = await makeDailyPicks(items, prev, { key: 'k', now: now - 3 * 3600 * 1000, fetchImpl: async () => assert.fail() });
  assert.equal(early.picks, prev);
  const fail = await makeDailyPicks(items, prev, { key: 'k', now, retryMs: 1, fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }) });
  assert.equal(fail.picks, prev);
  assert.match(fail.error, /503/);
});
