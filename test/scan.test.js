import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { ARTERIES } from '../src/content/arteries.js';
import { TASKS } from '../src/content/functions.js';
import { REGIONS } from '../src/content/regions.js';
import { WINDOWS } from '../src/content/scans.js';
import { PARTS } from '../src/core/atlas.js';
import { readLink, writeLink } from '../src/core/link.js';
import { makeQuiz, ROUND } from '../src/core/quiz.js';
import { Grid, windowed } from '../src/core/volume.js';

const open = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url));
const grid = new Grid(JSON.parse(open('scans.json')));
const labels = new Uint8Array(gunzipSync(open('labels.bin.gz')));
const PLANES = ['axial', 'coronal', 'sagittal'];

test('pixels and points undo each other in every plane', () => {
  const point = [21, -40, 33];
  for (const plane of PLANES) {
    const [column, row] = grid.toPixel(plane, point);
    assert.deepEqual(grid.toPoint(plane, column, row, point), point);
  }
});

test('a slice holds the same voxels as the volume', () => {
  const point = [21, -40, 3];
  for (const plane of PLANES) {
    const [columns, rows] = grid.shape(plane);
    const picture = grid.slice(labels, plane, point);
    for (let i = 0; i < 400; i++) {
      const column = (i * 37) % columns;
      const row = (i * 53) % rows;
      assert.equal(picture[row * columns + column], labels[grid.at(grid.toPoint(plane, column, row, point))]);
    }
  }
});

test('radiology convention: the patient\u2019s right is on the left of the picture', () => {
  const [columns] = grid.shape('axial');
  for (const plane of ['axial', 'coronal']) {
    const picture = grid.slice(labels, plane, [20, -20, 5]);
    const mean = { left: [0, 0], right: [0, 0] };
    picture.forEach((code, i) => {
      const spot = PARTS[code];
      if (!spot || spot.side === 'mid') return;
      mean[spot.side][0] += i % columns;
      mean[spot.side][1]++;
    });
    assert.ok(mean.right[0] / mean.right[1] < columns / 2 && mean.left[0] / mean.left[1] > columns / 2, plane);
  }
  // Front is up on an axial slice, and to the left on a sagittal one. Top is up.
  assert.ok(grid.toPixel('axial', [0, 50, 0])[1] < grid.toPixel('axial', [0, -50, 0])[1]);
  assert.ok(grid.toPixel('sagittal', [0, 50, 0])[0] < grid.toPixel('sagittal', [0, -50, 0])[0]);
  assert.ok(grid.toPixel('coronal', [0, 0, 60])[1] < grid.toPixel('coronal', [0, 0, -40])[1]);
});

test('CT bytes turn into Hounsfield units, finest where the brain is', () => {
  const units = grid.units();
  assert.equal(units[0], -1000);
  assert.equal(units[255], 2000);
  for (let i = 1; i < 256; i++) assert.ok(units[i] > units[i - 1]);
  const brain = units.findIndex((value) => value >= 40);
  assert.equal(units[brain + 1] - units[brain], 1);
});

test('windows put their level in the middle and clip at the ends', () => {
  for (const [id, window] of Object.entries(WINDOWS)) {
    const { level, width } = window;
    const table = windowed(Float32Array.from([level - width, level, level + width]), window);
    assert.deepEqual([...table], [0, 128, 255], id);
  }
  assert.deepEqual([WINDOWS.brain.width, WINDOWS.brain.level], [80, 40]);
  assert.deepEqual([WINDOWS.subdural.width, WINDOWS.subdural.level], [200, 80]);
  assert.deepEqual([WINDOWS.bone.width, WINDOWS.bone.level], [2800, 600]);
  assert.deepEqual([WINDOWS.stroke.width, WINDOWS.stroke.level], [40, 30]);
});

test('image files carry pixels and nothing else', () => {
  for (const name of ['t1.webp', 'ct.webp']) {
    const file = open(name);
    assert.equal(file.toString('latin1', 0, 4), 'RIFF');
    const chunks = [];
    for (let i = 12; i < file.length; i += 8 + file.readUInt32LE(i + 4) + (file.readUInt32LE(i + 4) % 2)) chunks.push(file.toString('latin1', i, i + 4));
    assert.deepEqual(chunks, ['VP8 '], name);
  }
});

test('a quiz has ten fair questions', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 50; round++) {
    const quiz = makeQuiz(random);
    assert.equal(quiz.length, ROUND);
    for (const { kind, answer, choices } of quiz) {
      if (kind !== 'plane') assert.ok(REGIONS[answer], answer);
      assert.ok(choices.includes(answer));
      assert.equal(new Set(choices).size, choices.length);
    }
  }
});

test('a quiz without the 3D brain asks only about slices', () => {
  const quiz = makeQuiz(Math.random, true);
  assert.equal(quiz.length, ROUND);
  assert.ok(quiz.every(({ kind }) => kind !== 'find'));
  assert.equal(new Set(quiz.map(({ kind, answer }) => kind + answer)).size, ROUND, 'nothing asked twice');
});

test('links open what they were made from, and bad ones are harmless', () => {
  const books = { regions: REGIONS, tasks: TASKS, arteries: ARTERIES };
  for (const view of [{ view: 'explore', part: 'insula', side: 'left' }, { view: 'functions', task: 'read' }, { view: 'blood', artery: 'pca' }, { view: 'scans', scan: 'ct' }]) assert.deepEqual(readLink(writeLink(view), books), view);
  assert.equal(readLink('#nope', books), null);
  assert.deepEqual(readLink('#explore/constructor', books), { view: 'explore' });
  assert.deepEqual(readLink('#functions/__proto__', books), { view: 'functions' });
});
