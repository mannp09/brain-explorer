// The ten ASPECTS regions, worked out from the label map and not drawn by hand. The caudate, lentiform nucleus
// and insula are parts of the map. The internal capsule is the white matter between the lentiform nucleus and the
// caudate or thalamus. M1 to M6 are middle cerebral artery cortex with the white matter right under it, cut into
// front, middle and back: below, where the insula begins and ends, and above, in thirds.

import { PARTS } from './atlas.js';

export const LOWER = ['C', 'L', 'IC', 'I', 'M1', 'M2', 'M3'];
export const UPPER = ['M4', 'M5', 'M6'];
export const ASPECTS = [...LOWER, ...UPPER];

const OWN = { caudate: 'C', putamen: 'L', pallidum: 'L', insula: 'I' };
const DEPTH = 13; // how far under the cortex an M region reaches, in pixels of a millimeter
const REACH = 11; // the widest a capsule gets from the gray on one side of it
const isWhite = (code) => code === 120 || code === 121;

/** How far every pixel is from the nearest one in `from`, and which one that is. Good to about half a pixel. */
export function nearest(from, width, height) {
  const best = new Int32Array(width * height).fill(-1);
  const far = new Float32Array(width * height).fill(Infinity);
  for (let i = 0; i < best.length; i++) if (from[i]) [best[i], far[i]] = [i, 0];
  const look = (i, column, row, dx, dy) => {
    if (column + dx < 0 || column + dx >= width || row + dy < 0 || row + dy >= height) return;
    const source = best[i + dy * width + dx];
    if (source < 0) return;
    const gap = Math.hypot(column - (source % width), row - Math.floor(source / width));
    if (gap < far[i]) [best[i], far[i]] = [source, gap];
  };
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) for (const [dx, dy] of [[-1, 0], [-1, -1], [0, -1], [1, -1]]) look(row * width + column, column, row, dx, dy);
    for (let column = width - 1; column >= 0; column--) look(row * width + column, column, row, 1, 0);
  }
  for (let row = height - 1; row >= 0; row--) {
    for (let column = width - 1; column >= 0; column--) for (const [dx, dy] of [[1, 0], [1, 1], [0, 1], [-1, 1]]) look(row * width + column, column, row, dx, dy);
    for (let column = 0; column < width; column++) look(row * width + column, column, row, -1, 0);
  }
  return { best, far };
}

/** White matter between the lentiform nucleus and the caudate or thalamus, on both sides of an axial slice. */
export function capsule(codes, width, height) {
  const is = (...names) => Uint8Array.from(codes, (code) => (names.includes(PARTS[code]?.part) ? 1 : 0));
  const lentiform = nearest(is('putamen', 'pallidum'), width, height);
  const inner = nearest(is('caudate', 'thalamus'), width, height);
  const middle = (width - 1) / 2;
  const out = new Uint8Array(codes.length);
  for (let i = 0; i < codes.length; i++) {
    if (!isWhite(codes[i]) || lentiform.far[i] > REACH || inner.far[i] > REACH) continue;
    const across = (at) => Math.abs((at % width) - middle);
    // The lentiform nucleus has to be on the outside of it and the other two on the inside.
    if (across(lentiform.best[i]) > across(i) && across(inner.best[i]) < across(i)) out[i] = 1;
  }
  return out;
}

/** The first and last row of the insula on an axial slice. They split front, middle and back. */
export function insulaRows(codes, width) {
  let first = Infinity;
  let last = -Infinity;
  codes.forEach((code, i) => {
    if (PARTS[code]?.part !== 'insula') return;
    const row = Math.floor(i / width);
    first = Math.min(first, row);
    last = Math.max(last, row);
  });
  return [first, last];
}

/** Where the front and middle thirds of the middle cerebral artery's cortex end on an axial slice above the insula. */
export function thirds(codes, width, isMca) {
  let first = Infinity;
  let last = -Infinity;
  codes.forEach((code, i) => {
    const spot = PARTS[code];
    if (!spot || spot.side === 'mid' || spot.part === 'whiteMatter' || !isMca(spot.part)) return;
    const row = Math.floor(i / width);
    first = Math.min(first, row);
    last = Math.max(last, row);
  });
  return [Math.round(first + (last - first) / 3), Math.round(first + ((last - first) * 2) / 3)];
}

/**
 * Region ids for one half of an axial slice: 0 for none, else the place in ASPECTS plus one.
 * `isMca` says whether the middle cerebral artery is the main supply of a part. `rows` are where the front and the middle end.
 */
export function aspects(codes, [width, height], side, upper, isMca, rows) {
  const out = new Uint8Array(codes.length);
  const put = (i, id) => (out[i] = ASPECTS.indexOf(id) + 1);
  const cortex = Uint8Array.from(codes, (code) => {
    const spot = PARTS[code];
    return spot && spot.side !== 'mid' && spot.part !== 'whiteMatter' ? 1 : 0;
  });
  const near = nearest(cortex, width, height);
  const inner = upper ? null : capsule(codes, width, height);
  const [front, back] = rows;
  for (let i = 0; i < codes.length; i++) {
    const spot = PARTS[codes[i]];
    const row = Math.floor(i / width);
    if (!spot || spot.side !== side) continue;
    if (!upper && OWN[spot.part]) put(i, OWN[spot.part]);
    else if (inner?.[i]) put(i, 'IC');
    else {
      const owner = spot.part === 'whiteMatter' ? (near.far[i] <= DEPTH ? PARTS[codes[near.best[i]]] : null) : spot;
      if (!owner || OWN[owner.part] || !isMca(owner.part)) continue;
      const third = row < front ? 0 : row > back ? 2 : 1;
      put(i, (upper ? UPPER : LOWER.slice(4))[third]);
    }
  }
  return out;
}
