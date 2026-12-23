#!/usr/bin/env node
// Headless Chrome screenshots of any exhibit or the hall, with scripted steps.
//
//   node shared/shoot.mjs <target> <out.png> [--size 1440x900] [--do "2,#field,@80"] [--motion] [--wait 8000]
//
// target: a page path relative to the repo root, e.g. exhibits/red-coast or index.html?era=earth
// --do:     steps for shared/shot.html (click #id, key, @slider, ^scroll), comma separated
// --motion: keep animations (default emulates prefers-reduced-motion so transitions finish instantly)
// Exits with code 1 when the page reports script or shader errors.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const types = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function shoot(target, out, { size = '1440x900', steps = '', motion = false, wait = 8000 } = {}) {
  const [w, h] = size.split('x').map(Number);
  const server = createServer(async (req, res) => {
    try {
      let file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!file.startsWith(root)) throw new Error('outside');
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
      res.end(await readFile(file));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const { port } = server.address();
  let src = target.replace(/^\/+/, '');
  if (!/\.html(\?|$)/.test(src) && !src.includes('?')) src = src.replace(/\/?$/, '/index.html');
  const url = `http://127.0.0.1:${port}/shared/shot.html?w=${w}&h=${h}&src=${encodeURIComponent('/' + src)}&do=${encodeURIComponent(steps)}`;
  const args = [
    '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars',
    `--window-size=${w},${h}`, `--virtual-time-budget=${wait}`, '--enable-logging=stderr', '--v=0',
    `--screenshot=${resolve(out)}`, ...(motion ? [] : ['--force-prefers-reduced-motion']), url
  ];
  const log = await new Promise((done, fail) => {
    const child = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let text = '';
    child.stderr.on('data', chunk => { text += chunk; });
    child.on('error', fail);
    child.on('close', () => done(text));
  });
  server.close();
  const messages = [...log.matchAll(/SHOT-(\w+) ([^"]*)"/g)].map(m => ({ kind: m[1], text: m[2] }));
  return { out: resolve(out), errors: messages.filter(m => m.kind === 'ERROR').map(m => m.text), done: messages.some(m => m.kind === 'DONE') };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [target, out, ...rest] = process.argv.slice(2);
  if (!target || !out) {
    console.error('用法：node shared/shoot.mjs <exhibits/名称 或 index.html> <输出.png> [--size 1440x900] [--do "2,#field"] [--motion] [--wait 8000]');
    process.exit(2);
  }
  const option = name => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
  const result = await shoot(target, out, {
    size: option('--size'), steps: option('--do') ?? '', motion: rest.includes('--motion'),
    wait: Number(option('--wait') ?? 8000)
  });
  console.log(`截图 ${result.out}${result.done ? '' : '（步骤未全部执行完，可加大 --wait）'}`);
  for (const error of result.errors) console.log(`页面错误：${error}`);
  process.exit(result.errors.length ? 1 : 0);
}
