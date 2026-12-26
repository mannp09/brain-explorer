// The dark room: renderer, light panels and one key light.

import * as THREE from '../../../vendor/three/three.module.min.js';

export function makeStudio(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  light({ scene, renderer });
  scene.environmentIntensity = 0.42;

  // The lights ride with the camera, so whichever side you look at is the lit one.
  const rig = new THREE.Group();
  const lamp = (color, power, x, y, z) => {
    const one = new THREE.DirectionalLight(color, power);
    one.position.set(x, y, z);
    rig.add(one, one.target);
  };
  lamp(0xfff3e6, 2.7, -0.9, 1.1, 0.9);
  lamp(0xbcd3ff, 0.7, 1.4, 0.1, 0.5);
  lamp(0x9fc4ff, 0.9, 0.9, 0.7, -1.2);
  scene.add(rig);
  return { renderer, scene, rig };
}

/** Bakes the light panels. Run again when the graphics card has dropped everything it held. */
export function light(stage) {
  stage.scene.environment = panels(stage.renderer);
}

function panels(renderer) {
  const room = new THREE.Scene();
  const panel = (width, height, power, position) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power), side: THREE.DoubleSide }));
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(10, 6, 7, [-7, 9, 6]);
  panel(4, 12, 3.4, [11, 2, 4]);
  panel(16, 3, 3, [0, 10, -7]);
  panel(30, 16, 0.35, [0, -8, 6]);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.05);
  generator.dispose();
  return texture;
}
