import { CatmullRomCurve3, Vector3, MathUtils } from 'three'

const tau = Math.PI * 2
const vUp = new Vector3(0, 1, 0)
const ease = (t) => MathUtils.smoothstep(t, 0, 1)
const vec = (p) => new Vector3(...p)

// A descending three-quarter turn. Keep the points editable in plan view.
function spiral(x, z, r, start, drop) {
  return Array.from({ length: 7 }, (_, i) => {
    const a = (i * Math.PI) / 4
    return [
      Math.round(x + r * Math.cos(a)),
      Math.round(start - (drop * i) / 6),
      Math.round(z + r * Math.sin(a)),
      i < 6 ? 'spiral' : '',
    ]
  })
}
function plunge(peak, lane = -146) {
  return [
    [lane, peak - 8, 110, 'boost'],
    [lane, peak, 62],
    [lane, peak - 7, 38],
    [lane, 13, 4],
    [lane, 1, -25],
    [lane, 1, -77],
    [lane + 16, 3, -111],
  ]
}
export const tracks = [
  {
    name: '晴空海湾',
    id: 'bay',
    color: 0xff431d,
    level: '刺激',
    feature: '弹射掠海',
    points: [
      ...plunge(50, -116),
      [-56, 6, -130],
      [10, 27, -97],
      [66, 8, -116],
      [127, 22, -80],
      [135, 10, -13],
      [93, 18, 41],
      [34, 7, 14],
      [-10, 22, -29],
      [-68, 9, -7, 'boost'],
      [-46, 20, 62],
      [31, 38, 91],
      [3, 12, 137],
      [-77, 23, 142],
    ],
  },
  {
    name: '落日峡谷',
    id: 'canyon',
    color: 0xffa21d,
    level: '刺激',
    feature: '270° 螺旋',
    points: [
      [-124, 82, 60],
      [-119, 75, 10],
      [-86, 9, -45, 'boost'],
      [-63, 6, -92],
      [-2, 26, -112],
      [64, 18, -106],
      [130, 46, -76],
      ...spiral(83, 23, 54, 51, 43),
      [153, 8, -20],
      [178, 21, 51],
      [129, 9, 112],
      [23, 19, 125, 'roll'],
      [-72, 43, 120],
    ],
  },
  {
    name: '霓虹之城',
    id: 'city',
    color: 0x23ebff,
    level: '极限',
    feature: '双重翻转',
    points: [
      [-140, 92, 78, 'boost'],
      [-137, 90, 33],
      [-110, 6, -24],
      [-136, 8, -91],
      [-96, 9, -121, 'loop'],
      [39, 9, -121],
      [121, 36, -109],
      [147, 17, -52],
      [105, 7, -12, 'boost'],
      [54, 28, -47],
      [0, 15, -7],
      [-49, 7, 12],
      [-51, 38, 71, 'roll'],
      [70, 24, 44],
      [145, 18, 74],
      [114, 30, 126],
      [55, 12, 99],
      [3, 15, 136],
      [-87, 46, 126],
    ],
  },
  {
    name: '恐龙乐园',
    id: 'dino',
    level: '极限',
    color: 0xff5012,
    feature: '深潜回环',
    points: [
      ...plunge(81),
      [-88, 6, -128, 'loop'],
      [42, 6, -128],
      [115, 25, -100],
      [143, 51, -35],
      ...spiral(83, 37, 54, 53, 43),
      [155, 9, -9],
      [177, 25, 51],
      [134, 6, 132],
      [51, 8, 130, 'boost'],
      [-54, 45, 62],
      [-75, 17, -3],
      [-33, 6, -51],
      [1, 24, 9],
      [-32, 17, 123],
      [-100, 54, 145],
    ],
  },
  {
    name: '巨神都市',
    id: 'titan',
    level: '极限',
    color: 0xffbc18,
    feature: '双环弹射',
    points: [
      [-146, 16, 116, 'boost'],
      [-146, 16, 17, 'loop'],
      [-146, 16, -85],
      [-107, 24, -132],
      [-31, 64, -130],
      [24, 7, -128],
      [112, 1, -123],
      [151, 1, -84],
      [151, 5, -26, 'boost'],
      [151, 8, 48, 'loop'],
      [151, 8, 135],
      [90, 28, 145],
      [34, 56, 95, 'roll'],
      [52, 24, -43],
      [5, 9, -71],
      [-73, 15, -35],
      [-53, 31, 57],
      [-91, 9, 130],
    ],
  },
  {
    name: '积木王国',
    id: 'block',
    level: '刺激',
    color: 0xff3180,
    feature: '云端失重',
    points: [
      ...plunge(66, -153),
      [-94, 4, -129, 'boost'],
      [-14, 38, -129],
      [45, 6, -127],
      [97, 29, -115],
      [153, 7, -91],
      [155, 18, -39, 'roll'],
      [48, 41, -21],
      [-45, 12, -57],
      [-92, 31, -6],
      [-39, 5, 38, 'boost'],
      [62, 9, 38, 'loop'],
      [157, 9, 62],
      [143, 35, 121],
      [49, 7, 132],
      [-30, 42, 101],
      [-97, 19, 145],
    ],
  },
  {
    name: '小丑乐园',
    id: 'circus',
    level: '极限',
    color: 0xff2046,
    feature: '疯狂螺旋',
    points: [
      ...plunge(94, -162),
      [-101, 5, -134, 'roll'],
      [32, 17, -126],
      [106, 9, -135, 'boost'],
      [159, 25, -74],
      ...spiral(92, 24, 55, 56, 47),
      [158, 6, -25],
      [182, 17, 53],
      [154, 7, 124],
      [106, 6, 136, 'loop'],
      [-25, 6, 136],
      [-71, 27, 72, 'roll'],
      [-40, 32, -46],
      [-100, 10, -62],
      [-106, 23, 52],
      [-114, 69, 132],
    ],
  },
]

// Insert a pitched loop with a lateral offset so the two ends do not collide.
// The original node indices remain stable for editing and local saves.
class TrackCurve extends CatmullRomCurve3 {
  constructor(nodes) {
    const controls = [],
      starts = []
    nodes.forEach((node, i) => {
      starts.push(controls.length)
      const a = vec(node),
        b = vec(nodes[(i + 1) % nodes.length])
      controls.push(a)
      if (node[3] !== 'loop') return
      const forward = b.clone().sub(a).setY(0).normalize()
      const right = forward.clone().cross(vUp)
      const center = a.clone().lerp(b, 0.5)
      const radius = Math.min(23, Math.max(11, a.distanceTo(b) * 0.22))
      for (let k = 0; k <= 40; k++) {
        const u = k / 40,
          angle = u * tau
        controls.push(
          center
            .clone()
            .addScaledVector(forward, radius * Math.sin(angle))
            .addScaledVector(vUp, radius * (1 - Math.cos(angle)))
            .addScaledVector(right, (ease(u) - 0.5) * 10),
        )
      }
    })
    super(controls, true)
    this.stops = [...starts, controls.length].map((k) => k / controls.length)
    this.arcLengthDivisions = controls.length * 100
    const start = nodes.findIndex((p) => p[3] === 'spiral')
    if (start >= 0 && nodes[start + 6]) {
      const x = nodes[start + 6][0],
        z = nodes[start][2],
        r = nodes[start][0] - x
      const match = spiral(x, z, r, 0, 0).every(([a, , b, tag], j) => {
        const p = nodes[start + j]
        return p[0] === a && p[2] === b && (!tag || p[3] === tag)
      })
      if (match) this.helix = { x, z, r, first: starts[start] }
    }
  }
  getPoint(t, target) {
    const p = super.getPoint(t, target)
    // Join the analytic arc to the spline with continuous entry/exit tangents.
    if (this.helix) {
      const { x, z, r, first } = this.helix
      const u = t * this.points.length - first
      const weight = ease(1 + Math.min(u, 6 - u) * 2)
      if (weight > 0) {
        p.x = MathUtils.lerp(p.x, x + r * Math.cos((u * tau) / 8), weight)
        p.z = MathUtils.lerp(p.z, z + r * Math.sin((u * tau) / 8), weight)
      }
    }
    if (p.y < 1) p.y = 0.65 + 0.35 * Math.exp((p.y - 1) / 0.35)
    return p
  }
}
export const spline = (points) => new TrackCurve(points)
export function buildRoute(points, theme) {
  const curve = spline(points),
    length = curve.getLength(),
    n = Math.ceil(length * 2),
    step = length / n
  const pos = curve.getSpacedPoints(n)
  const at = (i) => pos[(i + n) % n]
  const tangent = (i) =>
    at(i + 1)
      .clone()
      .sub(at(i - 1))
      .normalize()
  const minimum = theme === 0 ? 10 : 13
  let speed = minimum,
    time = 0,
    max = 0,
    height = 0,
    segment = 0
  const ends = curve.stops.map((t) =>
    Math.round(
      (n * curve.getLengths()[Math.round(t * curve.arcLengthDivisions)]) /
        length,
    ),
  )

  const frames = pos.map((p, i) => {
    while (segment < points.length - 1 && i >= ends[segment + 1]) segment++
    const marker = points[segment][3]
    const action = marker === 'spiral' && !curve.helix ? '' : marker || ''
    const u = (i - ends[segment]) / (ends[segment + 1] - ends[segment])
    const dir = tangent(i)
    const right = dir.clone().cross(vUp).normalize()
    if (action === 'loop') {
      // Project the lateral axis onto the normal plane, including at the apex.
      const axis = vec(points[(segment + 1) % points.length])
        .sub(vec(points[segment]))
        .cross(vUp)
        .normalize()
      axis.addScaledVector(dir, -axis.dot(dir)).normalize()
      right.lerp(axis, ease(Math.min(u, 1 - u) * 10)).normalize()
    }
    const turn = tangent(i + 16)
      .sub(tangent(i - 16))
      .dot(right)
    const bank =
      Math.atan(turn * (theme === 0 ? 1.25 : 2.2)) *
      0.86 *
      (action === 'loop' ? 1 - ease(Math.min(u, 1 - u) * 10) : 1)
    const roll = action === 'roll' ? tau * ease(u) : 0
    right.applyAxisAngle(dir, bank + roll)
    const up = right.clone().cross(dir)
    const boost = action === 'boost' ? ease(u * 8) * ease((1 - u) * 6) : 0
    if (i) {
      const last = speed
      const energy =
        speed ** 2 +
        19.62 * (at(i - 1).y - p.y) -
        step * (1.2 + 0.0029 * speed ** 2)
      const thrust =
        boost *
        (theme === 0 ? 10 : 14) *
        MathUtils.clamp((47 - speed) / 5, 0, 1)
      speed = Math.max(
        minimum,
        Math.sqrt(Math.max(0, energy + 2 * step * thrust)),
      )
      speed = Math.min(speed, Math.sqrt(minimum ** 2 + 2 * 9 * (n - i) * step))
      time += (2 * step) / (last + speed)
    }
    max = Math.max(max, speed)
    height = Math.max(height, p.y)
    const load =
      up.y +
      (speed *
        speed *
        tangent(i + 12)
          .sub(tangent(i - 12))
          .dot(up)) /
        (24 * step * 9.81)
    const lift =
      action === 'roll' || action === 'loop'
        ? 0
        : 1 - MathUtils.smoothstep(load, -0.5, 0.45)
    const spray = 1 - MathUtils.smoothstep(p.y, 1.3, 3.5)
    return { p, dir, right, up, bank, time, speed, boost, lift, spray, action }
  })
  return { frames, length, time, height, max }
}
// Avoid building thousands of camera frames for parks that have not been opened.
const cache = new Map()
export function preset(index) {
  if (!cache.has(index))
    cache.set(index, buildRoute(tracks[index].points, index))
  return cache.get(index)
}
