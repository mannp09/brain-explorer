// The panel beside the brain. Each view fills it with its own things.

import { ARTERIES, FAST } from '../content/arteries.js';
import { TASKS } from '../content/functions.js';
import { GROUPS, REGIONS } from '../content/regions.js';
import { CONVENTION, FLECK, MODES, PLANES, WINDOWS } from '../content/scans.js';
import { ROUND } from '../core/quiz.js';
import { make } from './dom.js';
import { cite, say } from './words.js';

const swatch = (color) => {
  const dot = make('i', { className: 'dot' });
  dot.style.setProperty('--dot', color);
  return dot;
};
/** `key` lets focus find the same button again after the card is rebuilt. */
const button = (className, text, onclick, key) => {
  const b = make('button', { type: 'button', className, onclick }, ...[text].flat());
  if (key) b.dataset.key = key;
  return b;
};
const quiet = (statement) => Object.assign(say(statement), { className: 'quiet' });
const row = (title, statement) => make('div', { className: 'fact' }, make('h3', {}, title), say(statement));
export const segment = (label, options, now, pick) => {
  const seg = make('div', { className: 'seg' });
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-label', label);
  for (const [id, name] of options) {
    const b = button('', name, () => pick(id));
    b.setAttribute('aria-pressed', String(id === now));
    b.dataset.id = id;
    b.dataset.key = `${label}/${id}`;
    seg.append(b);
  }
  return seg;
};

export const sideName = (side) => (side === 'left' ? 'Left' : side === 'right' ? 'Right' : 'Midline');

const opened = new Set(); // groups left open, so the list comes back as it was

function regionList(state, act) {
  const list = make('div', { className: 'list' });
  for (const [id, group] of Object.entries(GROUPS)) {
    const items = make('div', { className: 'items' });
    for (const [name, region] of Object.entries(REGIONS)) if (region.group === id) items.append(button('', region.name, () => {
      opened.add(id);
      act.select(name);
    }, `part/${name}`));
    const box = make('details', { open: opened.has(id) }, make('summary', {}, swatch(group.color), group.name, make('span', {}, String(items.children.length))), items);
    box.addEventListener('toggle', () => (box.open ? opened.add(id) : opened.delete(id)));
    list.append(box);
  }
  const words = state.flat ? ['Pick Any Part', 'What it does, and what happens when it is damaged.'] : ['Tap Any Part', 'Turn it, peel it, pull it apart. Or pick a name.'];
  return [make('h2', {}, words[0]), make('p', { className: 'quiet' }, words[1]), list];
}

function region(state, act) {
  const it = REGIONS[state.part];
  const facts = [row('Where', it.where), row('What It Does', it.does)];
  if (it.damage) facts.push(row('If It Is Damaged', it.damage));
  if (it.supply) facts.push(row('Blood Supply', it.supply));
  const tools = make('div', { className: 'actions' }, button('pill', 'Show On Scan', act.toScan));
  const mid = act.isMidline(state.part);
  if (!mid) tools.prepend(segment('Side', [['left', 'Left'], ['right', 'Right']], state.side, (side) => act.select(state.part, side)));
  return [
    button('back', 'All Regions', () => act.list()),
    make('div', { className: 'name' }, make('span', { className: 'tagline' }, swatch(GROUPS[it.group].color), GROUPS[it.group].name), make('h2', {}, it.name), ...(it.nick ? [make('p', { className: 'quiet' }, it.nick)] : [])),
    tools,
    ...facts,
  ];
}

function functions(state, act) {
  const task = TASKS.find(({ id }) => id === state.task);
  const pick = make('select', { onchange: () => act.task(pick.value), onfocus: act.pause }, ...TASKS.map(({ id, name }) => make('option', { value: id, selected: id === state.task }, name)));
  pick.setAttribute('aria-label', 'What to do');
  pick.dataset.key = 'task';
  const steps = make('ol', { className: 'steps' });
  task.stops.forEach((stop, i) => {
    const b = button('', [make('b', {}, stop.title), make('span', {}, `${stop.side === 'left' || stop.side === 'right' ? `${sideName(stop.side)} ` : ''}${REGIONS[stop.part].name}`)], () => act.step(i), `step/${i}`);
    steps.append(make('li', {}, b, say(stop)));
  });
  return [pick, make('h2', {}, task.name), quiet(task.plain), steps];
}

/** Marks the step that is on. The card itself stays, so a menu that is open or a button in focus is left alone. */
export function markStep(card, step) {
  card.querySelectorAll('.steps li').forEach((item, i) => {
    item.className = i === step ? 'now' : i < step ? 'past' : '';
    item.lastElementChild.hidden = i !== step;
    if (i === step) item.firstElementChild.setAttribute('aria-current', 'step');
    else item.firstElementChild.removeAttribute('aria-current');
  });
}

function blood(state, act) {
  const keys = make('div', { className: 'keysfour' });
  for (const [id, artery] of Object.entries(ARTERIES)) {
    const b = button('pill', [swatch(artery.color), artery.short], () => act.artery(id === state.artery ? null : id), `artery/${id}`);
    b.setAttribute('aria-pressed', String(id === state.artery));
    b.setAttribute('aria-label', artery.name);
    keys.append(b);
  }
  if (state.artery) {
    const it = ARTERIES[state.artery];
    return [keys, make('h2', {}, it.name), row('What It Feeds', it.feeds), make('div', { className: 'fact' }, make('h3', {}, 'If It Is Blocked'), make('ul', {}, ...it.signs.map((sign) => say(sign, 'li')))), make('div', { className: 'fact' }, say(it.note))];
  }
  const fast = make('dl', { className: 'fast' });
  for (const { letter, name, text } of FAST.steps) fast.append(make('div', {}, make('dt', {}, make('b', {}, letter), name), make('dd', {}, text)));
  return [keys, make('h2', {}, 'Four Supply Lines'), make('p', { className: 'quiet' }, 'Color shows the main artery for each region. Pick one to see what a blockage does.'), make('div', { className: 'fact' }, make('h3', {}, 'Spot A Stroke: FAST', cite(FAST.from)), fast), make('div', { className: 'fact' }, say(FAST.misses))];
}

function scans(state, act) {
  const tools = [segment('Scan', Object.entries(MODES).map(([id, { name }]) => [id, name]), state.scan, act.scan)];
  if (state.scan === 'ct') tools.push(segment('CT window', Object.entries(WINDOWS).map(([id, { name }]) => [id, name]), state.window, act.window));
  const colors = button('pill', 'Region Colors', act.colors, 'colors');
  colors.setAttribute('aria-pressed', String(state.colors));
  const spot = make('div', { className: 'spot' });
  spot.setAttribute('aria-live', 'polite');
  spotText(spot, state, act);
  const facts = [say(MODES[state.scan].line)];
  if (state.scan === 'ct') facts.push(make('div', { className: 'fact' }, make('h3', {}, `${WINDOWS[state.window].name} Window`), make('p', { className: 'quiet' }, `Level ${WINDOWS[state.window].level}, width ${WINDOWS[state.window].width}`), say(WINDOWS[state.window].line)), make('div', { className: 'fact' }, say(FLECK)));
  return [...tools, spot, colors, ...facts, make('div', { className: 'fact' }, make('h3', {}, 'Left Is Right'), say(CONVENTION))];
}

/** The part under the crosshair. Filled again as it moves, without touching the rest of the card. */
export function spotText(holder, state, act) {
  const { spot, value } = state;
  const it = spot && REGIONS[spot.part];
  const name = it ? it.name : state.inside ? 'Between Named Parts' : 'Outside The Brain';
  const line = [it && !act.isMidline(spot.part) ? sideName(spot.side) : '', state.scan === 'ct' && value !== undefined ? `${String(value).replace('-', '\u2212')} HU` : ''].filter(Boolean).join(', ');
  holder.replaceChildren(make('span', { className: 'tagline' }, swatch(it ? GROUPS[it.group].color : '#6e6e73'), 'At The Crosshair'), make('h2', {}, name), make('p', { className: 'quiet' }, line || '\u00a0'), ...(it ? [button('pill', 'Read More', () => act.open(spot.part, spot.side))] : []));
}

function quiz(state, act) {
  const game = state.quiz;
  if (!game) return [make('h2', {}, 'Find It, Name It'), make('p', { className: 'quiet' }, `${ROUND} questions, ${state.flat ? 'all on real slices' : 'on the 3D brain and on real slices'}.`), button('cta', 'Start', act.quizStart, 'go')];
  if (game.done) return [make('h2', {}, `${game.score} Of ${ROUND}`), make('p', { className: 'quiet' }, game.score >= 9 ? 'You know your way around in there.' : game.score >= 6 ? 'Solid. A few parts still hide well.' : 'Explore a little, then try again.'), button('cta', 'Play Again', act.quizStart, 'go')];
  const { question, reply } = game;
  const out = [make('p', { className: 'quiet' }, `Question ${game.at + 1} of ${ROUND}. Score ${game.score}.`)];
  if (game.loading) return [...out, make('h2', {}, 'Getting The Next Slice')];
  const right = reply === question.answer;
  const it = REGIONS[question.answer];
  const pointing = question.kind === 'find' && !game.words;
  if (pointing) {
    out.push(make('h2', {}, 'Find: ', it.name), ...(it.nick ? [make('p', { className: 'quiet' }, it.nick)] : []));
    if (!reply) out.push(make('p', {}, question.deep ? 'It is one of the deeper parts. Tap it.' : 'Turn the brain and tap it.'), make('div', { className: 'actions' }, button('pill', 'Show Me', () => act.answer('shown'), 'show'), button('pill', 'Name It Instead', act.quizWords, 'words')));
  } else {
    out.push(make('h2', {}, question.kind === 'plane' ? 'Which Slice Is This?' : 'What Is Lit?'));
    // For a part on the brain, the clue is also in words, so it can be answered without seeing it.
    if (question.kind === 'find' && !reply) out.push(say(it.does));
    const grid = make('div', { className: 'choices' });
    for (const name of question.choices) {
      const b = button(`pill${reply ? (name === question.answer ? ' right' : name === reply ? ' wrong' : '') : ''}`, question.kind === 'plane' ? PLANES[name].name : REGIONS[name].name, () => act.answer(name), `choice/${name}`);
      b.disabled = Boolean(reply);
      grid.append(b);
    }
    out.push(grid);
  }
  if (reply) {
    const verdict = make('p', { className: right ? 'verdict good' : 'verdict bad' }, right ? 'Yes.' : reply === 'shown' ? 'Here it is, in green.' : pointing ? `That is the ${REGIONS[reply].name}.` : 'Not quite.');
    verdict.setAttribute('role', 'status');
    out.push(verdict, say(question.kind === 'plane' ? PLANES[question.answer].line : it.does));
    out.push(button('cta', game.at + 1 === ROUND ? 'See Score' : 'Next', act.quizNext, 'go'));
  }
  return out;
}

export function fillCard(card, state, act) {
  const parts = state.view === 'explore' ? (state.part ? region(state, act) : regionList(state, act)) : { functions, blood, scans, quiz }[state.view](state, act);
  card.replaceChildren(...parts);
}
