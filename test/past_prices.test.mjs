import test from 'node:test';
import assert from 'node:assert/strict';
import { addPastDeals, applyPastPrices, isPriceRecord } from '../src/past_prices.mjs';

const make = (id, title, priceKrw, date = '2026-12-31') => ({ id, title, priceKrw, url: `https://example.com/${id}`, generalCategory: 'food', publishedAt: `${date}T03:00:00Z` });
const past = (...items) => addPastDeals({ savedAt: '', deals: [] }, items, Date.parse('2026-12-31T00:00:00Z'));
const answer = (same) => async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify([{ n: 1, same }]) }] } }] }) });
const never = async () => assert.fail('묻지 않아야 함');
const NAME = '[지마켓] 오리온 초코칩쿠키 256g 5개';

test('기록이 세 번 이상, 7일 넘게 쌓였을 때만 최저가라고 표시', async () => {
  const old = [make('a:1', `${NAME} (13,900원/무료)`, 13900, '2026-11-01'), make('a:2', `${NAME} (13,500원/무료)`, 13500, '2026-11-20'), make('a:3', `${NAME} (14,000원/무료)`, 14000, '2026-12-10')];
  const now = make('a:9', `${NAME} (12,880원/무료)`, 12880);
  await applyPastPrices([now], past(...old), { key: 'k', fetchImpl: answer([1, 2, 3]) });
  assert.equal(now.past.length, 3);
  assert.equal(now.priceBadge, '지난 핫딜보다 저렴');
  const few = make('a:8', `${NAME} (12,880원/무료)`, 12880);
  await applyPastPrices([few], past(old[0]), { key: 'k', fetchImpl: answer([1]) });
  assert.equal(few.past.length, 1);
  assert.equal(few.priceBadge, undefined);
});

test('개수가 다른 글, 며칠 전 같은 값으로 올린 글은 비교하지 않음', async () => {
  const now = make('a:9', `${NAME} (12,880원/무료)`, 12880);
  const old = past(make('a:1', '[쿠팡] 오리온 초코칩쿠키 256g 2개 (6,800원/무료)', 6800, '2026-12-01'), make('a:2', `${NAME} (12,880원/무료)`, 12880, '2026-12-30'));
  await applyPastPrices([now], old, { key: 'k', fetchImpl: never });
  assert.deepEqual(now.past, []);
  assert.equal(now.pastChecked, 1);
});

test('Gemini 키가 없으면 확인하지 않은 상태로 둠', async () => {
  const now = make('a:9', `${NAME} (12,880원/무료)`, 12880);
  await applyPastPrices([now], past(make('a:1', `${NAME} (13,900원/무료)`, 13900, '2026-11-01')), { key: '', fetchImpl: never });
  assert.equal(now.pastChecked, undefined);
});

test('값이 여러 개이거나 정해지지 않은 제목은 기록하지 않음', () => {
  assert.equal(isPriceRecord(make('a', '[코인] 충성핫팩 100g 30매(10,680), 히트포스 160g 50매(17,195원)/무료', 17195)), false);
  assert.equal(isPriceRecord(make('a', '[롯데온] 샐러드 1kg (5,840원~/무료)', 5840)), false);
  assert.equal(isPriceRecord(make('a', '[지마켓] 만두 1kg (15,180원/3만무배)', 15180)), true);
  assert.equal(isPriceRecord(make('a', '[네이버] 생수 2L 24개 (5,990/배송비 3,000원)', 5990)), true);
});
