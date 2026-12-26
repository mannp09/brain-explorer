// Fetches the data files. The brain comes first; the scans wait until something needs them.

import { unpack, mirror } from '../core/mesh.js';
import { Grid } from '../core/volume.js';

const at = (name) => new URL(`../../data/${name}`, import.meta.url);

async function get(name) {
  const answer = await fetch(at(name));
  if (!answer.ok) throw new Error(`${name} did not load`);
  return answer;
}

async function unzip(name) {
  const bytes = await (await get(name)).arrayBuffer();
  const head = new Uint8Array(bytes, 0, 2);
  // Some servers unpack .gz files on the way out.
  if (head[0] !== 0x1f || head[1] !== 0x8b) return bytes;
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

export async function loadBrain() {
  const [book, buffer] = await Promise.all([get('brain.json').then((r) => r.json()), unzip('brain.bin.gz')]);
  return unpack(buffer, book).flatMap((piece) => (piece.side === 'mid' ? [piece] : [piece, mirror(piece)]));
}

const once = (make) => {
  let kept;
  return () => (kept ||= make().catch((error) => {
    kept = undefined;
    throw error;
  }));
};

export const loadGrid = once(async () => new Grid(await (await get('scans.json')).json()));
export const loadLabels = once(async () => new Uint8Array(await unzip('labels.bin.gz')));

const loadSheet = (name) => once(async () => {
  const [grid, blob] = await Promise.all([loadGrid(), get(name).then((r) => r.blob())]);
  const image = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.drawImage(image, 0, 0);
  const volume = grid.unsheet(pen.getImageData(0, 0, image.width, image.height).data, image.width);
  image.close();
  canvas.width = canvas.height = 0;
  return volume;
});

export const loadMri = loadSheet('t1.webp');
export const loadCt = loadSheet('ct.webp');
