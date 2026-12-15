import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { asset, read, loadProduct, selectedProduct } from './product.mjs';

const html = s =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const scriptValue = data => JSON.stringify(data).replaceAll('<', '\\u003c');
const concat = files => files.map(read).join('\n');

function insert(page, marker, value) {
  if (!page.includes(marker)) throw Error('缺少模板标记 ' + marker);
  return page.replace(marker, () => value);
}

function showroom({ product, folder }) {
  const root = 'src/forma/';
  const { brand, model, category, categoryEn, specs } = product;
  const fields = { brand, model, category, categoryEn, height: specs[0][0][1], width: specs[0][1][1] };
  const heading = html(model).replace('-', '<span class="hyphen">-</span>');
  const styles = ['screen', 'views', 'mobile', 'live'].map(name => root + 'styles/' + name + '.css');
  // These classic scripts share the same scope. Keep the session controller last.
  const scripts = [
    'showroom/showroom',
    'showroom/film',
    'showroom/point-cloud',
    'robot/model',
    'experience/dialogue',
    'experience/scenes',
    'robot/software-renderer',
    'robot/stage',
    'experience/voice',
    'experience/session'
  ].map(name => root + name + '.js');
  let layout = insert(
    read(root + 'showroom/layout.html'),
    '<!-- LIVE -->',
    read(root + 'experience/panel.html')
  ).replace(/\{\{(\w+)\}\}/g, (_, key) => (key === 'heading' ? heading : html(fields[key])));
  layout = insert(
    layout,
    '<!-- THREE -->',
    '<script>' + read('third_party/three/three.min.js') + '</script>'
  );
  const licenses = concat(['third_party/fonts/OFL.txt', 'third_party/three/LICENSE.txt']);
  layout = insert(layout, '</body>', '<!--\n' + licenses.replaceAll('--', '—') + '\n-->\n</body>');
  const inline = source =>
    source.replace(/assets\/([\w.-]+\.(?:webp|woff2))/g, (_, file) =>
      asset(file.endsWith('.webp') ? folder + '/images' : 'third_party/fonts', file)
    );
  return { layout: inline(layout), css: inline(concat(styles)), js: inline(concat(scripts)) };
}

function render(input) {
  const { product } = input;
  const { layout, css, js } =
    product.template === 'forma'
      ? showroom(input)
      : {
          layout: read('src/starter/layout.html'),
          css: read('src/starter/styles.css'),
          js: read('src/starter/showcase.js')
        };
  // The static HTML is fully usable offline. Only the Worker can enable /api/chat.
  const app = [
    'const CLOUD_CHAT = false;',
    'const PRODUCT = ' + scriptValue(product) + ';',
    read('src/shared/chat.js'),
    js
  ].join('\n');
  return insert(insert(layout, '/* STYLES */', css), '/* APP */', app);
}

export function build(name = selectedProduct()) {
  const input = loadProduct(name);
  const page = render(input);
  let worker = insert(read('server/worker.js'), '/*PAGE_DATA*/ null', JSON.stringify(page));
  worker = insert(worker, '/*PRODUCT_AI*/ null', JSON.stringify(input.ai));
  const output = new URL('../dist/', import.meta.url);
  mkdirSync(new URL('server/', output), { recursive: true });
  writeFileSync(new URL('index.html', output), page);
  writeFileSync(new URL('server/index.js', output), worker);
  console.log('Built ' + name + ' · ' + Math.round(Buffer.byteLength(page) / 1024) + ' KiB HTML');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
