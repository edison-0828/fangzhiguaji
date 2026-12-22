import { heavyNext, windingUp, warningTime, covered } from '../combat/timing.js'
import { rects, atlas } from './atlas.js'
import { s } from '../core/save.js'
import { queueBar } from './battle.js'
import { monsters } from '../world/monsters.js'
import { fighterX } from '../combat/impacts.js'
import { sat, ease, reduceFX } from '../combat/motion.js'
import { paintFoe, flecks, scatter } from './effects.js'
import { C, $, D } from '../ui/dom.js'
import { runtime, mapState, motion } from '../core/session.js'
import { result } from '../combat/encounter.js'
import { region, area, lords } from '../world/model.js'
import assetpursuit from '../../assets/pursuit.png'
import assetguardians from '../../assets/guardians.png'
import assetgrove from '../../assets/grove.png'
// Motion is sampled from the existing enemy attack clock. No battle RNG here.
const grove = (() => {
  const sprites = new Image()
  sprites.src = assetgrove
  const kings = new Image(),
    minions = new Image()
  kings.src = assetguardians
  minions.src = assetpursuit
  const bossCells = [
    [6, 63, 302, 231],
    [344, 20, 251, 274],
    [594, 91, 346, 203],
    [944, 136, 310, 159],
    [9, 348, 305, 247],
    [316, 316, 277, 280],
    [593, 371, 348, 223],
    [945, 418, 309, 184],
    [0, 645, 296, 242],
    [296, 620, 306, 267],
    [603, 636, 337, 250],
    [940, 718, 314, 167],
    [0, 961, 308, 248],
    [309, 925, 284, 284],
    [594, 976, 342, 233],
    [937, 1048, 317, 157],
  ]
  const unitCells = [
    [48, 100, 180, 141],
    [311, 70, 169, 165],
    [530, 108, 177, 139],
    [783, 84, 202, 163],
    [1041, 58, 189, 187],
    [1284, 88, 219, 160],
    [67, 345, 147, 148],
    [299, 337, 167, 151],
    [516, 344, 194, 145],
    [765, 332, 231, 169],
    [1059, 287, 185, 212],
    [1264, 343, 250, 158],
    [28, 550, 210, 159],
    [292, 557, 177, 165],
    [536, 576, 179, 130],
    [766, 565, 235, 153],
    [1031, 559, 209, 159],
    [1263, 549, 256, 142],
    [54, 801, 153, 156],
    [289, 797, 173, 162],
    [516, 813, 196, 145],
    [759, 785, 231, 180],
    [1026, 763, 201, 202],
    [1261, 800, 249, 168],
  ]
  const ice = ['', '#52faff', '#c980ff', '#ff702f', '#7ae1ff'],
    light = ['', '#d6ffff', '#96ffef', '#ffe458', '#edffff'],
    ink = ['', '#11446b', '#3f185e', '#7a1725', '#2643ae']
  const titles = ['', '晶岩震裂', '亡魂冲击', '熔火爆发', '冰霜吐息']
  const attackNames = [
    [],
    ['矿镐扑击', '冲角'],
    ['魂弹', '挥剑'],
    ['俯冲', '扑咬'],
    ['冰晶飞射', '双拳重砸'],
  ]
  const zone = () => (active() ? region(result.stage) : area())
  function status(m, z) {
    if (!m.h) return '倒下'
    if (m.b && m.age < 0.53) return '登场'
    if (runtime.t - (m.struck ?? -3) < 0.33)
      return m.b ? titles[z] : attackNames[z][m.k === 3 ? 1 : 0]
    if (m.a < (m.b ? 1.15 : 0.34)) return '蓄力'
    if (!m.b) return m.k === 3 || z === 1 ? '追击' : '飞行'
    return [
      ' ',
      m.age % 8 < 2 ? '硬化' : '驻守',
      m.age % 6 >= 4 ? '汲魂' : '漂浮',
      m.h < m.m / 2 ? '狂怒' : '蓄火',
      '冰霜领域',
    ][z]
  }
  function alertText(m, z) {
    if (m.age < 0.94)
      return (
        '✦ ' + lords[z] + ' · ' + ['', '岩层破裂', '幽冥降临', '熔岩喷发', '凌空降落'][z] + ' ✦'
      )
    if (windingUp(m))
      return (
        titles[z] +
        '  ' +
        m.a.toFixed(1) +
        ' 秒  ' +
        (covered(m, runtime.shield) ? '护盾生效' : '注意防护')
      )
    if (z === 2 && m.age % 6 >= 4)
      return '汲魂 · ' + (6 - (m.age % 6)).toFixed(1) + ' 秒后恢复 4% 生命'
    return [
      '',
      m.age % 8 < 2 ? '晶甲硬化 · 减伤 45%' : '',
      '',
      m.h < m.m / 2 ? '狂怒 · 伤害 +35%' : '',
      '冰霜领域 · 普攻减速',
    ][z]
  }
  function sprite(img, r, x, y, w, angle = 0) {
    let h = (w * r[3]) / r[2]
    C.save()
    C.translate(Math.round(x), Math.round(y))
    C.rotate(angle)
    paintFoe(img, r, -w / 2, -h, w, h)
    C.restore()
  }
  function jewel(x, y, r, z, a = 0) {
    C.save()
    C.translate(x, y)
    C.rotate(a)
    C.fillStyle = ink[z]
    C.beginPath()
    C.moveTo(0, -r)
    C.lineTo(r * 0.45, -r * 0.18)
    C.lineTo(0, r * 0.56)
    C.lineTo(-r * 0.45, -r * 0.15)
    C.closePath()
    C.fill()
    line(ice[z], Math.max(1, r * 0.28), [0, -r * 0.8, r * 0.28, -r * 0.18, 0, r * 0.33])
    line(light[z], Math.max(1, r * 0.18), [0, -r * 0.84, -r * 0.25, -r * 0.16, 0, r * 0.3])
    C.restore()
  }
  function fragments(z, x, y, u, n) {
    if (u < 0 || u >= 1) return
    C.save()
    C.globalAlpha *= 1 - u * u
    for (let j = 0; j < n; j++) {
      let a = j * 2.4,
        X = x + sin(a) * (6 + u * (45 + 6 * (j % 9))),
        Y = y + 14 * cos(a) - u * (46 + (j % 7) * 24) + (z === 2 ? 0 : 122 * u * u)
      if (z === 1 || z === 4) jewel(X, Y, (4 + (j % 7)) * (1 - u * 0.55), z, a + u * 5)
      else {
        C.fillStyle = j % 2 ? ice[z] : light[z]
        C.fillRect(X, Y, 2 + (j % 4), 3 + (j % 6))
        if (j % 4 === 0) halo(X, Y, 10, ice[z], 0.72)
      }
    }
    C.restore()
  }
  function ringAt(x, y, w, h, z, alpha) {
    C.save()
    C.globalAlpha *= alpha
    C.beginPath()
    C.ellipse(x, y, w, h, 0, 0, pi * 2)
    C.lineWidth = 3
    C.strokeStyle = ice[z]
    C.stroke()
    C.lineWidth = 1
    C.strokeStyle = light[z]
    C.stroke()
    C.restore()
  }
  function fireAt(x, y, h) {
    if (h < 2) return
    halo(x, y - h * 0.42, Math.max(19, h * 0.77), '#ff4d05', 0.39)
    for (let i = 0; i < 8; i++) {
      let q = (i * 0.61 + runtime.t * 2.5) % 1,
        X = x + sin(i + x + q * 6) * 13
      C.fillStyle = i % 2 ? '#ffdc70' : '#ff5816'
      C.fillRect(X, y - q * h * 1.32, 2 + (i % 3), 4)
    }
    for (let i = 0; i < 3; i++) {
      let w = 13 - i * 4,
        L = h * (1 - 0.21 * i),
        tip = x + sin(x + runtime.t * 16 + i) * L * 0.15
      C.fillStyle = ['#bc1829', '#ff741e', '#fff087'][i]
      C.beginPath()
      C.moveTo(x - w, y)
      C.quadraticCurveTo(x - w * 1.4, y - L * 0.26, x - w * 0.44, y - L * 0.57)
      C.lineTo(x - w * 0.36, y - L * 0.38)
      C.quadraticCurveTo(x + w * 0.45, y - L * 0.56, tip, y - L)
      C.quadraticCurveTo(x + w * 1.3, y - L * 0.68, x + w * 0.44, y - L * 0.28)
      C.lineTo(x + w, y - L * 0.54)
      C.lineTo(x + w, y)
      C.closePath()
      C.fill()
    }
  }
  function mob(m, z, dt) {
    const big = m.k === 3,
      fly = !big && z > 1,
      ranged = fly && z !== 3
    const out = m.h ? 0 : sat((runtime.t - m.down) / 0.32),
      before = m.a < 0.34,
      attack = dt < 0.31 || m.a < 0.135
    let a = dt < 0.31 ? 1 - ease((dt - 0.074) / 0.236) : ease(1 - m.a / 0.135)
    const period = m.age * (big ? 2.65 : 3.3),
      step = period % 1
    let x = m.x + out * 39 + sin(sat((runtime.t - m.flash) / 0.21) * pi) * 8
    if (!ranged) x += (big ? 173 - x : 137 - x) * a
    let alt = fly ? 28 + 7 * sin(m.age * 5) : Math.abs(sin(period * pi)) * 5
    if (!big && z === 1) alt += before ? sin((pi * m.a) / 0.34) * 21 : 0
    if (z === 3) alt = big ? alt + 11 * a : alt * (1 - a) + 9 * a
    let y = 324 - alt - out * 28
    let index = attack ? 2 : before ? 1 : step < 0.5 ? 0 : 1
    if (big && z !== 3 && !before && !attack) index = 0
    const idx = (z - 1) * 6 + (big ? 3 : 0) + index
    const widths = [
      [66, 58, 72, 104, 94, 116],
      [59, 66, 77, 112, 86, 126],
      [75, 63, 76, 116, 103, 130],
      [56, 63, 82, 108, 98, 118],
    ]
    let w = widths[z - 1][idx % 6]
    shadow(x, big ? 40 : 21, alt)
    if (m.h && ranged && (m.a < 0.36 || dt < 0.14)) {
      const f = sat(1 - m.a / 0.36),
        u = dt < 0.14 ? 1 : sat(1 - m.a / 0.26)
      let px = x - 24 + (fighterX() - x + 31) * u,
        py = y - 28 + (293 - y) * u - 18 * sin(pi * u)
      halo(px, py, 19, ice[z], 0.95)
      if (z === 4) jewel(px, py, 16, 4, -pi / 2)
      else {
        ringAt(px, py, 9, 9, 2, 0.95)
        C.fillStyle = light[2]
        C.fillRect(px - 4, py - 4, 8, 8)
      }
      for (let j = 0; j < 6; j++) {
        C.fillStyle = ice[z]
        C.fillRect(px + j * 6, py + sin(j + runtime.t * 19) * 4, 3, 3)
      }
    }
    if (z === 3) halo(x, y - 31, 44, '#ff5110', 0.48)
    if (!fly && !attack) flecks(x + 23, 318, step, 5, z === 4 ? '#eaffff' : '#ad826c', true)
    C.save()
    C.globalAlpha *= 1 - out
    if (z === 2 && fly && !attack) C.globalAlpha *= 0.76 + 0.2 * sin(m.age * 6)
    if (big && !before && !attack && step > 0.5 && z !== 3) {
      const r = monsters[z - 1][1]
      sprite(mapState.landSheet, r, x, y, z === 2 ? 118 : w)
    } else
      sprite(
        minions,
        unitCells[idx],
        x,
        y,
        out * 0.32 + w,
        out * 0.5 + (fly ? 0.06 : 0.035) * sin(period * pi * 2),
      )
    C.restore()
    if (dt < 0.24) {
      if (big && z === 2) {
        C.beginPath()
        C.arc(x - 17, y - 36, 54, pi * 0.69, pi * 1.43)
        C.lineWidth = 4
        C.strokeStyle = '#ffe9c5'
        C.stroke()
      }
      fragments(z, fighterX() + 20, 282, dt / 0.24, 8)
    }
    if (m.h) queueBar(x, big ? (z === 4 ? 210 : 219) : 225, m.h / m.m, false)
    else {
      if (m.beam) scatter(m)
      fragments(z, m.x, fly ? 260 : 278, (runtime.t - m.down) / 0.64, 18)
    }
  }
  function guardian(m, z, dt) {
    const age = m.age,
      wind = sat(1 - m.a / (heavyNext(m) ? 1.3 : 0.54)),
      strike = dt < 0.35
    const fallen = !m.h,
      fall = active() ? finale : 0,
      enter = 1 - ease(age / 0.58),
      x = 289 - (strike ? 13 : 0)
    const rage = z === 3 && m.h < m.m / 2,
      armor = z === 1 && age % 8 < 2,
      drain = z === 2 && age % 6 > 4
    let pose = fallen ? 3 : strike ? 2 : wind > 0.15 || drain || (enter > 0.25 && z > 2) ? 1 : 0
    let y =
      324 +
      Math.round(
        enter * [0, 137, 14, 119, -172][z] +
          (fallen ? fall * 17 : z === 2 ? -10 + sin(age * 4) * 5 : sin(age * 3) * 1.6),
      )
    let w = [
      [187, 157, 207, 182],
      [184, 173, 205, 184],
      [188, 195, 206, 194],
      [204, 188, 209, 204],
    ][z - 1][pose]
    shadow(x, 82, Math.max(0, 320 - y))
    halo(x, 249, 124, ice[z], fallen ? 0.3 : 0.32 + wind * 0.38 + (rage ? 0.3 : 0))
    if (rage || (z === 3 && age < 0.72))
      for (let j = 0; j < 7; j++)
        fireAt(x - 78 + j * 26, 318, 26 + (1 + sin(runtime.t * 9 + j)) * 26 + enter * 46)
    if (z === 2 && !fallen) {
      let q = age % 6
      for (let j = 0; j < 6; j++) {
        let ang = age * 1.7 + (j * pi) / 3,
          d = drain ? (6 - q) / 2 : 1
        let X = x + cos(ang) * 91 * d,
          Y = 249 + sin(ang) * 56 * d
        halo(X, Y, 18, light[z], 0.8)
        C.fillStyle = light[z]
        C.fillRect(X - 2, Y - 3, 5, 7)
      }
      ringAt(x, 316, 87, 13, z, 0.7)
    }
    if (z === 4 && !fallen)
      for (let j = 0; j < 8; j++)
        jewel(x - 90 + j * 25, 308, 17 + 8 * sin(j * 21 + runtime.t), z, 0.1 * j - 0.45)
    if (age < 0.68) fragments(z, x, 308, age / 0.68, 26)
    C.save()
    C.beginPath()
    C.rect(0, 5, 400, 320)
    C.clip()
    if (fallen) C.globalAlpha *= sat((1.05 - fall) / 0.54)
    if (z === 2) C.globalAlpha *= 1 - enter
    sprite(
      kings,
      bossCells[(z - 1) * 4 + pose],
      x,
      y,
      w,
      wind && !fallen ? 0.018 * sin(runtime.t * 25) : 0,
    )
    C.restore()
    if (armor && !fallen) {
      ringAt(x, 255, 97, 75, 1, 0.67)
      for (let j = 0; j < 5; j++) {
        let a = runtime.t * 1.3 + j * pi * 0.4
        jewel(x + cos(a) * 96, 255 + 72 * sin(a), 13, 1, a)
      }
    }
    if (fallen) {
      fragments(z, x, 251, fall / 1.12, 38)
      if (fall > 0.3) {
        const u = sat((fall - 0.3) / 0.73),
          Y = 302 - sin(pi * u) * 60
        halo(x, Y, 43, light[z], 0.87)
        jewel(x, Y, 18, z, 0)
      }
    }
  }
  function rival(m, z) {
    if (!kings.naturalWidth || !minions.naturalWidth || !mapState.landSheet) return false
    const dt = runtime.t - (m.struck ?? -6)
    C.save()
    motion.flashAlpha = reduceFX.matches
      ? 0
      : 0.65 * (1 - sat((runtime.t - m.flash) / (0.11 * s.speed)))
    if (m.b) guardian(m, z, dt)
    else mob(m, z, dt)
    motion.flashAlpha = 0
    C.restore()
    return true
  }
  function heavyFX(z, dt) {
    let u = dt / 0.52,
      strong = runtime.e.lastHeavy
    C.save()
    C.globalAlpha *= 1 - u * u
    const H = (strong ? 1 : 0.56) * sin(pi * u)
    if (z === 2) {
      for (let j = 0; j < 11; j++) halo(215 - j * 14, 249 + j * 4, 23, ice[z], 0.38)
      for (let i = 0; i < 3; i++) {
        const points = []
        for (let j = 0; j < 20; j++)
          points.push(215 - j * 7, 249 + j * 2 + sin(j * 0.6 + runtime.t * 17 + i) * 10)
        line(i === 1 ? light[z] : ice[z], i === 1 ? 3 : 6, points)
      }
      ringAt(96, 265, 34 + u * 46, 58 + u * 23, z, 0.8)
    } else if (z === 4) {
      halo(213, 255, 33, '#70eaff', 0.9)
      for (let j = 0; j < 34; j++) {
        let v = (j * 0.618 + u * 1.74) % 1,
          x = 214 - 186 * v,
          y = 254 + 18 * v + sin(j * 7 + v * 4) * v * 41
        if (j % 3 === 0) halo(x, y, 19 + v * 20, '#50cfff', 0.66)
        C.fillStyle = j % 2 ? '#efffff' : '#8ceaff'
        C.fillRect(x, y, 3 + (j % 6), 2 + (j % 3))
        if (j % 4 === 0) jewel(x, y, 6 + v * 6, 4, -pi / 2)
      }
      for (let j = 0; j < 3; j++) {
        let v = (j / 3 + u * 2) % 1
        line(j % 3 ? ice[z] : light[z], 2, [
          213,
          255,
          151,
          265 + 8 * sin(j + runtime.t * 17),
          30,
          269 + sin(j * 5 + runtime.t * 14) * 25,
        ])
        jewel(211 - 183 * v, 251 + sin(j) * 33 * v + 12, 11, z, -pi / 2)
      }
    } else
      for (let j = 0; j < 7; j++) {
        let x = 18 + j * 31,
          h = H * (41 + 24 * sin(j * 4))
        if (z === 1) {
          halo(x, 303, 33, ice[1], 0.45)
          jewel(x, 318 - h * 0.29, h * 0.87, z, -0.26)
          jewel(x + 9, 313, h * 0.45, z, 0.2)
        } else fireAt(x, 321, h * 1.4)
      }
    fragments(z, 104, 307, u, 15)
    C.restore()
  }

  const frames = [
    [45, 31, 248, 260],
    [351, 38, 251, 254],
    [653, 33, 270, 256],
    [974, 34, 254, 259],
    [43, 456, 236, 140],
    [377, 365, 194, 225],
    [682, 353, 187, 215],
    [974, 397, 244, 173],
    [39, 743, 233, 154],
    [370, 661, 200, 233],
    [677, 638, 204, 218],
    [952, 685, 272, 190],
    [11, 971, 299, 245],
    [314, 933, 307, 285],
    [625, 969, 309, 247],
    [941, 982, 300, 232],
  ]
  const sin = Math.sin,
    cos = Math.cos,
    pi = Math.PI
  let finale = -1
  const active = () => finale >= 0
  function reset() {
    finale = -1
    $('#alert').textContent = ''
    $('#alert').v = null
    D.classList.remove('fallen')
    $('#scene').classList.remove('kingFight')
  }
  function win() {
    if (!result.win || reduceFX.matches) return
    finale = 0
    D.classList.add('fallen')
    const portrait = $('#king')
    $('#stage').innerHTML =
      lords[zone()] + '　 已击败<div id=enemybar><div style="width:0%"></div></div>'
    $('#stage').v = null
    $('#stage').append(portrait)
    $('#alert').textContent = '✦ ' + lords[zone()] + '倒下了 ✦'
  }
  function after(dt) {
    if (!active()) return
    let d = dt / s.speed
    finale += d
    runtime.t += d
    runtime.fx = runtime.fx.filter((f) => runtime.t - f.t < (f.life || 0.86))
    if (finale >= 1.16) {
      finale = -1
      D.classList.remove('fallen')
      motion.settled = true
    }
  }
  function halo(x, y, r, color, strength) {
    let q = C.createRadialGradient(x, y, 0, x, y, r)
    q.addColorStop(0, color)
    q.addColorStop(1, color + '00')
    C.save()
    C.globalAlpha *= strength
    C.fillStyle = q
    C.fillRect(x - r, y - r, 2 * r, 2 * r)
    C.restore()
  }
  function line(color, width, pts) {
    C.strokeStyle = color
    C.lineWidth = width
    C.beginPath()
    for (let i = 0; i < pts.length; i += 2) C.lineTo(Math.round(pts[i]), Math.round(pts[i + 1]))
    C.stroke()
  }
  function leaf(x, y, a, purple = false) {
    C.save()
    C.translate(Math.round(x), Math.round(y))
    C.rotate(a)
    C.fillStyle = purple ? '#611777' : '#225016'
    C.fillRect(-5, -2, 10, 4)
    C.fillStyle = purple ? '#da65ff' : '#95ce29'
    C.fillRect(-4, -3, 6, 4)
    C.fillRect(1, -1, 4, 2)
    C.fillStyle = purple ? '#f5bbff' : '#f2f780'
    C.fillRect(-3, -2, 4, 1)
    C.restore()
  }
  function bits(x, y, u, type, n = 16) {
    if (u < 0 || u >= 1) return
    C.save()
    C.globalAlpha *= 1 - u * u
    for (let i = 0; i < n; i++) {
      let angle = 2.4 * i,
        X = x + sin(angle) * (9 + ((i % 7) + 2) * 13 * u),
        Y = y + cos(angle) * 16 - u * (38 + (i % 6) * 26) + 126 * u * u
      if (type === 8 || (type === 3 && i % 2)) leaf(X, Y, angle + 8 * u, type === 8)
      else {
        let j =
          type === 3
            ? ['#482331', '#be7030', '#ffbd58']
            : type === 7
              ? ['#1552a3', '#3ebdff', '#e1ffff']
              : ['#41822e', '#94e220', '#f7ffba']
        let w = 3 + (i % 6)
        C.fillStyle = j[0]
        C.fillRect(X, Y, w + 2, w + 2)
        C.fillStyle = j[1]
        C.fillRect(X + 1, Y, w, w)
        C.fillStyle = j[2]
        C.fillRect(X + 1, Y, 3, 2)
      }
    }
    C.restore()
  }
  function root(x, y, height, side, energy) {
    let pts = [
      x,
      y,
      x + side * 6,
      y - height * 0.23,
      x - side * 4,
      y - height * 0.52,
      x + side * 2,
      y - height * 0.8,
      x + side * 16,
      y - height,
    ]
    C.save()
    C.lineJoin = 'bevel'
    line('#220e34', 15, pts.slice(0, 6))
    line('#8a4d55', 10, pts.slice(0, 6))
    line('#381633', 10, pts.slice(4, 8))
    line('#a6605b', 6, pts.slice(4, 8))
    line('#3c183b', 5, pts.slice(6))
    line(energy ? '#ee76ff' : '#c29261', 2, pts)
    leaf(pts[6] + side * 3, pts[7], side * 0.5, true)
    line('#502046', 5, [
      pts[4],
      pts[5],
      pts[4] - side * 11,
      pts[5] - 8,
      pts[4] - side * 8,
      pts[5] - 18,
    ])
    C.restore()
  }
  function warning(m) {
    if (!windingUp(m)) return
    const u = sat(1 - m.a / warningTime)
    C.save()
    const safe = covered(m, runtime.shield)
    C.globalAlpha = reduceFX.matches ? 0.8 : 0.76 + 0.13 * sin(runtime.t * 10)
    C.fillStyle = safe ? '#12436bbe' : '#8c072abf'
    C.fillRect(0, 307, 206, 22)
    C.fillStyle = safe ? '#10bebdad' : '#ff6339ae'
    C.fillRect(0, 307, 206 * u, 22)
    C.fillStyle = safe ? '#a6fffa' : '#ffdd7b'
    C.fillRect(0, 307, 206, 2)
    C.fillRect(0, 328, 206, 2)
    for (let j = 0; j < 7; j++) {
      let x = 12 + 29 * j
      line(safe ? '#a6fffa' : '#ffed9d', 2, [x + 5, 315, x, 319, x + 5, 323])
    }
    C.restore()
  }
  function shadow(x, w, alt) {
    C.fillStyle = '#10052296'
    C.beginPath()
    C.ellipse(x, 322, w * (1 - sat(alt / 120) * 0.45), 5, 0, 0, 7)
    C.fill()
  }
  function frame(index, x, y, w, angle = 0) {
    const r = frames[index],
      h = (w * r[3]) / r[2]
    C.save()
    C.translate(Math.round(x), Math.round(y))
    C.rotate(angle)
    paintFoe(sprites, r, -w / 2, -h, w, h)
    C.restore()
  }
  function mode(m) {
    if (zone()) return status(m, zone())
    if (!m.h) return '倒下'
    if (m.b && m.age < 0.45) return '破土'
    if (runtime.t - (m.struck ?? -5) < 0.25) return m.b ? '震地' : m.k === 3 ? '挥拳' : '撞击'
    if (m.a < (m.b ? 1.05 : 0.31)) return '蓄力'
    if (m.b) return m.h < m.m * 0.35 ? '残血' : '扎根'
    return m.k === 3 ? '迈步' : '弹跳'
  }
  function king(m) {
    const x = m.x,
      age = m.age,
      dt = runtime.t - (m.struck ?? -6),
      crit = m.h < m.m * 0.35,
      down = !m.h
    const wind = sat(1 - m.a / (heavyNext(m) ? 1.25 : 0.59)),
      slam = dt < 0.34
    const y = 324 + Math.round(112 * (1 - ease(age / 0.48)) + sin(runtime.t * 4) * 2)
    const rise = age < 0.52,
      fall = active() ? finale : 0
    shadow(x, 81, 0)
    if (!down) {
      if (crit || wind > 0) halo(x, 235, 120, crit ? '#ff277d' : '#af36ff', 0.45 + wind * 0.48)
      if (rise || wind > 0) {
        for (let i = 0; i < 5; i++)
          root(
            205 + i * 38,
            321,
            (31 + (i % 3) * 17) * (rise ? sin((pi * age) / 0.52) : wind),
            i % 2 ? 1 : -1,
            true,
          )
      }
    }
    C.save()
    C.beginPath()
    C.rect(0, 50, 400, 275)
    C.clip()
    if (down) C.globalAlpha *= sat(1 - (fall - 0.55) / 0.46)
    let pose = down ? 15 : slam ? 14 : wind > 0.23 ? 13 : 12
    frame(
      pose,
      x + (slam ? -13 : 0),
      y + (down ? 25 * fall * fall : 0),
      pose === 13 ? 182 : 188,
      wind > 0.23 && !down ? 0.025 * sin(runtime.t * 28) : 0,
    )
    C.restore()
    if (rise) {
      bits(x, 315, age / 0.52, 3, 22)
      flecks(x, 315, age / 0.52, 20, '#bc8450', true)
    }
    if (!down && (wind > 0 || crit)) {
      for (let i = 0; i < 14; i++) {
        let q = (i / 14 + runtime.t * 0.72) % 1
        leaf(x + sin(i * 2.4 + runtime.t) * 92, 307 - q * 126, i + q * 6, true)
      }
    }
    if (down) {
      bits(x, 246, fall / 1.12, 8, 40)
      if (fall > 0.33) {
        let v = sat((fall - 0.33) / 0.72),
          Y = 310 - sin(pi * v) * 62
        halo(x - 37, Y, 45, '#ffbc48', 0.7)
        C.fillStyle = '#ffda77'
        C.fillRect(x - 38, Y - 16, 3, 32)
        C.fillRect(x - 49, Y - 1, 25, 3)
        C.fillStyle = '#fff9dd'
        C.fillRect(x - 40, Y - 3, 7, 7)
      }
    }
  }
  function attackFX() {
    if (!runtime.e.b || !runtime.e.h) return
    const dt = runtime.t - (runtime.e.struck ?? -5)
    if (dt < 0 || dt > 0.52) return
    if (zone()) return heavyFX(zone(), dt)
    let u = dt / 0.53,
      heavy = runtime.e.lastHeavy
    C.save()
    C.globalAlpha = 1 - u * u
    for (let j = 0; j < (heavy ? 6 : 3); j++) {
      let x = heavy ? 18 + 34 * j : 66 + j * 35
      let q = sat((dt - 0.014 * j) / 0.43)
      if (q > 0 && q < 1) root(x, 325, Math.sin(q * pi) * (heavy ? 67 : 32), j % 2 ? 1 : -1, heavy)
    }
    line('#f9c3ff', 3, [1, 324, 69, 320, 111, 325, 170, 318, 226, 319])
    bits(105, 319, u, 8, 12)
    C.restore()
  }
  function actor(m) {
    if (zone()) return rival(m, zone())
    if (!sprites.naturalWidth) return false
    const dt = runtime.t - (m.struck ?? -5),
      hitAge = runtime.t - m.flash,
      out = m.h ? 0 : sat((runtime.t - m.down) / 0.35)
    const shove = (m.kick || 0) * sin(pi * sat(hitAge / 0.24))
    let x = m.x + shove + out * 42
    C.save()
    motion.flashAlpha = reduceFX.matches ? 0 : 0.64 * (1 - sat(hitAge / (0.11 * s.speed)))
    if (m.b) {
      king(m)
      motion.flashAlpha = 0
      C.restore()
      return true
    }
    let tree = m.k === 3
    if (tree) {
      const beat = m.age * 1.78,
        step = Math.floor(beat * 4) % 4,
        wind = sat(1 - m.a / 0.31),
        strike = dt < 0.27
      const p = strike ? 1 - ease((dt - 0.074) / 0.21) : 0
      x += wind * 7 - 52 * p
      shadow(x, 34, 0)
      C.save()
      C.globalAlpha *= 1 - out
      const y = 324 - out * 35
      if (strike || wind > 0) {
        let r = rects[strike ? 5 : 4],
          h = 95,
          w = (h * r[2]) / r[3]
        paintFoe(atlas, r, x - w / 2, y - h, w, h)
      } else frame(step, x, y, 95 + (step % 2) * 2, -out * 0.43)
      C.restore()
      if (m.h && step % 2) flecks(x - 8, 317, (beat * 4) % 1, 5, '#cc9549', true)
      if (dt < 0.41) bits(x - 49, 254, dt / 0.41, 3, 8)
    } else {
      let z = (m.age * 1.73) % 1,
        wind = m.a < 0.24,
        rush = dt < 0.43 || m.a < 0.13
      let phase = dt < 0.43 ? 1 - ease((dt - 0.045) / 0.39) : ease(1 - m.a / 0.13)
      let hop = wind ? 0 : sin(pi * sat((z - 0.2) / 0.8)) * 23
      if (rush) {
        x += (134 - m.x) * phase
        hop = 19 * phase + 19 * sin(pi * phase)
      }
      let n = rush ? 3 : wind || z < 0.2 ? 0 : z < 0.42 ? 1 : 2
      shadow(x, 23, hop)
      C.save()
      C.globalAlpha *= 1 - out
      frame((m.k === 6 ? 4 : 8) + n, x, 323 - hop - out * 37, [64, 48, 50, 68][n], out * 0.4)
      C.restore()
      if (dt < 0.31) bits(x - 16, 288, dt / 0.31, m.k, 7)
    }
    C.restore()
    motion.flashAlpha = 0
    if (m.h) queueBar(x, tree ? 207 : 237, m.h / m.m, false)
    else {
      if (tree || m.beam) scatter(m)
      bits(m.x, tree ? 268 : 293, (runtime.t - m.down) / 0.62, m.k, 18)
    }
    return true
  }
  return {
    actor,
    zone,
    alertText,
    warning,
    attackFX,
    mode,
    reset,
    win,
    after,
    active,
    finaleTime: () => finale,
  }
})()

export { grove }
