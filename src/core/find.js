// Finds where a part sits in the label map.

import { PARTS } from './atlas.js';

/** The voxel of a part nearest to its middle, and the plane that shows most of it there. */
export function locate(grid, labels, name, side) {
  const wanted = new Set();
  PARTS.forEach((spot, code) => spot?.part === name && (spot.side === 'mid' || !side || spot.side === side) && wanted.add(code));
  const [w, h, n] = grid.size;
  const sum = [0, 0, 0];
  const spots = [];
  for (let k = 0, i = 0; k < n; k++) for (let j = 0; j < h; j++) for (let c = 0; c < w; c++, i++) {
    if (!wanted.has(labels[i])) continue;
    spots.push(i);
    sum[0] += c;
    sum[1] += j;
    sum[2] += k;
  }
  if (!spots.length) return null;
  const middle = sum.map((total) => total / spots.length);
  let best = Infinity;
  let at;
  for (const i of spots) {
    const c = i % w;
    const j = Math.floor(i / w) % h;
    const k = Math.floor(i / (w * h));
    const far = (c - middle[0]) ** 2 + (j - middle[1]) ** 2 + (k - middle[2]) ** 2;
    if (far < best) [best, at] = [far, [c, j, k]];
  }
  const area = { axial: 0, coronal: 0, sagittal: 0 };
  for (const i of spots) {
    if (Math.floor(i / (w * h)) === at[2]) area.axial++;
    if (Math.floor(i / w) % h === at[1]) area.coronal++;
    if (i % w === at[0]) area.sagittal++;
  }
  const plane = Object.keys(area).reduce((a, b) => (area[b] > area[a] ? b : a));
  return { point: [grid.high[0] - at[0], grid.high[1] - at[1], grid.low[2] + at[2]], plane };
}
