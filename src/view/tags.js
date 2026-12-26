// Names floating over the parts.

import { GROUPS, REGIONS } from '../content/regions.js';
import { TASKS } from '../content/functions.js';
import { anchors } from '../core/routes.js';
import * as THREE from '../../vendor/three/three.module.min.js';
import { seeThrough } from './dressing.js';
import { make, svg } from './dom.js';
import { isDeep, keyOf } from './scene/brain.js';

// Each name can sit on any of these parts. The one that faces you best gets it.
const OUTSIDE = {
  'Frontal Lobe': ['rostralMiddleFrontal', 'superiorFrontal', 'lateralOrbitofrontal'],
  'Parietal Lobe': ['superiorParietal', 'inferiorParietal', 'supramarginal'],
  'Temporal Lobe': ['middleTemporal', 'inferiorTemporal', 'superiorTemporal'],
  'Occipital Lobe': ['lateralOccipital', 'cuneus'],
  Cerebellum: ['cerebellum'],
  Brainstem: ['brainstem'],
};
// What shows on the inner face when half of the brain is away.
const INNER = { 'Frontal Lobe': 'superiorFrontal', 'Parietal Lobe': 'precuneus', 'Occipital Lobe': 'cuneus', Cerebellum: 'vermis', Brainstem: 'brainstem', Thalamus: 'thalamus' };
// What to name on the flat face of a cut, most telling first.
const FACE = {
  ...Object.fromEntries(['thalamus', 'lateralVentricle', 'hippocampus', 'putamen'].map((name) => [REGIONS[name].name, [name]])),
  Cerebellum: ['vermis', 'cerebellum'],
  ...Object.fromEntries(['brainstem', 'caudate', 'insula'].map((name) => [REGIONS[name].name, [name]])),
  'Frontal Lobe': ['superiorFrontal', 'caudalMiddleFrontal', 'rostralMiddleFrontal'],
  'Parietal Lobe': ['precuneus', 'superiorParietal', 'supramarginal'],
  'Temporal Lobe': ['middleTemporal', 'inferiorTemporal', 'superiorTemporal'],
  'Occipital Lobe': ['cuneus', 'lingual', 'lateralOccipital'],
};
// Steps to look around a spot, nearest first.
const NEARBY = [];
for (let a = -18; a <= 18; a += 3) for (let b = -18; b <= 18; b += 3) NEARBY.push([a, b]);
NEARBY.sort((one, two) => Math.hypot(...one) - Math.hypot(...two));
const ROW = 33; // pixels from one name to the next
// Where a name can stand around its dot: which way, and how far.
const PLACES = [];
for (const far of [12, 30, 55, 85, 120, 160]) for (let i = 0; i < 12; i += 1) PLACES.push([Math.sin((i * Math.PI) / 6), -Math.cos((i * Math.PI) / 6), far]);
const INSIDE = ['thalamus', 'hippocampus', 'amygdala', 'caudate', 'putamen', 'lateralVentricle', 'accumbens', 'ventralDiencephalon'];

/** Do the lines a to p and b to q cross? */
function cross([ax, ay], p, [bx, by], q) {
  const turn = (x1, y1, x2, y2, x3, y3) => Math.sign((x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1));
  return turn(ax, ay, p.x, p.y, bx, by) !== turn(ax, ay, p.x, p.y, q.x, q.y) && turn(bx, by, q.x, q.y, ax, ay) !== turn(bx, by, q.x, q.y, p.x, p.y);
}

export class Tags {
  /** `middles` is the middle of each part, for the acts whose stop has no closer spot of its own. */
  constructor(holder, stage, brain, middles) {
    Object.assign(this, { holder, stage, brain, middles, tags: [] });
    this.at = new THREE.Vector3();
    this.out = new THREE.Vector3();
    this.spot = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.back = new THREE.Matrix4();
  }

  /** Works out which names to show. They are placed on every frame after that. */
  show(state) {
    const wanted = [];
    const find = (name, side) => this.brain.parts.get(keyOf(name, side)) ?? this.brain.parts.get(keyOf(name, 'mid'));
    const both = (names) => names.flatMap((name) => [find(name, 'left'), find(name, 'right')]).filter((part, i, all) => part && part.look !== 'hidden' && all.indexOf(part) === i);
    const add = (name, side, text, more) => {
      const part = find(name, side);
      if (part && part.look !== 'hidden' && !wanted.some((one) => one.part === part)) wanted.push({ part, text, ...more });
    };
    if (state.view === 'explore' && state.tags) {
      const inside = seeThrough(state) || state.peel > 0.5;
      // The half that is left, when the other one is away and you can see its inner face.
      const kept = state.half === 'both' ? null : state.half;
      for (const side of ['left', 'right']) if (inside) for (const name of INSIDE) add(name, side, REGIONS[name].name, { front: true, clear: seeThrough(state) });
      if (state.cut) {
        for (const [text, names] of Object.entries(FACE)) {
          const choices = both(OUTSIDE[text] ?? []);
          const face = both(names);
          if (face.length) wanted.push({ part: face[0], face, choices, text });
        }
      } else if (!inside) {
        for (const [text, names] of Object.entries(OUTSIDE)) {
          const choices = both(names);
          const inner = kept && INNER[text] ? find(INNER[text], kept) : null;
          if (choices.length) wanted.push({ part: choices[0], choices, inner, kept, text });
        }
        if (kept) wanted.push({ part: find('thalamus', kept), choices: [], inner: find('thalamus', kept), kept, text: 'Thalamus' });
      }
    }
    if (state.view === 'functions') {
      const task = TASKS.find(({ id }) => id === state.task);
      const stop = task.stops[state.step];
      add(stop.part, stop.side === 'right' ? 'right' : 'left', `${state.step + 1}. ${stop.title}`, { points: anchors(task, stop, this.middles) });
    }
    if (state.view === 'explore' && state.part && !state.tags) add(state.part, state.side, REGIONS[state.part].name, { picked: true, cutBy: state.cut });
    this.tags = wanted.map(({ part, text, ...more }) => {
      const node = make('span', {}, text);
      node.style.setProperty('--dot', state.view === 'functions' ? '#ffb52e' : GROUPS[REGIONS[part.name].group].color);
      return { part, node, ...more };
    });
    this.lines = this.tags.map(() => svg('path'));
    this.dots = this.tags.map(() => svg('circle', { r: 2.4 }));
    this.tags.forEach((tag, i) => Object.assign(tag, { line: this.lines[i], dot: this.dots[i] }));
    this.holder.replaceChildren(svg('svg', {}, ...this.lines, ...this.dots), ...this.tags.map(({ node }) => node));
  }

  /** Puts the dot on a spot of the picked part that is really in sight. Looked for again whenever the brain comes to rest. */
  pin(tag, camera, moving) {
    const { part } = tag;
    if (tag.cutBy && this.onFace({ face: [part] })) return true;
    const key = keyOf(part.name, part.side);
    if (!moving || this.pinned?.key !== key) this.pinned = { key, spot: this.brain.spot(part, camera.position) };
    const { spot } = this.pinned;
    if (spot) this.at.copy(spot).add(part.holder.position).applyMatrix4(this.brain.group.matrixWorld);
    return Boolean(spot);
  }

  /** `moving` is true while the camera is still on its way. */
  place(moving = false) {
    if (!this.tags.length) return;
    const { camera } = this.stage.orbit;
    const { clientWidth, clientHeight } = this.stage.room;
    // A cut face can only be named while it is turned toward you.
    const { x: a, y: b, z: c } = this.brain.cut.value;
    const eye = this.look.copy(camera.position).applyMatrix4(this.back.copy(this.brain.group.matrixWorld).invert()).normalize();
    const faceOn = eye.dot(this.spot.set(a, b, c)) > 0.35;
    const spots = this.tags.map((tag) => {
      if (tag.face && faceOn) return { tag, near: this.onFace(tag), ...this.stage.project(this.at) };
      if (tag.picked) {
        const near = this.pin(tag, camera, moving);
        return { tag, near, ...this.stage.project(near ? this.at : this.brain.place(tag.part, this.at)) };
      }
      if (tag.choices) {
        const near = this.settle(tag, camera);
        return { tag, near, ...this.stage.project(this.at) };
      }
      if (tag.points) {
        // The very spot the thread goes to, on the side nearer to you.
        const [one, two = one] = tag.points.map((point) => new THREE.Vector3(...point).applyMatrix4(this.brain.group.matrixWorld));
        this.at.copy(one.distanceTo(camera.position) <= two.distanceTo(camera.position) ? one : two);
        return { tag, near: true, ...this.stage.project(this.at) };
      }
      const { middle, side } = tag.part;
      const at = this.brain.place(tag.part, this.at);
      // A deep name belongs to the half of the brain that faces you, and waits until nothing solid is over it.
      const facing = !tag.front || side === 'mid' || Math.sign(at.x) === Math.sign(camera.position.x || 1);
      const bare = !tag.front || tag.clear || middle.z > this.brain.peels.white.value;
      return { tag, near: facing && bare && this.brain.keeps(tag.part, middle), ...this.stage.project(at) };
    });
    const alone = spots.length < 3;
    const small = clientWidth < 520;
    // A small stage has room for six names, three on each side.
    const shown = spots.filter(({ near }) => near).slice(0, small ? 6 : Math.floor((clientHeight - 71) / ROW));
    for (const spot of spots) {
      const { node, line, dot } = spot.tag;
      node.hidden = !shown.includes(spot);
      line.style.display = dot.style.display = node.hidden ? 'none' : '';
    }
    for (const spot of shown) spot.wide = spot.tag.node.offsetWidth;
    if (small) this.gather(shown, clientWidth, clientHeight - 12 - (this.stage.foot ?? 0));
    else this.line(shown, clientWidth, clientHeight - 96, alone);
  }

  /** Moves a name and draws its line, through `bend` if there is one. */
  draw({ tag, x, y }, left, top, from, bend) {
    tag.node.style.transform = `translate(${left}px, ${top}px)`;
    tag.line.setAttribute('d', `M${from}${bend === undefined ? '' : `H${bend}`}L${x} ${y}`);
    tag.dot.setAttribute('cx', x);
    tag.dot.setAttribute('cy', y);
  }

  /** Names in two columns beside the brain. */
  line(shown, width, floor, alone) {
    const columns = { left: [], right: [] };
    for (const spot of shown.sort((a, b) => a.y - b.y)) {
      // Each on the nearer side, unless it would cover its own dot there.
      const free = { left: spot.x > spot.wide + 24, right: spot.x < width - spot.wide - 24 };
      const side = spot.x < width / 2 - 10 && !alone ? 'left' : 'right';
      const other = side === 'left' ? 'right' : 'left';
      columns[free[side] || !free[other] ? side : other].push(spot);
    }
    for (const [side, column] of Object.entries(columns)) {
      // Down from the top at the height of the part, then back up from the buttons.
      let ceiling = 8;
      const tops = column.map(({ y }) => {
        const top = Math.max(ceiling, alone ? y - 74 : y - 16);
        ceiling = top + ROW;
        return top;
      });
      let low = floor;
      for (let i = tops.length - 1; i >= 0; i -= 1) {
        tops[i] = Math.min(tops[i], low);
        low = tops[i] - ROW;
      }
      const single = alone && column.length === 1;
      const place = ({ x, wide }) => {
        const out = side === 'left' ? 10 : width - wide - 10;
        return single ? Math.max(10, Math.min(out, x + Math.min(120, width * 0.2))) : out;
      };
      // All lines of a column bend at the same distance, so only their slanted ends can cross.
      const widest = Math.max(...column.map(({ wide }) => wide));
      const bend = side === 'left' ? 22 + widest : single ? place(column[0]) - 12 : width - widest - 22;
      // Two lines that cross trade places. Each trade makes them shorter, so this ends.
      for (let again = true, tries = 0; again && tries < 40; tries += 1) {
        again = false;
        for (let i = 0; i < column.length; i += 1) for (let j = i + 1; j < column.length; j += 1) {
          if (!cross([bend, tops[i] + 14], column[i], [bend, tops[j] + 14], column[j])) continue;
          [column[i], column[j]] = [column[j], column[i]];
          again = true;
        }
      }
      column.forEach((spot, i) => {
        const left = place(spot);
        this.draw(spot, left, tops[i], `${side === 'left' ? left + spot.wide : left} ${tops[i] + 14}`, bend);
      });
    }
  }

  /** On a small stage each name stands close to its own dot, clear of the other names, dots and lines. */
  gather(shown, width, floor) {
    const placed = [];
    for (const spot of shown.sort((a, b) => a.y - b.y)) {
      const { x, y, wide, tag } = spot;
      let best = null;
      for (let i = 0; i < PLACES.length; i += 1) {
        const [dx, dy, far] = PLACES[i];
        const at = [x + dx * (wide / 2 + far), y + dy * (14 + far)];
        const box = [Math.min(Math.max(at[0] - wide / 2, 6), width - wide - 6), Math.min(Math.max(at[1] - 14, 6), floor - 28)];
        const end = [Math.min(Math.max(x, box[0] + 12), box[0] + wide - 12), box[1] + (y > box[1] + 14 ? 28 : 0)];
        const clear = (px, py, by = 5) => px < box[0] - by || px > box[0] + wide + by || py < box[1] - by || py > box[1] + 28 + by;
        if (shown.some((other) => !clear(other.x, other.y))) continue;
        let cost = Math.hypot(end[0] - x, end[1] - y) - (tag.place === i ? 24 : 0);
        for (const other of placed) {
          if (box[0] < other.box[0] + other.wide + 4 && other.box[0] < box[0] + wide + 4 && Math.abs(box[1] - other.box[1]) < 32) cost += 2000;
          if (cross(end, spot, other.end, other)) cost += 400;
          for (let k = 1; k < 6; k += 1) {
            const on = (from, to) => from + ((to - from) * k) / 6;
            if (!clear(on(other.end[0], other.x), on(other.end[1], other.y), 0)) cost += 150;
            const [px, py] = [on(end[0], x), on(end[1], y)];
            if (px > other.box[0] && px < other.box[0] + other.wide && py > other.box[1] && py < other.box[1] + 28) cost += 150;
          }
        }
        if (!best || cost < best.cost) best = { i, cost, box, end };
      }
      best ??= { i: -1, box: [6, 6], end: [6 + wide, 20] };
      tag.place = best.i;
      placed.push({ x, y, wide, ...best });
      this.draw(spot, best.box[0], best.box[1], best.end.join(' '));
    }
  }

  /** Puts a name on the cut face, when the map says that part is really there. */
  onFace(tag) {
    const { x, y, z, w } = this.brain.cut.value;
    const { read } = this.stage;
    if (!read) return false;
    for (const { name, side, middle } of tag.face) {
      const gap = w - (x * middle.x + y * middle.y + z * middle.z);
      const at = [middle.x + x * gap, middle.y + y * gap, middle.z + z * gap];
      const step = (a, b) => (x ? [at[0], at[1] + a, at[2] + b] : y ? [at[0] + a, at[1], at[2] + b] : [at[0] + a, at[1] + b, at[2]]);
      const isHere = (a, b) => {
        const there = read(step(a, b));
        return there?.part === name && (there.side === side || side === 'mid');
      };
      for (const [a, b] of NEARBY) {
        // Not on a sliver: the part has to be there on every side of the spot too.
        if (!isHere(a, b) || !isHere(a - 2, b) || !isHere(a + 2, b) || !isHere(a, b - 2) || !isHere(a, b + 2)) continue;
        this.at.set(...step(a, b)).applyMatrix4(this.brain.group.matrixWorld);
        return true;
      }
    }
    return false;
  }

  /** Puts a surface name on the part that faces you best. False when none does. */
  settle(tag, camera) {
    const { matrixWorld } = this.brain.group;
    const eye = this.out.copy(camera.position).applyMatrix4(this.back.copy(matrixWorld).invert());
    let best = 0.16;
    let found = false;
    if (tag.inner && (tag.kept === 'left' ? eye.x > 60 : eye.x < -60)) {
      if (!this.brain.keeps(tag.inner, tag.inner.middle)) return false;
      this.at.copy(tag.inner.middle).add(tag.inner.holder.position).applyMatrix4(matrixWorld);
      return true;
    }
    for (const part of tag.choices) {
      const { at, facing } = this.brain.skin(part);
      if (!this.brain.keeps(part, at)) continue;
      const spot = this.spot.copy(at).add(part.holder.position);
      const score = this.look.copy(eye).sub(spot).normalize().dot(facing) + (part === tag.choices[0] ? 0.1 : 0);
      if (score <= best) continue;
      best = score;
      found = true;
      this.at.copy(spot).applyMatrix4(matrixWorld);
    }
    return found;
  }
}
