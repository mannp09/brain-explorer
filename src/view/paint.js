// Paints one slice: gray from the scan, color from the label map.

import { PARTS } from '../core/atlas.js';
import { mriTone, windowed } from '../core/volume.js';
import { WINDOWS } from '../content/scans.js';

export const BONE = 150; // Hounsfield units, above anything soft

export class Painter {
  constructor(grid, labels) {
    Object.assign(this, { grid, labels });
    this.units = grid.units();
    this.tones = { mri: mriTone() };
    for (const [id, window] of Object.entries(WINDOWS)) this.tones[id] = windowed(this.units, window);
    this.tint = new Float32Array(256 * 4);
    this.buffers = {};
  }

  /** `choose` returns null or { color: '#rrggbb', strength: 0 to 1 } for a part and side. */
  color(choose) {
    this.tint.fill(0);
    PARTS.forEach((spot, code) => {
      const pick = spot && choose(spot);
      if (!pick) return;
      const value = parseInt(pick.color.slice(1), 16);
      this.tint.set([value >> 16, (value >> 8) & 255, value & 255, pick.strength], code * 4);
    });
  }

  /**
   * @returns ImageData, one pixel per millimeter. With `clear`, everything outside the head is see-through.
   * `half` leaves only that side, 'left' or 'right', and the parts on the midline.
   */
  paint(volume, tone, plane, point, clear = false, half = 'both') {
    const { grid, tint } = this;
    const [width, height] = grid.shape(plane);
    const kept = (this.buffers[plane] ??= { gray: new Uint8Array(width * height), code: new Uint8Array(width * height) });
    grid.slice(volume, plane, point, kept.gray);
    grid.slice(this.labels, plane, point, kept.code);
    const image = new ImageData(width, height);
    const { data } = image;
    const table = this.tones[tone];
    const away = (i, code) => half !== 'both' && PARTS[code]?.side !== 'mid' && (plane === 'sagittal' ? point[0] : grid.high[0] - (i % width)) > 0 === (half === 'left');
    for (let i = 0, j = 0; i < kept.gray.length; i++, j += 4) {
      const gray = table[kept.gray[i]];
      const code = kept.code[i];
      const c = code * 4;
      // The map was drawn on another head. Where this one has bone there is no brain to color.
      const a = tone !== 'mri' && this.units[kept.gray[i]] > BONE ? 0 : tint[c + 3];
      const lift = a * (0.42 + (0.58 * gray) / 255);
      data[j] = gray * (1 - a) + tint[c] * lift;
      data[j + 1] = gray * (1 - a) + tint[c + 1] * lift;
      data[j + 2] = gray * (1 - a) + tint[c + 2] * lift;
      data[j + 3] = clear && (!(tone === 'mri' ? code : kept.gray[i] > 12) || away(i, code)) ? 0 : 255;
    }
    return image;
  }
}
