import { tracks, spline } from './tracks'
const $ = (s) => document.querySelector(s)
const board = $('#board')
let points, index, selected, drag, history
export function edit(i, initial) {
  index = i
  points = initial.map((p) => p.slice())
  selected = 0
  drag = null
  history = []
  render()
}
function remember() {
  history.push({ points: points.map((p) => p.slice()), selected })
  if (history.length > 60) history.shift()
}
function render() {
  const curve = spline(points)
  const d = curve
    .getPoints(900)
    .map((p) => p.x + ',' + p.z)
    .join(' ')
  const arrows = points
    .map((_, j) => {
      const t = (curve.stops[j] + curve.stops[j + 1]) / 2
      const p = curve.getPoint(t),
        dir = curve.getTangent(t)
      return `<path transform="translate(${p.x} ${p.z}) rotate(${(Math.atan2(dir.z, dir.x) * 180) / Math.PI})" d="M-3 -4L2 0 -3 4" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    })
    .join('')
  $('#drawing').innerHTML =
    '<polyline points="' +
    d +
    '" stroke="#ffcf24" stroke-width="3.5" fill="none"/>' +
    arrows +
    points
      .map(
        ([x, y, z], j) => `<g data-node="${j}" transform="translate(${x},${z})">
    <circle r="13" fill="transparent"/>
    <circle r="9" fill="${j === selected ? '#ffdd38' : 'white'}" stroke="${j === selected ? '#ff8a21' : '#0e5094'}" stroke-width="1.6"/>
    <text fill="#0d2f5c" y="3.2" text-anchor="middle" font-size="9" font-weight="bold">${j + 1}</text></g>`,
      )
      .join('')
  $('#trick').value =
    points[selected][3] === 'spiral' ? '' : points[selected][3] || ''
  $('#node').textContent = '节点 ' + (selected + 1) + ' 高度'
  $('#alt').textContent = points[selected][1] + ' m'
  $('#altitude').value = points[selected][1]
  $('#editStats').textContent =
    tracks[index].name +
    ' · ' +
    Math.round(curve.getLength()) +
    ' m · ' +
    points.length +
    ' 个节点'
  $('#undo').disabled = !history.length
  $('#remove').disabled = points.length <= 4
  $('#add').disabled = points.length >= 32
}
board.onpointerdown = (e) => {
  if (drag || !e.isPrimary) return
  const matrix = board.getScreenCTM()
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
  const radius = e.pointerType === 'touch' ? Math.max(13, 20 / matrix.a) : 13
  let closest = radius,
    hit = -1
  points.forEach(([x, , z], i) => {
    const distance = Math.hypot(p.x - x, p.y - z)
    if (distance <= closest) {
      closest = distance
      hit = i
    }
  })
  if (hit === -1) return
  selected = hit
  drag = {
    id: e.pointerId,
    moved: false,
    x: e.clientX,
    y: e.clientY,
    dx: points[hit][0] - p.x,
    dz: points[hit][2] - p.y,
  }
  board.setPointerCapture(e.pointerId)
  render()
}
board.onpointerup =
  board.onpointercancel =
  board.onlostpointercapture =
    (e) => {
      if (drag?.id === e.pointerId) drag = null
    }
board.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4)
    return
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    board.getScreenCTM().inverse(),
  )
  const x = Math.round(Math.max(-186, Math.min(186, p.x + drag.dx)))
  const z = Math.round(Math.max(-151, Math.min(151, p.y + drag.dz)))
  if (
    points.some(
      ([a, , b], j) => j !== selected && Math.hypot(x - a, z - b) < 20,
    )
  )
    return
  if (!drag.moved) remember()
  drag.moved = true
  points[selected][0] = x
  points[selected][2] = z
  render()
}
$('#trick').onchange = (e) => {
  remember()
  points[selected][3] = e.target.value
  render()
}
$('#altitude').oninput = (e) => {
  if (!e.target.dataset.changing) remember()
  e.target.dataset.changing = '1'
  points[selected][1] = Number(e.target.value)
  render()
}
$('#altitude').onchange = (e) => delete e.target.dataset.changing
$('#add').onclick = () => {
  remember()
  const a = points[selected],
    b = points[(selected + 1) % points.length]
  const p = a.slice(0, 3).map((v, i) => Math.round((v + b[i]) / 2))
  if (points.some(([x, , z]) => Math.hypot(x - p[0], z - p[2]) < 20)) {
    let best = Infinity
    for (let x = -180; x <= 180; x += 10)
      for (let z = -150; z <= 150; z += 10) {
        const distance = Math.hypot(
          x - (a[0] + b[0]) / 2,
          z - (a[2] + b[2]) / 2,
        )
        if (
          distance < best &&
          points.every(([u, , v]) => Math.hypot(x - u, z - v) >= 20)
        ) {
          p[0] = x
          p[2] = z
          best = distance
        }
      }
  }
  points.splice(++selected, 0, p)
  render()
}
$('#remove').onclick = () => {
  remember()
  points.splice(selected, 1)
  selected = Math.min(points.length - 1, selected)
  render()
}
$('#undo').onclick = () => {
  const old = history.pop()
  points = old.points
  selected = old.selected
  render()
}
$('#reset').onclick = () => {
  remember()
  points = tracks[index].points.map((p) => p.slice())
  selected = 0
  render()
}
export function current() {
  return points
}
