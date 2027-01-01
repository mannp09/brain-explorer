// The scan picture of a standard view: one slice, its two colored edges, the names, and the point it shares with the brain.

import { $, make, svg } from './dom.js';

const EDGES = { axial: ['R', 'L'], coronal: ['R', 'L'], sagittal: ['Front', 'Back'] };
const WIDE = 460; // from this width names stand beside the picture; below it the marks carry numbers

export class Film {
  /** `on.point(point, tapped)` gets a point on the slice, or null when the pointer leaves. `on.pick(index)` gets a name. */
  constructor(holder, grid, on) {
    Object.assign(this, { holder, grid, on });
    this.canvas = make('canvas', { tabIndex: 0 });
    this.canvas.setAttribute('role', 'application');
    this.marks = svg('svg', { 'aria-hidden': 'true' });
    this.names = make('div', { className: 'names' });
    this.says = $('says');
    this.ends = ['left', 'right'].map((side) => make('b', { className: `edge ${side}` }));
    for (const end of this.ends) end.setAttribute('aria-hidden', 'true');
    holder.append(this.canvas, this.marks, this.names, ...this.ends);
    this.small = document.createElement('canvas');
    this.pen = this.canvas.getContext('2d');
    const { canvas } = this;
    canvas.addEventListener('pointermove', (event) => event.pointerType === 'mouse' && on.point(this.at(event), false));
    canvas.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && on.point(null, false));
    canvas.addEventListener('click', (event) => on.point(this.at(event), true));
    canvas.addEventListener('keydown', (event) => {
      const by = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[event.key];
      if (!by || !this.view) return;
      event.preventDefault();
      const { plane, point, shared } = this.view;
      const [column, row] = grid.toPixel(plane, shared ?? point);
      on.point(grid.clamp(grid.toPoint(plane, column + by[0], row + by[1], point)), false);
    });
    new ResizeObserver(() => this.draw()).observe(holder);
  }

  fit() {
    const { clientWidth: wide, clientHeight: tall } = this.holder;
    const [width, height] = this.grid.shape(this.view.plane);
    const beside = wide >= WIDE;
    // Room at the sides for names, or for the two edges.
    const keys = matchMedia('(min-width: 1321px)').matches ? 56 : 0; // the keys that lie on the foot of the picture
    const [top, bottom, side] = beside ? [18, 18 + keys, 124] : [10, 10, 18];
    const scale = Math.min((wide - side * 2) / width, (tall - top - bottom) / height);
    return { scale, beside, wide, tall, left: (wide - width * scale) / 2, top: top + (tall - top - bottom - height * scale) / 2, width: width * scale, height: height * scale };
  }

  at(event) {
    if (!this.view) return null;
    const box = this.holder.getBoundingClientRect();
    const { scale, left, top, width, height } = this.fit();
    const [x, y] = [event.clientX - box.left - left, event.clientY - box.top - top];
    if (x < 0 || y < 0 || x > width || y > height) return null;
    return this.grid.clamp(this.grid.toPoint(this.view.plane, x / scale - 0.5, y / scale - 0.5, this.view.point));
  }

  /** view: { image, plane, point, shared, says, label, labels: [{ index, tag, name, point, color, on }] } */
  show(view) {
    this.view = view;
    this.draw();
  }

  /** Only the shared point and the line under the picture. Cheap enough for every move of the pointer. */
  mark(shared, says) {
    if (!this.view) return;
    Object.assign(this.view, { shared, says });
    if (this.says.textContent !== says) this.says.textContent = says;
    this.point();
  }

  point() {
    this.cross?.remove();
    const { shared, plane, labels } = this.view;
    // A picked name is its own mark.
    if (!shared || labels.some((one) => one.on && one.point.every((value, i) => value === shared[i]))) return;
    const { scale, left, top } = this.fit();
    const [column, row] = this.grid.toPixel(plane, shared);
    this.cross = svg('g', { class: 'cross', transform: `translate(${left + (column + 0.5) * scale} ${top + (row + 0.5) * scale})` }, svg('circle', { r: 7 }), svg('circle', { r: 2.2, class: 'core' }));
    this.marks.append(this.cross);
  }

  draw() {
    const { view, canvas, pen, small, marks, names } = this;
    if (!view || !this.holder.clientWidth) return;
    const { image, plane, says, label, labels } = view;
    const box = this.fit();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    [canvas.width, canvas.height] = [Math.round(box.wide * ratio), Math.round(box.tall * ratio)];
    [small.width, small.height] = [image.width, image.height];
    small.getContext('2d').putImageData(image, 0, 0);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, box.wide, box.tall);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(small, box.left, box.top, box.width, box.height);
    canvas.setAttribute('aria-label', label);
    this.says.textContent = says;
    this.ends.forEach((end, i) => {
      const word = EDGES[plane][i];
      if (end.textContent !== word) end.textContent = word;
      end.style.transform = `translate(${i ? box.left + box.width + 3 : box.left - 6}px, ${box.top}px)`;
      end.style.height = `${box.height}px`;
    });
    marks.replaceChildren();
    names.replaceChildren();
    const spots = labels.map((one) => {
      const [column, row] = this.grid.toPixel(plane, one.point);
      return { ...one, x: box.left + (column + 0.5) * box.scale, y: box.top + (row + 0.5) * box.scale };
    });
    if (box.beside) this.beside(spots, box);
    else {
      // The picked one is drawn last, on top.
      spots.sort((a, b) => a.on - b.on);
      const real = spots.map(({ x, y }) => ({ x, y }));
      apart(spots).forEach(({ x, y, tag, color, on }, i) => {
        // A mark that had to move keeps a line to its real spot.
        const from = real[i];
        if (Math.hypot(from.x - x, from.y - y) > 5) marks.prepend(svg('path', { d: `M${x} ${y}L${from.x} ${from.y}`, class: 'on' }), svg('circle', { cx: from.x, cy: from.y, r: 2, fill: color }));
        marks.append(svg('g', { class: `mark${on ? ' on' : ''}`, transform: `translate(${x} ${y})` }, svg('circle', { r: tag.length > 1 ? 9.5 : 8, fill: color }), svg('text', {}, tag)));
      });
    }
    this.point();
  }

  /** Names in a column on each side, spread so none overlap, each with a line to its spot. */
  beside(spots, box) {
    const middle = box.left + box.width / 2;
    const columns = [[], []];
    for (const spot of spots.sort((a, b) => a.x - b.x)) columns[spot.x < middle - 4 ? 0 : 1].push(spot);
    // Spots on the midline go to the shorter column.
    for (const spot of spots.filter(({ x }) => Math.abs(x - middle) < 14)) {
      const from = columns.findIndex((column) => column.includes(spot));
      if (columns[from].length <= columns[1 - from].length) continue;
      columns[from].splice(columns[from].indexOf(spot), 1);
      columns[1 - from].push(spot);
    }
    columns.forEach((column, right) => {
      // From top to bottom. Of two at the same height the one nearer the names goes first, so their lines do not cross.
      const rank = ({ x, y }) => y + (right ? box.wide - x : x) * 0.16;
      column.sort((a, b) => rank(a) - rank(b));
      const nodes = column.map((spot) => {
        const node = make('button', { type: 'button', className: `name-tag${right ? ' right' : ''}${spot.on ? ' on' : ''}`, onclick: () => this.on.pick(spot.index) }, spot.name);
        node.style.setProperty('--dot', spot.color);
        node.style.maxWidth = `${(right ? box.wide - box.left - box.width : box.left) - 18}px`;
        node.tabIndex = -1; // the list under the picture has the same names for the keyboard
        node.setAttribute('aria-hidden', 'true');
        this.names.append(node);
        return node;
      });
      const tall = nodes.map((node) => node.offsetHeight + 6);
      const [low, high] = [12, box.tall - 8];
      const y = column.map((spot, i) => spot.y - tall[i] / 2);
      for (let i = 0; i < y.length; i++) y[i] = Math.max(y[i], i ? y[i - 1] + tall[i - 1] : low);
      for (let i = y.length - 1; i >= 0; i--) y[i] = Math.min(y[i], (i < y.length - 1 ? y[i + 1] : high) - tall[i]);
      column.forEach((spot, i) => {
        const node = nodes[i];
        node.style.transform = `translate(${right ? box.wide - 8 - node.offsetWidth : 8}px, ${y[i]}px)`;
        const start = right ? box.wide - 8 - node.offsetWidth - 3 : 8 + node.offsetWidth + 3;
        this.marks.append(svg('path', { d: `M${start} ${y[i] + (tall[i] - 6) / 2}L${spot.x} ${spot.y}`, class: spot.on ? 'on' : '' }), svg('circle', { cx: spot.x, cy: spot.y, r: spot.on ? 4.5 : 3.2, fill: spot.color }));
      });
    });
  }
}

/** Pushes numbered marks that would touch away from each other. */
function apart(spots) {
  for (let round = 0; round < 24; round++) {
    for (const a of spots) for (const b of spots) {
      if (a === b) continue;
      const [dx, dy] = [b.x - a.x || 0.1, b.y - a.y || 0.1];
      const gap = Math.hypot(dx, dy);
      if (gap >= 18) continue;
      const push = (18 - gap) / 2 / gap;
      a.x -= dx * push; a.y -= dy * push;
      b.x += dx * push; b.y += dy * push;
    }
  }
  return spots;
}
