// Three looks for the same surfaces: tissue, lit tissue and glass. All of them can be peeled from
// the top down and cut by a plane, and a cut through a part shows as flat color.

import * as THREE from '../../../vendor/three/three.module.min.js';

export const OPEN = 999; // a peel or cut this far out removes nothing

// `centroid` keeps the position inside the triangle at its edges.
const MASK_VERTEX = 'centroid varying vec3 vHead;\nattribute float depth;\nvarying float vDepth;\n';
const MASK_FRAGMENT = 'centroid varying vec3 vHead;\nvarying float vDepth;\nuniform float peel;\nuniform vec4 cut;\n';
// A pixel that reaches over the cut goes too, or it would stick out of the flat face.
const DISCARD = 'float past = dot(cut.xyz, vHead);\nif (vHead.z > peel || past + 0.5 * fwidth(past) > cut.w) discard;\n';

/** Shared by every part. `peel` is a height in the head; `cut` is a plane, xyz pointing at the side taken away. */
export const makeCut = () => ({ value: new THREE.Vector4(0, 0, 0, OPEN) });

export function tissue(color, peel, cut) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, side: THREE.DoubleSide });
  const own = { groove: { value: 1 } };
  material.userData.own = own;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { peel, cut, groove: own.groove });
    shader.vertexShader = MASK_VERTEX + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHead = position; vDepth = depth;');
    shader.fragmentShader = `${MASK_FRAGMENT}uniform float groove;\n${shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${DISCARD}`)
      // Grooves are darker and a little warmer, as light that gets in there bounces off tissue.
      .replace('#include <color_fragment>', `#include <color_fragment>
        float into = smoothstep(0.2, 6.5, vDepth) * groove;
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.20, 0.13, 0.14), into);`)
      .replace('#include <opaque_fragment>', `
        if (!gl_FrontFacing) outgoingLight = diffuseColor.rgb * 0.62 + totalEmissiveRadiance;
        #include <opaque_fragment>`)}`;
  };
  material.customProgramCacheKey = () => 'tissue';
  return material;
}

const GLASS_VERTEX = `
  attribute float depth;
  centroid varying vec3 vHead; varying float vDepth; varying vec3 vNormal2; varying vec3 vEye;
  void main() {
    vHead = position; vDepth = depth;
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vNormal2 = normalMatrix * normal; vEye = -eye.xyz;
    gl_Position = projectionMatrix * eye;
  }`;

/** Glass takes two passes: the first only marks the nearest surface, the second colors it. */
export function glass(peel, cut) {
  const uniforms = { peel, cut, strength: { value: 1 } };
  const shared = { uniforms, vertexShader: GLASS_VERTEX, transparent: true, side: THREE.DoubleSide };
  const first = new THREE.ShaderMaterial({ ...shared, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, fragmentShader: `${MASK_FRAGMENT}void main() { ${DISCARD} gl_FragColor = vec4(0.0); }` });
  const second = new THREE.ShaderMaterial({
    ...shared,
    depthWrite: false,
    fragmentShader: `${MASK_FRAGMENT}uniform float strength; varying vec3 vNormal2; varying vec3 vEye;
      void main() {
        ${DISCARD}
        float facing = abs(dot(normalize(vNormal2), normalize(vEye)));
        float rim = pow(1.0 - facing, 2.2);
        float groove = smoothstep(0.5, 7.0, vDepth);
        vec3 color = mix(vec3(0.50, 0.63, 0.86), vec3(0.86, 0.93, 1.0), rim);
        float alpha = (0.045 + rim * 0.42 + groove * 0.05) * strength;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }`,
  });
  return { first, second };
}
