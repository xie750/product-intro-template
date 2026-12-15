import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProduct, read } from './product.mjs';

const [name, ...extra] = process.argv.slice(2);
if (!name || extra.length || !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(name)) {
  console.error('用法  npm run create -- my-product  （以字母或数字开头，可加入 - 和 _）');
  process.exit(1);
}

// Validate the source before creating anything. Only copy assets referenced by the sample.
loadProduct('starter');
const root = fileURLToPath(new URL('../products/', import.meta.url));
const dest = join(root, name);
const sample = JSON.parse(read('products/starter/product.json'));
try {
  mkdirSync(dest);
} catch (err) {
  if (err.code !== 'EEXIST') throw err;
  console.error('products/' + name + ' 已存在，保留原内容。请换个名称。');
  process.exit(1);
}

mkdirSync(join(dest, 'images'));
copyFileSync(join(root, 'starter/product.json'), join(dest, 'product.json'));
for (const file of new Set(sample.features.map(f => f.image))) {
  copyFileSync(join(root, 'starter/images', file), join(dest, 'images', file));
}
console.log('已创建 products/' + name + '，请编辑 product.json 和 images/。');
console.log('预览  npm run dev -- --product ' + name);
