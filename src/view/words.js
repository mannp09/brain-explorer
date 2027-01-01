// Text with its source numbers attached.

import { SOURCES } from '../content/sources.js';
import { KINDS, numberSources } from '../core/cite.js';
import { make } from './dom.js';

const numbers = numberSources(SOURCES);

export function cite(from) {
  const mark = make('sup', { className: 'cite' });
  for (const id of from) {
    const link = make('a', { href: `#source-${numbers.get(id)}` }, String(numbers.get(id)));
    link.setAttribute('aria-label', `Source ${numbers.get(id)}: ${SOURCES[id].title}`);
    mark.append(link);
  }
  return mark;
}

export const say = (statement, tag = 'p') => make(tag, {}, statement.text, cite(statement.from));

export function listSources(holder) {
  const heads = { Reference: 'Textbooks And Health Agencies', Guideline: 'Clinical Guidelines', Paper: 'Research Papers', Data: 'The Scans And The Map' };
  for (const kind of KINDS) {
    const list = make('ol', { start: Math.min(...[...numbers].filter(([id]) => SOURCES[id].kind === kind).map(([, n]) => n)) });
    for (const [id, number] of numbers) {
      const { title, where, url } = SOURCES[id];
      if (SOURCES[id].kind !== kind) continue;
      list.append(make('li', { id: `source-${number}` }, make('a', { href: url }, title), make('span', {}, where)));
    }
    holder.append(make('section', {}, make('h3', {}, heads[kind]), list));
  }
}
