import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

// All runtime assets, including Three.js, are embedded. file:// and offline
// browsers can open the same document without a module loader or a server.
const [html, css, license, js] = await Promise.all([
  readFile('src/exhibit.html', 'utf8'),
  readFile('src/exhibit.css', 'utf8'),
  readFile('node_modules/three/LICENSE', 'utf8'),
  build({ entryPoints: ['src/viewer.mjs'], bundle: true, minify: true, write: false,
    format: 'iife', target: ['chrome100', 'safari16', 'firefox105'], legalComments: 'none' })
]);
const page = html
  .replace('<!-- style -->', () => `<style>${css}</style>`)
  .replace('<!-- viewer -->', () => `<script>/* Three.js\n${license} */\n${js.outputFiles[0].text}</script>`);
await writeFile('index.html', page);
console.log(`离线展品 index.html  ·  ${(Buffer.byteLength(page) / 1048576).toFixed(2)} MB`);
