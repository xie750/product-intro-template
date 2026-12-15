import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

await build();
const { default: worker } = await import('../dist/server/index.js');
const local = fileURLToPath(new URL('../.env.local', import.meta.url));
if (existsSync(local)) process.loadEnvFile(local);
const port = Number(process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT');
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../server/migrations/0000_usage.sql', import.meta.url), 'utf8'));
const env = {
  DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY?.trim(),
  DB: {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return { bind: (...args) => ({ first: () => stmt.get(...args), run: () => stmt.run(...args) }) };
    }
  }
};

const server = createServer(async (req, res) => {
  const host = req.headers.host;
  if (!['127.0.0.1:' + port, 'localhost:' + port].includes(host) || !req.url.startsWith('/')) {
    res.writeHead(403).end();
    return;
  }
  const abort = new AbortController();
  res.on('close', () => {
    if (!res.writableFinished) abort.abort();
  });
  try {
    const headers = new Headers(req.headers);
    headers.set('cf-connecting-ip', req.socket.remoteAddress);
    const request = new Request('http://' + host + req.url, {
      method: req.method,
      headers,
      signal: abort.signal,
      ...(['GET', 'HEAD'].includes(req.method) ? {} : { body: Readable.toWeb(req), duplex: 'half' })
    });
    const response = await worker.fetch(request, env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) await pipeline(Readable.fromWeb(response.body), res);
    else res.end();
  } catch {
    if (!res.headersSent) res.writeHead(500).end();
    else res.destroy();
  }
});
server.on('close', () => db.close());
server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'));
