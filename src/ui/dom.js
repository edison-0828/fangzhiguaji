import assetbattle from '../../assets/battle.png'
const $ = (q) => document.querySelector(q),
  D = $('dialog'),
  C = $('canvas').getContext('2d'),
  sheet = new Image()
sheet.src = assetbattle
function icon(x, y, w, h, s) {
  return (
    '<i style="width:' +
    s +
    ';aspect-ratio:' +
    w +
    '/' +
    h +
    ';background-size:' +
    91100 / w +
    '% auto;background-position:' +
    (100 * x) / (911 - w) +
    '% ' +
    (100 * y) / (1726 - h) +
    '%"></i>'
  )
}
export { icon, $, D, C, sheet }
