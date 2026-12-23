import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { renderPage } from './page.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const license = new URL('../LICENSE', pathToFileURL(createRequire(import.meta.url).resolve('three')));

// Builds <dir>/index.html: the shared page filled with the exhibit's text, the
// shared + exhibit styles, and one bundled script containing Three.js, the shell
// and the exhibit adapter. Everything is inlined so file:// works offline.
// assets: { PLACEHOLDER: dataUrl } replaced verbatim in the finished page.
export async function buildExhibit({ dir = process.cwd(), assets = {}, out = 'index.html' } = {}) {
  const entry = join(dir, 'src/exhibit.mjs');
  const { default: exhibit } = await import(pathToFileURL(entry));
  const extra = join(dir, 'src/exhibit.css');
  const [shell, css, licenseText, js] = await Promise.all([
    readFile(join(here, 'shell.css'), 'utf8'),
    existsSync(extra) ? readFile(extra, 'utf8') : '',
    readFile(license, 'utf8'),
    build({
      stdin: {
        contents: `import exhibit from ${JSON.stringify(entry)};\nimport { start } from '@three-body/shell/viewer.mjs';\nstart(exhibit);`,
        resolveDir: dir, sourcefile: 'entry.mjs', loader: 'js'
      },
      bundle: true, minify: true, write: false, format: 'iife',
      target: ['chrome100', 'safari16', 'firefox105'], legalComments: 'none'
    })
  ]);
  let html = renderPage(exhibit.text);
  for (const [key, value] of Object.entries(assets)) html = html.split(key).join(value);
  const page = html
    .replace('<!-- style -->', () => `<style>${shell}\n${css}</style>`)
    .replace('<!-- viewer -->', () => `<script>/* Three.js\n${licenseText} */\n${js.outputFiles[0].text}</script>`);
  if (/(?:src|href)="https?:/.test(page)) throw new Error('构建产物引用了外部 http 资源');
  await writeFile(join(dir, out), page);
  console.log(`离线展品 ${out}  ·  ${(Buffer.byteLength(page) / 1048576).toFixed(2)} MB`);
  return page;
}
