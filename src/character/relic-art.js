// Original 48-unit pixel silhouettes. Mirrored metalwork shares a single light direction.
const ink = '#0b0920',
  gold = '#ffa92e',
  sun = '#fff191',
  bronze = '#ad491e',
  white = '#ffffed'
const path = (fill, d, stroke = 'none', w = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="bevel"/>`
const both = (s) => s + '<g transform="translate(48 0) scale(-1 1)">' + s + '</g>'
const star = (x, y) => `<path fill="#fffbd3" d="M${x} ${y}h1v3h3v1h-3v3h-1v-3h-3v-1h3z"/>`
function jewel(x, y, r, c, l, d) {
  return (
    `<g transform="translate(${x} ${y}) scale(${r / 8})">` +
    path(c, 'M-8 -4L0 -10L8 -4V4L0 11L-8 4Z', ink, 4) +
    path(c, 'M-8 -4L0 -10L8 -4V4L0 11L-8 4Z', sun, 1.5) +
    path(l, 'M-8 -4L0 -10L8 -4L0 -6L-4 -2L-8 4Z') +
    path(d, 'M8 -4V4L0 10L-8 4L-3 2L0 5L4 1Z') +
    path(white, 'M-5 -3L0 -7L2 -5L-3 0Z') +
    '</g>'
  )
}
function ring() {
  return (
    path('none', 'M13 16C-6 37 19 56 37 34Q47 17 30 13Z', ink, 11) +
    path('none', 'M13 16C-6 37 19 56 37 34Q47 17 30 13', bronze, 8) +
    path('none', 'M13 16C-6 37 19 56 37 34Q47 17 30 13', gold, 5) +
    path('none', 'M10 20Q-1 43 24 42M35 34L39 27', sun, 2) +
    both(
      path(gold, 'M23 25L12 23L4 11L13 14L10 4L21 11Z', ink, 2) +
        path('#6de443', 'M18 20L7 14L13 21L19 22L14 9Z') +
        path(sun, 'M20 24L12 23L8 17L16 22Z'),
    ) +
    jewel(24, 15, 10, '#19dc74', '#acff4f', '#086d56') +
    star(17, 4) +
    star(36, 29)
  )
}
function shield() {
  return (
    both(
      path('#36328b', 'M24 3L17 8L5 5L6 26L11 36L24 46Z', ink, 3) +
        path('#7569d2', 'M24 5L17 10L6 7L8 25L12 34L24 43Z', gold, 2) +
        path('#181e53', 'M24 8L17 14L9 10L12 25L15 32L24 40Z') +
        path('#4bbdfd', 'M10 13L18 16L21 29L13 23Z') +
        path('#c8faff', 'M11 15L19 19L18 21L13 19Z') +
        path(gold, 'M8 23L24 32V40L15 32Z', ink, 1) +
        path(sun, 'M9 25L20 31L21 34Z') +
        path('#88a5ff', 'M23 3L15 15L21 24L24 20Z'),
    ) +
    jewel(24, 21, 10, '#4ad4ff', '#d7ffff', '#2750c0') +
    star(10, 6) +
    star(34, 26)
  )
}
function amulet() {
  return (
    both(
      path('none', 'M24 25L12 17L6 4', ink, 6) +
        path('none', 'M24 25L12 17L6 4', gold, 3) +
        [0, 1, 2]
          .map(
            (i) =>
              `<rect x="${4 + i * 3}" y="${3 + i * 5}" width="4" height="4" fill="${sun}" stroke="${bronze}"/>`,
          )
          .join('') +
        path('#59449c', 'M22 19L3 14L6 23L12 25L8 27L15 35L22 32Z', ink, 2) +
        path('#d6b4ff', 'M19 21L5 16L8 21L17 25L11 25L17 31Z') +
        path(sun, 'M20 19L13 15L17 17L21 12L24 18Z'),
    ) +
    path(gold, 'M24 16L34 25L34 34L24 46L14 34V25Z', ink, 2) +
    jewel(24, 29, 10, '#c050ff', '#ffc3fe', '#5f0a95') +
    star(33, 13) +
    star(16, 34)
  )
}
function sword() {
  return (
    path('#a52a20', 'M5 40L15 30L9 23L19 27L29 12L45 3L41 20L23 32L26 39L18 34L9 45Z', ink, 4) +
    path('#ff4a1d', 'M16 27L27 9L28 15L45 3L39 20L34 21L35 24L22 32Z', gold, 1) +
    path('#890d31', 'M19 26L31 18L41 9L33 21L24 29Z') +
    path(sun, 'M17 27L27 14L26 19L45 3L36 15L27 22L29 18Z') +
    path(
      '#ffb331',
      'M5 37L11 42L7 46L2 41ZM6 20L17 26L21 22L23 30L30 32L29 41L22 34L14 35L13 29Z',
      ink,
      2,
    ) +
    path(sun, 'M7 21L17 28L20 24L20 30L14 29ZM23 33L29 34L28 38Z') +
    jewel(18, 30, 4, '#ff282a', '#fffb60', '#8b1121') +
    path(gold, 'M17 19L18 11L22 7L21 14ZM33 30L42 24L39 29Z') +
    star(39, 5)
  )
}
function armor() {
  return (
    both(
      path('#24307e', 'M23 11L14 5L8 11L2 24L10 26L14 23L12 40L24 45Z', ink, 3) +
        path('#4eb2ec', 'M23 15L14 8L9 14L13 23L24 30Z', '#bcefff', 2) +
        path('#4075be', 'M2 23L8 11L16 10L19 20L12 18Z', ink, 2) +
        path('#a4f6ff', 'M4 20L10 7L10 14L15 9L13 16ZM11 21L18 23L14 25L5 25Z') +
        path('#192869', 'M12 24L24 32V40L14 36Z') +
        path('#51bcff', 'M14 25L24 32V35L14 29ZM14 32L24 37V40L14 36Z') +
        path(gold, 'M12 37L24 41V45L13 41Z', ink) +
        path(white, 'M14 15L11 3L19 11L21 19Z'),
    ) +
    path('#092b60', 'M16 7L24 11L32 7L24 22Z', '#9efaff', 2) +
    jewel(24, 22, 7, '#28dfff', '#f3ffff', '#2251b4') +
    star(9, 9) +
    star(37, 22)
  )
}
const icons = [ring, shield, amulet, sword, armor].map(
  (paint) =>
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" shape-rendering="crispEdges">' +
        paint() +
        '</svg>',
    ),
)
export const relicArt = (id) =>
  typeof id === 'string' && id.startsWith('zone') ? icons[Number(id.slice(4))] : null
