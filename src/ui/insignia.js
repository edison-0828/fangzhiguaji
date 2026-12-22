// Palette is shared by the skill guide, inventory, combat and the damage report.
export const stylesBySource = {
  引爆: ['#ff974c', 'M9 0L12 7L15 5V11L11 16H5L1 12V7L5 9L4 4L7 6Z M8 8L5 13L8 15L11 13Z'],
  反击: ['#ffda71', 'M1 3L8 0L15 3V9L12 13L8 16L4 13L1 9Z M4 5V9L8 13L12 9V5L8 3Z M7 4H9V12H7Z'],
  连斩: ['#67ffce', 'M0 6L16 1L11 6Z M0 10L14 7L9 11Z M1 14L11 12L6 16Z'],
  落雷: ['#c29bff', 'M9 0H15L9 6H14L3 16L6 9H1Z'],
  狂袭: ['#ff627a', 'M8 0L14 8V12L10 16H6L2 12V8Z M4 9V12L7 14V12L6 11V7Z'],
  碎裂: ['#7feaff', 'M7 0H9V6L14 2L16 4L10 8L16 12L14 14L9 10V16H7V10L2 14L0 12L6 8L0 4L2 2L7 6Z'],
}
export function crest(source) {
  const [tone, d] = stylesBySource[source]
  return `<svg class="sigil" width="16" height="16" aria-hidden="true" viewBox="0 0 16 16" style="color:${tone}"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`
}
