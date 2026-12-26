// The thread drawn for each step of an act, as points in the head (MNI millimeters, x to the right).
// Anchors sit inside the region they name; a test checks each one against the label map.

export const ANCHORS = {
  'hand/precentral': [38, -20, 58], // the hand part of the motor strip, between the leg on top and the face below
  'say/precentral': [54, -4, 28], // the face part, low on the strip
  'listen/superiorTemporal': [60, -36, 14], // the back of the ridge
  'say/superiorTemporal': [60, -36, 14],
  'read/superiorTemporal': [60, -36, 14],
  'read/fusiform': [42, -56, -18],
  'hand/brainstem': [0, -40, -52], // the medulla
  'touch/brainstem': [0, -44, -52],
  'balance/brainstem': [0, -38, -42],
};

/** Points for one stop: one on each side it lights. */
export function anchors(task, stop, middles) {
  const [x, y, z] = ANCHORS[`${task.id}/${stop.part}`] ?? middles[stop.part];
  if (stop.side === 'mid') return [[x, y, z]];
  const sides = { right: [1], left: [-1], both: [1, -1] }[stop.side];
  return sides.map((sign) => [Math.abs(x) * sign, y, z]);
}

/** Routes into a stop from the one before it. Each bows away from the center so it can be seen. */
export function legs(task, step, middles) {
  if (!step) return [];
  const from = anchors(task, task.stops[step - 1], middles);
  const to = anchors(task, task.stops[step], middles);
  const pairs = from.length === to.length ? from.map((a, i) => [a, to[i]]) : from.flatMap((a) => to.map((b) => [a, b]));
  return pairs.map(([a, b]) => {
    const middle = a.map((value, i) => (value + b[i]) / 2);
    const away = [middle[0], middle[1] + 18, middle[2] - 4];
    const length = Math.hypot(...away) || 1;
    const bow = 0.16 * Math.hypot(...a.map((value, i) => value - b[i]));
    return [a, middle.map((value, i) => value + (away[i] / length) * bow), b];
  });
}
