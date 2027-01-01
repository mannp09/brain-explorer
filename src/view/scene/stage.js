// The 3D view: draws when something moves, turns drags into orbits and taps into parts.

import * as THREE from '../../../vendor/three/three.module.min.js';
import { Orbit } from './camera.js';
import { light, makeStudio } from './studio.js';
import { Paths } from './paths.js';
import { Sheets } from './sheets.js';
import { Blade } from './blade.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.room = canvas.parentElement; // the part of the canvas that shows
    Object.assign(this, makeStudio(canvas));
    this.orbit = new Orbit();
    this.ray = new THREE.Raycaster();
    this.pointers = new Map();
    this.read = null;
    this.onTap = this.onHover = this.onFrame = this.onTurn = () => {};
    this.onPlane = null; // set while a standard view is open: hits are then points on its plane
    this.dirty = true;
    this.frame = 0;
    this.seen = true;
    this.last = performance.now();
    this.orbit.onMove = () => this.touch();
    this.listen();
    new ResizeObserver(() => this.resize()).observe(this.room);
    this.resize();
    // Nothing is drawn while the stage is off the screen or the page is in the background.
    new IntersectionObserver(([{ isIntersecting }]) => {
      this.seen = isIntersecting;
      if (isIntersecting) this.touch();
    }).observe(this.room);
    document.addEventListener('visibilitychange', () => this.touch());
    canvas.addEventListener('webglcontextrestored', () => {
      light(this);
      this.touch();
    });
  }

  get still() {
    return calm.matches;
  }

  put(brain) {
    this.brain = brain;
    this.scene.add(brain.group);
    this.sheets = new Sheets(brain.group);
    this.paths = new Paths(brain.group);
    this.blade = new Blade(brain.group);
    this.touch();
  }

  /** Asks for a new picture. Without this, no frames run. */
  touch() {
    this.dirty = true;
    this.wake();
  }

  wake() {
    if (this.frame || !this.seen || document.hidden) return;
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0;
      this.tick(now);
    });
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.room;
    if (!width || !height) return;
    // The canvas is as wide as the stage and as tall as the window, and the room shows its top left corner. Panels
    // that open and close then only change where the picture is drawn. A new canvas size would cost a blank frame, or in some browsers the picture.
    const wide = Math.max(width, this.room.parentElement.clientWidth);
    const tall = Math.max(height, innerHeight);
    const ratio = Math.min(devicePixelRatio || 1, wide > 900 ? 1.75 : 2);
    const size = [wide, tall, ratio].join();
    if (size !== this.size) {
      this.size = size;
      Object.assign(this.canvas.style, { width: `${wide}px`, height: `${tall}px` });
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(wide, tall, false);
    }
    this.renderer.setViewport(0, tall - height, width, height);
    this.orbit.camera.aspect = width / height;
    this.orbit.camera.updateProjectionMatrix();
    this.footing();
    // Drawn at once, so the old picture is never seen at the new size.
    if (this.brain) this.tick(performance.now());
    this.touch();
  }

  /** Keeps the bottom of the stage clear for the row of view buttons. */
  footing(pixels = this.foot ?? 0) {
    this.foot = pixels;
    this.orbit.goal.foot = Math.min(0.3, pixels / (this.room.clientHeight || 1));
  }

  tick(now) {
    const seconds = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    if (!this.room.clientWidth) return;
    const moving = this.orbit.tick(seconds, this.still);
    const flowing = Boolean(this.paths?.flow(seconds, this.still));
    this.dirty = false;
    this.onTurn();
    this.rig.quaternion.copy(this.orbit.camera.quaternion);
    this.renderer.render(this.scene, this.orbit.camera);
    this.onFrame(moving);
    if (moving || flowing) this.wake();
  }

  /** Stage pixels for a point in world space, with how far it is from the camera. */
  project(point) {
    const { clientWidth, clientHeight } = this.room;
    const at = spot.copy(point);
    const far = at.distanceTo(this.orbit.camera.position);
    at.project(this.orbit.camera);
    return { x: ((at.x + 1) / 2) * clientWidth, y: ((1 - at.y) / 2) * clientHeight, far };
  }

  hit(event) {
    if (!this.brain) return null;
    const box = this.room.getBoundingClientRect();
    const spot2 = new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    this.ray.setFromCamera(spot2, this.orbit.camera);
    return this.onPlane ? this.onPlane(this.ray.ray) : this.brain.hit(this.ray, this.read);
  }

  listen() {
    const { canvas, pointers } = this;
    let moved = 0;
    let gap = 0;
    let look = 0;
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    canvas.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) moved = 0;
      if (pointers.size === 2) gap = spread();
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // A pointer that is already gone cannot be captured.
      }
    });
    canvas.addEventListener('pointermove', (event) => {
      const held = pointers.get(event.pointerId);
      if (!held) {
        if (event.pointerType !== 'mouse') return;
        cancelAnimationFrame(look);
        look = requestAnimationFrame(() => this.onHover(this.hit(event), event));
        return;
      }
      const dx = event.clientX - held.x;
      const dy = event.clientY - held.y;
      Object.assign(held, { x: event.clientX, y: event.clientY });
      moved += Math.abs(dx) + Math.abs(dy);
      if (pointers.size === 2) {
        const now = spread();
        this.orbit.zoom(gap / now);
        gap = now;
      } else if (moved > 5) {
        const pace = 5.2 / Math.min(this.room.clientWidth, this.room.clientHeight);
        this.orbit.drag(dx * pace, dy * pace);
        this.onHover(null);
      }
      this.touch();
    });
    const up = (event) => {
      const tap = pointers.size === 1 && moved <= 8 && event.type === 'pointerup';
      if (pointers.delete(event.pointerId) && tap) this.onTap(this.hit(event));
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => {
      cancelAnimationFrame(look);
      this.onHover(null);
    });
    // Pinch on a trackpad, or hold Ctrl, to zoom. A plain wheel still scrolls the page.
    canvas.addEventListener('wheel', (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      this.orbit.zoom(Math.exp(event.deltaY * 0.004));
      this.touch();
    }, { passive: false });
  }
}

const spot = new THREE.Vector3();
