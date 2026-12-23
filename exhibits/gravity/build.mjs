import { readFile, writeFile, stat } from 'node:fs/promises';
import { build } from 'esbuild';
import { skyPlate } from './sky.mjs';

// All runtime assets, including Three.js, are embedded. file:// and offline
// browsers can open the same document without a module loader or a server.
const cache = 'node_modules/.droplet-sky.jpg';
if ((await stat(cache).catch(() => null))?.mtimeMs > (await stat('sky.mjs')).mtimeMs) {
  // The procedural image is independent of the model and interface.
} else {
  await writeFile(cache, skyPlate());
}
if (!process.argv.includes('--sky')) {
  const [html, css, image, license, js] = await Promise.all([
    readFile('src/exhibit.html', 'utf8'),
    readFile('src/exhibit.css', 'utf8'),
    readFile(cache),
    readFile('node_modules/three/LICENSE', 'utf8'),
    build({ entryPoints: ['src/viewer.mjs'], bundle: true, minify: true, write: false,
      format: 'iife', target: ['chrome100', 'safari16', 'firefox105'], legalComments: 'none' })
  ]);
  const page = html
    .replace('<!-- style -->', () => `<style>${css}</style>`)
    .replace('SKY_PLATE', () => `data:image/jpeg;base64,${image.toString('base64')}`)
    .replace('<!-- viewer -->', () => `<script>/* Three.js\n${license} */\n${js.outputFiles[0].text}</script>`);
  await writeFile('index.html', page);
  console.log(`离线展品 index.html  ·  ${(Buffer.byteLength(page) / 1048576).toFixed(2)} MB`);
}
