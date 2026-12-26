import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { REGIONS } from '../src/content/regions.js';
import { PARTS } from '../src/core/atlas.js';
import { mirror, unpack } from '../src/core/mesh.js';
import { dress, isBuried, seeThrough } from '../src/view/dressing.js';
import { BONE, Painter } from '../src/view/paint.js';
import { Brain, aim } from '../src/view/scene/brain.js';
import { Orbit, VIEWS } from '../src/view/scene/camera.js';
import * as THREE from '../vendor/three/three.module.min.js';

const open = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url));
const raw = gunzipSync(open('brain.bin.gz'));
const pieces = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), JSON.parse(open('brain.json')));
const brain = new Brain(pieces.flatMap((piece) => (piece.side === 'mid' ? [piece] : [piece, mirror(piece)])));
brain.group.updateMatrixWorld(true);

const lookFrom = (view) => {
  const orbit = new Orbit();
  orbit.look(view);
  orbit.tick(1, true);
  return orbit.camera;
};
const pick = ({ name, side }) => ({ view: 'explore', part: name, side, half: 'both', peel: 0, explode: 0, cut: null, glass: null, buried: isBuried(name) });

test('a picked part is in sight, and its dot lands on it and on nothing else', () => {
  for (const part of brain.parts.values()) {
    if (part.name === 'whiteMatter') continue; // it is what is left when the rest is gone, not a thing to point at
    brain.dress(dress(pick(part)));
    const { position } = lookFrom(aim(part.name, part.middle));
    const spot = brain.spot(part, position);
    assert.ok(spot, `${part.name} ${part.side} cannot be seen`);
    const ray = new THREE.Raycaster();
    ray.set(position, spot.clone().applyMatrix4(brain.group.matrixWorld).sub(position).normalize());
    assert.equal(brain.hit(ray)?.part, part, part.name);
  }
});

test('parts tucked away in folds or on the underside turn the outside to glass', () => {
  for (const name of ['lingual', 'entorhinal', 'transverseTemporal', 'insula', 'parahippocampal', 'fusiform', 'vermis']) {
    assert.ok(seeThrough(pick(brain.parts.get(`${name}:left`) ?? brain.parts.get(`${name}:mid`))), name);
  }
  for (const name of ['precentral', 'middleTemporal', 'supramarginal', 'lateralOccipital']) assert.ok(!seeThrough(pick(brain.parts.get(`${name}:left`))), name);
});

test('the putamen steps aside for the globus pallidus', () => {
  brain.dress(dress(pick(brain.parts.get('pallidum:left'))));
  assert.equal(brain.parts.get('putamen:left').look, 'glass');
  assert.equal(brain.parts.get('pallidum:left').look, 'solid');
});

test('from the top, the left of the brain is on your left', () => {
  const camera = lookFrom(VIEWS.top);
  const across = (key) => brain.place(brain.parts.get(key)).project(camera).x;
  assert.ok(across('precentral:left') < 0 && across('precentral:right') > 0);
});

test('the caudate is mostly the territory of the middle cerebral artery', () => {
  assert.equal(REGIONS.caudate.artery, 'mca');
  assert.equal(REGIONS.caudate.shared, 'aca');
});

test('no region color lands on anything as dense as bone', () => {
  globalThis.ImageData ??= class {
    constructor(width, height) {
      Object.assign(this, { width, height, data: new Uint8ClampedArray(width * height * 4) });
    }
  };
  const units = Float32Array.from({ length: 256 }, (_, i) => i * 4 - 200);
  const bone = units.findIndex((value) => value > BONE);
  const code = PARTS.findIndex((spot) => spot?.part === 'fusiform');
  const volume = Uint8Array.of(bone - 1, bone);
  const labels = Uint8Array.of(code, code);
  const grid = { units: () => units, shape: () => [2, 1], high: [1, 1, 1], slice: (from, plane, point, to) => to.set(from) };
  const painter = new Painter(grid, labels);
  painter.color(() => ({ color: '#ff0000', strength: 1 }));
  const { data } = painter.paint(volume, 'bone', 'axial', [0, 0, 0]);
  assert.notEqual(data[0], data[1], 'soft tissue is colored');
  assert.equal(data[4], data[5], 'bone stays gray');
});
