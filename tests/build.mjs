import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { build } from '../scripts/build.mjs';
import { asset, loadProduct, read, selectedProduct } from '../scripts/product.mjs';

assert.equal(selectedProduct(['--product', 'starter']), 'starter');
assert.throws(() => selectedProduct(['--product']));
assert.throws(() => loadProduct('../server'));
assert.throws(() => asset('products/starter/images', '../product.json'));

for (const name of ['starter', 'forma']) {
  const { product, ai } = loadProduct(name);
  build(name);
  const page = read('dist/index.html');
  const worker = read('dist/server/index.js');
  assert(page.startsWith('<!doctype html>'));
  assert(page.includes('const CLOUD_CHAT = false;'));
  assert(!page.includes('DEEPSEEK_API_KEY'));
  assert(!page.includes('api.deepseek.com'));
  assert(!page.includes(ai.guidance));
  assert(!page.match(/(?:src=["']|url\(["']?)assets\//));
  assert(!worker.includes('/*PRODUCT_AI*/') && !worker.includes('/*PAGE_DATA*/'));
  assert(worker.includes(ai.guidance));
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert(scripts.length);
  for (const [, source] of scripts) new Script(source);

  if (product.template === 'starter') {
    assert.deepEqual(
      Object.keys(ai.facts),
      product.features.map(item => item.id)
    );
    for (const feature of product.features) assert(feature.image.startsWith('data:image/'));
    assert(!page.includes('F01Talk'));
  } else {
    assert(page.includes('data:font/woff2;base64,'));
    assert(page.includes('data:image/webp;base64,'));
    globalThis.window = {};
    await import('../src/forma/experience/dialogue.js');
    await import('../src/forma/experience/scenes.js');
    assert.deepEqual(Object.keys(ai.facts).sort(), Object.keys(window.F01Topics).sort());
    delete globalThis.window;
  }
}
console.log('Build tests passed');
