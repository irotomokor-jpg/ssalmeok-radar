import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderHtml } from '../src/renderer.mjs';

test('실제 데이터로 만든 화면의 스크립트에 문법 오류가 없음', () => {
  const data = JSON.parse(fs.readFileSync(new URL('../docs/data.json', import.meta.url), 'utf-8'));
  const scripts = [...renderHtml(data).matchAll(/<script(?![^>]*(?:src=|json))[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length > 0);
  for (const code of scripts) new Function(code);
});
