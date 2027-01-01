// The reading panel beside the two pictures: what to look at and in what order,
// what to measure, how it is written up, and when and how the slice is taken.

import { SOURCES } from '../content/sources.js';
import { make } from './dom.js';
import { cite, say } from './words.js';

const TABS = [['read', 'Read'], ['measure', 'Measure'], ['report', 'Report'], ['get', 'Get It']];

const block = (title, ...children) => make('section', { className: 'block' }, make('h4', {}, title), ...children);
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const spare = (ids) => make('span', { className: 'refs' }, cite(ids));

/** "Lead: question", with the lead word in bold. */
function led(text) {
  const at = text.indexOf(':');
  return at < 0 || at > 44 ? make('span', {}, text) : make('span', {}, make('b', {}, text.slice(0, at + 1)), text.slice(at + 1));
}

/** A source by its short name, the way a reader would ask for it. */
function named(id) {
  const { title, where, kind, url } = SOURCES[id];
  const year = /\b(?:19|20)\d\d\b/.exec(where)?.[0] ?? '';
  const name = kind === 'Guideline' ? `${where.startsWith('American Heart') ? 'AHA And ASA' : 'ACR'} Guideline` : kind === 'Paper' ? where.split(',')[0] : where.startsWith('Merck') ? 'Merck Manual' : title;
  return make('a', { href: url, title }, `${name} ${year}`.trim());
}

export class Sheet {
  /** onLook gets the number of the structure whose step was pressed, or null. */
  constructor(tabs, body, onLook) {
    Object.assign(this, { tabs, body, onLook, tab: 'read', held: null, step: null });
    tabs.append(...TABS.map(([id, name], k) => {
      const button = make('button', { type: 'button', id: `tab-${id}` }, name);
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', body.id);
      button.addEventListener('click', () => this.turn(id));
      button.addEventListener('keydown', ({ key }) => {
        const by = { ArrowRight: 1, ArrowLeft: -1 }[key];
        if (!by) return;
        const next = (k + by + TABS.length) % TABS.length;
        this.turn(TABS[next][0]);
        tabs.children[next].focus();
      });
      return button;
    }));
  }

  show(view) {
    Object.assign(this, { view, held: null, step: null });
    this.turn(this.tab);
  }

  turn(tab) {
    this.tab = tab;
    TABS.forEach(([id], k) => {
      const button = this.tabs.children[k];
      button.setAttribute('aria-selected', String(id === tab));
      button.tabIndex = id === tab ? 0 : -1;
    });
    this.body.setAttribute('aria-labelledby', `tab-${tab}`);
    this.body.replaceChildren(...this[tab](this.view));
    this.body.scrollTop = 0;
    this.mark(this.held, this.step);
  }

  /** Light up the steps about one structure, or only the step that was pressed. */
  mark(key, step = null) {
    this.held = key;
    this.step = step;
    for (const button of this.body.querySelectorAll('[data-look]')) button.setAttribute('aria-pressed', String(button.dataset.look === String(key) && (step === null || step === button.dataset.step)));
  }

  read({ shows, hook, read, flags }) {
    const steps = make('ol', { className: 'looks' }, ...read.map(({ find, text, from }, k) => {
      const row = make(find === null ? 'div' : 'button', { className: 'step' }, make('i', {}, String(k + 1)), led(text));
      if (find !== null) {
        row.type = 'button';
        Object.assign(row.dataset, { look: find, step: k });
        row.addEventListener('click', () => {
          const off = row.getAttribute('aria-pressed') === 'true' && this.step !== null;
          this.onLook(off ? null : find);
          this.mark(off ? null : find, off ? null : row.dataset.step);
          if (!off && matchMedia('(max-width: 1120px)').matches) row.scrollIntoView({ block: 'nearest' }); // clear of the pinned picture
        });
      }
      return make('li', {}, row, spare(from));
    }));
    const alarm = block('Do Not Miss', ...flags.map((one) => say(one)));
    alarm.classList.add('alarm');
    const lead = say(shows);
    lead.classList.add('shows');
    return [lead, block('Look In This Order', steps), alarm, block('Remember', say(hook))];
  }

  measure({ measure, next }) {
    const rows = measure.map(({ name, normal, alarm, from }) => {
      const pair = (kind, title, text) => make('div', { className: kind }, make('dt', {}, title), make('dd', {}, ...capital(text).split('; ').map((part) => make('span', {}, capital(part)))));
      return make('div', { className: 'gauge' }, make('h4', {}, name), make('dl', {}, pair('ok', 'Normal', normal), pair('bad', 'Watch', alarm)), make('p', { className: 'from' }, ...from.map(named)));
    });
    return [...rows, block('What It Changes', say(next)), make('p', { className: 'fine' }, 'Limits differ between studies and scanners. Read a number together with the patient, the other slices and older scans.')];
  }

  report({ write }) {
    const sample = (title, kind, { text, from }) => {
      const copy = make('button', { type: 'button', className: 'pill' }, 'Copy');
      copy.setAttribute('aria-label', `Copy the ${title.toLowerCase()}`);
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(text);
          copy.textContent = 'Copied';
        } catch {
          copy.textContent = 'Not Copied';
        }
        setTimeout(() => { copy.textContent = 'Copy'; }, 1600);
      });
      return make('section', { className: `sample ${kind}` }, make('header', {}, make('h4', {}, title), copy), make('blockquote', {}, text), spare(from));
    };
    return [
      sample('Normal Study', 'ok', write.normal),
      sample('Example Finding', 'bad', write.finding),
      block('What A Line Needs', make('ul', {}, ...['What is there and on which side, left or right.', 'How bright it is next to gray matter, and whether that looks new or old.', 'How big it is, with its unit.', 'What it pushes on: shift, fluid spaces, herniation.'].map((text) => make('li', {}, text)))),
      make('p', { className: 'fine' }, 'Both examples are made up to show the wording. They are not from a patient.'),
    ];
  }

  get({ when, taken, level }) {
    return [block('When It Is Ordered', say(when)), block('How It Is Taken', say(taken)), block('How To Know The Level', say(level))];
  }
}
