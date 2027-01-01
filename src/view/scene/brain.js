// Every part of the brain as a mesh, and how each one looks right now.

import * as THREE from '../../../vendor/three/three.module.min.js';
import { GROUPS, REGIONS } from '../../content/regions.js';
import { OPEN, glass, makeCut, tissue } from './materials.js';

export const keyOf = (name, side) => `${name}:${side}`;

const CENTER = new THREE.Vector3(0, -18, 4);
const NEUTRAL = new THREE.Color('#d8b9ab');
const TOP = 86;
const BOTTOM = -78;

// Parts that sit under the cortex and are not in sight until it is gone.
const HIDDEN = new Set(['deep', 'fluid']);
export const isDeep = (name) => HIDDEN.has(REGIONS[name].group) && name !== 'opticChiasm';
const isCortex = (name) => !HIDDEN.has(REGIONS[name].group) && REGIONS[name].group !== 'hind';

/** Which way to look at a part: around to its side, from below for the underside, from above for the top. */
export function aim(name, { x, y, z }) {
  const turn = Math.atan2(-(x || -20) * 1.4, y + 18);
  const tilt = z < -12 && REGIONS[name].group !== 'hind' && !isDeep(name) ? -0.45 : z > 48 ? 0.6 : 0.16;
  return { turn: turn * 0.85 + Math.sign(turn) * 0.12, tilt };
}

export class Brain {
  constructor(pieces) {
    this.group = new THREE.Group();
    // Head space (x to the patient's right, y forward, z up) to screen space (y up, z toward you).
    this.group.matrix.set(-1, 0, 0, -CENTER.x, 0, 0, 1, -CENTER.z, 0, 1, 0, -CENTER.y, 0, 0, 0, 1);
    this.group.matrixAutoUpdate = false;
    this.group.updateMatrixWorld(true);

    this.cut = makeCut();
    this.rest = makeCut(); // what the glass leaves out: the same as the cut, or the other side of it
    this.peels = { cortex: { value: OPEN }, white: { value: OPEN }, none: { value: OPEN } };
    this.parts = new Map();
    const glasses = Object.fromEntries(Object.entries(this.peels).map(([layer, peel]) => [layer, glass(peel, this.rest)]));
    this.glasses = Object.values(glasses);
    const seen = {};
    for (const piece of pieces) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(piece.positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(piece.normals, 3));
      geometry.setAttribute('depth', new THREE.BufferAttribute(piece.depth, 1));
      geometry.setIndex(new THREE.BufferAttribute(piece.index, 1));
      const { name, side } = piece;
      const layer = name === 'whiteMatter' ? 'white' : isCortex(name) ? 'cortex' : 'none';
      const { group } = REGIONS[name];
      // Neighbors in a lobe get slightly different shades, the same on both sides.
      const shade = (seen[name] ??= Object.keys(seen).length) % 5;
      const base = new THREE.Color(GROUPS[group].color).lerp(NEUTRAL, group === 'deep' || group === 'fluid' ? 0.04 : 0.1).offsetHSL(0, 0, [0, 0.055, -0.05, 0.028, -0.025][shade]);
      if (name === 'whiteMatter') base.set('#e6ddd2');
      const material = tissue(base.clone(), this.peels[layer], this.cut);
      const mesh = new THREE.Mesh(geometry, material);
      const twin = new THREE.Mesh(geometry, glasses[layer].first);
      const veil = new THREE.Mesh(geometry, glasses[layer].second);
      twin.renderOrder = 1;
      veil.renderOrder = 2;
      twin.raycast = veil.raycast = () => {};
      const holder = new THREE.Group();
      holder.add(mesh, twin, veil);
      const part = { name, side, layer, base, mesh, twin, veil, holder, middle: new THREE.Vector3(...piece.middle), look: 'solid' };
      mesh.userData.part = part;
      this.parts.set(keyOf(name, side), part);
      this.group.add(holder);
    }
    this.meshes = [...this.parts.values()].map((part) => part.mesh);
  }

  /** `choose` returns { look: 'solid' | 'glass' | 'ghost' | 'hidden', color?, glow?, dim? } for each part. */
  dress(choose) {
    for (const part of this.parts.values()) {
      const { look, color, glow = 0, dim = 0, groove = 1 } = choose(part);
      const deep = part.name === 'whiteMatter' ? 0.28 : 1; // its folds are all deep, so shade them lightly
      part.look = look;
      // A ghost is solid, and its missing half is glass.
      part.mesh.visible = look === 'solid' || look === 'ghost';
      part.twin.visible = part.veil.visible = look === 'glass' || look === 'ghost';
      const { material } = part.mesh;
      material.color.copy(color ? tint.set(color) : part.base);
      if (dim) material.color.lerp(shadow, dim);
      material.emissive.copy(color ? tint.set(color) : part.base).multiplyScalar(glow);
      material.userData.own.groove.value = groove * deep;
    }
  }

  /** 0 leaves the brain whole. By 0.6 the cortex is gone from the top down, by 1 the white matter too. */
  peel(amount) {
    const height = (t) => (t <= 0 ? OPEN : TOP + (BOTTOM - TOP) * Math.min(1, t));
    this.peels.cortex.value = height(amount / 0.62);
    this.peels.white.value = height((amount - 0.34) / 0.66);
  }

  explode(amount) {
    for (const part of this.parts.values()) {
      const away = part.middle.clone().sub(CENTER);
      const deep = part.layer === 'none' && isDeep(part.name);
      const reach = part.name === 'whiteMatter' ? 0 : deep ? 0.9 : 0.85;
      part.holder.position.copy(away).multiplyScalar(amount * reach);
      if (part.side !== 'mid') part.holder.position.x += Math.sign(part.middle.x) * amount * (part.name === 'whiteMatter' ? 34 : 26);
    }
  }

  /** Takes away everything on one side of a flat cut, or nothing when `plane` is null. `flip` takes the other side, `ghost` leaves glass there. */
  slice(plane, point, flip = false, ghost = false) {
    const { value } = this.cut;
    if (!plane) value.set(0, 0, 0, OPEN);
    else if (plane === 'sagittal') value.set(1, 0, 0, point[0]);
    else if (plane === 'coronal') value.set(0, 1, 0, point[1]);
    else value.set(0, 0, 1, point[2]);
    if (plane && flip) value.negate();
    this.rest.value.copy(value);
    if (plane && ghost) this.rest.value.negate();
    for (const { second } of this.glasses) second.uniforms.strength.value = plane && ghost ? 0.5 : 1;
  }

  keeps(part, { x, y, z }) {
    const { value } = this.cut;
    return z <= this.peels[part.layer].value && value.x * x + value.y * y + value.z * z <= value.w;
  }

  /** The part under a ray, skipping what has been peeled, cut or turned to glass. `read` names the part at a point on a cut face: null where the face is see-through. */
  hit(ray, read) {
    const { value: cut } = this.cut;
    if (cut.w < OPEN && read) {
      const inside = ray.ray.clone().applyMatrix4(this.group.matrixWorld.clone().invert());
      const face = new THREE.Plane(new THREE.Vector3(cut.x, cut.y, cut.z), -cut.w);
      const point = inside.direction.dot(face.normal) < 0 && inside.intersectPlane(face, new THREE.Vector3());
      const spot = point && read(point.toArray());
      // The face is solid here, but the map has no name for it.
      if (spot && !spot.part) return null;
      const part = spot && this.parts.get(keyOf(spot.part, spot.side));
      if (part) return { part, point: point.toArray() };
    }
    for (const found of ray.intersectObjects(this.meshes.filter((mesh) => mesh.visible), false)) {
      const { part } = found.object.userData;
      const local = this.group.worldToLocal(found.point.clone()).sub(part.holder.position);
      if (this.keeps(part, local)) return { part, point: local.toArray() };
    }
    return null;
  }

  /**
   * A spot on a part that `eye` can really see, as near as possible to the middle of what faces it. Null when all of it
   * is behind something solid. Rays go out from the middle and stop at the first one that gets through.
   */
  spot(part, eye, rays = 18) {
    const { position, normal } = part.mesh.geometry.attributes;
    const inside = eye.clone().applyMatrix4(this.group.matrixWorld.clone().invert()).sub(part.holder.position);
    const faces = [];
    const middle = new THREE.Vector3();
    const at = new THREE.Vector3();
    const out = new THREE.Vector3();
    for (let i = 0; i < position.count; i += 3) {
      at.fromBufferAttribute(position, i);
      if (!this.keeps(part, at) || out.copy(inside).sub(at).normalize().dot(tilted.fromBufferAttribute(normal, i)) < 0.3) continue;
      faces.push(at.clone());
      middle.add(at);
    }
    middle.divideScalar(faces.length || 1);
    const far = new Map(faces.map((face) => [face, face.distanceToSquared(middle)]));
    faces.sort((a, b) => far.get(a) - far.get(b));
    const ray = new THREE.Raycaster();
    for (let i = 0; i < Math.min(rays, faces.length); i++) {
      const face = faces[Math.floor((i / rays) ** 1.4 * faces.length)];
      ray.set(eye, out.copy(face).add(part.holder.position).applyMatrix4(this.group.matrixWorld).sub(eye).normalize());
      const found = this.hit(ray);
      if (found?.part === part) return at.fromArray(found.point);
    }
    return null;
  }

  /** Where a part's middle is on the stage, in world space. */
  place(part, target = new THREE.Vector3()) {
    return target.copy(part.middle).add(part.holder.position).applyMatrix4(this.group.matrixWorld);
  }

  /** The spot on a part's outer surface that sits furthest from the center of the brain, in head space, and which way it faces. */
  skin(part) {
    if (part.skin) return part.skin;
    const facing = part.middle.clone().sub(CENTER).normalize();
    const { array } = part.mesh.geometry.attributes.position;
    const at = new THREE.Vector3();
    const best = new THREE.Vector3();
    let top = -Infinity;
    for (let i = 0; i < array.length; i += 9) {
      at.set(array[i], array[i + 1], array[i + 2]).sub(CENTER);
      const out = at.dot(facing);
      const score = out - 0.9 * Math.sqrt(Math.max(0, at.lengthSq() - out * out));
      if (score > top) [top] = [score, best.copy(at)];
    }
    part.skin = { at: best.add(CENTER), facing };
    return part.skin;
  }

  dispose() {
    for (const { mesh } of this.parts.values()) mesh.geometry.dispose();
  }
}

const tilted = new THREE.Vector3();
const tint = new THREE.Color();
const shadow = new THREE.Color('#1c1a1c');
