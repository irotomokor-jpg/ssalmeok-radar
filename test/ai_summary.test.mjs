import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAiSummaries, checkSummary, readPageText } from '../src/ai_summary.mjs';

const reply = (rows) => async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(rows) }] } }] }) });
const page = { body: '삼성카드로 결제하면 무료배송이고 2개 담아야 합니다', comments: '' };

test('본문과 댓글에서 닉네임·연락처·주소를 빼고 꺼냄', () => {
  const html = '<div class="post_article">문의 010-1234-5678 a@b.co.kr https://x.kr/1 쿠폰 받고 구매</div></div><div class="comment_view">@홍길동 님 품절됐네요</div><div class="comment_view">감사합니다</div>';
  assert.deepEqual(readPageText(html, 'clien-jirum'), { body: '문의 쿠폰 받고 구매', comments: '품절됐네요', recent: '품절됐네요' });
});

test('원문에 없는 숫자, 제목 반복, 날짜가 지나면 틀리는 말은 버림', () => {
  const item = { title: '무선 마우스 (21,900원/무료)', priceText: '21,900원' };
  const note = (n) => checkSummary({ note: n, needs: [], effort: 'normal' }, item, page).note;
  assert.equal(note('삼성카드로 결제해야 이 가격'), '삼성카드로 결제해야 이 가격');
  assert.equal(note('5개 담아야 이 가격'), '');
  assert.equal(note('무선 마우스 무료배송'), '');
  assert.equal(note('내일 오전까지 쿠폰 사용'), '');
});

test('새로 연 글만 묻고, 실패해도 멈추지 않음', async () => {
  const items = [{ id: 'a', title: '댓글 이벤트', isGifticon: true, conditions: [] }, { id: 'b', title: '예전 글', aiRead: true, aiNote: '그대로' }];
  const pages = new Map([['a', page], ['b', page]]);
  const got = await applyAiSummaries(items, pages, { key: 'k', fetchImpl: reply([{ n: 1, note: '계정을 팔로우하고 친구를 태그해야', needs: ['팔로우', '없는 값'], effort: 'quick', soldOut: false }]) });
  assert.equal(got.asked, 1);
  assert.equal(items[0].aiNote, '계정을 팔로우하고 친구를 태그해야 해요');
  assert.deepEqual(items[0].conditions, ['팔로우']);
  assert.equal(items[1].aiNote, '그대로');
  const fail = await applyAiSummaries([{ id: 'a', title: 'x' }], pages, { key: 'k', retryMs: 1, fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }) });
  assert.equal(fail.asked, 0);
  assert.match(fail.error, /503/);
});
