import test from 'node:test';
import assert from 'node:assert/strict';
import { groupSameProducts } from '../src/same_product.mjs';
import { aiDeadline, checkSummary } from '../src/ai_summary.mjs';

const make = (id, title, priceKrw) => ({ id, title, priceKrw, priceText: `${priceKrw}원`, generalCategory: 'food', publishedAt: '2026-12-30T10:00:00Z' });
const yes = async (url, opt) => {
  const count = JSON.parse(opt.body).contents[0].parts[0].text.match(/^\d+\. /gm).length;
  const rows = Array.from({ length: count }, (_, i) => ({ n: i + 1, same: true }));
  return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(rows) }] } }] }) };
};
const never = async () => assert.fail('묻지 않아야 함');

test('같은 상품은 가장 싼 글을 대표로 묶고 다시 묻지 않음', async () => {
  const items = [make('a', '[톡딜] 프레시웰 생수 2리터 24병 (11,800원/무배)', 11800), make('b', '[네이버] 프레시웰 무라벨 생수 2L 24개 (9,900원/무료)', 9900)];
  await groupSameProducts(items, { key: 'k', fetchImpl: yes });
  assert.equal(items[0].groupOf, 'b');
  assert.equal(items[1].groupOf, undefined);
  await groupSameProducts(items, { key: 'k', fetchImpl: never });
  assert.equal(items[0].groupOf, 'b');
});

test('용량이나 개수가 다르면 묻지도 않고 따로 둠', async () => {
  const items = [make('a', '[롯데온] 제주 노지 감귤 9kg (7,920원/무료)', 7920), make('b', '[지마켓] 제주 노지 감귤 3kg (5,900원/무료)', 5900),
    make('c', '[지마켓] 오리온 초코칩쿠키 256g 5개 (12,880원/무료)', 12880), make('d', '[쿠팡] 오리온 초코칩쿠키 256g 2개 (6,800원/무료)', 6800)];
  await groupSameProducts(items, { key: 'k', fetchImpl: never });
  assert.ok(items.every((i) => !i.groupOf));
});

test('마감일은 원문에 적힌 날짜만 씀', () => {
  const item = { title: '댓글 이벤트', publishedAt: '2026-12-30T10:00:00Z' };
  const until = (body, date) => checkSummary({ note: '', needs: [], until: date }, item, { body, comments: '' }).until;
  assert.equal(aiDeadline(until('응모 기간 12월 28일 ~ 1월 10일', '2027-01-10')).deadline, '~1/10');
  assert.equal(until('응모 기간 12.28 ~ 01.10', '2027-01-11'), 0);
  assert.equal(until('소식 1월 10일', '2028-01-10'), 0);
});
