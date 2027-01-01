// Works out what a standard view shows: which pixels of the slice belong to which structure, and where to point.

import { ASPECTS, aspects, capsule, insulaRows, nearest, thirds } from './aspects.js';
import { PARTS } from './atlas.js';

const AXIS = { sagittal: 0, coronal: 1, axial: 2 };
export const axisOf = (plane) => AXIS[plane];

/** The point a view is cut at, as a whole point in the head. */
export function pointOf({ plane, at }) {
  const point = [0, -18, 4];
  point[AXIS[plane]] = at;
  return point;
}

const SIDES = ['right', 'left', 'mid'];

/** White matter that hangs together with the pixel at `seed`. */
function grow(codes, [width, height], seed) {
  const out = new Uint8Array(codes.length);
  const list = [seed];
  while (list.length) {
    const i = list.pop();
    if (out[i] || (codes[i] !== 120 && codes[i] !== 121)) continue;
    out[i] = 1;
    const column = i % width;
    if (column) list.push(i - 1);
    if (column < width - 1) list.push(i + 1);
    if (i >= width) list.push(i - width);
    if (i < width * (height - 1)) list.push(i + width);
  }
  return out;
}

/** The pixel furthest from the edge of a patch, so a line to it lands well inside. */
function heart(patch, width, height) {
  const outside = nearest(Uint8Array.from(patch, (one) => (one ? 0 : 1)), width, height);
  let best = -1;
  for (let i = 0; i < patch.length; i++) if (patch[i] && (best < 0 || outside.far[i] > outside.far[best])) best = i;
  return best < 0 ? null : { at: best, deep: outside.far[best] };
}

/**
 * @returns { codes, which, spots }: the labels of the slice, for every pixel the number of its structure in `find`
 * plus one, and for every structure the points to mark: { index, side, point, deep }.
 * A structure is made of `parts` of the map, of a `region` (the capsule, an ASPECTS region or white matter grown from a
 * seed), of the seam `between` two parts, or it is a single point `on` the slice that the map has no name for.
 */
export function readView(grid, labels, view, isMca) {
  const { plane, find } = view;
  const point = pointOf(view);
  const shape = grid.shape(plane);
  const [width, height] = shape;
  const codes = grid.slice(labels, plane, point);
  const which = new Uint8Array(codes.length);
  const spots = [];
  const where = (i) => grid.toPoint(plane, i % width, Math.floor(i / width), point);
  const pixel = (spot) => {
    const [column, row] = grid.toPixel(plane, spot);
    return row * width + column;
  };
  const sideAt = (i) => {
    const x = where(i)[0];
    return plane === 'sagittal' || Math.abs(x) < 2 ? 'mid' : x > 0 ? 'right' : 'left';
  };

  let scored = null;
  if (view.aspects) {
    const upper = view.aspects === 'upper';
    scored = aspects(codes, shape, 'left', upper, isMca, upper ? thirds(codes, width, isMca) : insulaRows(codes, width));
  }
  find.forEach((one, index) => {
    if (one.on) {
      const [x, y, z] = one.on;
      const both = plane !== 'sagittal' && Math.abs(x) > 1 && !one.single;
      for (const spot of both ? [[x, y, z], [-x, y, z]] : [[x, y, z]]) spots.push({ index, side: sideAt(pixel(spot)), point: spot, deep: 0 });
      return;
    }
    let owned;
    if (one.region === 'capsule') owned = capsule(codes, width, height);
    else if (one.region) owned = one.seed ? grow(codes, shape, pixel(one.seed)) : scored.map((id) => (id === ASPECTS.indexOf(one.region) + 1 ? 1 : 0));
    else if (one.between) {
      const [a, b] = one.between.map((name) => nearest(Uint8Array.from(codes, (code) => (PARTS[code]?.part === name ? 1 : 0)), width, height));
      owned = Uint8Array.from(codes, (code, i) => (a.far[i] <= 1.5 && b.far[i] <= 1.5 ? 1 : 0));
    } else {
      const [low, high] = one.rows ?? [-Infinity, Infinity]; // front to back limits, where the map lumps two things
      owned = Uint8Array.from(codes, (code, i) => (one.parts.includes(PARTS[code]?.part) && where(i)[1] >= low && where(i)[1] <= high ? 1 : 0));
    }
    owned.forEach((mine, i) => mine && !one.between && (which[i] = index + 1));
    // One point on each side, or one in the middle for what sits there.
    const middle = one.middle || plane === 'sagittal';
    for (const side of middle ? ['mid'] : SIDES) {
      if (one.mark) { // the part is larger than what the name means, so the place is given
        const [x, y, z] = one.mark;
        spots.push({ index, side, point: [side === 'left' ? -x : x, y, z], deep: 0 });
        continue;
      }
      const patch = middle ? owned : Uint8Array.from(owned, (mine, i) => (mine && (PARTS[codes[i]]?.side ?? sideAt(i)) === side ? 1 : 0));
      const found = heart(patch, width, height);
      if (found) spots.push({ index, side, point: where(found.at), deep: found.deep });
    }
  });
  return { codes, which, spots, point };
}
