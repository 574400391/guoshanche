import { strict as assert } from 'node:assert'
import { tracks, preset, buildRoute } from '../src/tracks.js'
assert.equal(tracks.length, 7)
for (const i of tracks.keys()) {
  const { frames, length, time, max } = preset(i)
  const { name, points } = tracks[i]
  assert.ok(frames[0].p.distanceTo(frames.at(-1).p) < 1e-5, name)
  assert.ok(frames[0].up.dot(frames.at(-1).up) > 0.999, name)
  assert.ok(
    frames.every(
      (f, j) =>
        f.p.y > 0.6 &&
        Math.abs(f.up.length() - 1) < 1e-4 &&
        Number.isFinite(f.speed) &&
        (!j ||
          (f.time > frames[j - 1].time && f.up.dot(frames[j - 1].up) > 0.99)),
    ),
    name,
  )
  if (points.some((p) => p[3] === 'loop')) {
    assert.ok(
      frames.some((f) => f.action === 'loop' && f.up.y < -0.98),
      name,
    )
    assert.ok(
      frames.some((f) => f.action === 'loop' && f.dir.y > 0.98),
      name,
    )
    assert.ok(
      frames.some((f) => f.action === 'loop' && f.dir.y < -0.98),
      name,
    )
  }
  if (points.some((p) => p[3] === 'roll'))
    assert.ok(
      frames.some((f) => f.action === 'roll' && f.up.y < -0.77),
      name,
    )
  if (points.some((p) => p[3] === 'spiral')) {
    const arc = frames.filter((f) => f.action === 'spiral')
    let angle = 0
    for (let j = 1; j < arc.length; j++) {
      const a = arc[j - 1].dir,
        b = arc[j].dir
      angle += Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z)
    }
    assert.ok(
      Math.abs((angle * 180) / Math.PI - 270) < 2,
      name + ' ' + (angle * 180) / Math.PI,
    )
  }
  if ([0, 3, 5, 6].includes(i)) {
    assert.ok(
      frames.some((f) => f.spray > 0.95 && f.speed > 26),
      name,
    )
    assert.ok(
      frames.some((f) => f.lift > 0.95),
      name,
    )
  }
  console.log(
    name,
    Math.round(length) + 'm',
    Math.round(time) + 's',
    Math.round(max * 3.6) + 'km/h',
  )
}
const oldSave = [
  [-50, 30, -50],
  [50, 20, -50],
  [50, 10, 50],
  [-50, 25, 50],
]
assert.ok(buildRoute(oldSave, 0).time > 0)
