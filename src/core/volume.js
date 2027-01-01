// Scan volumes and the slices through them. Points are MNI millimeters, [x, y, z], with x growing
// to the patient's right. Every picture follows the radiology convention: the patient's right is on
// the left of an axial or coronal slice. A sagittal slice has the front on the left.

export class Grid {
  constructor({ size, low, columns, hu }) {
    Object.assign(this, { size, low, columns, hu });
    this.high = low.map((value, i) => value + size[i] - 1);
  }

  /** Where a voxel sits in the arrays: slices from the bottom up, rows from the front, columns from the patient's right. */
  at([x, y, z]) {
    const [w, h, n] = this.size;
    const column = Math.round(this.high[0] - x);
    const row = Math.round(this.high[1] - y);
    const slice = Math.round(z - this.low[2]);
    return column < 0 || row < 0 || slice < 0 || column >= w || row >= h || slice >= n ? -1 : (slice * h + row) * w + column;
  }

  clamp(point) {
    return point.map((value, i) => Math.min(this.high[i], Math.max(this.low[i], Math.round(value))));
  }

  /** Picture size, in millimeters, of a plane. */
  shape(plane) {
    const [w, h, n] = this.size;
    return plane === 'axial' ? [w, h] : plane === 'coronal' ? [w, n] : [h, n];
  }

  /** From a pixel of a picture to a point in the head, and back. */
  toPoint(plane, column, row, [x, y, z]) {
    if (plane === 'axial') return [this.high[0] - column, this.high[1] - row, z];
    if (plane === 'coronal') return [this.high[0] - column, y, this.high[2] - row];
    return [x, this.high[1] - column, this.high[2] - row];
  }

  toPixel(plane, [x, y, z]) {
    if (plane === 'axial') return [this.high[0] - x, this.high[1] - y];
    if (plane === 'coronal') return [this.high[0] - x, this.high[2] - z];
    return [this.high[1] - y, this.high[2] - z];
  }

  /** Copies one slice out of a volume. */
  slice(volume, plane, point, out) {
    const [w, h, n] = this.size;
    const [columns, rows] = this.shape(plane);
    out ||= new Uint8Array(columns * rows);
    const spot = this.clamp(point);
    if (plane === 'axial') {
      const start = (spot[2] - this.low[2]) * w * h;
      out.set(volume.subarray(start, start + w * h));
    } else if (plane === 'coronal') {
      const row = this.high[1] - spot[1];
      for (let k = 0; k < n; k++) {
        const start = ((n - 1 - k) * h + row) * w;
        out.set(volume.subarray(start, start + w), k * w);
      }
    } else {
      const column = this.high[0] - spot[0];
      for (let k = 0; k < n; k++) for (let j = 0; j < h; j++) out[k * h + j] = volume[((n - 1 - k) * h + j) * w + column];
    }
    return out;
  }

  /** The mean of the slices around a point, `thick` millimeters of them, the way a scanner makes a thicker and calmer slice. */
  slab(volume, plane, point, thick, out) {
    const axis = { sagittal: 0, coronal: 1, axial: 2 }[plane];
    const [columns, rows] = this.shape(plane);
    const sum = new Uint32Array(columns * rows);
    const one = new Uint8Array(columns * rows);
    const reach = (thick - 1) / 2;
    for (let step = -reach; step <= reach; step++) {
      const spot = [...point];
      spot[axis] += step;
      this.slice(volume, plane, spot, one).forEach((value, i) => (sum[i] += value));
    }
    out ||= new Uint8Array(columns * rows);
    for (let i = 0; i < sum.length; i++) out[i] = Math.round(sum[i] / thick);
    return out;
  }

  /** Puts the sheet of tiles from an image file back into one stack. `pixels` is RGBA. */
  unsheet(pixels, width) {
    const [w, h, n] = this.size;
    const volume = new Uint8Array(w * h * n);
    for (let slice = 0; slice < n; slice++) {
      const left = (slice % this.columns) * w;
      const top = Math.floor(slice / this.columns) * h;
      for (let row = 0; row < h; row++) {
        let from = ((top + row) * width + left) * 4;
        let to = (slice * h + row) * w;
        for (let i = 0; i < w; i++, from += 4) volume[to++] = pixels[from];
      }
    }
    return volume;
  }

  /** Hounsfield units for each byte of the CT file. */
  units() {
    const table = new Float32Array(256);
    for (let code = 0; code < 256; code++) {
      const next = Math.max(1, this.hu.findIndex(([c]) => c >= code));
      const [[c0, h0], [c1, h1]] = [this.hu[next - 1], this.hu[next]];
      table[code] = h0 + ((code - c0) / (c1 - c0)) * (h1 - h0);
    }
    return table;
  }
}

/** Gray level for each byte of the CT file, seen through a window. */
export function windowed(units, { level, width }) {
  return Uint8ClampedArray.from(units, (value) => ((value - (level - width / 2)) / width) * 255);
}

/** Gray level for each byte of the MRI file: a little contrast, black kept black. */
export function mriTone() {
  return Uint8ClampedArray.from({ length: 256 }, (_, code) => ((code - 55) / 166) * 255);
}
