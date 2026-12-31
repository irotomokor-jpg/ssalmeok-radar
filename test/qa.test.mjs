import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildQaReport } from '../src/qa.mjs';

test('QA 리포트가 금지 링크·잘린 주소·도메인 불일치·기한 초과를 탐지함', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const rep = buildQaReport({
    updatedAt: '2027-01-01T00:00:00Z',
    items: [
      { id: '1', title: '잘린 링크', entryUrl: 'https://shop.example.com/item…' },
      { id: '2', title: '뽐뿌 벨킨 광고', entryUrl: 'https://shop.coupang.com/belkin/123' },
      { id: '3', title: '푸터 링크', entryUrl: 'https://chatgpt.com/' },
      { id: '4', title: '상품바로가기>>> 테스트', entryUrl: 'https://example.com' },
      { id: '5', title: '[쿠팡] 생수', shopName: '쿠팡', entryUrl: 'https://item.gmarket.co.kr/Item?goodscode=1' },
      { id: '6', title: '가격 없는데 배지', priceBadge: '지난 핫딜보다 저렴' },
      { id: '7', title: '기한 지난 글', deadlineTs: now - 7200 * 1000 },
    ],
    endedItems: [{ id: 'e1', title: '종료', endReason: 'ai' }],
  }, now);

  assert.equal(rep.issues.ellipsisUrls.count, 1);
  assert.equal(rep.issues.badCoupangAd.count, 1);
  assert.equal(rep.issues.badFooterLink.count, 1);
  assert.equal(rep.issues.badAnchorText.count, 1);
  assert.equal(rep.issues.domainMismatches.count, 1);
  assert.equal(rep.issues.zeroPriceBadged.count, 1);
  assert.equal(rep.issues.pastDeadlineAlive.count, 1);
  assert.equal(rep.counts.aiEnded, 1);
});

test('실제 docs/data.json에 치명적 링크·표시 오류가 0건임', () => {
  const data = JSON.parse(fs.readFileSync(new URL('../docs/data.json', import.meta.url), 'utf-8'));
  const rep = buildQaReport(data, Date.parse(data.updatedAt) || Date.now());
  assert.equal(rep.issues.ellipsisUrls.count, 0, JSON.stringify(rep.issues.ellipsisUrls.samples));
  assert.equal(rep.issues.badCoupangAd.count, 0, JSON.stringify(rep.issues.badCoupangAd.samples));
  assert.equal(rep.issues.badFooterLink.count, 0, JSON.stringify(rep.issues.badFooterLink.samples));
  assert.equal(rep.issues.badAnchorText.count, 0, JSON.stringify(rep.issues.badAnchorText.samples));
  assert.equal(rep.issues.zeroPriceBadged.count, 0, JSON.stringify(rep.issues.zeroPriceBadged.samples));
  assert.equal(rep.issues.domainMismatches.count, 0, JSON.stringify(rep.issues.domainMismatches.samples));
});
