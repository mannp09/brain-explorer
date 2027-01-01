// What every part looks like in each view.

import { ARTERIES } from '../content/arteries.js';
import { REGIONS } from '../content/regions.js';
import { TASKS } from '../content/functions.js';
import { isDeep } from './scene/brain.js';

const GRAY = '#6f6c70';
const NOW = '#ffb52e';
const DONE = '#b8792c';
const CLAY = '#cbb0a4';
const solid = { look: 'solid' };
const veil = { look: 'glass' };
const none = { look: 'hidden' };

// On the inner face, on the underside or in a fold: from outside, a whole brain shows little or nothing of these.
const TUCKED = new Set([
  'rostralAnteriorCingulate', 'caudalAnteriorCingulate', 'posteriorCingulate', 'isthmusCingulate', 'insula', 'medialOrbitofrontal', 'paracentral', 'precuneus', 'cuneus',
  'pericalcarine', 'lingual', 'fusiform', 'parahippocampal', 'entorhinal', 'transverseTemporal', 'opticChiasm', 'brainstem', 'vermis',
]);
// Deep parts that still hide the picked one when the outside is glass.
const COVERS = {
  pallidum: ['putamen'], thalamus: ['putamen'], accumbens: ['caudate'], basalForebrain: ['putamen'], hippocampus: ['lateralVentricle'],
  ventralDiencephalon: ['putamen', 'pallidum', 'thalamus'], thirdVentricle: ['putamen', 'pallidum', 'thalamus'],
};
export const isBuried = (name) => Boolean(name) && (isDeep(name) || TUCKED.has(name));

/**
 * Is the outside glass right now? `glass` is what the button says: true, false, or null for automatic.
 * Automatic turns the outside to glass only while a picked part is buried and nothing else uncovers it.
 */
export const seeThrough = ({ glass, part, buried, half, peel, explode, cut }) => glass ?? Boolean(part && buried && half === 'both' && peel < 0.5 && !explode && !cut);

function around(name) {
  // The rest of the brain when something inside is on show.
  if (name === 'whiteMatter' || isDeep(name)) return none;
  return veil;
}

const lights = (stop, part) => stop.part === part.name && (stop.side === 'both' || part.side === 'mid' || stop.side === part.side);

export function dress(state) {
  const { view } = state;
  if (view === 'explore') return (part) => explore(state, part);
  if (view === 'functions') {
    const task = TASKS.find(({ id }) => id === state.task);
    return (part) => {
      if (lights(task.stops[state.step], part)) return { look: 'solid', color: NOW, glow: 0.42, groove: 0.75 };
      if (task.stops.slice(0, state.step).some((stop) => lights(stop, part))) return { look: 'solid', color: DONE, glow: 0.1, groove: 0.8 };
      return around(part.name);
    };
  }
  if (view === 'blood') {
    return (part) => {
      const { artery, group } = REGIONS[part.name];
      if (state.artery) return artery === state.artery ? { look: 'solid', color: ARTERIES[artery].color, glow: 0.12 } : around(part.name);
      if (isDeep(part.name) || part.name === 'whiteMatter') return none;
      return { look: 'solid', color: artery ? ARTERIES[artery].color : GRAY, dim: group === 'fluid' ? 0.3 : 0 };
    };
  }
  if (view === 'scans') return (part) => (part.name === state.spot?.part && part.name !== 'whiteMatter' && (part.side === 'mid' || part.side === state.spot.side) ? { look: 'solid', glow: 0.3 } : state.scan === 'ct' ? none : around(part.name));
  if (view === 'views') return (part) => standard(state, part);
  return (part) => quiz(state, part);
}

/** A standard view: whole, cut open, or glass with the structures of the view inside in their own colors. */
function standard({ open, colored = {}, found }, part) {
  const color = colored[part.name];
  const picked = found !== null && color?.index === found;
  if (open === 'glass') {
    if (color) return { look: 'solid', color: color.color, glow: picked ? 0.3 : 0.06, dim: found !== null && !picked ? 0.5 : 0 };
    return part.name === 'whiteMatter' || isDeep(part.name) ? none : veil;
  }
  if (open === 'whole' && (part.name === 'whiteMatter' || isDeep(part.name))) return none;
  return picked ? { look: 'solid', color: color.color, glow: 0.2 } : open === 'open' && part.name !== 'whiteMatter' && !isDeep(part.name) ? { look: 'ghost' } : solid;
}

function explore(state, part) {
  if (state.half !== 'both' && part.side !== 'mid' && part.side !== state.half) return none;
  const { peel, explode, cut } = state;
  const picked = part.name === state.part && (part.side === 'mid' || !state.side || part.side === state.side);
  const lit = { look: 'solid', glow: 0.24, groove: 0.8 };
  if (picked) return lit;
  if (seeThrough(state)) {
    if (part.name === 'whiteMatter') return none;
    // A deep part that hides the picked one turns to glass with the rest.
    if (!isDeep(part.name) || COVERS[state.part]?.includes(part.name)) return veil;
    return { look: 'solid', dim: state.part ? 0.55 : 0 };
  }
  const open = peel || explode || cut || state.half !== 'both';
  if (part.name === 'whiteMatter' && !open) return none;
  if (isDeep(part.name) && !open) return none;
  return { look: 'solid', dim: state.part ? 0.5 : 0 };
}

function quiz({ quiz: game }, part) {
  const question = game?.question;
  if (!question || question.kind !== 'find') return solid;
  // Named instead of found: the part is lit from the start.
  if (game.words && !game.reply && part.name === question.answer) return { look: 'solid', color: NOW, glow: 0.3 };
  if (question.deep) {
    if (part.name === 'whiteMatter') return none;
    if (!isDeep(part.name) && part.name !== 'opticChiasm') return veil;
  } else if (isDeep(part.name) || part.name === 'whiteMatter') return none;
  if (game.reply) {
    if (part.name === question.answer) return { look: 'solid', color: '#30d158', glow: 0.25 };
    if (part.name === game.reply) return { look: 'solid', color: '#ff6961', glow: 0.1 };
  }
  return { look: 'solid', color: CLAY };
}
