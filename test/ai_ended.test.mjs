import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAiEnded, checkVerdict } from '../src/ai_ended.mjs';
import { readPageText } from '../src/ai_summary.mjs';

const answers = (...list) => async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(list.length > 1 ? list.shift() : list[0]) }] } }] }) });
const setup = (recent) => [[{ id: 'a', title: '귤 5kg', comments: 4 }], new Map([['a', { body: '', comments: recent, recent }]])];

test('두 번 모두 끝났다고 할 때만 종료', async () => {
  const [items, pages] = setup('잘 샀어요 / 방금 품절됐네요');
  const row = [{ n: 1, quote: '방금 품절됐네요', state: 'ended' }];
  await applyAiEnded(items, pages, { key: 'k', fetchImpl: answers(row) });
  assert.equal(items[0].isEnded, true);
  assert.equal(items[0].endReason, 'ai');
  const [again] = setup('');
  const got = await applyAiEnded(again, pages, { key: 'k', fetchImpl: answers(row, [{ n: 1, quote: '방금 품절됐네요', state: 'maybe' }]) });
  assert.equal(again[0].isEnded, undefined);
  assert.equal(again[0].endDoubt, true);
  assert.equal(got.doubt, 1);
});

test('가격 인상 댓글만으로는 종료하지 않고, 없는 댓글을 근거로 대면 무시', async () => {
  const [items, pages] = setup('가격이 올랐네요');
  await applyAiEnded(items, pages, { key: 'k', fetchImpl: answers([{ n: 1, quote: '가격이 올랐네요', state: 'ended' }]) });
  assert.equal(items[0].isEnded, undefined);
  assert.equal(items[0].endDoubt, true);
  assert.equal(checkVerdict({ state: 'ended', quote: '전부 품절입니다' }, { recent: '잘 샀어요' }).state, 'open');
});

test('단서가 없으면 묻지 않고, 실패하면 다음에 다시 봄', async () => {
  const [items, pages] = setup('맛있어요');
  await applyAiEnded(items, pages, { key: 'k', fetchImpl: async () => assert.fail('묻지 않아야 함') });
  assert.equal(items[0].endSeen, 4);
  const [next, pages2] = setup('품절인가요');
  const got = await applyAiEnded(next, pages2, { key: 'k', retryMs: 1, fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }) });
  assert.match(got.error, /503/);
  assert.equal(next[0].endSeen, undefined);
});

test('뽐뿌 댓글은 오래된 것부터 읽음', () => {
  const html = `<!--DCM_BODY-->귤<!--/DCM_BODY-->\nvar initialCommentData = ${JSON.stringify({ comments: [{ memo: '방금 품절이네요' }, { memo: '맛있어 보여요' }] })};\n`;
  assert.equal(readPageText(html, 'ppomppu-hotdeal').recent, '맛있어 보여요 / 방금 품절이네요');
});
