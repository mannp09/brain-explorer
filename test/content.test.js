import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { ARTERIES, FAST } from '../src/content/arteries.js';
import { TASKS } from '../src/content/functions.js';
import { ALSO, GROUPS, REGIONS } from '../src/content/regions.js';
import * as scans from '../src/content/scans.js';
import { SOURCES } from '../src/content/sources.js';
import { NOTE, SHOTS } from '../src/content/views.js';
import { numberSources } from '../src/core/cite.js';

const statements = [];
const walk = (value, path) => {
  if (!value || typeof value !== 'object') return;
  if (typeof value.text === 'string' && !value.letter) statements.push({ path, ...value });
  for (const [key, child] of Object.entries(value)) walk(child, `${path}.${key}`);
};
// A measurement is a row of its own, so its name stands for its text.
for (const { id, measure } of SHOTS) for (const { name, from } of measure) statements.push({ path: `SHOTS.${id}.measure`, text: name, from });
for (const [name, value] of Object.entries({ REGIONS, TASKS, ARTERIES, FAST, scans: { ...scans }, SHOTS, NOTE })) walk(value, name);

test('every statement names at least one real source', () => {
  assert.ok(statements.length > 200, `${statements.length} statements`);
  for (const { path, text, from } of statements) {
    assert.ok(Array.isArray(from) && from.length, `${path}: ${text}`);
    for (const id of from) assert.ok(SOURCES[id], `${path} names ${id}`);
  }
  for (const id of FAST.from) assert.ok(SOURCES[id]);
});

test('the line under each act is sourced like everything else', () => {
  for (const { id, plain } of TASKS) assert.ok(plain.text && plain.from.length && plain.from.every((source) => SOURCES[source]), id);
});

test('what a card says holds for the side that is picked', () => {
  // Language and neglect sit on one side in most people, so the sentence has to say which.
  for (const name of ['parsOpercularis', 'parsTriangularis', 'superiorTemporal']) {
    assert.match(REGIONS[name].damage.text, /language side/, name);
    assert.match(REGIONS[name].nick, /Usually On The Left/, name);
  }
});

test('every medical statement about a region cites more than our own measurement', () => {
  for (const [name, region] of Object.entries(REGIONS)) {
    for (const key of ['does', 'damage', 'supply']) {
      const statement = region[key];
      if (statement) assert.ok(statement.from.some((id) => id !== 'data'), `${name}.${key}`);
    }
  }
});

test('every source is used, and has a title, a place and a secure link', () => {
  const used = new Set([...statements.flatMap(({ from }) => from), ...FAST.from, ...Object.values(scans.PLANES).flatMap(({ line }) => line.from)]);
  for (const [id, source] of Object.entries(SOURCES)) {
    assert.ok(used.has(id), `${id} is never cited`);
    assert.ok(source.title && source.where && source.url.startsWith('https://'), id);
  }
  assert.equal(numberSources(SOURCES).size, Object.keys(SOURCES).length);
  assert.equal(new Set(Object.values(SOURCES).map(({ url }) => url)).size, Object.keys(SOURCES).length, 'no source twice');
});

test('regions, tasks and arteries point at things that exist', () => {
  for (const [name, { group, artery, supply, shared }] of Object.entries(REGIONS)) {
    assert.ok(GROUPS[group], name);
    assert.ok(artery === null || ARTERIES[artery], name);
    assert.ok(artery === null || supply, `${name}: an artery needs its sentence`);
    assert.ok(!shared || (ARTERIES[shared] && shared !== artery), `${name}: a shared supply is a second one`);
  }
  for (const { id, stops } of TASKS) for (const { part, side } of stops) {
    assert.ok(REGIONS[part], `${id}/${part}`);
    assert.ok(['left', 'right', 'both', 'mid'].includes(side));
  }
});

test('crossing over is the right way around', () => {
  const stops = Object.fromEntries(TASKS.map((task) => [task.id, Object.fromEntries(task.stops.map((stop) => [stop.part, stop.side]))]));
  assert.equal(stops.hand.precentral, 'left', 'the left motor strip moves the right hand');
  assert.equal(stops.hand.cerebellum, 'right', 'the cerebellum works for its own side');
  assert.equal(stops.hand.postcentral, 'left');
  assert.equal(stops.touch.postcentral, 'right', 'the left hand is felt on the right');
  assert.equal(stops.left.pericalcarine, 'right', 'the left view is seen on the right');
  assert.equal(stops.left.ventralDiencephalon, 'right', 'this map files the lateral geniculate there');
  assert.equal(stops.read.fusiform, 'left', 'the word form area is on the left');
  assert.equal(stops.listen.superiorTemporal, 'left');
  assert.equal(stops.say.parsOpercularis, 'left');
});

test('no em dashes, middle dots or stray jargon marks in anything the page says', () => {
  const files = ['../index.html', '../README.md', ...readdirSync(new URL('../src/content/', import.meta.url)).map((name) => `../src/content/${name}`)];
  for (const file of files) assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), 'utf8'), /[\u2014\u00b7]|\\u2014|\\u00b7|&mdash;|&middot;/, file);
});

test('the page reaches nothing outside itself', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /default-src 'none'; script-src 'self'/);
  assert.match(html, /For learning, not medical advice/);
  assert.doesNotMatch(html, /<(script|link|img)[^>]+(src|href)="https?:/);
});

test('the MRI notice is on the page word for word', () => {
  const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
  const [, notice] = read('../DATA-LICENSES.md').match(/^> (Copyright \(C\) .+)$/m);
  assert.ok(notice.length > 600);
  assert.ok(read('../index.html').includes(notice));
});

test('the other names people search by belong to real parts', () => {
  for (const [name, words] of Object.entries(ALSO)) {
    assert.ok(REGIONS[name], name);
    assert.equal(words, words.toLowerCase(), name);
  }
});
