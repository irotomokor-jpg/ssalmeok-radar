// 실제로 올라왔던 제목으로 가격·배송비·단가·제목 복원 규칙을 확인 (node --test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyItem, isNoiseItem } from '../src/classifier.mjs';
import { applyUnitPrices, computeUnitPrice } from '../src/unit.mjs';
import { deduplicateAndBoost } from '../src/update.mjs';
import { scoreValueRank } from '../src/ranking.mjs';
import { isCutTitle, isFullTitleOf } from '../src/enricher.mjs';

const source = { id: 'ppomppu-main', name: '뽐뿌', shortName: '뽐뿌', type: 'ppomppu' };
const parse = (title) =>
  classifyItem({ id: 't', sourceId: source.id, title, url: 'https://www.ppomppu.co.kr/zboard/view.php?id=ppomppu&no=1', publishedAt: new Date().toISOString() }, source);

test('판매가를 읽음', () => {
  for (const [title, krw] of [
    ['[지마켓] 신라면 5입 (12,900원/무료)', 12900],
    ['[토스] 스트랩 1개(4800/무료)', 4800],
    ['다이렉트게임즈) 용과 같이 세트 (₩3,800)', 3800],
    ['[옥션] 윈터부츠 기획전 44910원/무배', 44910],
    ['[네이버] 닭가슴살 유통기한 임박 (590원/유배)', 590],
  ]) assert.equal(parse(title).priceKrw, krw, title);
  assert.equal(parse('[쿠팡] 전기밥솥 10만원대 부터').priceText, '10만원대');
  assert.equal(parse('[Bestbuy.com] HP Omnibook 5 (499.99/Free)').priceText, '$499.99');
});

test('할인액·상품권·요금제는 판매가가 아님', () => {
  for (const title of [
    '카드 100만원 썼는데도 6만원 할인이 안되네요',
    '기업은행, 구독료 월 최대 4만원 할인 카드 출시',
    '새해 이벤트…5만원권 경품 증정',
    '모니모 신규 가입 고객에 5000원 지급',
    '[KT 마이알뜰폰] 1GB 월990원부터',
  ]) assert.equal(parse(title).priceKrw, 0, title);
});

test('조건부 무료배송을 구분', () => {
  assert.equal(parse('[지마켓] 라면 (9,900원/무료)').isFreeShipping, true);
  assert.equal(parse('[네이버] 홈캠 (34,900원/네멤무배)').isFreeShipping, false);
  assert.equal(parse('[자사몰] 패밀리세일 (1,000원~/3만원이상무배)').shippingText, '3만원 이상 무료배송');
  assert.equal(parse('[옥션] 후리스 집업 (45,000원/3만무배)').isFreeShipping, true);
});

const unit = (title, priceKrw, generalCategory = 'food') => computeUnitPrice({ title, priceKrw, generalCategory });
test('단가 계산', () => {
  assert.equal(unit('[G마켓] 냉동 삼겹살 구이용 3kg (27,200원/무료)', 27200).price, 906.7);
  assert.equal(unit('[네이버] 동원샘물 생수 500ml 60병+20병증정 (14,790원/무료)', 14790).price, 37);
  assert.equal(unit('[지마켓] 3겹화장지27mx30롤 3팩(25,860/무료)', 25860, 'living').price, 106.4);
  assert.equal(unit('[카카오] 유정란 20구(8,800원/무료배송)', 8800).label, '1구당');
});

test('용량이 확실하지 않으면 단가를 내지 않음', () => {
  for (const title of [
    '[지마켓] 라면 골라담기 5종 (12,900원/무료)',
    '[gsshop] 신선 딸기 보관용기 3.7L 2개 (11,900원/무료)',
    '[네이버] 소머리국밥 600g 2팩+나주곰탕 600g 2팩 (14,400원/무료)',
    '[네이버] 사과 5kg (9,900원) 귤 3kg (7,900원)',
  ]) assert.equal(unit(title, 9900), null, title);
});

test('같은 종류 글이 충분할 때만 싸다고 표시', () => {
  const make = (id, krw) => ({ id, title: `[G마켓] 생수 2L 12병 (${krw.toLocaleString()}원/무료)`, priceKrw: krw, generalCategory: 'food', publishedAt: new Date().toISOString() });
  const few = [make('a', 6000), make('b', 12000)];
  applyUnitPrices(few, {});
  assert.equal(few[0].unitCheapPct, undefined);
  const many = [make('a', 6000), ...Array.from({ length: 6 }, (_, i) => make(`n${i}`, 10000))];
  applyUnitPrices(many, {});
  assert.equal(many[0].unitCheapPct, 40);
});

test('잘린 제목 복원', () => {
  assert.ok(isCutTitle('[지마켓] 펩시제로 30캔 +사이다제로 210ml 30캔 (23,900원...'));
  assert.ok(isFullTitleOf('[지마켓] 펩시제로 30캔 +사이다제로 (23,900원/무료)', '[지마켓] 펩시제로 30캔 +사이다제로 (23,900원...'));
  assert.ok(!isFullTitleOf('[종료] [지마켓] 펩시제로 30캔', '[지마켓] 펩시제로 30...'));
});

test('검수에서 찾은 가격 사례', () => {
  for (const [title, krw] of [
    ['[지마켓] 12월 29,900원 특가 점퍼 (19,900원/무료)', 19900],
    ['[지마켓] 1월 특가 9,900원 (9,900원/무료)', 9900],
    ['[하이마트] 냉장고 1,290,000원 (월 107,500원 12개월 무이자)', 1290000],
    ['[지마켓] 신라면 20봉 (12,900원 카드할인/무료)', 12900],
    ['[쿠팡] 모니터 199,000원 쿠폰할인 무배', 199000],
  ]) assert.equal(parse(title).priceKrw, krw, title);
  assert.equal(parse('[자사몰] 양말 (9,900원/1만5천원 이상 무료)').isFreeShipping, false);
  assert.equal(parse('[아이허브] 비타민 $39.99 ($49 이상 무료배송)').shippingText.includes('49원'), false);
  assert.equal(parse('[네이버] 생수 2L 12병 (9,900원/3,000원, 3만원이상 무배)').totalPriceKrw, 12900);
});

test('검수에서 찾은 단가 사례', () => {
  const near = (title, krw, want, cat) => {
    const got = unit(title, krw, cat);
    assert.ok(got && Math.abs(got.price - want) < 1, `${title} → ${got?.price}`);
  };
  near('[지마켓] 햇반 210g 36입 (24,900원/무료)', 24900, 329.4);
  near('[농심몰] 신라면 120g x 40개입 (24,000원)', 24000, 500);
  near('[네이버] 생수 500ml 20병 x 2 (12,000원)', 12000, 60);
  near('[네이버] 생수 2L 6병 x 4 (12,000원)', 12000, 25);
  near('[네이버] 물티슈 100매x10 (9,900원)', 9900, 99, 'living');
  near('[지마켓] 신라면 5입 8번들 (25,000원)', 25000, 625);
  near('[네이버] 생수 2L 12병 (12,000원/무료) 1인 2개 제한', 12000, 50);
  near('[신세계] 야채어묵바 150g(5개입)x10팩(13,900원/무료)', 13900, 926.7);
  near('[카카오톡] 새우까스1kg(20개입) (13,950원/무료)', 13950, 1395);
  assert.equal(unit('국내산 삼겹살 총 1kg x 3세트 (45,000원)', 45000), null);
  assert.notEqual(unit('마스크 대란 KF94 100매 (9,900원)', 9900, 'living')?.unit, '구');
});

test('단가 보정: 총수량 중복·괄호·치수·모델명·등급·범위', () => {
  const near = (title, krw, want, cat, groupKey) => {
    const got = unit(title, krw, cat);
    assert.ok(got && Math.abs(got.price - want) < 1, `${title} → ${got?.price}`);
    if (groupKey) assert.equal(got.group?.key, groupKey, title);
  };
  near('[11번가] 3겹 롤 화장지 30m 30롤 2팩 총60롤 (13,900원/무료)', 13900, 77.2, 'living', 'tissue');
  near('[카카오] HACCP인증 맥반석 구운계란 대란 30+30 총 60구 (15,624원/무료)', 15624, 260.4, 'food', 'egg');
  near('[지마켓] 카누 네스프레소 호환캡슐 10캡슐x4팩 총40캡슐 (17,840원/무료)', 17840, 446, 'food', 'coffeecapsule');
  near('[옥션] 삼양 짜짜로니 20입 (5입 x 4개) (14,700원/무료)', 14700, 735);
  near('[G마켓] 삼양 짜르르 우지 짜장라면 140g 4입 4개 (16봉) (14,250원/무료)', 14250, 636.2, 'food', 'ramen');
  near('[ns몰] 하루야채 데일리 3박스(총 30포) (16,900원/무배)', 16900, 563.3);
  near('[롯데온] 매일두유 99.9 190ml 24+24팩 (23,930원/무료)', 23930, 262.4, 'food', 'milk');
  near('[네이버] 달곰이 아기물티슈 150*200mm 80매 10팩 (9,900원/무료)', 9900, 123.8, 'living', 'wipes');
  near('[롯데온] 지리산 물하나 무라벨 500ml 80페트 (13,700원/무료)', 13700, 34.3, 'food', 'water');
  near('[남도장터] 진도 곱창김 100매 450g (16,080원/무료)', 16080, 3573.3, 'food', 'laver');
  near('[우체국쇼핑] 국내산 손질오징어 1kg(8~12마리) (12,530원/무배)', 12530, 1253);
  near('[G마켓] 어묵만 꼬치어묵 350g x 3봉 총 30개 (9,900원/무배)', 9900, 942.9);
  near('[롯데온] 1++한우 육회 300g 3팩 (47,420원/무료)', 47420, 5268.9, 'food', 'hanwoo');
  near('[11번가] 송병장 핫팩 150G 30개 (11,900원/무료)', 11900, 396.7, 'living', 'hotpack');
  near('[지마켓] 필립스 소닉케어 칫솔모 4개입 HX6014/14 x 2개 (29,900원/무료)', 29900, 3737.5, 'living');
  near('[톡딜] BBQ 오븐구이 닭다리살 300g x 2팩 (9,800원/무배)', 9800, 1633.3);
  // 묶음 수량 누락, 선택형, 가전/용기, 멀티탭은 단가를 내지 않음
  for (const [title, krw, cat] of [
    ['[쿠팡] 코카콜라 제로 무라벨, 370ml (17,750/무료)', 17750, 'food'],
    ['[SK스토아] 무항생제 유정란 60구/40구 (17,992원/무료)', 17992, 'food'],
    ['[토스] 잘풀리는집 키친타월 150매 x2롤(24롤) (11,790원/무료)', 11790, 'living'],
    ['[지그재그] 매직캔 휴지통 21L (53,900원/무료)', 53900, 'living'],
    ['[11번가] 쿠쿠 3L 음식물처리기 (425,690원/무료)', 425690, 'food'],
    ['[11번가] 온플러그 멀티탭 4구 개별스위치 (12,910원/무료)', 12910, 'living'],
  ]) assert.equal(unit(title, krw, cat), null, title);
  // 오분류 방지
  assert.equal(unit('[지마켓] 몽쉘 애플 군위사과 408g 3개 (12,260원/무료)', 12260)?.group?.key, 'snack');
  assert.equal(unit('[토스] 한우물 햄야채 볶음밥 210g 10개 (10,160원/무료)', 10160)?.group, null);
  assert.equal(unit('[네이버] ANF 고양이 간식캔 참치연어 95g 12개 (11,400원/무료)', 11400)?.group, null);
  // 기존에 쌓인 비정상 단가 표본은 자동 정리
  const cleaned = applyUnitPrices([], { tissue: [{ p: 1.3, t: '2026-12-30', i: 'bad' }, { p: 110, t: '2026-12-30', i: 'ok' }] });
  assert.deepEqual(cleaned.tissue.map((s) => s.i), ['ok']);
});

test('같은 딜과 같은 소식을 하나로 묶음', () => {
  const now = new Date().toISOString();
  const list = (rows) => deduplicateAndBoost(rows.map(([sourceId, title, priceKrw = 0], i) => ({ id: `d${i}`, sourceId, sourceShort: sourceId, title, priceKrw, publishedAt: now, url: `https://a.b/${i}` }))).length;
  assert.equal(list([
    ['gnews-brand-it', '기업은행, LG전자 가전 구독료 월 최대 4만원 할인'],
    ['gnews-brand-it', 'IBK기업은행, LG전자 구독 할인 특화 카드 출시…구독료 월 최대 4만 원 청구할인'],
  ]), 1);
  assert.equal(list([
    ['meeco-price', '[카카오] 뷰카 클래식 점보칫솔 10개입 + 시린이 치약 (9,600원/무료배송)', 9600],
    ['dealbada-domestic', '[카카오] 뷰카 점보칫솔 10개입+시린이치약 증정 (9,600원/무배)', 9600],
  ]), 1);
  assert.equal(list([
    ['ppomppu-hotdeal', '[롯데온] 제주 노지 감귤 9kg 대과 (7,920원/무료)', 7920],
    ['ppomppu-hotdeal', '[롯데온] 제주 노지 감귤 대과 3kg (4,600원/무료)', 4600],
  ]), 2);
  // 가격이 다르면 다른 상품, 날마다 나오는 퀴즈는 다른 글
  assert.equal(list([
    ['meeco-price', '[네이버] 머니트리상품권 5만원권 (47,770원/무료배송)', 47770],
    ['meeco-price', '[네이버] 도서문화상품권 5만원권 (46,250원/무료배송)', 46250],
  ]), 2);
  assert.equal(list([['gnews-pay-point', '토스 행운퀴즈 정답 12월 29일 공개'], ['gnews-pay-point', '토스 행운퀴즈 로지텍 정답 12월 30일']]), 2);
});

test('이 상품의 할인율만 표시', () => {
  assert.equal(parse('[스팀] It Takes Two (8,800원, 80% 할인)').discountPct, 80);
  for (const title of ['[네이버] 운동화 30%할인, 39,900원, 무료', '갤럭시 버즈3 - 30% 할인 (99,000원)', '[무신사] 에어포스 30% 쿠폰 할인 (79,000원/무료)']) assert.equal(parse(title).discountPct, 30, title);
  for (const title of [
    '[29CM] 구스 다운 자켓, 팬츠 등 ~51% 할인 (다양/무료)',
    '[29CM] 럭키 쿠폰 최대 90% 할인',
    '삼성카드 해외 결제액 3.5% 할인',
    '[유에스베드] 아울렛 행사(70~50% 할인)',
  ]) assert.equal(parse(title).discountPct, 0, title);
});

test('식품·생활용품 추천 순위', () => {
  const now = Date.now();
  const deal = (extra) => scoreValueRank({ priceKrw: 10000, sourceId: 'ppomppu-hotdeal', publishedAt: new Date(now).toISOString(), ...extra }, now);
  assert.ok(deal({ unitCheapPct: 40 }) > deal({}));
  assert.ok(deal({ likes: 5, comments: 10 }) > deal({ comments: 1 }));
  assert.ok(deal({ sourceId: 'ppomppu-pmarket', comments: 273 }) < deal({}));
  assert.equal(deal({ priceKrw: 0 }), 0);
});

test('스팀이 들어간 가전·식품은 게임이 아님', () => {
  for (const title of [
    '[하이마트몰] 로보락 S10 MAXV ULTRA STEAM 신모델 배송비무료 일반형151/직배수형166',
    '[코인딜] 에어보나 스팀 물걸레 청소기(32,704원)/무료',
    '[지마켓] 스팀 통 닭가슴살 100g 12팩 (28,700원/무료)',
    '스팀다리미 할인 (19,900원/무료)',
    '[쿠팡] 메이플 시럽 250ml (9,900원/무료)',
    '[쿠팡] 벽 스위치 2구 (3,900원/무료)',
  ]) assert.equal(parse(title).isGame, false, title);
  for (const title of [
    '[스팀] It Takes Two (8,800원, 80% 할인)',
    '[기타] 스팀 NBA 2K27 60% 할인 (33,920원)',
    '[다이렉트게임즈] 바이오하자드 RE:4 스팀키 78% 할인 (10,800원/무료)',
    '[네이버] 닌텐도 스위치 2 본체 (648,000원/무료)',
  ]) assert.equal(parse(title).isGame, true, title);
});

test('마스크는 식품이 아님', () => {
  assert.equal(parse('[11번가] 국내산 KF94 황사 방역 새부리형 대형 마스크 100매(6,720원/무배)').generalCategory, 'living');
  assert.equal(parse('[네이버] 로이어 락토 인텐스 베리어 300억 유산균 마스크 3매 (5,900원/무료)').generalCategory, 'fashion');
});

test('질문 글과 깨진 기호 정리', () => {
  for (const title of ['토스 쿠폰으로 혹시 식용유 사신분 멀쩡한가요', '토스 50% 쿠폰이 계속 들어와요. 뭐 살까요? 정보 공유 해요', '하나mg+ 카드 100만원 썼는데도 6만원 할인이 안되네요'])
    assert.equal(isNoiseItem({ sourceId: 'ppomppu-money', title }), true, title);
  for (const title of ['BC 그린카드 7회구입 1만포인트 이벤트', '카카오페이 결제 탭 편의점 2천원 쿠폰 99%(선착순 3만명) 쿠폰 2개 있네요 타겟 가능'])
    assert.equal(isNoiseItem({ sourceId: 'ppomppu-money', title }), false, title);
  assert.equal(classifyItem({ title: '이벤트', snippet: '&amp;lt;특가&amp;gt; A&amp;amp;B&amp;nbsp;쿠폰 &n...' }, {}).snippet, '<특가> A&B 쿠폰');
});

test('[에픽] 무료 배포는 게임, 로봇청소기는 게임이 아님', async () => {
  const { classifyItem } = await import('../src/classifier.mjs');
  const game = (title) => classifyItem({ title, url: 'https://example.com/1', sourceId: 'clien-jirum', publishedAt: new Date().toISOString() }, { id: 'clien-jirum', type: 'hotdeal' }).isGame;
  assert.equal(game("[에픽] Another Crab's Treasure 무료"), true);
  assert.equal(game('[네이버] 에픽 하이 앨범 (15,000원/무료배송)'), false);
  assert.equal(game('[지마켓] 로보락 S9 (890,000원/무료)'), false);
});

test('판매처 오인식(토스터·카카오페이)과 이벤트 지급액 오파싱 방지', async () => {
  const { detectShopName } = await import('../src/classifier.mjs');
  assert.equal(detectShopName('[29CM] 테팔 토스터 굽기조절 토스트기 아스트르 (19,650원/무료)', 'https://www.29cm.co.kr/item/1'), '29CM');
  assert.equal(detectShopName('[롯데온] 끌레도르 아이스크림바 36개 (카카오페이 37,800원/무배)', 'https://www.lotteon.com/p/1'), '롯데온');
  assert.equal(detectShopName('테팔 토스터 2구 토스트기 (19,650원/무료)', ''), '');
  assert.equal(detectShopName('[옥션] 신라면 20봉 (12,900원/무료)', ''), '옥션');

  for (const title of [
    '[커넥트웨이브] 다나와에서 인터넷 가입 상담만 받아도 네이버페이 5천원+최대 52만원',
    'NH 캐시백 4만원 입금됫습니다.',
    '[SKT] 단골 등록하면 네이버페이 5천원~1만원 지급',
    '[넷마블] 하나 나라사랑카드 결제 시 2만원까지 100% 페이백',
  ]) assert.equal(parse(title).priceKrw, 0, title);
  assert.equal(parse('[지마켓] 겨울 니트 최대 30% 할인 12,900원 무배').priceKrw, 12900);
});

test('자동 커밋 판단: 실질 변화 시 즉시, 무변화 시 60분 하트비트만 커밋', async () => {
  const { buildContentDigest, shouldCommitSync } = await import('../src/auto_sync.mjs');
  const d1 = buildContentDigest({ updatedAt: '2027-01-01T00:00:00Z', items: [{ id: 'a', priceKrw: 1000, entryTriedAt: 1 }] });
  const d2 = buildContentDigest({ updatedAt: '2027-01-01T00:10:00Z', items: [{ id: 'a', priceKrw: 1000, entryTriedAt: 999 }] });
  const d3 = buildContentDigest({ updatedAt: '2027-01-01T00:10:00Z', items: [{ id: 'a', priceKrw: 900, entryTriedAt: 999 }] });
  assert.equal(d1, d2);
  assert.notEqual(d1, d3);
  const t0 = 1_700_000_000_000;
  assert.equal(shouldCommitSync({ digest: d2, lastDigest: d1, lastCommitMs: t0, nowMs: t0 + 10 * 60000 }).commit, false);
  assert.equal(shouldCommitSync({ digest: d2, lastDigest: d1, lastCommitMs: t0, nowMs: t0 + 60 * 60000 }).reason, 'heartbeat');
  assert.equal(shouldCommitSync({ digest: d3, lastDigest: d1, lastCommitMs: t0, nowMs: t0 + 5 * 60000 }).reason, 'changed');
});
