// Ten questions, mixed from three kinds. `random` returns 0 to 1, so a test can fix it.

export const ROUND = 10;

const EASY = ['precentral', 'postcentral', 'superiorTemporal', 'cerebellum', 'brainstem', 'parsOpercularis', 'lateralOccipital', 'superiorParietal', 'rostralMiddleFrontal', 'inferiorParietal', 'middleTemporal'];
const DEEP = ['hippocampus', 'amygdala', 'thalamus', 'caudate', 'putamen', 'lateralVentricle', 'opticChiasm'];
const SLICE = ['thalamus', 'putamen', 'caudate', 'hippocampus', 'lateralVentricle', 'cerebellum', 'brainstem', 'insula', 'precuneus', 'pericalcarine'];
const PLANES = ['axial', 'coronal', 'sagittal'];

export function shuffle(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** `flat` leaves out the questions that need the 3D brain. */
export function makeQuiz(random = Math.random, flat = false) {
  const [easy, deep, slice] = [EASY, DEEP, SLICE].map((list) => shuffle(list, random));
  const [first, second, third] = shuffle(PLANES, random);
  const choices = (answer, pool) => shuffle([answer, ...shuffle(pool.filter((name) => name !== answer), random).slice(0, 3)], random);
  const named = (count) => slice.slice(0, count).map((answer) => ({ kind: 'name', answer, choices: choices(answer, SLICE) }));
  const planes = (list) => list.map((answer) => ({ kind: 'plane', answer, choices: PLANES }));
  if (flat) return shuffle([...named(ROUND - 3), ...planes([first, second, third])], random);
  // A find question carries four names too, for anyone who cannot point at the brain.
  const questions = [
    ...easy.slice(0, 3).map((answer) => ({ kind: 'find', answer, choices: choices(answer, EASY) })),
    ...deep.slice(0, 2).map((answer) => ({ kind: 'find', answer, deep: true, choices: choices(answer, DEEP) })),
    ...named(3),
    ...planes([first, second]),
  ];
  // Start with an easy one, then mix.
  return [questions[0], ...shuffle(questions.slice(1), random)];
}
