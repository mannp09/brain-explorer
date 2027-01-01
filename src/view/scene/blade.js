// The plane of a standard view, standing in the 3D brain: a clear sheet with an orange edge on the side that is
// the left of the scan picture, a blue edge on the right, and a dot for the point both pictures share.

import * as THREE from '../../../vendor/three/three.module.min.js';

export const LEFT = '#ff9f0a';
export const RIGHT = '#64d2ff';
const MARGIN = 7; // how far the sheet reaches past the slice, in millimeters

const bar = (color) => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color, toneMapped: false }));

export class Blade {
  constructor(parent) {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#9ec9ff', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    this.sheet.renderOrder = 3;
    this.left = bar(LEFT);
    this.right = bar(RIGHT);
    this.dot = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, toneMapped: false }));
    this.ring = new THREE.Mesh(new THREE.SphereGeometry(3.7, 20, 14), new THREE.MeshBasicMaterial({ color: '#000000', depthTest: false, transparent: true, opacity: 0.6, toneMapped: false }));
    this.ring.renderOrder = 8;
    this.dot.renderOrder = 9;
    this.group.add(this.sheet, this.left, this.right, this.ring, this.dot);
    for (const mesh of this.group.children) mesh.raycast = () => {};
    parent.add(this.group);
  }

  /** Places the sheet from the corners of the picture, so its edges can only be the edges of the picture. */
  show(grid, plane, point, clear) {
    const [width, height] = grid.shape(plane);
    const corner = (column, row) => new THREE.Vector3(...grid.toPoint(plane, column, row, point));
    const [a, b, c] = [corner(-MARGIN, -MARGIN), corner(width + MARGIN, -MARGIN), corner(-MARGIN, height + MARGIN)];
    const [across, down] = [b.clone().sub(a), c.clone().sub(a)];
    this.ends = [a.clone().addScaledVector(down, 0.5), b.clone().addScaledVector(down, 0.5)];
    this.sheet.matrixAutoUpdate = false;
    this.sheet.matrix.makeBasis(across, down, new THREE.Vector3().crossVectors(across, down).normalize()).setPosition(a.clone().addScaledVector(across, 0.5).addScaledVector(down, 0.5));
    this.sheet.visible = clear;
    for (const [mesh, end] of [[this.left, this.ends[0]], [this.right, this.ends[1]]]) {
      mesh.position.copy(end);
      mesh.scale.set(...['x', 'y', 'z'].map((axis) => Math.max(2.2, Math.abs(down[axis]))));
    }
    this.group.visible = true;
  }

  mark(point) {
    this.dot.visible = this.ring.visible = Boolean(point);
    if (!point) return;
    this.dot.position.set(...point);
    this.ring.position.set(...point);
  }

  hide() {
    this.group.visible = false;
  }
}
