import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PRODUCTS, STYLE_CATALOG } from './mockData.js';

const root = new URL('../../', import.meta.url);

test('her görsel dosyası var ve hiçbiri tekrar etmiyor', () => {
  const urls = [...PRODUCTS.map((p) => p.imageUrl), ...STYLE_CATALOG.flatMap((s) => s.images.map((i) => i.url))];
  const hashes = urls.map((url) => {
    const file = new URL(`public${url}`, root);
    assert.ok(existsSync(file), url);
    return createHash('sha1').update(readFileSync(file)).digest('hex');
  });
  assert.equal(new Set(hashes).size, urls.length);
});

test('ürün fiyatları veritabanı şemasıyla aynı', () => {
  const sql = readFileSync(new URL('supabase/schema.sql', root), 'utf8');
  for (const p of PRODUCTS) assert.ok(sql.includes(`('${p.id}', '${p.name}', ${p.price})`), p.id);
});
