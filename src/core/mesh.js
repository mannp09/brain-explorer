// Unpacks data/brain.bin. The file holds the right half and the midline; the left is a mirror image.
// Space is MNI: x grows to the patient's right, y to the front, z to the top, in millimeters.

const whole = (bytes, at, count) => {
  // Low bytes first, then high bytes, each value a difference from the one before.
  const out = new Uint16Array(count);
  let sum = 0;
  for (let i = 0; i < count; i++) {
    sum = (sum + bytes[at + i] + bytes[at + count + i] * 256) & 65535;
    out[i] = sum;
  }
  return out;
};

export function unpack(buffer, book) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length !== book.bytes) throw new Error('The brain file is not the size it should be.');
  return book.pieces.map((piece) => {
    const { points, triangles } = piece;
    let at = piece.at;
    const positions = new Float32Array(points * 3);
    // Differences again, one axis after another, low bytes first for all three.
    const split = new Uint16Array(points * 3);
    for (let i = 0; i < points * 3; i++) split[i] = bytes[at + i] + bytes[at + points * 3 + i] * 256;
    for (let axis = 0; axis < 3; axis++) {
      let sum = 0;
      for (let i = 0; i < points; i++) {
        sum = (sum + split[axis * points + i]) & 65535;
        positions[i * 3 + axis] = book.low[axis] + sum * book.step;
      }
    }
    at += points * 6;
    const index = whole(bytes, at, triangles * 3);
    at += triangles * 6;
    const normals = new Float32Array(points * 3);
    const signed = new Int8Array(bytes.buffer, bytes.byteOffset + at, points * 2);
    for (let i = 0; i < points; i++) {
      let x = signed[i] / 127;
      let y = signed[points + i] / 127;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
      const length = Math.hypot(x, y, z) || 1;
      normals.set([x / length, y / length, z / length], i * 3);
    }
    at += points * 2;
    const depth = new Float32Array(points);
    for (let i = 0; i < points; i++) depth[i] = bytes[at + i] / 10;
    return { name: piece.name, side: piece.mirrored ? 'right' : 'mid', middle: piece.middle, positions, index, normals, depth };
  });
}

/** The same part on the other side: flip x, and turn the triangles so they still face out. */
export function mirror(piece) {
  const positions = piece.positions.slice();
  const normals = piece.normals.slice();
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = -positions[i];
    normals[i] = -normals[i];
  }
  const index = piece.index.slice();
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  const [x, y, z] = piece.middle;
  return { ...piece, side: piece.side === 'right' ? 'left' : 'right', middle: [-x, y, z], positions, normals, index };
}
