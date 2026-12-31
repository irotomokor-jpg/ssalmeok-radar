import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadUiAssets, renderHtml } from '../src/renderer.mjs';

test('실제 데이터로 만든 화면과 분리된 app.js에 문법 오류가 없음', () => {
  const data = JSON.parse(fs.readFileSync(new URL('../docs/data.json', import.meta.url), 'utf-8'));
  const html = renderHtml(data);
  const { css, js, cssHash, jsHash } = loadUiAssets();
  assert.ok(css.length > 1000);
  assert.ok(js.length > 1000);
  assert.ok(html.includes(`./app.css?v=${cssHash}`));
  assert.ok(html.includes(`./app.js?v=${jsHash}`));
  new Function(js);
  const inlineScripts = [...html.matchAll(/<script(?![^>]*(?:src=|json))[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const code of inlineScripts) new Function(code);
});
