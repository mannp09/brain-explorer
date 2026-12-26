// Scan slices standing in the 3D view: the face of a cut, or three planes crossing at one point.

import * as THREE from '../../../vendor/three/three.module.min.js';

const PLANES = ['axial', 'coronal', 'sagittal'];

export class Sheets {
  constructor(parent) {
    this.group = new THREE.Group();
    parent.add(this.group);
    this.sheets = {};
  }

  make(plane, grid) {
    const [width, height] = grid.shape(plane);
    const texture = new THREE.DataTexture(new Uint8Array(width * height * 4), width, height);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    // Corners come from the same function that maps pixels to points, so the picture cannot flip.
    const corners = [[-0.5, -0.5], [width - 0.5, -0.5], [-0.5, height - 0.5], [width - 0.5, height - 0.5]];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([c, r]) => grid.toPoint(plane, c, r, [0, 0, 0])), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
    geometry.setIndex([0, 2, 1, 1, 2, 3]);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, alphaTest: 0.5, toneMapped: false }));
    mesh.raycast = () => {};
    this.group.add(mesh);
    return { texture, mesh };
  }

  /** `images` holds ImageData for the planes to show; the rest are hidden. `lift` stands a sheet just clear of a cut. */
  show(images, grid, point, lift = 0) {
    for (const plane of PLANES) {
      const image = images[plane];
      if (!image) {
        if (this.sheets[plane]) this.sheets[plane].mesh.visible = false;
        continue;
      }
      const sheet = (this.sheets[plane] ??= this.make(plane, grid));
      soften(image, sheet.texture.image.data);
      sheet.texture.needsUpdate = true;
      sheet.mesh.visible = true;
      sheet.mesh.position.set(plane === 'sagittal' ? point[0] + lift : 0, plane === 'coronal' ? point[1] + lift : 0, plane === 'axial' ? point[2] + lift : 0);
    }
  }
}

/** Copies a picture with its outline blurred one pixel, so the edge of the brain is smooth and not a staircase. */
function soften({ data, width, height }, out) {
  out.set(data);
  const row = width * 4;
  for (let y = 1; y < height - 1; y++) {
    for (let i = y * row + 7, end = i + row - 8; i < end; i += 4) {
      out[i] = (data[i] * 4 + (data[i - 4] + data[i + 4] + data[i - row] + data[i + row]) * 2 + data[i - row - 4] + data[i - row + 4] + data[i + row - 4] + data[i + row + 4]) / 16;
    }
  }
}
