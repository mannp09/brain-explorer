// Keeps the scan picture and the 3D brain of a standard view in step: one plane, one point, one set of colors.

import { REGIONS } from '../content/regions.js';
import { SHOTS } from '../content/views.js';
import { ASPECTS } from '../core/aspects.js';
import { PARTS, isMidline } from '../core/atlas.js';
import { axisOf, pointOf, readView } from '../core/standard.js';
import { sideName } from './card.js';
import { $ } from './dom.js';
import { Film } from './film.js';
import { BONE } from './paint.js';

// One color for each place in the list of a view, the same in the list, on the scan and in the glass brain.
export const COLORS = ['#ffd60a', '#59d6a1', '#6ea8ff', '#ff8a7a', '#c79bff', '#5ad1e6', '#f08ac0', '#a8d672', '#e6ddd2'];
const DEEP_REGIONS = { C: ['caudate'], L: ['putamen', 'pallidum'], I: ['insula'] };

// Looking straight at the plane from here, the cut in the brain has the same sides as the scan.
export const MATCH = { axial: { turn: 0, tilt: -1.5 }, coronal: { turn: 0, tilt: 0 }, sagittal: { turn: Math.PI / 2, tilt: 0 } };
export const ANGLE = { axial: { turn: 0.5, tilt: -0.5 }, coronal: { turn: 0.5, tilt: 0.18 }, sagittal: { turn: 1.12, tilt: 0.16 } };

export const shotOf = (state) => SHOTS.find(({ id }) => id === state.shot);
export const scanOf = (state) => state.film ?? shotOf(state).scan;
export const toneOf = (state) => (scanOf(state) === 'mri' ? 'mri' : state.tone ?? shotOf(state).window);
/** What the 3D brain shows right now. A new view starts whole for a moment, and then opens at the cut. */
export const openOf = (state) => (state.touring && state.open === 'open' ? 'whole' : state.open);
export const tagOf = (one, index) => one.tag ?? String(index + 1);

/** The parts of the brain that a view names, each with its number and color. */
export function colored(shot) {
  const out = {};
  shot.find.forEach((one, index) => {
    for (const part of one.parts ?? DEEP_REGIONS[one.region] ?? []) out[part] = { index, color: COLORS[index] };
  });
  return out;
}

const isMca = (part) => REGIONS[part].artery === 'mca';

export class Shots {
  constructor({ state, act, grid, painter, volumes, stage, brain }) {
    Object.assign(this, { state, act, grid, painter, volumes, stage, brain });
    this.read = new Map();
    this.film = new Film($('film'), grid, {
      point: (point, tapped) => this.touch(point, tapped),
      pick: (index) => act.find(index),
    });
  }

  /** What the slice of a view holds. Worked out once. */
  view(shot) {
    if (!this.read.has(shot.id)) this.read.set(shot.id, readView(this.grid, this.painter.labels, shot, isMca));
    return this.read.get(shot.id);
  }

  wash(shot, which) {
    const { found, washed, marks } = this.state;
    const tint = new Float32Array(256 * 4);
    shot.find.forEach((one, index) => {
      const value = parseInt(COLORS[index].slice(1), 16);
      const marked = marks.has(one.region);
      const strength = index === found ? 0.72 : marked ? 0.6 : shot.aspects && one.region ? 0.3 : washed ? 0.36 : 0;
      const [r, g, b] = marked ? [255, 105, 97] : [value >> 16, (value >> 8) & 255, value & 255];
      tint.set([r, g, b, strength], (index + 1) * 4);
    });
    return { which, tint };
  }

  show() {
    const { state, grid, painter, stage, brain } = this;
    const shot = shotOf(state);
    const scan = scanOf(state);
    const { which, spots, point } = this.view(shot);
    this.shot = shot;
    this.point = point;
    if (this.shared && !this.onSlice(this.shared)) this.shared = null;
    const options = { wash: this.wash(shot, which), thick: scan === 'ct' ? 5 : 1, bare: true };
    const paint = (clear) => painter.paint(this.volumes[scan], toneOf(state), shot.plane, point, clear, 'both', options);
    this.film.show({
      image: paint(false), plane: shot.plane, point, shared: this.shared,
      says: this.says(this.shared),
      label: `${shot.name}, ${shot.plane} ${scan === 'ct' ? 'CT' : 'MRI'} slice. Arrow keys move the point. The list of structures has every name.`,
      labels: state.labels ? this.labels(shot, spots) : [],
    });
    if (!stage || !brain) return;
    const open = openOf(state);
    stage.sheets.show(open === 'whole' ? {} : { [shot.plane]: paint(true) }, grid, point);
    stage.blade.show(grid, shot.plane, point, open !== 'open');
    stage.blade.mark(this.shared);
    stage.onPlane = (ray) => this.aim(ray);
    stage.onTurn = () => this.turn();
    this.turn(true);
    stage.touch();
  }

  hide() {
    const { stage } = this;
    if (!stage?.onPlane) return;
    stage.onPlane = null;
    stage.onTurn = () => {};
    stage.blade.hide();
    this.ends(false);
  }

  /** One mark for each structure. What comes in pairs is marked on the patient's left only, so the other side stays clear to compare. */
  labels(shot, spots) {
    const { found } = this.state;
    return shot.find.flatMap((one, index) => {
      const mine = spots.filter((spot) => spot.index === index);
      const best = mine.find(({ side }) => side === 'mid') ?? mine.find(({ side }) => side === 'left') ?? mine[0];
      if (!best) return [];
      return [{ index, tag: tagOf(one, index), name: one.name, point: best.point, color: COLORS[index], on: found === index }];
    });
  }

  /** Puts the shared point on a structure picked from the list, so both pictures show where it is. */
  focus(index) {
    const { spots } = this.view(shotOf(this.state));
    this.shared = this.focused = index === null ? null : [...(this.labels(shotOf(this.state), spots).find((one) => one.index === index)?.point ?? [])];
    if (!this.shared?.length) this.shared = this.focused = null;
  }

  onSlice(point) {
    const axis = axisOf(this.shot.plane);
    return point[axis] === this.point[axis];
  }

  inside(point) {
    const at = this.grid.at(point);
    return at >= 0 && (this.painter.labels[at] > 0 || this.volumes[scanOf(this.state)][at] > 12);
  }

  /** The name of what lies at a point of the slice, or a hint when there is none. */
  says(point) {
    const { state, grid, painter } = this;
    if (state.found !== null && point === this.focused) return this.shot.find[state.found].name;
    if (!point) return state.found === null ? 'Point at either picture. The same spot is marked in both.' : this.shot.find[state.found].name;
    const [column, row] = grid.toPixel(this.shot.plane, point);
    const { which } = this.view(this.shot);
    const code = painter.labels[grid.at(point)] ?? 0;
    const spot = PARTS[code];
    const units = scanOf(state) === 'ct' ? Math.round(painter.units[this.volumes.ct[grid.at(point)]] ?? 0) : null;
    const index = which[row * grid.shape(this.shot.plane)[0] + column] - 1;
    let name = 'Fluid Or Unnamed Tissue';
    if (units > BONE) name = 'Bone Or Calcium';
    else if (index >= 0) name = this.shot.find[index].name;
    else if (spot) name = REGIONS[spot.part].name;
    else if (!code) name = 'Outside The Brain Map';
    const side = Math.abs(point[0]) < 2 || (spot && isMidline(spot.part)) || !spot ? '' : `${sideName(point[0] > 0 ? 'right' : 'left')} `;
    return `${name.includes(',') ? name : side + name}${units === null ? '' : `, ${units} HU`}`;
  }

  /** Marks a point in both pictures. A tap also picks the structure there, or marks a region of the stroke score. */
  touch(point, tapped) {
    if (this.state.view !== 'views' || !this.shot) return;
    const on = point && this.inside(point) ? point : null;
    if (!on && !tapped && !this.shared) return;
    this.shared = on;
    this.focused = null;
    this.film.mark(on, this.says(on));
    this.stage?.blade?.mark(on);
    this.stage?.touch();
    if (!tapped || !on) return;
    const { which } = this.view(this.shot);
    const [column, row] = this.grid.toPixel(this.shot.plane, on);
    const index = which[row * this.grid.shape(this.shot.plane)[0] + column] - 1;
    const region = this.shot.find[index]?.region;
    if (this.shot.aspects && ASPECTS.includes(region)) this.act.score(region);
    else this.act.find(index < 0 ? null : index, true);
  }

  /** Where a ray from the camera meets the plane, as a whole point on the slice. */
  aim(ray) {
    const { group } = this.brain;
    const inside = ray.clone().applyMatrix4(group.matrixWorld.clone().invert());
    const axis = 'xyz'[axisOf(this.shot.plane)];
    const at = this.point[axisOf(this.shot.plane)];
    const far = (at - inside.origin[axis]) / inside.direction[axis];
    if (!(far > 0) || !Number.isFinite(far)) return null;
    const point = inside.origin.addScaledVector(inside.direction, far).toArray().map(Math.round);
    point[axisOf(this.shot.plane)] = at;
    return this.grid.at(point) >= 0 && this.inside(point) ? { point } : null;
  }

  /** Before each frame: the side that is taken away is always the one that faces the camera. */
  turn(fresh = false) {
    const { stage, brain, state, shot, point } = this;
    if (!shot || state.view !== 'views') return;
    const axis = axisOf(shot.plane);
    const eye = brain.group.worldToLocal(stage.orbit.camera.position.clone()).toArray()[axis] - point[axis];
    // A small dead band, so a camera level with the plane does not make it flicker.
    if (fresh || Math.abs(eye) > 6) this.flip = eye < 0;
    brain.slice(openOf(state) === 'open' ? shot.plane : null, point, this.flip, true);
    const sheet = stage.sheets.sheets[shot.plane];
    if (sheet) sheet.mesh.position.setComponent(axis, point[axis] + (this.flip ? -0.35 : 0.35));
  }

  /** After each frame: the letters at the two colored edges in the 3D view. */
  ends(on = true) {
    for (const [i, id] of ['end-left', 'end-right'].entries()) {
      const node = $(id);
      node.hidden = !on || !this.shot;
      if (node.hidden) continue;
      const word = this.shot.plane === 'sagittal' ? ['Front', 'Back'][i] : ['R', 'L'][i];
      if (node.textContent !== word) {
        node.textContent = word;
        $('key').children[i].textContent = this.shot.plane === 'sagittal' ? word : `Patient\u2019s ${i ? 'Left' : 'Right'}`;
      }
      const at = this.stage.project(this.brain.group.localToWorld(this.stage.blade.ends[i].clone()));
      const { clientWidth, clientHeight } = this.stage.room;
      const x = Math.min(clientWidth - 24, Math.max(24, at.x));
      const y = Math.min(clientHeight - 48, Math.max(20, at.y));
      node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    }
  }
}
