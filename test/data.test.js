import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { PARTS, isMidline } from '../src/core/atlas.js';
import { locate } from '../src/core/find.js';
import { mirror, unpack } from '../src/core/mesh.js';
import { anchors, ANCHORS } from '../src/core/routes.js';
import { Grid } from '../src/core/volume.js';
import { REGIONS } from '../src/content/regions.js';
import { TASKS } from '../src/content/functions.js';

const open = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url));
const raw = gunzipSync(open('brain.bin.gz'));
const book = JSON.parse(open('brain.json'));
const pieces = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), book);
const grid = new Grid(JSON.parse(open('scans.json')));
const labels = new Uint8Array(gunzipSync(open('labels.bin.gz')));
const at = (point) => PARTS[labels[grid.at(point)]];

test('every piece has words, and every region has a piece', () => {
  assert.deepEqual(pieces.map(({ name }) => name).sort(), Object.keys(REGIONS).sort());
  assert.equal(pieces.length, 48);
  for (const { name, side } of pieces) assert.equal(side === 'mid', isMidline(name), name);
});

test('shipped pieces are on the right (x above 0) and their mirrors are on the left', () => {
  for (const piece of pieces.filter(({ side }) => side === 'right')) {
    let low = Infinity;
    for (let i = 0; i < piece.positions.length; i += 3) low = Math.min(low, piece.positions[i]);
    assert.ok(low > -1.5, `${piece.name} starts at ${low}`);
    const twin = mirror(piece);
    assert.equal(twin.side, 'left');
    assert.ok(twin.middle[0] < 0, piece.name);
    assert.equal(twin.positions[0], -piece.positions[0]);
  }
});

test('surfaces face outward, mirrored ones too', () => {
  for (const piece of pieces) {
    for (const { positions: p, index } of piece.side === 'mid' ? [piece] : [piece, mirror(piece)]) {
      let volume = 0;
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
        volume += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
      }
      assert.ok(volume > 0, piece.name);
    }
    for (let i = 0; i < piece.normals.length; i += 3) assert.ok(Math.abs(Math.hypot(...piece.normals.subarray(i, i + 3)) - 1) < 1e-3, `${piece.name} normal`);
  }
});

test('the label map keeps right on the right, left on the left', () => {
  assert.equal(labels.length, grid.size[0] * grid.size[1] * grid.size[2]);
  for (const name of Object.keys(REGIONS)) {
    if (isMidline(name)) continue;
    const right = locate(grid, labels, name, 'right').point;
    const left = locate(grid, labels, name, 'left').point;
    assert.ok(right[0] > 0 && left[0] < 0, name);
    assert.ok(Math.abs(right[0] + left[0]) <= 4, `${name} is not symmetric`);
  }
});

test('surfaces and labels agree on where things are', () => {
  for (const { name, middle, side } of pieces) {
    const { point } = locate(grid, labels, name, side === 'mid' ? undefined : 'right');
    const far = Math.hypot(...point.map((value, i) => value - middle[i]));
    assert.ok(far < (name === 'whiteMatter' ? 30 : 20), `${name} is ${far.toFixed(1)} mm off`);
  }
});

test('the parts sit where anatomy says', () => {
  const p = Object.fromEntries(pieces.map((piece) => [piece.name, piece.middle]));
  const [X, Y, Z] = [0, 1, 2];
  assert.ok(p.precentral[Y] > p.postcentral[Y], 'motor strip in front of touch strip');
  assert.ok(p.rostralMiddleFrontal[Y] > p.caudalMiddleFrontal[Y]);
  assert.ok(p.caudalMiddleFrontal[Y] > p.precentral[Y]);
  assert.ok(p.parsOrbitalis[Y] > p.parsTriangularis[Y] && p.parsTriangularis[Y] > p.parsOpercularis[Y]);
  assert.ok(p.superiorTemporal[Z] > p.middleTemporal[Z] && p.middleTemporal[Z] > p.inferiorTemporal[Z]);
  assert.ok(p.cuneus[Z] > p.lingual[Z], 'cuneus above the calcarine, lingual below');
  assert.ok(p.cuneus[Z] > p.pericalcarine[Z] && p.pericalcarine[Z] > p.lingual[Z]);
  assert.ok(p.amygdala[Y] > p.hippocampus[Y], 'amygdala at the front of the hippocampus');
  assert.ok(p.insula[X] > p.putamen[X] && p.putamen[X] > p.pallidum[X] && p.pallidum[X] > p.thalamus[X], 'insula, putamen, pallidum, thalamus from outside in');
  assert.ok(p.thalamus[Z] > p.ventralDiencephalon[Z]);
  assert.ok(p.supramarginal[Y] > p.inferiorParietal[Y]);
  assert.ok(p.rostralAnteriorCingulate[Y] > p.caudalAnteriorCingulate[Y] && p.caudalAnteriorCingulate[Y] > p.posteriorCingulate[Y] && p.posteriorCingulate[Y] > p.isthmusCingulate[Y]);
  assert.ok(p.brainstem[Y] > p.fourthVentricle[Y] && p.fourthVentricle[Y] > p.vermis[Y], 'fourth ventricle between brainstem and cerebellum');
});

test('hand placed route points are inside the region they name, on the side they say', () => {
  for (const task of TASKS) {
    for (const stop of task.stops) {
      if (!ANCHORS[`${task.id}/${stop.part}`]) continue;
      for (const point of anchors(task, stop, {})) {
        // Within 3 mm: the cortex is a thin ribbon.
        let found = false;
        for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) {
          const spot = at([point[0] + x, point[1] + y, point[2] + z]);
          found ||= spot?.part === stop.part && (stop.side === 'mid' || spot.side === (point[0] > 0 ? 'right' : 'left'));
        }
        assert.ok(found, `${task.id}/${stop.part} at ${point}`);
      }
    }
  }
});

test('the packed files stay small', () => {
  const total = ['brain.bin.gz', 't1.webp', 'ct.webp', 'labels.bin.gz'].reduce((sum, name) => sum + open(name).length, 0);
  assert.ok(total < 3.2e6, `${total} bytes`);
});
