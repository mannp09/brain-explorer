// The standard views against the model: does each cut really go through what its page says it shows?

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { REGIONS } from '../src/content/regions.js';
import { SOURCES } from '../src/content/sources.js';
import { WINDOWS } from '../src/content/scans.js';
import { GROUPS, SHOTS } from '../src/content/views.js';
import { ASPECTS, LOWER, UPPER, nearest } from '../src/core/aspects.js';
import { PARTS } from '../src/core/atlas.js';
import { readLink, writeLink } from '../src/core/link.js';
import { mirror, unpack } from '../src/core/mesh.js';
import { axisOf, readView } from '../src/core/standard.js';
import { Grid } from '../src/core/volume.js';
import { ANGLE, COLORS, MATCH, colored } from '../src/view/shots.js';
import { dress } from '../src/view/dressing.js';
import { Brain } from '../src/view/scene/brain.js';
import { Orbit } from '../src/view/scene/camera.js';
import * as THREE from '../vendor/three/three.module.min.js';

const open = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url));
const grid = new Grid(JSON.parse(open('scans.json')));
const labels = new Uint8Array(gunzipSync(open('labels.bin.gz')));
const isMca = (part) => REGIONS[part].artery === 'mca';
const views = Object.fromEntries(SHOTS.map((shot) => [shot.id, { shot, ...readView(grid, labels, shot, isMca) }]));
const count = ({ codes }, ...parts) => codes.reduce((sum, code) => sum + (parts.includes(PARTS[code]?.part) ? 1 : 0), 0);

test('there are 13 views in the order they are read, each with one full reading', () => {
  assert.equal(SHOTS.length, 13);
  assert.equal(new Set(SHOTS.map(({ id }) => id)).size, 13);
  assert.deepEqual([...new Set(SHOTS.map(({ group }) => group))], GROUPS.map(({ id }) => id));
  const head = SHOTS.filter(({ group }) => group === 'head');
  assert.deepEqual(head.map(({ name }) => name), ['Foramen Magnum', 'Posterior Fossa', 'Suprasellar Cistern', 'Midbrain', 'Basal Ganglia', 'Lateral Ventricles', 'Centrum Semiovale', 'Vertex']);
  head.reduce((below, shot) => {
    assert.ok(shot.plane === 'axial' && shot.at > below, `${shot.name} is above the one before it`);
    return shot.at;
  }, -Infinity);
  for (const shot of SHOTS) {
    const { id, scan, window: tone, find, read, measure, write, flags } = shot;
    assert.ok(['ct', 'mri'].includes(scan) && WINDOWS[tone], id);
    for (const key of ['shows', 'hook', 'level', 'taken', 'when', 'next']) assert.ok(shot[key]?.text && shot[key].from.length, `${id} ${key}`);
    for (const key of ['normal', 'finding']) assert.ok(write[key]?.text && write[key].from.length, `${id} write ${key}`);
    assert.ok(read.length >= 3 && read.length <= 6, `${id} read`);
    assert.ok(measure.length >= 1 && measure.length <= 4, `${id} measure`);
    assert.ok(flags.length && flags.every(({ text, from }) => text && from.length), `${id} flags`);
    assert.ok(find.length >= 3 && find.length <= COLORS.length, id);
    for (const old of ['student', 'practicing']) assert.ok(!(old in shot), `${id} still has ${old}`);
  }
});

test('each step to check opens with its subject, asks a question and points at a structure of its view or at none', () => {
  for (const { id, find, read } of SHOTS) {
    for (const { text, find: index } of read) {
      assert.match(text, /^[A-Z][^:?]*: .*\?/, `${id}: ${text}`);
      assert.ok(index === null || (Number.isInteger(index) && index >= 0 && index < find.length), `${id}: ${text} points at ${index}`);
    }
    assert.ok(read.some(({ find: index }) => index !== null), `${id} lights up something`);
  }
});

test('each measurement has a name, a normal value, a value that matters and a published source', () => {
  for (const { id, measure } of SHOTS) for (const { name, normal, alarm, from } of measure) {
    assert.ok(name && normal && alarm, `${id}: ${name}`);
    assert.ok(from.length && from.every((source) => SOURCES[source]), `${id}: ${name} is sourced`);
    assert.ok(from.some((source) => SOURCES[source].kind !== 'Data'), `${id}: ${name} rests on more than our own measurement`);
  }
});

test('the text stays short enough for a narrow panel', () => {
  for (const { id, shows, hook, level, taken, when, read, measure, write, flags, next } of SHOTS) {
    for (const { text } of [shows, hook, level, taken, when, ...read, ...flags]) assert.ok(text.length <= 230, `${id}: ${text.length} letters in ${text}`);
    for (const { text } of [write.normal, write.finding]) assert.ok(text.length <= 280, `${id}: ${text.length} letters in ${text}`);
    for (const { name, normal, alarm } of measure) for (const cell of [name, normal, alarm]) assert.ok(cell.length <= 130, `${id}: ${cell.length} letters in ${cell}`);
    assert.ok(next.text.length <= 460, `${id}: ${next.text.length} letters in next`);
  }
});

test('red flags, reports and what comes next never rest on our own measurement alone', () => {
  for (const { id, flags, next, when, write } of SHOTS) for (const { text, from } of [...flags, next, when, write.normal, write.finding]) {
    assert.ok(from.some((source) => SOURCES[source].kind !== 'Data'), `${id}: ${text}`);
  }
});

test('every cut goes through every structure on its list', () => {
  for (const { shot, spots, which } of Object.values(views)) {
    shot.find.forEach((one, index) => {
      const mine = spots.filter((spot) => spot.index === index);
      assert.ok(mine.length, `${shot.name}: ${one.name}`);
      for (const { point } of mine) assert.equal(point[axisOf(shot.plane)], shot.at, `${one.name} is marked on the slice`);
      if (!one.parts) return;
      for (const part of one.parts) assert.ok(REGIONS[part], part);
      const area = which.reduce((sum, value) => sum + (value === index + 1 ? 1 : 0), 0);
      assert.ok(area >= 20, `${shot.name}: ${one.name} covers ${area} mm\u00b2`);
      for (const { point } of mine) assert.ok(one.parts.includes(PARTS[labels[grid.at(point)]].part), `${one.name} is marked inside itself`);
      if (shot.plane !== 'sagittal' && mine.some(({ side }) => side !== 'mid')) assert.deepEqual(mine.map(({ side }) => side).filter((side) => side !== 'mid').sort(), ['left', 'right'], `${shot.name}: ${one.name} comes in pairs`);
    });
  }
});

test('marks without a part of their own sit in the right kind of tissue', () => {
  const fluid = (code) => !PARTS[code];
  const white = (code) => code === 120 || code === 121;
  const inside = (...parts) => (code) => parts.includes(PARTS[code]?.part);
  const expected = {
    'Cerebellar Tonsil': inside('cerebellum'), 'Middle Cerebellar Peduncle': inside('cerebellum'), 'Hand Knob': inside('precentral'),
    'Pineal Gland': inside('thirdVentricle'), 'Cerebral Aqueduct': inside('fourthVentricle'), Midbrain: inside('ventralDiencephalon', 'brainstem'),
    Pons: inside('brainstem'), Medulla: inside('brainstem'), 'Mammillary Body': inside('opticChiasm', 'ventralDiencephalon'), Pituitary: fluid,
    'Corona Radiata': white, 'Centrum Semiovale': white, 'Corpus Callosum': white,
    'Fluid Around The Medulla': fluid, 'Prepontine Cistern': fluid, 'Suprasellar Cistern': fluid, 'Interpeduncular Cistern': fluid,
    'Ambient Cistern': fluid, 'Quadrigeminal Cistern': fluid, 'Sylvian Fissure': fluid, 'Interhemispheric Fissure': fluid,
  };
  let checked = 0;
  for (const { shot, spots } of Object.values(views)) for (const { index, point } of spots) {
    const one = shot.find[index];
    if (!one.on) continue;
    assert.ok(expected[one.name], one.name);
    assert.ok(expected[one.name](labels[grid.at(point)]), `${shot.name}: ${one.name} at ${point} has label ${labels[grid.at(point)]}`);
    checked++;
  }
  assert.ok(checked > 20);
});

test('each level is told apart by what the page says is there and what is not', () => {
  const { foramen, fossa, suprasellar, ganglia, ventricles, semiovale, vertex, 'aspects-upper': upper, midline, mammillary, hippocampal } = views;
  assert.equal(count(foramen, 'fourthVentricle'), 0);
  assert.ok(count(foramen, 'brainstem') > 50);
  assert.ok(count(fossa, 'fourthVentricle') > 50);
  assert.equal(count(suprasellar, 'thalamus'), 0);
  assert.ok(count(ganglia, 'thalamus') > 300 && count(ganglia, 'caudate') > 100);
  assert.equal(count(ventricles, 'thalamus', 'putamen', 'pallidum'), 0);
  assert.ok(count(ventricles, 'lateralVentricle') > 200);
  assert.equal(count(semiovale, 'lateralVentricle', 'caudate'), 0);
  assert.equal(count(vertex, 'lateralVentricle', 'cingulate', 'supramarginal'), 0);
  assert.equal(count(upper, 'thalamus', 'putamen', 'pallidum'), 0, 'above the ganglia');
  // From front to back: cistern, pons, fourth ventricle, vermis.
  const y = (view, name) => view.spots.find(({ index }) => view.shot.find[index].name === name).point[1];
  assert.ok(y(fossa, 'Prepontine Cistern') > y(fossa, 'Pons') && y(fossa, 'Pons') > y(fossa, 'Fourth Ventricle') && y(fossa, 'Fourth Ventricle') > y(fossa, 'Vermis'));
  // Down the stem.
  const z = (name) => midline.spots.find(({ index }) => midline.shot.find[index].name === name).point[2];
  assert.ok(z('Corpus Callosum') > z('Midbrain') && z('Midbrain') > z('Pons') && z('Pons') > z('Medulla') && z('Pons') > z('Cerebellar Tonsil'));
  assert.ok(hippocampal.shot.at < mammillary.shot.at, 'the hippocampal body is behind the mammillary bodies');
});

test('the patient\u2019s right is on the left of the picture, and front is up or left', () => {
  for (const { shot, spots } of Object.values(views)) {
    const [width] = grid.shape(shot.plane);
    if (shot.plane === 'sagittal') {
      assert.ok(grid.toPixel('sagittal', [1, 60, 0])[0] < grid.toPixel('sagittal', [1, -60, 0])[0], 'front on the left');
      continue;
    }
    for (const { side, point } of spots) {
      if (side === 'mid') continue;
      assert.equal(point[0] > 0, side === 'right');
      assert.equal(grid.toPixel(shot.plane, point)[0] < width / 2, side === 'right', `${shot.name} ${side}`);
    }
  }
  assert.ok(grid.toPixel('axial', [0, 60, 0])[1] < grid.toPixel('axial', [0, -60, 0])[1], 'front on top');
});

const raw = gunzipSync(open('brain.bin.gz'));
const pieces = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), JSON.parse(open('brain.json')));
const brain = new Brain(pieces.flatMap((piece) => (piece.side === 'mid' ? [piece] : [piece, mirror(piece)])));
brain.group.updateMatrixWorld(true);

test('seen with Match The Scan, the cut in the brain has the same sides as the scan', () => {
  for (const { shot, point } of Object.values(views)) {
    const orbit = new Orbit();
    orbit.look(MATCH[shot.plane]);
    orbit.tick(1, true);
    const [width, height] = grid.shape(shot.plane);
    const seen = (column, row) => new THREE.Vector3(...grid.toPoint(shot.plane, column, row, point)).applyMatrix4(brain.group.matrixWorld).project(orbit.camera);
    assert.ok(seen(0, height / 2).x < seen(width, height / 2).x, `${shot.name}: left and right`);
    assert.ok(seen(width / 2, 0).y > seen(width / 2, height).y, `${shot.name}: top and bottom`);
    // The first look at a view keeps left and right as well.
    orbit.look(ANGLE[shot.plane]);
    orbit.tick(1, true);
    assert.ok(seen(0, height / 2).x < seen(width, height / 2).x, `${shot.name}: first look`);
  }
});

test('slicing open from either side keeps one half and only one', () => {
  const part = { layer: 'none' };
  brain.slice('axial', [0, 0, 4]);
  assert.ok(brain.keeps(part, { x: 0, y: 0, z: 0 }) && !brain.keeps(part, { x: 0, y: 0, z: 9 }));
  brain.slice('axial', [0, 0, 4], true, true);
  assert.ok(!brain.keeps(part, { x: 0, y: 0, z: 0 }) && brain.keeps(part, { x: 0, y: 0, z: 9 }));
  assert.equal(brain.rest.value.z, -brain.cut.value.z, 'the glass is the other half');
  brain.slice(null);
  assert.ok(brain.keeps(part, { x: 0, y: 0, z: 80 }));
});

test('the glass brain shows the structures of the view and no other solid part', () => {
  for (const shot of SHOTS) {
    const named = colored(shot);
    brain.dress(dress({ view: 'views', open: 'glass', found: null, colored: named }));
    for (const part of brain.parts.values()) assert.equal(part.look === 'solid', part.name in named, `${shot.name}: ${part.name}`);
  }
});

test('ASPECTS has its ten regions, seven on the lower level and three on the upper', () => {
  assert.equal(ASPECTS.length, 10);
  const regions = (id) => views[id].shot.find.map(({ region }) => region).filter((region) => ASPECTS.includes(region));
  assert.deepEqual(regions('aspects-lower'), LOWER);
  assert.deepEqual(regions('aspects-upper'), UPPER);
  assert.deepEqual(LOWER, ['C', 'L', 'IC', 'I', 'M1', 'M2', 'M3']);
  assert.deepEqual(UPPER, ['M4', 'M5', 'M6']);
  const gap = views['aspects-upper'].shot.at - views['aspects-lower'].shot.at;
  assert.ok(gap >= 18 && gap <= 24, `about 2 cm apart, here ${gap} mm`);
});

test('the ASPECTS regions sit where the method puts them', () => {
  const rows = {};
  for (const id of ['aspects-lower', 'aspects-upper']) {
    const { shot, which, codes } = views[id];
    const [width] = grid.shape('axial');
    shot.find.forEach(({ region }, index) => {
      if (!ASPECTS.includes(region)) return;
      const at = [...which.keys()].filter((i) => which[i] === index + 1);
      assert.ok(at.length > 100, `${region}: ${at.length} mm\u00b2`);
      assert.ok(at.every((i) => i % width > width / 2 - 1), `${region} is on the patient\u2019s left`);
      rows[region] = at.reduce((sum, i) => sum + Math.floor(i / width), 0) / at.length;
      for (const i of at) {
        const { part } = PARTS[codes[i]];
        if (region[0] === 'M') assert.ok(part === 'whiteMatter' || isMca(part), `${region} holds ${part}`);
        if (region === 'IC') assert.equal(part, 'whiteMatter');
        if (region === 'C') assert.equal(part, 'caudate');
        if (region === 'I') assert.equal(part, 'insula');
        if (region === 'L') assert.ok(['putamen', 'pallidum'].includes(part));
      }
    });
  }
  assert.ok(rows.M1 < rows.M2 && rows.M2 < rows.M3, 'front to back');
  assert.ok(rows.M4 < rows.M5 && rows.M5 < rows.M6, 'front to back');
  // The capsule runs between the lentiform nucleus outside and the caudate and thalamus inside.
  const { spots, shot } = views['aspects-lower'];
  const across = (region) => Math.abs(spots.find(({ index }) => shot.find[index].region === region).point[0]);
  assert.ok(across('IC') < across('L') && across('L') < across('I') && across('I') < across('M2'));
});

test('the nearest pixel is found to within a pixel', () => {
  const from = new Uint8Array(400);
  from[21] = from[388] = 1;
  const { far } = nearest(from, 20, 20);
  for (let i = 0; i < 400; i++) {
    const [column, row] = [i % 20, Math.floor(i / 20)];
    const real = Math.min(Math.hypot(column - 1, row - 1), Math.hypot(column - 8, row - 19));
    assert.ok(Math.abs(far[i] - real) < 1, `${i}`);
  }
});

test('a thick slice is the mean of the thin ones', () => {
  const small = new Grid({ size: [2, 1, 5], low: [0, 0, 0], columns: 1, hu: [] });
  const volume = Uint8Array.from([0, 10, 10, 10, 20, 10, 30, 10, 40, 60]);
  assert.deepEqual([...small.slab(volume, 'axial', [0, 0, 2], 5)], [20, 20]);
  assert.deepEqual([...small.slab(volume, 'axial', [0, 0, 2], 1)], [20, 10]);
});

test('a link opens the view it was made from', () => {
  const books = { regions: REGIONS, tasks: [], arteries: {}, shots: SHOTS };
  for (const { id } of SHOTS) assert.deepEqual(readLink(writeLink({ view: 'views', shot: id }), books), { view: 'views', shot: id });
  assert.deepEqual(readLink('#views/nothing', books), { view: 'views' });
});
