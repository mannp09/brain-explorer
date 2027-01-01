// Holds the state of the page and keeps the brain, the slices and the card in step.

import { TASKS } from '../content/functions.js';
import { ARTERIES } from '../content/arteries.js';
import { REGIONS } from '../content/regions.js';
import { SHOTS } from '../content/views.js';
import { COMPARE, SIMPLE } from '../content/scans.js';
import { PARTS, isMidline } from '../core/atlas.js';
import { locate } from '../core/find.js';
import { readLink, writeLink } from '../core/link.js';
import { makeQuiz } from '../core/quiz.js';
import { legs } from '../core/routes.js';
import { GROUPS } from '../content/regions.js';
import { THREAD, arteryKeys, colorKey, fillCard, markStep, noName, scanKeys, segment, sideName, spotText, taskKeys, units } from './card.js';
import { $, make } from './dom.js';
import { dress, isBuried, seeThrough } from './dressing.js';
import { loadBrain, loadCt, loadGrid, loadLabels, loadMri } from './load.js';
import { BONE, Painter } from './paint.js';
import { Sheet } from './sheet.js';
import { fillLine, fillNotes, fillPicker, markFinds, markPicker, shotKeys } from './notes.js';
import { Panes, describe } from './panes.js';
import { ANGLE, MATCH, Shots, colored, openOf, scanOf, shotOf } from './shots.js';
import { VIEWS } from './scene/camera.js';
import { Brain, aim, keyOf } from './scene/brain.js';
import { Stage } from './scene/stage.js';
import { Tags } from './tags.js';
import { listSources, say } from './words.js';

const TITLES = { explore: 'Explore', functions: 'Functions', blood: 'Blood', scans: 'Scans', views: 'Views', quiz: 'Quiz' };
const LOOKS = [['left', 'Left'], ['front', 'Front'], ['right', 'Right'], ['back', 'Back'], ['top', 'Top'], ['under', 'Under']];
const CUTS = { sagittal: { name: 'Side', axis: 0, look: { turn: -1.15, tilt: 0.16 }, start: 4 }, coronal: { name: 'Front', axis: 1, look: { turn: 0.5, tilt: 0.2 }, start: -14 }, axial: { name: 'Top', axis: 2, look: { turn: 0.55, tilt: 0.85 }, start: 12 } };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// Up to this width the panel sits under the brain, or beside it on a phone held sideways, and opens on request.
const small = matchMedia('(max-width: 1000px)');
const inside = matchMedia('(min-width: 1321px)'); // room for the keys of a standard view inside its two pictures

const state = {
  view: 'explore', part: null, side: null, half: 'both', peel: 0, explode: 0, cut: null, glass: null, buried: false, tags: false,
  point: [4, -14, 12], task: 'hand', step: 0, playing: false, artery: null,
  // The standard views. `film` and `tone` are null until a person picks another scan or window than the usual one.
  shot: 'ganglia', open: 'open', film: null, tone: null, labels: true, washed: false, found: null, marks: new Set(),
  scan: 'mri', window: 'brain', colors: false, pane: 'axial', spot: null, value: undefined, quiz: null, flat: false,
  // The panel on a small screen: 'peek' is a name and a line, 'more' the whole card, 'find' the list, 'tools' the other controls.
  sheet: 'peek',
};

// What has arrived. Each is 'wait', 'ready' or 'failed'.
const got = { brain: 'wait', scan: 'ready' };

let stage;
let brain;
let painter;
let panes;
let shots;
let grid;
let tags;
const middles = {};
let playing = 0;

export async function start() {
  listSources($('source-list'));
  for (const [holder, items] of [['compare-cards', COMPARE], ['simple-cards', SIMPLE]]) {
    $(holder).append(...items.map(({ title, text }) => make('article', { className: 'card' }, make('h3', {}, title), say(text))));
  }
  const linked = readLink(location.hash, books);
  Object.assign(state, linked ?? {});
  if (state.part && !state.side) state.side = isMidline(state.part) ? 'mid' : 'left';
  // An address that points at a section of the page is left as it is.
  if (location.hash && !linked) wrote = writeLink(state);
  controls();
  try {
    stage = new Stage($('canvas'));
  } catch {
    state.flat = true;
    document.querySelector('.lab').classList.add('flat');
    $('first').classList.remove('first');
    $('notice').hidden = false;
  }
  refresh();
  if (location.hash && !linked) location.replace(location.hash); // the lists it may point into exist only now
  if (stage) await readyBrain();
}

const books = { regions: REGIONS, tasks: TASKS, arteries: ARTERIES, shots: SHOTS };

async function readyBrain() {
  got.brain = 'wait';
  status();
  try {
    const pieces = await loadBrain();
    brain = new Brain(pieces);
    for (const { name, middle } of pieces) middles[name] ??= middle;
    stage.put(brain);
    if (state.view === 'views') {
      stage.orbit.look(ANGLE[shotOf(state).plane], true);
      Object.assign(stage.orbit.now, stage.orbit.goal); // posed from the first frame
    }
    stage.onTap = tap;
    stage.onHover = hover;
    stage.read = readFace;
    tags = new Tags($('tags'), stage, brain, middles);
    stage.onFrame = (moving) => {
      tags.place(moving);
      if (state.view === 'views' && shots?.shot && stage.blade.group.visible) shots.ends();
    };
    shots = null; // built again with the brain in it
    $('stage').classList.add('ready');
    got.brain = 'ready';
  } catch (error) {
    console.error(error);
    got.brain = 'failed';
  }
  refresh();
}

/** What the cut face shows at a point: a part, something without a name, or null where it is see-through. */
function readFace(point) {
  const code = painter ? painter.labels[grid.at(point)] : 0;
  if (!code) return null;
  const spot = PARTS[code] ?? { part: null };
  if (state.half !== 'both' && spot.side !== 'mid' && point[0] > 0 === (state.half === 'left')) return null;
  return spot;
}

/** Says what is still on its way or did not come, over the views that need it and no others. */
function status() {
  const { view, cut, quiz } = state;
  const slices = view === 'scans' || view === 'views' || (view === 'quiz' && quiz?.question && quiz.question.kind !== 'find');
  const kind = slices || (view === 'explore' && cut && got.brain === 'ready') ? 'scan' : 'brain';
  const now = kind === 'brain' && state.flat ? 'ready' : got[kind];
  const box = $('wait');
  box.hidden = now === 'ready';
  box.className = `wait${now === 'failed' ? ' broken' : ''}${kind === 'scan' && !slices ? ' small' : ''}`;
  if (now === 'ready') return;
  const name = kind === 'brain' ? 'Brain' : (view === 'scans' ? state.scan : view === 'views' ? scanOf(state) : 'mri') === 'ct' ? 'CT' : 'MRI';
  const text = now === 'wait' ? `Loading The ${name}` : `The ${name} Did Not Load`;
  const says = box.querySelector('span');
  if (says.textContent !== text) says.textContent = text;
  $('again').hidden = now !== 'failed';
  $('again').onclick = kind === 'brain' ? readyBrain : () => {
    got.scan = 'ready';
    if (quiz?.loading) ask();
    else refresh();
  };
}

// ------------------------------------------------------------------ scans
async function readyScans() {
  if (painter) return;
  const [g, labels] = await Promise.all([loadGrid(), loadLabels(), loadMri()]);
  if (painter) return;
  grid = g;
  painter = new Painter(grid, labels);
  panes = new Panes($('panes'), grid, (point) => {
    state.point = point;
    slices();
  });
}

const volumes = {};
async function needScan(scan, quietly = false) {
  if (painter && volumes[scan]) return true;
  if (!quietly) {
    got.scan = 'wait';
    status();
  }
  try {
    await readyScans();
    volumes[scan] = await (scan === 'ct' ? loadCt() : loadMri());
    got.scan = 'ready';
    status();
    return true;
  } catch (error) {
    console.error(error);
    if (!quietly) {
      got.scan = 'failed';
      status();
    }
    return false;
  }
}

/** Paints whatever slices the current view needs. */
function slices() {
  const { view, cut, point } = state;
  const sheet = view === 'explore' && cut;
  if (view === 'views') {
    standard();
    return;
  }
  shots?.hide();
  const asked = view === 'quiz' && state.quiz && !state.quiz.done && state.quiz.question.kind !== 'find' ? state.quiz.question : null;
  if (!sheet && view !== 'scans' && !asked) {
    brain?.slice(null);
    if (brain && grid) stage.sheets.show({}, grid, point);
    status();
    return;
  }
  if (asked && state.quiz.loading) {
    status();
    return;
  }
  const scan = view === 'scans' ? state.scan : 'mri';
  if (!painter || !volumes[scan]) {
    // Until the slice is here the brain stays whole. After a failure it waits for Try Again.
    brain?.slice(null);
    stage?.touch();
    if (got.scan === 'ready') needScan(scan).then((ok) => ok && refresh());
    status();
    return;
  }
  got.scan = 'ready';
  status();
  const volume = volumes[scan];
  const tone = scan === 'ct' ? state.window : 'mri';
  if (sheet) {
    painter.color((spot) => (spot.part === state.part && (spot.side === 'mid' || spot.side === state.side) ? { color: GROUPS[REGIONS[spot.part].group].color, strength: 0.72 } : null));
    brain?.slice(cut, point);
    stage?.sheets?.show({ [cut]: painter.paint(volume, tone, cut, point, true, state.half) }, grid, point, 0.35);
    stage?.touch();
    return;
  }
  if (view === 'scans') {
    const code = painter.labels[grid.at(point)] ?? 0;
    state.spot = PARTS[code];
    state.inside = code > 0;
    state.value = scan === 'ct' ? Math.round(painter.units[volume[grid.at(point)]] ?? 0) : undefined;
    state.bone = state.value > BONE;
    if (state.bone) state.spot = null;
    const { spot } = state;
    painter.color((other) => {
      const { color } = GROUPS[REGIONS[other.part].group];
      const same = spot && other.part === spot.part && other.side === spot.side;
      if (same && other.part !== 'whiteMatter') return { color, strength: 0.7 };
      return state.colors && other.part !== 'whiteMatter' ? { color, strength: 0.34 } : null;
    });
  } else {
    painter.color((spot) => (asked.kind === 'name' && spot.part === asked.answer ? { color: '#ffb52e', strength: 0.8 } : null));
  }
  const images = {};
  const wanted = asked ? [asked.plane] : ['axial', 'coronal', 'sagittal'];
  for (const plane of wanted) images[plane] = painter.paint(volume, tone, plane, point);
  panes.locked = Boolean(asked);
  panes.show({ images, point, cross: !asked, name: scan === 'ct' ? 'CT' : 'MRI' });
  brain?.slice(null);
  if (stage && brain) {
    const clear = asked ? {} : Object.fromEntries(wanted.map((plane) => [plane, painter.paint(volume, tone, plane, point, true)]));
    stage.sheets.show(clear, grid, point);
    if (view === 'scans') brain.dress(dress(state));
    stage.touch();
  }
  if (view === 'scans') {
    const holder = document.querySelector('.spot');
    if (holder) spotText(holder, state, act);
    brief();
  }
}

/** The two linked pictures of a standard view. */
function standard() {
  const scan = scanOf(state);
  if (!painter || !volumes[scan]) {
    brain?.slice(null);
    if (got.scan === 'ready') needScan(scan).then((ok) => ok && refresh());
    status();
    return;
  }
  got.scan = 'ready';
  status();
  if (!shots) {
    shots = new Shots({ state, act, grid, painter, volumes, stage, brain });
    if (brain) {
      tour(); // the first view opens like every other, once there is something to see
      brain.dress(dress({ ...state, open: openOf(state) }));
    }
  }
  shots.show();
  // The other scan is on its way before it is asked for.
  const other = scan === 'ct' ? 'mri' : 'ct';
  if (!volumes[other]) needScan(other, true);
}

let touring = 0;
/** A new view shows the plane in the whole brain first, so you see where the cut comes from, and then opens there. */
function tour() {
  clearTimeout(touring);
  state.touring = !calm.matches && !state.flat;
  if (!state.touring) return;
  touring = setTimeout(() => {
    state.touring = false;
    if (state.view === 'views') refresh();
  }, 1600);
}

// --------------------------------------------------------------- the brain
function tap(found) {
  if (state.view === 'views') {
    shots?.touch(found?.point ?? null, true);
    return;
  }
  if (state.view === 'explore') act.select(found?.part.name ?? null, found?.part.side, false);
  else if (state.view === 'blood') {
    const artery = found && REGIONS[found.part.name].artery;
    if (artery) act.artery(artery);
  } else if (state.view === 'functions' && found) act.open(found.part.name, found.part.side);
  else if (state.view === 'quiz' && found && state.quiz?.question?.kind === 'find' && !state.quiz.reply && !state.quiz.words) act.answer(found.part.name);
}

let over = null;
function hover(found, event) {
  const tip = $('tip');
  if (state.view === 'views') {
    shots?.touch(found?.point ?? null, false);
    tip.hidden = true;
    return;
  }
  const { part } = found ?? {};
  $('canvas').classList.toggle('on', Boolean(part) && state.view !== 'scans');
  // The part you picked has its name on it already.
  const named = state.view === 'explore' && part?.name === state.part && (part.side === 'mid' || part.side === state.side);
  if (!part || named || state.view === 'quiz' || state.view === 'scans') {
    tip.hidden = true;
    over = null;
    return;
  }
  const key = keyOf(part.name, part.side);
  if (over !== key) {
    over = key;
    const { name, artery } = REGIONS[part.name];
    tip.replaceChildren(`${part.side === 'mid' ? '' : `${sideName(part.side)} `}${name}`, ...(state.view === 'blood' ? [make('span', {}, artery ? ARTERIES[artery].name : 'No single main artery')] : []));
  }
  tip.hidden = false;
  const box = $('room').getBoundingClientRect();
  const x = Math.min(box.width - tip.offsetWidth - 8, Math.max(8, event.clientX - box.left + 16));
  const y = Math.min(box.height - tip.offsetHeight - 8, Math.max(8, event.clientY - box.top + 18));
  tip.style.transform = `translate(${x}px, ${y}px)`;
}

const partOf = (name, side) => brain?.parts.get(keyOf(name, side)) ?? brain?.parts.get(keyOf(name, 'mid'));

/** Brings back a part that a peel or a cut has taken away. A name picked from the list moves the cut right to it. */
function uncover(name, side, fromList) {
  const part = partOf(name, side);
  if (!part) return;
  const { cut } = state;
  const { x, y, z } = part.middle;
  if (cut) {
    const { axis } = CUTS[cut];
    const at = [x, y, z][axis];
    if (fromList || !brain.keeps(part, part.middle)) state.point[axis] = Math.round(at);
    stripFor = '';
  } else if (state.peel && !brain.keeps(part, part.middle)) {
    state.peel = 0;
    stripFor = '';
  }
}

function lookAt(name, side) {
  // Turn only when the part would be hidden behind the brain.
  if (!brain || !name) return;
  const part = partOf(name, side);
  if (state.view !== 'explore' || state.cut) return;
  stage.orbit.look(aim(name, part.middle));
}

const act = {
  isMidline,
  /** `turn` brings the part around to face you. A part you tapped is already in view. */
  select(part, side, turn = true) {
    state.part = part;
    state.side = part ? (isMidline(part) ? 'mid' : side && side !== 'mid' ? side : state.half !== 'both' ? state.half : 'left') : null;
    if (part && state.half !== 'both' && state.side !== 'mid' && state.side !== state.half) state.half = 'both';
    if (state.glass === false) state.glass = null;
    // What was picked is told right away. A card that is open stays open for the next part.
    if (part ? state.sheet !== 'more' : state.sheet === 'more') state.sheet = 'peek';
    if (part) uncover(part, state.side, turn);
    if (!turn) shown = `explore/${state.part}/${state.side}`;
    refresh();
    if (document.activeElement === document.body || !document.activeElement) focusCard();
  },
  /** Back to the list, at the part you came from. */
  list() {
    const from = state.part;
    act.select(null);
    act.sheet('find');
    const row = $('card').querySelector(`[data-key="part/${from}"]`);
    if (!row) return;
    row.closest('details').open = true;
    row.focus({ preventScroll: true });
    const card = $('card');
    card.scrollTop = Math.max(0, row.offsetTop - card.clientHeight / 2);
  },
  sheet(id) {
    state.sheet = id;
    refresh();
    if (state.view !== 'functions') $('card').scrollTop = 0;
  },
  /** Stops the show without a redraw of the card. */
  pause() {
    if (!state.playing) return;
    stop();
    strip();
  },
  open(part, side) {
    act.view('explore', false);
    act.select(part, side);
  },
  async toScan() {
    const { part, side } = state;
    act.view('scans', false);
    if (!(await needScan('mri')) || state.view !== 'scans') return;
    const at = locate(grid, painter.labels, part, side);
    if (at) {
      state.point = at.point;
      state.pane = at.plane;
    }
    refresh();
  },
  view(view, draw = true) {
    stop();
    if (state.view === view && draw) return;
    state.view = view;
    state.sheet = 'peek';
    if (view === 'explore' && state.explode) state.cut = null;
    if (view === 'functions') {
      state.step = 0;
      play(true);
    }
    if (view === 'quiz') state.quiz = null;
    if (view === 'views') tour();
    if (stage) stage.orbit.look(view === 'scans' ? { turn: 0.7, tilt: 0.3 } : view === 'explore' && state.cut ? CUTS[state.cut].look : view === 'views' ? ANGLE[shotOf(state).plane] : { turn: 0.95, tilt: 0.2 }, true);
    if (draw) refresh();
  },
  task(id) {
    state.task = id;
    state.step = 0;
    faceTask();
    play(true);
    refresh();
  },
  step(i) {
    stop();
    state.step = i;
    refresh();
  },
  artery(id) {
    state.artery = id;
    refresh();
  },
  scan(id) {
    state.scan = id;
    refresh();
  },
  window(id) {
    state.window = id;
    refresh();
  },
  colors() {
    state.colors = !state.colors;
    refresh();
  },
  /** A standard view. It starts with its usual scan and window. */
  shot(id) {
    const before = shotOf(state).plane;
    Object.assign(state, { shot: id, film: null, tone: null, found: null });
    const { plane } = shotOf(state);
    if (plane !== before) stage?.orbit.look(ANGLE[plane], true);
    tour();
    refresh();
  },
  nextShot(by) {
    const at = SHOTS.findIndex(({ id }) => id === state.shot);
    act.shot(SHOTS[(at + by + SHOTS.length) % SHOTS.length].id);
  },
  match: () => stage?.orbit.look(MATCH[shotOf(state).plane], true),
  open3d(id) {
    clearTimeout(touring);
    Object.assign(state, { open: id, touring: false });
    refresh();
  },
  film(id) {
    Object.assign(state, { film: id, tone: null });
    refresh();
  },
  tone(id) {
    state.tone = id;
    refresh();
  },
  labels() {
    state.labels = !state.labels;
    refresh();
  },
  washed() {
    state.washed = !state.washed;
    refresh();
  },
  /** Lights a structure of the view in both pictures. */
  find(index, pointed = false) {
    state.found = index;
    if (!pointed && painter) shots?.focus(index);
    refresh();
  },
  score(region) {
    if (!state.marks.delete(region)) state.marks.add(region);
    refresh();
  },
  clearScore() {
    state.marks.clear();
    refresh();
  },
  quizStart() {
    state.quiz = { list: makeQuiz(Math.random, state.flat || got.brain === 'failed'), at: 0, score: 0, words: state.quiz?.words };
    needScan('mri', true); // on its way before the first slice is asked about
    ask();
  },
  /** For anyone who cannot point at the brain: the part lights up and four names are offered. */
  quizWords() {
    state.quiz.words = true;
    refresh();
    lookAtAnswer(state.quiz.question.answer);
    $('card').querySelector('.choices button')?.focus({ preventScroll: true });
  },
  answer(name) {
    const { quiz } = state;
    if (quiz.reply || quiz.loading) return;
    quiz.reply = name;
    if (name === quiz.question.answer) quiz.score++;
    refresh();
    if (quiz.question.kind === 'find' && name !== quiz.question.answer) lookAtAnswer(quiz.question.answer);
    $('card').querySelector('.cta')?.focus({ preventScroll: true });
  },
  quizNext() {
    if (state.quiz.loading) return;
    state.quiz.at++;
    if (state.quiz.at >= state.quiz.list.length) state.quiz.done = true;
    ask();
  },
};

/** The card, or on a small screen where it is folded away, the button that opens it. */
function focusCard() {
  $('card').focus({ preventScroll: true });
  if (document.activeElement !== $('card')) $('more').focus({ preventScroll: true });
}

function lookAtAnswer(name) {
  const part = partOf(name, 'left');
  if (part) stage.orbit.look({ turn: Math.atan2(-(part.middle.x || -20) * 1.5, part.middle.y + 18), tilt: 0.2 });
}

async function ask() {
  const { quiz } = state;
  quiz.reply = null;
  quiz.loading = false;
  quiz.question = quiz.done ? null : { ...quiz.list[quiz.at] };
  const { question } = quiz;
  if (question && question.kind !== 'find') {
    if (!volumes.mri) {
      quiz.loading = true;
      refresh();
      const ok = await needScan('mri');
      if (!ok || state.quiz !== quiz || quiz.question !== question) return;
      quiz.loading = false;
    }
    if (question.kind === 'name') {
      const at = locate(grid, painter.labels, question.answer, isMidline(question.answer) ? undefined : 'left');
      question.plane = at.plane;
      state.point = at.point;
    } else {
      const some = (low, high) => Math.round(low + Math.random() * (high - low));
      question.plane = question.answer;
      state.point = [some(4, 26) * (Math.random() < 0.5 ? 1 : -1), some(-34, 14), some(-6, 34)];
    }
  } else if (question) {
    if (quiz.words) lookAtAnswer(question.answer);
    else stage?.orbit.look({ turn: 0.95, tilt: 0.2 }, true);
  }
  refresh();
  $('card').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- playing
/** `alone` means nobody pressed Play. With reduced motion the show then waits to be asked. */
function play(alone = false) {
  stop();
  if (alone && calm.matches) return;
  state.playing = true;
  playing = setInterval(() => {
    const { stops } = TASKS.find(({ id }) => id === state.task);
    if (state.step + 1 >= stops.length) stop();
    else state.step++;
    refresh();
  }, 2600);
}

function stop() {
  clearInterval(playing);
  state.playing = false;
}

function faceTask() {
  if (!stage) return;
  // Look from the side the action is on.
  const { stops } = TASKS.find(({ id }) => id === state.task);
  const lean = stops.reduce((sum, { side }) => sum + (side === 'left' ? 1 : side === 'right' ? -1 : 0), 0);
  stage.orbit.look({ turn: lean < 0 ? -0.95 : 0.95, tilt: 0.16 });
}

// --------------------------------------------------------------- controls
function controls() {
  for (const [id, name] of Object.entries(TITLES)) {
    const b = make('button', { type: 'button', onclick: () => act.view(id) }, name);
    b.dataset.id = id;
    $('modes').append(b);
  }
  for (const [id, name] of LOOKS) {
    $('views').append(make('button', { type: 'button', onclick: () => {
      stage?.orbit.look(VIEWS[id], true);
    } }, name));
  }
  $('canvas').addEventListener('keydown', (event) => {
    const turn = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[event.key];
    const zoom = { '+': 0.88, '=': 0.88, '-': 1.14 }[event.key];
    if (!stage || (!turn && !zoom)) return;
    event.preventDefault();
    if (turn) stage.orbit.drag(...turn);
    else stage.orbit.zoom(zoom);
  });
  fillPicker($('picker'), act);
  $('card').tabIndex = -1;
  $('more').onclick = () => act.sheet(state.sheet === 'more' ? 'peek' : 'more');
  $('clear').onclick = () => {
    if (state.view === 'blood') act.artery(null);
    else act.select(null);
    $('strip').querySelector('button')?.focus({ preventScroll: true });
  };
  for (const media of [small, inside]) media.addEventListener('change', refresh);
  addEventListener('hashchange', () => {
    const next = readLink(location.hash, books);
    if (!next || location.hash === writeLink(state)) return;
    if (next.view !== state.view) act.view(next.view, false);
    if (next.task && next.task !== state.task) state.step = 0;
    if (next.view === 'blood') state.artery = null;
    if (next.shot && next.shot !== state.shot) {
      act.shot(next.shot);
      return;
    }
    Object.assign(state, next);
    if (next.view === 'explore') act.select(next.part ?? null, next.side);
    else refresh();
  });
}

/** `tell` puts the value into words for a screen reader. */
function slider(label, value, change, tell, extra = {}) {
  const input = make('input', { type: 'range', min: 0, max: 100, ...extra });
  input.value = value;
  input.dataset.key = `slide/${label}`;
  const speak = () => input.setAttribute('aria-valuetext', tell(Number(input.value)));
  input.addEventListener('input', () => {
    change(Number(input.value));
    speak();
  });
  speak();
  return make('label', { className: 'slide' }, make('span', {}, label), input);
}

/** Notes which control has focus in a holder, and gives it back after a rebuild, or gives it to `next` if that one is gone. */
function keepFocus(holder, rebuild, next = '.cta') {
  const old = document.activeElement;
  const had = old !== holder && holder.contains(old);
  const key = old?.dataset?.key;
  rebuild();
  if (!had) return;
  const same = key && [...holder.querySelectorAll('[data-key]')].find((node) => node.dataset.key === key && !node.disabled);
  (same || holder.querySelector(next) || holder).focus({ preventScroll: true });
}

const toggle = (label, on, press) => {
  const b = make('button', { type: 'button', className: 'pill', onclick: press }, label);
  b.setAttribute('aria-pressed', String(Boolean(on)));
  b.dataset.key = label;
  return b;
};

let stripFor = '';
function strip() {
  // Rebuilt only when its buttons change, so a slider being dragged is left alone.
  const { view, cut, half, tags: names, playing: on, step, task, pane, peel, explode, sheet, artery, scan, window: tone, colors } = state;
  const key = JSON.stringify([view, cut, half, view === 'explore' && seeThrough(state), names, on, step, task, pane, !peel, !explode, small.matches, ...(small.matches ? [sheet, artery, scan, tone, colors] : []), ...(view === 'views' ? [state.open, scanOf(state), state.tone, state.shot, state.labels, state.washed] : [])]);
  if (key === stripFor) return;
  const holder = $('strip');
  if (document.activeElement?.type === 'range' && holder.contains(document.activeElement) && stripFor.startsWith(JSON.stringify([view, cut]).slice(0, -1))) {
    // Mid drag: only the pressed states can have changed.
    holder.querySelector('.see')?.setAttribute('aria-pressed', String(seeThrough(state)));
    return;
  }
  stripFor = key;
  keepFocus(holder, () => fillStrip(holder));
}

function fillStrip(holder) {
  const { view, cut, half, tags: names, playing: on, step, task, pane, peel, explode, flat } = state;
  const tight = small.matches;
  // A menu that may be open right now is left where it is.
  const menu = tight && view === 'functions' ? holder.querySelector(':scope > select') : null;
  if (menu) {
    menu.value = task;
    while (menu.nextSibling) menu.nextSibling.remove();
  } else holder.replaceChildren();
  if (view === 'explore' && !flat) {
    const see = toggle('See Through', seeThrough(state), () => {
      const on = !seeThrough(state);
      state.glass = on;
      if (state.glass) Object.assign(state, { peel: 0, explode: 0, cut: null });
      refresh();
    });
    see.classList.add('see');
    const cutTo = (id) => {
      state.cut = id === 'none' ? null : id;
      if (state.cut) {
        Object.assign(state, { explode: 0, peel: 0, glass: null });
        state.point[CUTS[id].axis] = CUTS[id].start;
        stage?.orbit.look(CUTS[id].look, true);
        if (state.part) uncover(state.part, state.side, true);
      }
      refresh();
    };
    const cuts = segment('Cut', [['none', 'Whole'], ...Object.entries(CUTS).map(([id, { name }]) => [id, `Cut ${name}`])], cut ?? 'none', cutTo);
    cuts.classList.add('cuts');
    const first = make('div', { className: 'group' }, cuts);
    if (cut) {
      const { axis } = CUTS[cut];
      const range = [[-64, 64], [-98, 66], [-62, 74]][axis];
      first.append(slider('Slice', state.point[axis], (value) => {
        state.point[axis] = value;
        slices();
      }, (value) => describe(cut, value), { min: range[0], max: range[1] }));
    } else {
      first.append(
        slider('Peel', peel * 100, (value) => {
          Object.assign(state, { peel: value / 100, glass: null });
          refresh();
        }, (value) => `${value} percent`),
        slider('Explode', explode * 100, (value) => {
          Object.assign(state, { explode: value / 100, glass: null });
          refresh();
        }, (value) => `${value} percent`),
      );
    }
    const labels = toggle('Labels', names, () => {
      state.tags = !state.tags;
      refresh();
    });
    const opener = (id, shut, open) => {
      const b = make('button', { type: 'button', className: 'pill', onclick: () => act.sheet(state.sheet === id ? 'peek' : id) }, state.sheet === id ? open : shut);
      b.setAttribute('aria-expanded', String(state.sheet === id));
      b.dataset.key = id;
      return b;
    };
    if (tight) holder.append(make('div', { className: 'bar' }, opener('find', 'Find A Part', 'Close List'), labels, opener('tools', 'Tools', 'Close Tools')));
    holder.append(make('div', { className: 'tools' }, first, make('div', { className: 'group' },
      see,
      ...(tight ? [] : [labels]),
      segment('Halves', [['both', tight ? 'Both' : 'Both Halves'], ['left', 'Left Half'], ['right', 'Right Half']], half, (id) => {
        state.half = id;
        if (id !== 'both') stage?.orbit.look({ turn: id === 'left' ? -1.1 : 1.1, tilt: 0.12 });
        refresh();
      }))));
  }
  if (view === 'functions') {
    const { stops } = TASKS.find(({ id }) => id === task);
    const back = toggle('Back', false, () => act.step(step - 1));
    const next = toggle('Next', false, () => act.step(step + 1));
    for (const b of [back, next]) b.removeAttribute('aria-pressed');
    back.disabled = !step;
    next.disabled = step + 1 >= stops.length;
    const run = make('button', { type: 'button', className: 'cta', onclick: () => {
      if (state.playing) stop();
      else {
        if (state.step + 1 >= stops.length) state.step = 0;
        play();
      }
      refresh();
    } }, on ? 'Pause' : step + 1 >= stops.length ? 'Play Again' : 'Play');
    run.dataset.key = 'run';
    if (tight && !menu) holder.append(taskKeys(state, act));
    holder.append(make('div', { className: 'group' }, back, run, next), ...(flat ? [] : [make('p', { className: 'note' }, THREAD)]));
  }
  if (view === 'blood' && tight) holder.append(arteryKeys(state, act));
  if (view === 'views') holder.append(...shotKeys(state, act, tight, inside.matches));
  if (view === 'scans') {
    const seg = segment('Slice', [['axial', 'Axial'], ['coronal', 'Coronal'], ['sagittal', 'Sagittal'], ...(flat ? [] : [['room', '3D']])], pane, (id) => {
      state.pane = id;
      refresh();
    });
    seg.classList.add('pick');
    holder.append(seg);
    if (tight) holder.append(make('div', { className: 'group film' }, ...scanKeys(state, act), ...(state.scan === 'mri' ? [colorKey(state, act)] : [])));
    else holder.append(make('p', { className: 'note wide' }, 'Scroll or drag on a slice to move through the head.'));
  }
}

/** The head of the panel on a small screen: what is picked and one line about it. */
function brief() {
  const { view, part, side, spot, artery, task, step, sheet } = state;
  const title = (name, at) => `${at === 'left' || at === 'right' ? `${sideName(at)} ` : ''}${REGIONS[name].name}`;
  const tint = (name) => GROUPS[REGIONS[name].group].color;
  const stop = TASKS.find(({ id }) => id === task).stops[step];
  const [text, line, color] = {
    explore: () => (part ? [title(part, side), REGIONS[part].does.text, tint(part)] : ['Tap Any Part', 'Drag to turn the brain. Or find a part by its name.']),
    functions: () => [`${step + 1}. ${stop.title}`, stop.text, '#ffb52e'],
    blood: () => (artery ? [ARTERIES[artery].name, ARTERIES[artery].feeds.text, ARTERIES[artery].color] : ['Four Supply Lines', 'Color shows the main artery for each region. Pick one to see what a blockage does.']),
    scans: () => (spot ? [title(spot.part, spot.side), [units(state), REGIONS[spot.part].does.text].filter(Boolean).join('. '), tint(spot.part)] : [noName(state), units(state) || 'Drag on the slice, or use the slider under it.']),
    quiz: () => [],
    views: () => [],
  }[view]();
  const holder = $('brief');
  holder.hidden = !text;
  if (!text) return;
  // Written only when it changes, so a screen reader says it once.
  const write = (node, words) => node.textContent !== words && (node.textContent = words);
  write($('brief-name'), text);
  write($('brief-line'), line);
  holder.classList.toggle('picked', Boolean(color));
  holder.style.setProperty('--dot', color ?? '');
  $('clear').hidden = !(view === 'explore' ? part : view === 'blood' && artery);
  // With nothing picked the list is one button away, and there is no more to tell.
  $('more').hidden = view === 'explore' && !part;
  $('more').textContent = sheet === 'more' ? 'Less' : 'More';
  $('more').setAttribute('aria-expanded', String(sheet === 'more'));
  holder.classList.remove('long');
  holder.classList.toggle('long', $('brief-name').offsetHeight > 30);
}

/** The words under a standard view, rebuilt only when they change. */
function notes() {
  const holder = $('notes');
  const key = JSON.stringify([state.shot, [...state.marks]]);
  if (key !== notesFor) {
    notesFor = key;
    keepFocus(holder, () => fillNotes(holder, state, act), 'button');
  }
  fillLine(state);
  markFinds(holder, state);
  reading ??= new Sheet($('sheet-tabs'), $('sheet-body'), (index) => act.find(index));
  const shot = shotOf(state);
  if (reading.view !== shot) reading.show(shot);
  if (reading.held !== state.found) reading.mark(state.found);
  markPicker($('picker'), state, calm.matches);
}

let wrote = '';
let cardFor = '';
let shown = '';
let notesFor = '';
let reading = null;
function refresh() {
  const { view, quiz } = state;
  state.buried = view === 'explore' && isBuried(state.part);
  for (const b of $('modes').children) b.setAttribute('aria-pressed', String(b.dataset.id === view));
  const frame = $('stage');
  const asking = view === 'quiz' && quiz && !quiz.done && quiz.question && quiz.question.kind !== 'find';
  const lab = document.querySelector('.lab');
  lab.dataset.view = view;
  lab.dataset.sheet = state.sheet;
  lab.classList.toggle('told', Boolean(quiz?.reply));
  lab.classList.toggle('slices', view === 'scans' || view === 'views' || Boolean(asking));
  $('canvas').setAttribute('aria-label', `The brain in 3D. Arrow keys turn it, plus and minus zoom. ${view === 'quiz' ? 'To answer without pointing, press Name It Instead in the panel.' : view === 'views' ? 'The list of structures has every name.' : 'Every part is also in the list under Explore.'}`);
  frame.dataset.view = view;
  frame.dataset.pane = asking ? quiz.question.plane ?? '' : state.pane;
  frame.classList.toggle('asking', Boolean(asking));
  $('panes').hidden = view !== 'scans' && !asking;
  $('room').hidden = Boolean(asking);
  for (const id of ['film', 'picker', 'notes', 'key', 'says', 'sheet', 'shot-note']) $(id).hidden = view !== 'views';
  $('card').hidden = view === 'views';
  $('lab').classList.toggle('standard', view === 'views');
  if (view === 'views') notes();

  const finding = small.matches && state.sheet === 'find';
  // The card is rebuilt only when what it says changes, so focus and scroll survive.
  const key = JSON.stringify([view, state.part, state.side, state.task, state.artery, state.scan, state.window, state.colors, quiz && [quiz.at, quiz.reply, quiz.done, quiz.score, quiz.words, quiz.loading], finding]);
  const card = $('card');
  if (view !== 'views' && key !== cardFor) {
    cardFor = key;
    keepFocus(card, () => fillCard(card, state, act, finding), '.cta, .back, button');
    card.scrollTop = 0;
  }
  if (view === 'functions') {
    markStep(card, state.step);
    // Keep the step that is playing in sight.
    const now = card.querySelector('.now');
    card.scrollTop = Math.max(0, now.offsetTop + now.offsetHeight + 20 - card.clientHeight);
  }
  brief();
  // The button that was pressed went away with its panel.
  if (small.matches && document.activeElement?.closest('#card') && !document.activeElement.offsetParent) focusCard();

  const link = writeLink(state);
  if (link !== wrote && (location.hash || view !== 'explore' || state.part)) {
    wrote = link;
    if (location.hash !== link) history.replaceState(null, '', link);
  }

  if (brain) {
    const target = `${view}/${state.part}/${state.side}`;
    if (target !== shown) {
      shown = target;
      if (view === 'explore' && state.part) lookAt(state.part, state.side);
    }
    brain.peel(view === 'explore' ? state.peel : 0);
    brain.explode(view === 'explore' ? state.explode : 0);
    if (view === 'views') state.colored = colored(shotOf(state));
    brain.dress(dress(view === 'views' ? { ...state, open: openOf(state) } : state));
    tags.show(state);
    if (view === 'functions') {
      const task = TASKS.find(({ id }) => id === state.task);
      stage.paths.draw(legs(task, state.step, middles));
    } else stage.paths.clear();
    const { goal } = stage.orbit;
    goal.size = view === 'scans' ? 96 : view === 'views' ? 112 : 92 + (view === 'explore' ? state.explode * 78 : 0);
    goal.up = view === 'scans' || view === 'views' ? 0 : -2;
    if (view !== 'views') stage.footing(getComputedStyle($('views')).display === 'none' ? 0 : 62);
    if (view === 'views') stage.footing(inside.matches ? 88 : 30);
    stage.touch();
  }
  strip();
  slices();
}

