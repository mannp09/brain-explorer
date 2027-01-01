// Numbers the sources in the order the page lists them.

export const KINDS = ['Reference', 'Guideline', 'Paper', 'Data'];

export function numberSources(sources) {
  const order = KINDS.flatMap((kind) => Object.keys(sources).filter((id) => sources[id].kind === kind));
  return new Map(order.map((id, i) => [id, i + 1]));
}
