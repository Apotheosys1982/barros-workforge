// Projected cross-sections of a knotted tube, sorted by depth.
export function draw(canvas, kind = 0) {
  const hero = kind === 0,
    w = hero ? 640 : 320,
    h = hero ? 520 : 180
  canvas.width = w * 2
  canvas.height = h * 2
  const c = canvas.getContext('2d'),
    { cos, sin, PI } = Math,
    T = PI * 2
  c.scale(2, 2)
  c.translate(w / 2, h / 2)
  function arc(x, y, r, color, width = 0.6, start = 0, end = T) {
    c.beginPath()
    c.arc(x, y, r, start, end)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function line(x, y, X, Y, color, width = 0.6) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  const ink = ['#e9d29b', '#275e4b', '#955427', '#435988', '#77495a'][kind]
  if (hero) {
    for (const r of [199, 231, 243]) arc(0, 0, r, '#e7d5a84f')
    for (let i = 0; i < 180; i++) {
      const a = (T * i) / 180,
        r = i % 15 ? 235 : 241
      line(231 * cos(a), 231 * sin(a), r * cos(a), r * sin(a), '#efda9d88')
    }
    for (const a of [0.23, 1.23, 2.65, 3.94, 5.12]) {
      const x = 231 * cos(a),
        y = 231 * sin(a)
      arc(x, y, 2, ink, 3)
      arc(x, y, 7, ink, 0.45)
    }
    for (let i = -3; i <= 3; i++)
      for (let j = -2; j <= 2; j++) {
        const x = i * 96,
          y = j * 96
        line(x - 3, y, x + 3, y, '#b3dbc593')
        line(x, y - 3, x, y + 3, '#b3dbc593')
      }
    c.rotate(-0.35)
    const point = (t) => [
      (2 + cos(3 * t)) * cos(2 * t) * 70,
      (2 + cos(3 * t)) * sin(2 * t) * 63,
      79 * sin(3 * t),
    ]
    const loops = []
    for (let i = 0; i < 312; i++) {
      const t = (T * i) / 312,
        [x, y, z] = point(t),
        [u, v, f] = point(t + 0.001)
      const a = Math.atan2(v - y, u - x),
        r = 46 + 10 * cos(t * 3 + 0.7)
      loops.push({
        x,
        y,
        z,
        a,
        r,
        k: (f - z) / Math.hypot(u - x, v - y, f - z),
      })
    }
    for (const { x, y, z, a, r, k } of loops.sort((a, b) => a.z - b.z)) {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.beginPath()
      c.ellipse(0, 0, r * Math.abs(k), r, 0, 0, T)
      const g = c.createLinearGradient(0, -r, 0, r)
      const light = (z + 80) / 160
      g.addColorStop(0, '#fbe5ab')
      g.addColorStop(0.34, '#c3ad73')
      g.addColorStop(0.69, '#67bc9f')
      g.addColorStop(1, '#bde9c8')
      c.fillStyle = 'rgba(4,40,34,.13)'
      c.fill()
      c.strokeStyle = g
      c.lineWidth = 1.15
      c.globalAlpha = 0.47 + 0.53 * light
      c.stroke()
      c.restore()
    }
  } else {
    c.strokeStyle = ink
    c.lineWidth = 0.88
    for (let i = 0; i < 36; i++) {
      const a = i / 35
      c.beginPath()
      if (kind === 1) {
        c.moveTo(-165, 50 - a * 55)
        c.bezierCurveTo(
          -45,
          80 - 250 * a,
          10,
          -170 + 320 * a,
          170,
          -40 + a * 45,
        )
      } else if (kind === 2) {
        c.moveTo(-90, 30 - a * 70)
        c.lineTo(7, 73 - a * 70)
        c.lineTo(90, 28 - a * 70)
        c.lineTo(-7, -14 - a * 70)
        c.closePath()
      } else if (kind === 3)
        c.ellipse(0, 0, 95 - 24 * a, 26 + 13 * a, a * 2.75, 0, T)
      else c.ellipse(48 * cos(T * a), 35 * sin(T * a), 49, 30, T * a, 0, T)
      c.stroke()
    }
  }
}
