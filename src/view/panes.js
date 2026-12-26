// The three slice pictures: scroll, drag the crosshair, or use the slider under each.

import { PLANES } from '../content/scans.js';
import { make } from './dom.js';

const AXIS = { axial: 2, coronal: 1, sagittal: 0 };
const EDGE = { axial: [['R', 'L'], ['Front', 'Back']], coronal: [['R', 'L'], ['Top', 'Bottom']], sagittal: [['Front', 'Back'], ['Top', 'Bottom']] };
const GUIDE = { axial: '#6ea8ff', coronal: '#59d6a1', sagittal: '#ffca62' };

/** Where a slice sits, in words. */
export function describe(plane, value) {
  const mm = Math.abs(Math.round(value));
  if (plane === 'axial') return `${mm} mm ${value < 0 ? 'below' : 'above'} center`;
  if (plane === 'coronal') return `${mm} mm ${value < 0 ? 'behind' : 'in front of'} center`;
  return mm ? `${mm} mm to the patient\u2019s ${value < 0 ? 'left' : 'right'}` : 'The midline';
}

export class Panes {
  constructor(holder, grid, onMove) {
    this.grid = grid;
    this.onMove = onMove;
    this.panes = Object.fromEntries(Object.keys(PLANES).map((plane) => [plane, this.build(plane, holder)]));
    new ResizeObserver(() => this.draw()).observe(holder);
  }

  build(plane, holder) {
    const canvas = make('canvas');
    canvas.setAttribute('role', 'img');
    const slider = make('input', { type: 'range', min: this.grid.low[AXIS[plane]], max: this.grid.high[AXIS[plane]], step: 1 });
    slider.setAttribute('aria-label', `${PLANES[plane].name} slice`);
    const [[left, right], [top, bottom]] = EDGE[plane];
    const letters = [make('b', { className: 'left' }, left), make('b', { className: 'right' }, right), make('b', { className: 'top' }, top), make('b', { className: 'bottom' }, bottom)];
    for (const letter of letters) letter.setAttribute('aria-hidden', 'true');
    const title = make('figcaption', {}, make('i'), PLANES[plane].name);
    title.firstChild.className = plane;
    const figure = make('figure', { className: `pane ${plane}` }, canvas, title, ...letters, slider);
    holder.append(figure);

    const move = (event) => {
      const at = this.point(plane, event);
      if (at) this.onMove(at);
    };
    let held = false;
    canvas.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      held = true;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Already released.
      }
      move(event);
    });
    canvas.addEventListener('pointermove', (event) => held && move(event));
    for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, () => (held = false));
    let turn = 0;
    canvas.addEventListener('wheel', (event) => {
      if (this.locked) return;
      event.preventDefault();
      turn += event.deltaY * (event.deltaMode ? 30 : 1);
      const steps = Math.trunc(turn / 30);
      if (!steps) return;
      turn -= steps * 30;
      this.step(plane, -steps);
    }, { passive: false });
    slider.addEventListener('input', () => {
      const point = [...this.view.point];
      point[AXIS[plane]] = Number(slider.value);
      this.onMove(point);
    });
    return { figure, canvas, slider, pen: canvas.getContext('2d'), small: document.createElement('canvas') };
  }

  step(plane, by) {
    const point = [...this.view.point];
    point[AXIS[plane]] += by;
    this.onMove(this.grid.clamp(point));
  }

  fit(plane) {
    const { canvas } = this.panes[plane];
    const [width, height] = this.grid.shape(plane);
    const scale = Math.min(canvas.clientWidth / (width + 6), (canvas.clientHeight - 34) / (height + 4));
    return { scale, left: (canvas.clientWidth - width * scale) / 2, top: (canvas.clientHeight - 30 - height * scale) / 2, width, height };
  }

  point(plane, event) {
    if (this.locked || !this.view) return null;
    const box = this.panes[plane].canvas.getBoundingClientRect();
    const { scale, left, top } = this.fit(plane);
    const column = (event.clientX - box.left - left) / scale - 0.5;
    const row = (event.clientY - box.top - top) / scale - 0.5;
    return this.grid.clamp(this.grid.toPoint(plane, column, row, this.view.point));
  }

  /** view: { images, point, cross, name } */
  show(view) {
    this.view = view;
    this.draw();
  }

  draw() {
    if (!this.view) return;
    const { images, point, cross, name } = this.view;
    for (const [plane, pane] of Object.entries(this.panes)) {
      const { canvas, pen, small, slider } = pane;
      const { clientWidth, clientHeight } = canvas;
      if (!images[plane] || !clientWidth) continue;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(clientWidth * ratio) || canvas.height !== Math.round(clientHeight * ratio)) {
        canvas.width = Math.round(clientWidth * ratio);
        canvas.height = Math.round(clientHeight * ratio);
      }
      const { scale, left, top, width, height } = this.fit(plane);
      small.width = width;
      small.height = height;
      small.getContext('2d').putImageData(images[plane], 0, 0);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.fillStyle = '#000';
      pen.fillRect(0, 0, clientWidth, clientHeight);
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(small, left, top, width * scale, height * scale);
      slider.value = point[AXIS[plane]];
      const where = describe(plane, point[AXIS[plane]]);
      slider.setAttribute('aria-valuetext', where);
      canvas.setAttribute('aria-label', this.locked ? 'A slice of the scan' : `${name} ${PLANES[plane].name.toLowerCase()} slice, ${where.toLowerCase()}`);
      if (!cross) continue;
      const [c, r] = this.grid.toPixel(plane, point);
      const x = left + (c + 0.5) * scale;
      const y = top + (r + 0.5) * scale;
      const lines = { axial: ['sagittal', 'coronal'], coronal: ['sagittal', 'axial'], sagittal: ['coronal', 'axial'] }[plane];
      pen.lineWidth = 1;
      pen.globalAlpha = 0.75;
      // A gap in the middle keeps the spot itself in view.
      const line = (color, ...to) => {
        pen.strokeStyle = color;
        pen.beginPath();
        for (const [x1, y1, x2, y2] of to) {
          pen.moveTo(x1, y1);
          pen.lineTo(x2, y2);
        }
        pen.stroke();
      };
      line(GUIDE[lines[0]], [x, top, x, y - 7], [x, y + 7, x, top + height * scale]);
      line(GUIDE[lines[1]], [left, y, x - 7, y], [x + 7, y, left + width * scale, y]);
      pen.globalAlpha = 1;
    }
  }
}
