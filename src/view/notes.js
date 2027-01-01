// The buttons of the standard views: the picker, the keys under the pictures, the structures and the stroke score.

import { BORROWED, WINDOWS } from '../content/scans.js';
import { GROUPS, NOTE, SHOTS } from '../content/views.js';
import { ASPECTS } from '../core/aspects.js';
import { segment } from './card.js';
import { $, make } from './dom.js';
import { COLORS, scanOf, shotOf, tagOf, toneOf } from './shots.js';
import { cite, say } from './words.js';

const key = (node, name) => {
  node.dataset.key = name;
  return node;
};
const press = (label, on, onclick) => {
  const b = key(make('button', { type: 'button', className: 'pill', onclick }, label), label);
  b.setAttribute('aria-pressed', String(on));
  return b;
};

const TILES = [5, 3]; // the sheet of small pictures, across and down

/** A row of small pictures with an arrow at each end. On a small screen a menu takes the place of the row. */
export function fillPicker(holder, act) {
  const row = make('div', { className: 'reel' });
  const menu = make('select', { onchange: () => act.shot(menu.value) });
  menu.setAttribute('aria-label', 'Standard view');
  let count = 0;
  for (const { id: group, name, short } of GROUPS) {
    const set = make('div', { className: 'set' });
    const shots = SHOTS.filter((one) => one.group === group);
    set.style.flexGrow = shots.length;
    const box = make('optgroup', { label: name });
    const names = make('div', { className: 'set-row' });
    for (const shot of shots) {
      const [across, down] = TILES;
      const tile = make('i');
      tile.style.backgroundPosition = `${((count % across) / (across - 1)) * 100}% ${(Math.floor(count / across) / (down - 1)) * 100}%`;
      const b = key(make('button', { type: 'button', onclick: () => act.shot(shot.id) }, tile, shot.short), `shot/${shot.id}`);
      b.setAttribute('aria-label', shot.name);
      names.append(b);
      box.append(make('option', { value: shot.id }, `${++count}. ${shot.name}`));
    }
    set.append(make('span', {}, short), names);
    row.append(set);
    menu.append(box);
  }
  const step = (label, by, path) => {
    const b = make('button', { type: 'button', className: 'round', onclick: () => act.nextShot(by) }, arrow(path));
    b.setAttribute('aria-label', label);
    return b;
  };
  holder.append(step('Previous View', -1, 'M14.5 6l-6 6 6 6'), row, menu, step('Next View', 1, 'M9.5 6l6 6-6 6'));
}

function arrow(d) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('viewBox', '0 0 24 24');
  node.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  node.append(path);
  return node;
}

export function markPicker(holder, state, still) {
  const row = holder.querySelector('.reel');
  for (const b of row.querySelectorAll('button')) {
    const on = b.dataset.key === `shot/${state.shot}`;
    if (on && b.getAttribute('aria-pressed') !== 'true') row.scrollTo({ left: b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    b.setAttribute('aria-pressed', String(on));
  }
  holder.querySelector('select').value = state.shot;
}

/** The keys under the two pictures. */
export function shotKeys(state, act, tight, inside) {
  const scan = scanOf(state);
  const brain = state.flat ? [] : [
    segment('Brain', [['whole', 'Whole'], ['open', 'Slice Open'], ['glass', 'See Through']], state.open, act.open3d),
    key(make('button', { type: 'button', className: 'pill', onclick: act.match }, tight ? 'Match' : 'Match The Scan'), 'match'),
  ];
  const film = [segment('Scan', [['ct', 'CT'], ['mri', 'MRI']], scan, act.film)];
  if (scan === 'ct') {
    const tones = Object.entries(WINDOWS).map(([id, { name }]) => [id, name]);
    if (tight || inside) {
      const menu = key(make('select', { onchange: () => act.tone(menu.value) }, ...tones.map(([id, name]) => make('option', { value: id }, name))), 'window');
      menu.setAttribute('aria-label', 'CT window');
      menu.value = toneOf(state);
      film.push(menu);
    } else film.push(segment('Window', tones, toneOf(state), act.tone));
  }
  film.push(press('Labels', state.labels, act.labels));
  if (!shotOf(state).aspects) film.push(press('Colors', state.washed, act.washed));
  return [make('div', { className: 'group' }, ...brain), make('div', { className: 'group' }, ...film)].filter((group) => group.children.length);
}

/** The head of the reading panel: the name of the view, and how the picture is made. */
export function fillLine(state) {
  const shot = shotOf(state);
  const plane = `${shot.plane[0].toUpperCase()}${shot.plane.slice(1)}`;
  $('shot-name').textContent = shot.name;
  $('shot-fact').textContent = scanOf(state) === 'ct' ? `${plane} CT, ${WINDOWS[toneOf(state)].name} Window` : `${plane} MRI, T1`;
}

/** The structures right under the pictures, and the score to practice on the two stroke levels. */
export function fillNotes(holder, state, act) {
  const shot = shotOf(state);
  const finds = make('div', { className: 'finds' });
  finds.setAttribute('role', 'group');
  finds.setAttribute('aria-label', 'Structures in this view');
  shot.find.forEach((one, index) => {
    const tag = make('i', {}, tagOf(one, index));
    tag.style.setProperty('--dot', COLORS[index]);
    const b = key(make('button', { type: 'button', onclick: () => act.find(state.found === index ? null : index) }, tag, make('span', {}, one.tag ? one.name.split(', ')[1] : one.name)), `find/${index}`);
    b.dataset.find = index;
    finds.append(b);
  });
  const foot = [shot.plane === 'sagittal' ? NOTE.sagittal : NOTE.sides, NOTE.tilt, ...(shot.scan === 'ct' ? [BORROWED] : []), ...(shot.aspects ? [NOTE.score] : [])];
  holder.replaceChildren(
    finds,
    make('p', { className: 'find-note' }),
    ...(shot.aspects ? [scoreCard(state, act)] : []),
  );
  $('shot-note').replaceChildren('The orange edge is the left of the picture and the blue edge is the right, in both. ', ...foot.flatMap(({ text, from }, i) => [i ? ' ' : '', text, cite(from)]));
}

/** Ten regions to mark and the score that is left. */
function scoreCard(state, act) {
  const row = make('div', { className: 'regions' });
  for (const id of ASPECTS) {
    const b = key(make('button', { type: 'button', className: 'pill', onclick: () => act.score(id) }, id), `score/${id}`);
    b.setAttribute('aria-pressed', String(state.marks.has(id)));
    row.append(b);
  }
  const clear = key(make('button', { type: 'button', className: 'pill', onclick: act.clearScore, disabled: !state.marks.size }, 'Clear'), 'score/clear');
  const total = make('p', { className: 'total' }, make('b', {}, String(10 - state.marks.size)), ' Of 10');
  total.setAttribute('role', 'status');
  return make('div', { className: 'card score' }, make('div', {}, make('h3', {}, 'Practice The Score'), make('p', { className: 'quiet' }, 'Tap a region here or on the scan to mark it as damaged. Each mark takes 1 from 10.')), row, make('div', { className: 'tally' }, total, clear));
}

export function markFinds(holder, state) {
  for (const b of holder.querySelectorAll('[data-find]')) b.setAttribute('aria-pressed', String(Number(b.dataset.find) === state.found));
  const one = shotOf(state).find[state.found];
  holder.querySelector('.find-note').replaceChildren(...(one ? [make('b', {}, `${one.name}. `), ...say(one.note).childNodes] : []));
}
