// Pixel silhouettes keep action icons independent of platform emoji fonts.
const glyphs = {
  switch: 'M1 3h9V0l5 5-5 4V6H1zM15 10H6V7l-5 5 5 4v-3h9z',
  up: 'M1 8l7-7 7 7h-4v4H5V8zM5 13h6v2H5z',
  sword: 'M14 1h-4l-7 8 4 4 7-8zM1 7l8 8h2L1 5zM1 12l3-3 3 3-3 3H1z',
  flag: 'M2 1h2v14H2zM5 2h9l-3 4 3 4H5z',
  compare: 'M1 3h4v10H1zM7 1h3v12H7zM12 6h3v7h-3zM1 14h14v1H1z',
  lock: 'M4 2h8v2H6v4h4V4h2v4h2v7H2V8h2zM7 10v3h2v-3z',
  wear: 'M5 1h6v3h4v4h-3v7H4V8H1V4h4zM6 2v3h1v1h2V5h1V2z',
  sliders: 'M1 3h14v2H1zM4 1h3v6H4zM1 11h14v2H1zM9 9h3v6H9z',
  plus: 'M6 2h4v4h4v4h-4v4H6v-4H2V6h4z',
  break: 'M1 4l7-4 7 4-7 4zM1 6l6 4v6l-6-4zM10 10l5-3v6l-5 3z',
}
export function icon(key) {
  return `<svg class="actionIcon" aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path fill-rule="${key === 'sliders' ? 'nonzero' : 'evenodd'}" d="${glyphs[key]}"/></svg>`
}
