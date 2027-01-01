// The address bar holds the view, so a link opens the same thing.

export const VIEWS = ['explore', 'functions', 'blood', 'scans', 'views', 'quiz'];

export function writeLink({ view, part, side, task, artery, scan, shot }) {
  const words = [view];
  if (view === 'explore' && part) words.push(part, ...(side && side !== 'mid' ? [side] : []));
  if (view === 'functions' && task) words.push(task);
  if (view === 'blood' && artery) words.push(artery);
  if (view === 'scans' && scan) words.push(scan);
  if (view === 'views' && shot) words.push(shot);
  return `#${words.join('/')}`;
}

/** Anything unknown is dropped, so a bad link still opens the page. */
export function readLink(hash, { regions, tasks, arteries, shots = [] }) {
  const [view, second, third] = hash.replace(/^#/, '').split('/');
  if (!VIEWS.includes(view)) return null;
  const has = (book) => (second && Object.hasOwn(book, second) ? second : undefined);
  const out = { view };
  if (view === 'explore' && has(regions)) Object.assign(out, { part: second, side: ['left', 'right'].includes(third) ? third : undefined });
  if (view === 'functions' && tasks.some((task) => task.id === second)) out.task = second;
  if (view === 'blood' && has(arteries)) out.artery = second;
  if (view === 'scans' && ['mri', 'ct'].includes(second)) out.scan = second;
  if (view === 'views' && shots.some(({ id }) => id === second)) out.shot = second;
  return out;
}
