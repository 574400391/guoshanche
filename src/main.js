import './style.css'
import { WebGLRenderer, MathUtils } from 'three'
import {
  createIcons,
  RollerCoaster,
  ArrowLeft,
  Music2,
  Settings,
  Maximize,
  Minimize,
  Pause,
  Route,
  MountainSnow,
  Gauge,
  Play,
  PencilRuler,
  ChevronLeft,
  ChevronRight,
  Check,
  Zap,
} from 'lucide'
import { tracks, preset, buildRoute } from './tracks'
import { createWorld } from './world'
import * as editor from './editor'
import * as sound from './audio'
const $ = (s) => document.querySelector(s)
const icons = () =>
  createIcons({
    icons: {
      RollerCoaster,
      ArrowLeft,
      Music2,
      Settings,
      Maximize,
      Minimize,
      Pause,
      Route,
      MountainSnow,
      Gauge,
      Play,
      PencilRuler,
      ChevronLeft,
      ChevronRight,
      Check,
      Zap,
    },
  })
let index = 0,
  mode = 'home',
  world,
  renderer,
  time = 0,
  last = 0,
  route,
  paused = false,
  testing = false,
  toastTimer,
  unlocked = false
const look = { x: 0, y: 0 }
let drag
function load(key) {
  try {
    return JSON.parse(localStorage.getItem('rush-' + key))
  } catch {
    return null
  }
}
function save(key, val) {
  try {
    localStorage.setItem('rush-' + key, JSON.stringify(val))
    return true
  } catch {
    return false
  }
}
const settings = {
  volume: 46,
  fx: 55,
  rate: 1,
  steady: false,
  repeat: false,
  ...load('settings'),
}
const touch =
  matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 0 &&
    Math.min(screen.width, screen.height) <= 1024)
if (touch) $('#hint').textContent = '滑动环顾 · 轻点右上角暂停'
const preview = new URLSearchParams(location.search)
let detailed = preview.has('quality')
  ? preview.get('quality') !== 'low'
  : (load('dinoHD') ?? !touch)
function quality(hd) {
  detailed = hd
  $('#high').setAttribute('aria-pressed', hd)
  $('#low').setAttribute('aria-pressed', !hd)
}
quality(detailed)
$('#high').onclick = () => {
  quality(true)
  save('dinoHD', true)
}
$('#low').onclick = () => {
  quality(false)
  save('dinoHD', false)
}
let previous = settings.volume || 46
function toast(msg) {
  $('#toast').textContent = msg
  $('#toast').hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 2500)
}
tracks.forEach(({ id, name }, i) => {
  const bg = document.createElement('div')
  bg.className = 'backdrop'
  $('#art').append(bg)
  const b = document.createElement('button')
  b.className = 'card'
  b.style.backgroundImage = `linear-gradient(transparent 30%,#061637d9),url(./${id}-sm.webp)`
  b.innerHTML = `${i >= 3 ? '<small>限定</small>' : ''}<span>${name}</span><i data-lucide="check"></i>`
  b.onclick = () => select(i)
  $('#cards').append(b)
})
function select(i) {
  index = (i + tracks.length) % tracks.length
  const track = tracks[index],
    r = preset(index)
  // Start with the thumbnail on slow connections. Fetch only the chosen park's cover.
  document.querySelectorAll('.backdrop').forEach((b, j) => {
    if (index === j)
      b.style.backgroundImage = `url(./${track.id}.webp),url(./${track.id}-sm.webp)`
    b.classList.toggle('on', index === j)
  })
  document.querySelectorAll('.card').forEach((b, j) => {
    b.classList.toggle('active', index === j)
    b.setAttribute('aria-pressed', index === j)
  })
  $('#quality').hidden = track.id !== 'dino'
  $('h1').textContent = track.name
  $('#number').textContent = 'TRACK 0' + (index + 1)
  $('#level').textContent = track.level + ' · ' + track.feature
  centerCard('smooth')
  $('#bolts').innerHTML = [0, 1, 2]
    .map(
      (j) =>
        `<i class="${j >= (track.level === '极限' ? 3 : 2) ? 'dim' : ''}" data-lucide="zap"></i>`,
    )
    .join('')
  $('#length').textContent = Math.round(r.length)
  $('#height').textContent = Math.round(r.height)
  $('#speed').textContent = Math.round(r.max * 3.6)
  icons()
}
function centerCard(behavior = 'auto') {
  const list = $('#cards'),
    active = $('.card.active')
  if (!active || list.scrollWidth <= list.clientWidth) return
  const offset =
    active.getBoundingClientRect().left - list.getBoundingClientRect().left
  list.scrollTo({
    left:
      list.scrollLeft + offset - (list.clientWidth - active.clientWidth) / 2,
    behavior,
  })
}
$('#prev').onclick = () => select(index - 1)
$('#next').onclick = () => select(index + 1)
function show(m) {
  mode = m
  $('#home').hidden = m !== 'home'
  $('.logo').hidden = m !== 'home'
  $('#editor').hidden = m !== 'edit'
  $('body').classList.toggle('edit', m === 'edit')
  $('#back').hidden = m === 'home'
  $('#hud').hidden = $('#game').hidden = $('#pause').hidden = m !== 'ride'
  $('#art').hidden = m === 'ride'
  $('#toast').hidden = true
  if (m === 'home') centerCard()
}
function leave() {
  $('#menu').close()
  if (mode === 'ride') {
    world.dispose()
    sound.motion(0, 0)
    drag = null
    world = null
    show(testing ? 'edit' : 'home')
  } else show('home')
}
$('#back').onclick = leave
$('#routeBack').onclick = leave
$('#build').onclick = () => {
  const saved = load('route' + index)
  editor.edit(index, saved || tracks[index].points)
  show('edit')
  if (saved) toast('已载入本机保存的轨道')
}
$('#save').onclick = () =>
  toast(
    save('route' + index, editor.current())
      ? '已保存，下次搭建时自动载入'
      : '保存失败，请检查浏览器存储权限',
  )
function audio() {
  if (unlocked) sound.enable(settings)
  $('.bars').classList.toggle('playing', unlocked && !!settings.volume)
  $('#music').classList.toggle('muted', !settings.volume)
  $('#music').setAttribute('aria-pressed', !!settings.volume && unlocked)
  $('#music').title =
    !unlocked || !settings.volume ? '播放背景音乐' : '关闭背景音乐'
}
window.addEventListener(
  'pointerdown',
  (e) => {
    if (!unlocked && !e.target.closest('#music')) {
      unlocked = true
      audio()
    }
  },
  { capture: true },
)
$('#music').onclick = () => {
  if (unlocked && settings.volume) {
    previous = settings.volume
    settings.volume = 0
  } else settings.volume = previous
  unlocked = true
  $('#volume').value = settings.volume
  audio()
  save('settings', settings)
}
for (const key of ['volume', 'fx', 'rate', 'steady', 'repeat']) {
  const el = $('#' + key),
    check = el.type === 'checkbox'
  el[check ? 'checked' : 'value'] = settings[key]
  el.oninput = () => {
    settings[key] = check ? el.checked : Number(el.value)
    save('settings', settings)
    audio()
  }
}
$('#settings').onclick = () => {
  paused = true
  sound.motion(0, 0)
  $('#options').showModal()
}
$('#close').onclick = () => $('#options').close()
$('#options').onclose = () => {
  paused = false
  last = performance.now()
}
if (!document.fullscreenEnabled) $('#fullscreen').hidden = true
$('#fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('当前浏览器不支持全屏')
  }
}
document.onfullscreenchange = () => {
  $('#fullscreen').innerHTML = document.fullscreenElement
    ? '<i data-lucide="minimize"></i>'
    : '<i data-lucide="maximize"></i>'
  icons()
  resize()
}
function resize() {
  if (mode === 'home') return centerCard()
  if (mode !== 'ride') return
  const { clientWidth: w, clientHeight: h } = $('#game')
  if (!w || !h) return
  const scale = touch
    ? Math.min(devicePixelRatio, 1.5, Math.sqrt(960000 / (w * h)))
    : Math.min(devicePixelRatio, 1.6, 1920 / w)
  renderer.setPixelRatio(scale)
  renderer.setSize(w, h, false)
  world.resize(w, h)
  world.draw(time, look)
}
let resizeId
function scheduleResize() {
  cancelAnimationFrame(resizeId)
  resizeId = requestAnimationFrame(resize)
}
window.addEventListener('resize', scheduleResize)
window.visualViewport?.addEventListener('resize', scheduleResize)
let frameTime = 0,
  framesShown = 0
async function start(custom) {
  if (!$('#loading').hidden) return
  let lagoon,
    failed = false
  if (index === 3 && detailed) {
    $('#loading').hidden = false
    document.activeElement?.blur()
    $('#home').inert = $('#editor').inert = $('header').inert = true
    unlocked = true
    audio()
    try {
      lagoon = await (await import('./lagoon')).loadLagoon()
    } catch (e) {
      console.warn(e)
      failed = true
    } finally {
      $('#home').inert = $('#editor').inert = $('header').inert = false
      $('#loading').hidden = true
    }
  }
  $('#meter').hidden = index !== 3
  $('#meter').textContent = lagoon ? '精细版' : '流畅版'
  frameTime = 0
  framesShown = 0
  unlocked = true
  audio()
  testing = custom
  route = custom ? buildRoute(editor.current(), index) : preset(index)
  try {
    if (!renderer) {
      renderer = new WebGLRenderer({
        antialias: !touch || devicePixelRatio < 1.5,
        powerPreference: 'high-performance',
      })
      $('#game').append(renderer.domElement)
    }
    world = createWorld(renderer, index, route, settings, lagoon, touch)
  } catch (e) {
    console.error(e)
    toast(
      touch
        ? '无法启动 3D 场景，请用支持 WebGL 2 的 Safari 或 Chrome 打开'
        : '无法启动 3D 场景，请开启浏览器硬件加速',
    )
    return
  }
  show('ride')
  if (failed) toast('精细模型加载失败，已切换至流畅版')
  reset()
  resize()
  last = performance.now()
}
function reset() {
  $('#menu').close()
  time = look.x = look.y = 0
  paused = false
  last = performance.now()
}
function pause(done = false) {
  if (mode !== 'ride' || paused) return
  paused = true
  sound.motion(0, 0)
  $('#menu h2').textContent = done ? '旅程完成' : '暂停乘坐'
  $('#menu p').textContent =
    (testing ? '我的轨道' : tracks[index].name) +
    ' · ' +
    Math.round(route.length) +
    ' m · 峰值 ' +
    Math.round(route.max * 3.6) +
    ' km/h'
  $('#resume').hidden = done
  $('#routeBack').textContent = testing ? '返回编辑' : '返回首页'
  $('#menu').showModal()
}
$('#start').onclick = () => start(false)
$('#test').onclick = () => start(true)
$('#pause').onclick = () => pause()
$('#resume').onclick = () => {
  $('#menu').close()
  paused = false
  last = performance.now()
}
$('#restart').onclick = reset
$('#menu').oncancel = (e) => {
  e.preventDefault()
  if (time >= route.time) leave()
  else $('#resume').click()
}
document.onvisibilitychange = () => {
  sound.background(document.hidden)
  if (document.hidden) {
    drag = null
    pause()
  }
}
document.onkeydown = (e) => {
  if ($('#options').open || e.repeat || !$('#loading').hidden) return
  if (mode === 'home') {
    if (e.key === 'ArrowLeft') select(index - 1)
    if (e.key === 'ArrowRight') select(index + 1)
  }
  if (mode === 'ride' && e.code === 'Space') {
    e.preventDefault()
    if (!paused) pause()
    else if (time < route.time) $('#resume').click()
  }
  if (e.key === 'Escape' && !paused) {
    if (mode === 'ride') {
      e.preventDefault()
      pause()
    } else if (mode === 'edit') leave()
  }
}
$('#game').onpointerdown = (e) => {
  if (!e.isPrimary || paused) return
  $('#game').setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: look.x, b: look.y }
}
$('#game').onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return
  look.x = MathUtils.clamp(drag.a + (e.clientX - drag.x) * 0.005, -1.65, 1.65)
  look.y = MathUtils.clamp(drag.b + (e.clientY - drag.y) * 0.005, -0.82, 1)
}
$('#game').onpointercancel =
  $('#game').onlostpointercapture =
  $('#game').onpointerup =
    (e) => {
      if (drag?.id === e.pointerId) drag = null
    }
function animate(now) {
  requestAnimationFrame(animate)
  if (mode !== 'ride' || paused) return
  const lastFrame = last
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
  last = now
  if (!drag) {
    look.x *= Math.exp(-dt * 5)
    look.y *= Math.exp(-dt * 5)
  }
  time = Math.min(route.time, time + dt * settings.rate)
  const { speed, height, action, boost, lift, spray } = world.draw(time, look)
  sound.motion(speed, settings.fx, dt * settings.rate, boost, spray, lift)
  const label =
    spray > 0.3
      ? '掠水飞驰'
      : boost > 0.15
        ? '弹射加速'
        : action === 'loop'
          ? '360° 回环'
          : action === 'roll'
            ? '360° 滚转'
            : action === 'spiral'
              ? '270° 螺旋'
              : lift > 0.78
                ? '腾空失重'
                : ''
  $('#effect').hidden = !label
  $('#effect').textContent = label
  if (index === 3) {
    frameTime += Math.max(0, now - lastFrame)
    framesShown++
    if (frameTime >= 1000) {
      const title = $('#meter').textContent.split(' · ')[0]
      $('#meter').textContent =
        title + ' · ' + Math.round((framesShown * 1000) / frameTime) + ' FPS'
      frameTime = 0
      framesShown = 0
    }
  }
  $('#km').textContent = Math.round(3.6 * speed)
  $('#elev').textContent = Math.round(height) + ' m'
  $('#progress div').style.width = (time / route.time) * 100 + '%'
  $('#hint').hidden = time > 3.4 || !!label || drag != null
  if (time >= route.time) {
    if (settings.repeat) time = 0
    else pause(true)
  }
}
select(
  Math.max(
    0,
    tracks.findIndex((t) => t.id === preview.get('park')),
  ),
)
audio()
show('home')
requestAnimationFrame(animate)
