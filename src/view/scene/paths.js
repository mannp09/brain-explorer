// The route between stops, drawn as a glowing thread with a pulse running along it.
// It shows order, not the true course of the fibers.

import * as THREE from '../../../vendor/three/three.module.min.js';

const LOOPS = 4;

export class Paths {
  constructor(parent) {
    this.group = new THREE.Group();
    parent.add(this.group);
    this.legs = [];
    this.thread = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.55, depthTest: false, depthWrite: false });
    this.bead = new THREE.MeshBasicMaterial({ color: '#fff6df', transparent: true, depthTest: false, depthWrite: false });
    this.ball = new THREE.SphereGeometry(2.1, 16, 12);
  }

  clear() {
    for (const { tube, dot } of this.legs) {
      tube.geometry.dispose();
      this.group.remove(tube, dot);
    }
    this.legs = [];
  }

  /** @param legs lists of points in the head, each a route that runs at the same time */
  draw(legs) {
    this.clear();
    for (const points of legs) {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.75, 8), this.thread);
      const dot = new THREE.Mesh(this.ball, this.bead);
      tube.renderOrder = 4;
      dot.renderOrder = 5;
      tube.raycast = dot.raycast = () => {};
      this.group.add(tube, dot);
      this.legs.push({ curve, tube, dot });
    }
    this.time = 0;
    this.move(0);
  }

  /** Runs the pulse a few times, then leaves it at the stop. True while there is more to draw. */
  flow(seconds, still) {
    if (!this.legs.length) return false;
    this.time += seconds;
    const over = still || this.time > LOOPS * 1.5;
    this.move(over ? 1 : (this.time % 1.5) / 1.1);
    return !over;
  }

  move(t) {
    for (const { curve, dot } of this.legs) {
      dot.visible = t <= 1;
      if (t <= 1) curve.getPoint(t * t * (3 - 2 * t), dot.position);
    }
  }
}
