import { readFile, writeFile, stat } from 'node:fs/promises';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';

const license = new URL('../LICENSE', `file://${createRequire(import.meta.url).resolve('three')}`);
import { skyPlate } from './sky.mjs';

// All runtime assets, including Three.js, are embedded. file:// and offline
// browsers can open the same document without a module loader or a server.
const cache = '.cache/sky.jpg';
await mkdir('.cache', { recursive: true });
if ((await stat(cache).catch(() => null))?.mtimeMs > (await stat('sky.mjs')).mtimeMs) {
  // The procedural image is independent of the model and interface.
} else {
  await writeFile(cache, skyPlate());
}
if (!process.argv.includes('--sky')) {
  const [html, css, image, licenseText, js] = await Promise.all([
    readFile('src/exhibit.html', 'utf8'),
    readFile('src/exhibit.css', 'utf8'),
    readFile(cache),
    readFile(license, 'utf8'),
    build({ entryPoints: ['src/viewer.mjs'], bundle: true, minify: true, write: false,
      format: 'iife', target: ['chrome100', 'safari16', 'firefox105'], legalComments: 'none' })
  ]);
  const page = html
    .replace('<!-- style -->', () => `<style>${css}</style>`)
    .replace('SKY_PLATE', () => `data:image/jpeg;base64,${image.toString('base64')}`)
    .replace('<!-- viewer -->', () => `<script>/* Three.js\n${licenseText} */\n${js.outputFiles[0].text}</script>`);
  await writeFile('index.html', page);
  console.log(`离线展品 index.html  ·  ${(Buffer.byteLength(page) / 1048576).toFixed(2)} MB`);
}
