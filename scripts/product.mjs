import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

export const read = file => readFileSync(join(root, file), 'utf8');
const json = file => JSON.parse(read(file));

function check(ok, message) {
  if (!ok) throw new Error(message);
}

const formats = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2'
};

export function asset(folder, file) {
  const mime = formats[extname(file).toLowerCase()];
  check(mime && !/[/\\:\x00]/.test(file) && !file.startsWith('.'), '无效的资源文件名 ' + file);
  const data = readFileSync(join(root, folder, file));
  return 'data:' + mime + ';base64,' + data.toString('base64');
}

const nonempty = s => typeof s === 'string' && !!s.trim();
const list = items => Array.isArray(items) && items.length > 0;
const pairs = rows =>
  list(rows) && rows.every(row => Array.isArray(row) && row.length === 2 && row.every(nonempty));

function starter(folder, data) {
  const { template, brand, model, category, tagline, description, accent, specs } = data;
  check([tagline, description].every(nonempty), '请填写 tagline 和 description');
  check(/^#[0-9a-f]{6}$/i.test(accent), 'accent 应为六位十六进制颜色');
  check(pairs(specs), 'specs 需要至少一组名称和值，均为字符串');
  check(list(data.features), '请至少添加一项功能');
  const keys = new Set(['talk']);
  const features = data.features.map(({ id, title, description, image, keywords }, i) => {
    const label = 'features[' + i + '] ';
    check(
      typeof id === 'string' && /^[a-z]{1,12}$/.test(id) && !keys.has(id),
      label + 'id 应为 1 到 12 位不重复的小写字母，保留 talk'
    );
    keys.add(id);
    check([title, description, image].every(nonempty), label + '请填写 title、description 和 image');
    check(list(keywords) && keywords.every(nonempty), label + '请填写至少一个关键词');
    const src = asset(folder + '/images', image);
    check(src.startsWith('data:image/'), label + '需要图片');
    return { id, title, description, keywords, image: src };
  });

  // The same feature IDs drive the slide selector and the server's reply topics.
  const ai = {
    name: brand + ' ' + model,
    context: [category, tagline, description, ...specs.map(row => row.join(' '))].join('\n'),
    facts: Object.fromEntries(features.map(f => [f.id, f.title + '。' + f.description])),
    guidance:
      '用户提到具体功能时选相应编号，页面同步显示该功能图片。问到规格直接回答，使用 talk。不要声称已操作实物。'
  };
  return {
    product: { template, brand, model, category, tagline, description, accent, features, specs },
    ai
  };
}

function forma(folder, data) {
  const { template, brand, model, category, categoryEn, gallery, chapters, captions, specs } = data;
  const tour = json(folder + '/tour.json');
  const ai = json(folder + '/ai.json');
  check(
    nonempty(categoryEn) && gallery?.length === 6 && gallery.every(nonempty),
    'FORMA 需要 categoryEn 和六个图集标题'
  );
  check(
    chapters?.length === 3 &&
      chapters.every(
        c =>
          [c.title, c.label, c.description].every(nonempty) &&
          list(c.metrics) &&
          c.metrics.every(row => row.length === 3 && row.every(v => typeof v === 'string'))
      ),
    'FORMA 需要三个章节，指标分别填写数值、单位和名称'
  );
  check(
    specs?.length === 3 && specs.every(pairs) && specs[0].length >= 2,
    'FORMA 需要三组规格，第一组前两行为高度和肩宽'
  );
  check(captions?.length === 4 && captions.every(nonempty), 'FORMA 需要四个特写标题');
  check([tour.prompts, tour.welcomes, tour.demo].every(list), '请检查 tour.json');
  check(
    [ai.name, ai.context, ai.guidance].every(nonempty) && list(Object.keys(ai.facts)),
    '请检查 ai.json'
  );
  return {
    product: { template, brand, model, category, categoryEn, gallery, chapters, captions, specs, tour },
    ai
  };
}

export function loadProduct(name) {
  check(
    typeof name === 'string' && /^[a-zA-Z0-9_-]+$/.test(name),
    '产品目录只能使用英文字母、数字、短横线和下划线'
  );
  const folder = 'products/' + name;
  const data = json(folder + '/product.json');
  check([data.brand, data.model, data.category].every(nonempty), '请填写 brand、model 和 category');
  check(['starter', 'forma'].includes(data.template), 'template 请选择 starter 或 forma');
  return { folder, ...(data.template === 'starter' ? starter(folder, data) : forma(folder, data)) };
}

export function selectedProduct(args = process.argv.slice(2)) {
  if (!args.length) return json('package.json').config.product;
  check(args.length === 2 && args[0] === '--product', '用法  npm run dev -- --product starter');
  return args[1];
}
