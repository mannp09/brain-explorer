// An orbit around the middle of the brain that eases to wherever it is asked to look.

import * as THREE from '../../../vendor/three/three.module.min.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const UP = 1.5;

// Turn 0 looks at the face from the front. A quarter turn looks at the patient's left side.
export const VIEWS = {
  left: { turn: Math.PI / 2, tilt: 0.05 },
  front: { turn: 0, tilt: 0.05 },
  right: { turn: -Math.PI / 2, tilt: 0.05 },
  back: { turn: Math.PI, tilt: 0.05 },
  top: { turn: Math.PI, tilt: UP },
  under: { turn: 0, tilt: -UP },
};

export class Orbit {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(26, 1, 10, 3000);
    this.goal = { turn: 0.95, tilt: 0.26, zoom: 1, size: 100, up: 0, foot: 0 };
    this.now = { ...this.goal };
    this.onMove = () => {};
  }

  /** `fresh` also takes back any zoom. */
  look({ turn, tilt }, fresh) {
    // Take the short way around.
    const round = Math.PI * 2;
    this.goal.turn = turn + Math.round((this.goal.turn - turn) / round) * round;
    this.goal.tilt = tilt;
    if (fresh) this.goal.zoom = 1;
    this.onMove();
  }

  drag(dx, dy) {
    this.goal.turn -= dx;
    this.goal.tilt = clamp(this.goal.tilt + dy, -UP, UP);
    this.onMove();
  }

  zoom(factor) {
    this.goal.zoom = clamp(this.goal.zoom * factor, 0.35, 1.6);
    this.onMove();
  }

  tick(seconds, still) {
    const pull = still ? 1 : 1 - Math.exp(-7 * seconds);
    let moving = false;
    for (const key of Object.keys(this.goal)) {
      const gap = this.goal[key] - this.now[key];
      if (Math.abs(gap) < 0.0005 * (key === 'size' ? 100 : 1)) this.now[key] = this.goal[key];
      else {
        this.now[key] += gap * pull;
        moving = true;
      }
    }
    const { camera, now } = this;
    // Far enough back for the whole brain to fit above the buttons. It is longer than it is tall, so from above it needs more room.
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const tall = (now.size * (0.94 + 0.12 * Math.abs(Math.sin(now.tilt)))) / (1 - now.foot);
    const wide = (now.size * 1.08) / camera.aspect;
    const distance = (Math.max(tall, wide) / half) * now.zoom;
    camera.position.set(
      Math.sin(now.turn) * Math.cos(now.tilt) * distance,
      Math.sin(now.tilt) * distance + now.up,
      Math.cos(now.turn) * Math.cos(now.tilt) * distance,
    );
    camera.lookAt(0, now.up, 0);
    camera.setViewOffset(camera.aspect, 1, 0, now.foot / 2, camera.aspect, 1);
    camera.updateMatrixWorld();
    return moving;
  }
}
