import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { buildExhibit } from '@three-body/shell/build.mjs';
import { skyPlate } from './sky.mjs';

// The sky plate is baked once and cached; it is independent of the model and interface.
const cache = '.cache/sky.jpg';
await mkdir('.cache', { recursive: true });
if (!((await stat(cache).catch(() => null))?.mtimeMs > (await stat('sky.mjs')).mtimeMs)) {
  await writeFile(cache, skyPlate());
}
if (!process.argv.includes('--sky')) {
  const image = await readFile(cache);
  await buildExhibit({ assets: { SKY_PLATE: `data:image/jpeg;base64,${image.toString('base64')}` } });
}
