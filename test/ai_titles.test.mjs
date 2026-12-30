import test from 'node:test';
import assert from 'node:assert/strict';
import { checkReading, readTitles } from '../src/ai_titles.mjs';

test('제목에 있는 값만 받아들임', () => {
  const t = '[네이버] 무라벨 생수 2L 24개 (9,900원/네멤무배)';
  assert.deepEqual(checkReading(t, { category: 'food', price: 9900, size: 2, unit: 'l', count: 24, condition: '네멤' }),
    { category: 'food', price: 9900, currency: 'KRW', size: 2, unit: 'l', count: 24, condition: '네멤' });
  assert.deepEqual(checkReading(t, { category: 'food', price: 8900, size: 5, unit: 'l', count: 7, condition: '쿠팡와우' }), { category: 'food' });
  assert.equal(checkReading(t, { category: 'water' }), null);
  assert.equal(checkReading('갤럭시 버즈 (12만원)', { category: 'it', price: 120000 }).price, 120000);
  assert.equal(checkReading('닭가슴살 12팩+12팩', { category: 'food', count: 24 }).count, 24);
});

test('답의 순서가 섞이거나 빠져도 번호로 맞춤', async () => {
  const fake = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify([{ n: 2, category: 'it' }]) }] } }] }) });
  const { readings } = await readTitles(['사과 3kg', 'SSD 1TB'], 'test', fake);
  assert.equal(readings[0], null);
  assert.equal(readings[1].category, 'it');
});

test('한도 초과는 상태 코드와 함께 알림', async () => {
  const fake = async () => ({ ok: false, status: 429, json: async () => ({ error: { status: 'RESOURCE_EXHAUSTED', message: 'x' } }) });
  await assert.rejects(readTitles(['a'], 'test', fake), (e) => e.status === 429);
});
