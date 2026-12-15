import { CatmullRomCurve3, Vector3 } from 'three'

export const tracks = [
  {
    name: '晴空海湾',
    id: 'bay',
    level: '轻松',
    color: 0xff431d,
    points: [
      [-110, 44, 62],
      [-92, 39, 10],
      [-54, 8, -38],
      [0, 17, -64],
      [50, 32, -50],
      [88, 12, -16],
      [108, 8, 38],
      [72, 16, 82],
      [35, 9, 46],
      [7, 14, 10],
      [-29, 24, 28],
      [-38, 12, 78],
      [-83, 30, 103],
    ],
  },
  {
    name: '落日峡谷',
    id: 'canyon',
    level: '刺激',
    color: 0xffa21d,
    points: [
      [-124, 69, 60],
      [-119, 62, 10],
      [-86, 9, -45],
      [-63, 6, -92],
      [-2, 26, -112],
      [64, 41, -86],
      [130, 13, -96],
      [148, 8, -24],
      [100, 27, 23],
      [59, 37, -18],
      [0, 10, -44],
      [-42, 20, 0],
      [-8, 49, 48],
      [54, 11, 72],
      [110, 21, 57],
      [121, 14, 112],
      [49, 10, 137],
      [-52, 25, 107],
    ],
  },
  {
    name: '霓虹之城',
    id: 'city',
    level: '极限',
    color: 0x23ebff,
    points: [
      [-140, 92, 78],
      [-137, 85, 33],
      [-110, 6, -24],
      [-136, 15, -91],
      [-70, 40, -121],
      [-31, 9, -80],
      [26, 8, -105],
      [120, 51, -125],
      [147, 17, -52],
      [105, 7, -12],
      [54, 28, -47],
      [0, 15, -7],
      [-49, 7, 12],
      [-51, 38, 71],
      [24, 43, 55],
      [81, 9, 34],
      [145, 18, 74],
      [114, 30, 126],
      [55, 12, 99],
      [3, 15, 136],
      [-87, 46, 126],
    ],
  },
]
const vUp = new Vector3(0, 1, 0)
// Ease extreme slopes into a height limit before computing arc lengths.
class TrackCurve extends CatmullRomCurve3 {
  getPoint(t, target) {
    const p = super.getPoint(t, target)
    if (p.y < 6) p.y = 2 + 4 * Math.exp((p.y - 6) / 4)
    if (p.y > 100) p.y = 105 - 5 * Math.exp((100 - p.y) / 5)
    return p
  }
}
export const spline = (points) =>
  new TrackCurve(
    points.map((p) => new Vector3(...p)),
    true,
  )
export function buildRoute(points, theme) {
  const curve = spline(points)
  curve.arcLengthDivisions = 2400
  const length = curve.getLength(),
    n = Math.ceil(length * 2),
    step = length / n
  const pos = curve.getSpacedPoints(n)
  const at = (i) => pos[(i + n) % n]
  const tangent = (i) =>
    at(i + 1)
      .clone()
      .sub(at(i - 1))
      .normalize()
  let speed = 10 + theme * 1.5,
    time = 0,
    max = 0,
    height = 0
  const frames = pos.map((p, i) => {
    const dir = tangent(i)
    const right = dir.clone().cross(vUp).normalize()
    const turn = tangent(i + 16)
      .sub(tangent(i - 16))
      .dot(right)
    const roll = Math.atan(turn * (1.25 + theme * 0.26)) * 0.74
    right.applyAxisAngle(dir, roll)
    const up = right.clone().cross(dir)
    if (i) {
      const last = speed
      const energy =
        speed ** 2 +
        19.62 * (at(i - 1).y - p.y) -
        step * (0.55 + 0.001 * speed ** 2)
      speed = Math.max(10 + theme * 1.5, Math.sqrt(Math.max(0, energy)))
      time += (2 * step) / (last + speed)
    }
    max = Math.max(max, speed)
    height = Math.max(height, p.y)
    return { p, dir, right, up, time, speed }
  })
  return { frames, length, time, height, max }
}
export const presets = tracks.map((track, i) => buildRoute(track.points, i))
