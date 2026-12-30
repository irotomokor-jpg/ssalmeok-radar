import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAiCategories } from '../src/ai_titles.mjs';

const reply = (rows) => async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(rows) }] } }] }) });
const deal = (title, extra = {}) => ({ title, sourceId: 'ppomppu-hotdeal', generalCategory: 'hotdeal', primaryCategory: 'hotdeal', ...extra });

test('카테고리를 못 정한 글만 한 번 물어보고 번호로 맞춤', async () => {
  const items = [deal('빨래건조대'), deal('사과', { generalCategory: 'food' }), deal('샥즈 오픈런'), deal('서울랜드 이용권')];
  const r = await applyAiCategories(items, { key: 'k', fetchImpl: reply([{ n: 2, category: 'audio' }, { n: 1, category: 'living' }, { n: 3, category: '없는값' }]) });
  assert.deepEqual([r.asked, r.applied], [3, 2]);
  assert.equal(items[0].livingSub, 'etc');
  assert.equal(items[1].aiCat, undefined);
  assert.equal(items[2].techSub, 'audio');
  assert.equal(items[3].aiCat, 'other');
  const again = await applyAiCategories([deal('빨래건조대', { aiCat: 'living' })], { key: 'k', fetchImpl: () => assert.fail('다시 물어봄') });
  assert.equal(again.applied, 1);
});

test('한도 초과나 키가 없을 때도 수집은 계속됨', async () => {
  const items = [deal('빨래건조대')];
  const r = await applyAiCategories(items, { key: 'k', fetchImpl: async () => ({ ok: false, status: 429, json: async () => ({}) }) });
  assert.match(r.error, /429/);
  assert.equal(items[0].generalCategory, 'hotdeal');
  assert.equal((await applyAiCategories(items, { key: '' })).asked, 0);
});
