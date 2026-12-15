const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { readFileSync } = require('node:fs');
const db = new DatabaseSync(':memory:');
db.exec(readFileSync('server/migrations/0000_usage.sql', 'utf8'));
const env = {
  DEEPSEEK_API_KEY: crypto.randomUUID(),
  DB: {
    prepare: sql => ({
      bind: (...args) => ({
        first: () => db.prepare(sql).get(...args),
        run: () => db.prepare(sql).run(...args)
      })
    })
  }
};
const origin = 'https://example.test';
const visitor = crypto.randomUUID();
const user = content => ({ role: 'user', content });
const request = (data = {}, headers = {}) =>
  new Request(origin + '/api/chat', {
    method: 'POST',
    headers: { Origin: origin, 'X-Forma': 'chat-v1', 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ visitor, messages: [user('你好')], ...data })
  });
let calls = 0;
const mock = async (url, options) => {
  calls++;
  assert.equal(url, 'https://api.deepseek.com/chat/completions');
  assert.equal(options.redirect, 'manual');
  assert.equal(options.headers.Authorization, 'Bearer ' + env.DEEPSEEK_API_KEY);
  const body = JSON.parse(options.body);
  assert.equal(body.model, 'deepseek-flash');
  assert.equal(body.stream, true);
  assert.equal(body.thinking.type, 'disabled');
  assert.equal(body.messages[0].role, 'system');
  const input = body.messages.at(-1).content;
  if (input === 'busy') return new Response('private provider reply', { status: 429 });
  if (input === 'demo') assert(body.messages[0].content.includes('红色外壳'));
  const parts = new Map([
    ['bad', ['unknown|回答']],
    ['plain', ['回答']],
    ['demo', ['红色外壳。']],
    ['match', ['co', 'lor|红色。']],
    ['long', ['talk|', 'x'.repeat(600)]]
  ]).get(input) || ['ta', 'lk|', '今天', '天气不错。'];
  const delta = content =>
    'data: ' +
    JSON.stringify({
      choices: [{ delta: { content, reasoning_content: 'not for client' } }]
    }) +
    '\r\n\r\n';
  const bytes = new TextEncoder().encode(
    parts.map(delta).join('') + 'data: [DONE]\n\n' + delta('ignored')
  );
  return new Response(
    new ReadableStream({
      start(controller) {
        for (let i = 0; i < bytes.length; i += 7) controller.enqueue(bytes.slice(i, i + 7));
        controller.close();
      }
    }),
    { headers: { 'content-type': 'text/event-stream' } }
  );
};

async function run() {
  const { build } = await import('../scripts/build.mjs');
  await build();
  const worker = (await import('../dist/server/index.js')).default;
  const page = await (await worker.fetch(new Request(origin), env)).text();
  assert(
    page.length > 100 && !page.includes(env.DEEPSEEK_API_KEY) && !page.includes('DEEPSEEK_API_KEY')
  );
  assert(page.includes('const CLOUD_CHAT = true;'));
  const preview = await (await worker.fetch(new Request(origin), {})).text();
  assert(preview.includes('const CLOUD_CHAT = false;'));
  for (const path of ['/.env.local', '/server/worker.js', '/dist/server/index.js', '/api/chat']) {
    assert.equal((await worker.fetch(new Request(origin + path), env)).status, 404);
  }
  const go = (data, headers, bindings = env) => worker.fetch(request(data, headers), bindings);
  assert.equal((await go({}, { Origin: 'https://other.example' })).status, 403);
  assert.equal((await go({}, { 'X-Forma': '' })).status, 403);
  for (const data of [
    { visitor: 'x' },
    { topic: {} },
    { topic: 'invalid|id' },
    { messages: [] },
    { messages: [{ role: 'system', content: 'x' }] },
    { messages: [user('x'.repeat(241))] },
    { messages: [user('a'), user('b'), user('c')] },
    { excess: 'x'.repeat(10000) }
  ])
    assert.equal((await go(data)).status, 400);
  const setup = await go({}, {}, {});
  assert.equal(setup.status, 503);
  assert.deepEqual(await setup.json(), { error: 'setup' });
  assert.equal(calls, 0);

  // Freeze the clock so the per-minute test also works across a minute boundary.
  const now = Date.now();
  Date.now = () => now;
  assert.equal(await (await go()).text(), 'talk|今天天气不错。');
  assert.deepEqual(await (await go({ messages: [user('busy')] })).json(), { error: 'busy' });
  for (let i = 2; i < 12; i++) assert.equal((await go()).status, 200);
  const minute = await go();
  assert.equal(minute.status, 429);
  assert.deepEqual(await minute.json(), { error: 'minute_limit' });
  db.exec("UPDATE forma_usage SET hits=600 WHERE bucket LIKE 'd%'");
  const day = await go({ visitor: crypto.randomUUID() });
  assert.equal(day.status, 429);
  assert.deepEqual(await day.json(), { error: 'day_limit' });
  assert.equal(calls, 12);
  db.exec('DELETE FROM forma_usage');

  // A second product exercises topic routing without depending on the bundled example.
  const fixture = { name: '示例', context: '', facts: { color: '红色外壳' }, guidance: '' };
  const source = readFileSync('server/worker.js', 'utf8').replace(
    '/*PRODUCT_AI*/ null',
    JSON.stringify(fixture)
  );
  const other = (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64')))
    .default;
  const answer = async (content, topic = '') =>
    (await other.fetch(request({ messages: [user(content)], topic }), env)).text();
  assert.equal(await answer('match'), 'color|红色。');
  assert.equal(await answer('demo', 'color'), '红色外壳。');
  assert.equal(await answer('bad'), 'talk|回答');
  assert.equal(await answer('plain'), 'talk|回答');
  assert.equal((await answer('long')).length, 370);
  console.log('API tests passed');
}

const realFetch = globalThis.fetch,
  realNow = Date.now;
globalThis.fetch = mock;
run()
  .catch(error => {
    console.error(error.message.slice(0, 160));
    process.exitCode = 1;
  })
  .finally(() => {
    globalThis.fetch = realFetch;
    Date.now = realNow;
    db.close();
  });
