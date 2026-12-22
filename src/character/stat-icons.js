// 12-pixel silhouettes, drawn with integer coordinates for the compact attribute rows.
const marks = [
  ['#ff7277', 'M1 3h1V2h3v1h2V2h3v1h1v4h-1v1H9v1H8v1H7v1H5v-1H4V9H3V8H2V7H1z'],
  ['#ffe3a1', 'M8 1h3v3L6 9l1 1-1 1-2-2-2 2-1-1 2-2-2-2 1-1 2 1z'],
  ['#ff9f45', 'M6 0l1 4 4-2-2 4 3 2-5 0-1 4-1-4-5 1 3-3-2-4 4 2z'],
  ['#71ecde', 'M1 2h3l3 4-3 4H1l3-4z M6 2h3l3 4-3 4H6l3-4z'],
  ['#72b8ff', 'M1 2l5-2 5 2v5l-2 3-3 2-3-2-2-3z'],
  ['#e991ff', 'M6 0l4 6v3l-2 2H4L2 9V6z'],
]
export function iconForStat(i) {
  const [color, path] = marks[i]
  return `<svg class="statIcon" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="${color}" d="${path}"/><path fill="#fff" opacity=".75" d="M3 4h2v1H3z"/></svg>`
}
