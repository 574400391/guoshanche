let windFilter
let ctx,
  music,
  wind,
  clack,
  next,
  beat = 0,
  engine = 0
const chords = [
  [50, 57, 61, 64],
  [45, 52, 56, 61],
  [47, 54, 57, 62],
  [43, 50, 54, 59],
]
const melody = [73, 76, 78, 81, 78, 76, 73, 69, 71, 73, 76, 78, 74, 73, 71, 69]
function note(pitch, t, duration, level, wave = 'sine', bus = music) {
  const o = ctx.createOscillator(),
    g = ctx.createGain()
  o.type = wave
  o.frequency.value = 440 * 2 ** ((pitch - 69) / 12)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(level, t + 0.014)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  o.connect(g).connect(bus)
  o.start(t)
  o.stop(t + duration + 0.01)
}
function schedule() {
  if (ctx.state !== 'running') return
  next = Math.max(ctx.currentTime, next)
  while (next < ctx.currentTime + 0.22) {
    const j = beat % 16,
      chord = chords[Math.floor(beat / 16) % 4]
    if (j % 4 === 0) {
      note(chord[0] - 12, next, 0.5, 0.21, 'triangle')
      if (j % 8 === 0) note(32, next, 0.17, 0.28)
    }
    if ([0, 6, 10].includes(j))
      chord.forEach((p) => note(p + 12, next, 0.78, 0.043, 'triangle'))
    if ([0, 3, 6, 8, 12, 14].includes(j)) {
      const key =
        melody[(Math.floor(beat / 4) + Math.floor(beat / 64) * 3) % 16]
      note(key, next, 0.54, 0.09)
      note(key + 12, next, 0.21, 0.024)
      note(key, next + 0.33, 0.36, 0.018)
    }
    beat++
    next += 0.135
  }
}
export function enable(settings) {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    music = ctx.createGain()
    music.connect(ctx.destination)
    wind = ctx.createGain()
    wind.gain.value = 0
    wind.connect(ctx.destination)
    clack = ctx.createGain()
    clack.gain.value = 0
    clack.connect(ctx.destination)
    const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const s = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    s.buffer = noise
    s.loop = true
    windFilter = filter
    filter.frequency.value = 740
    s.connect(filter).connect(wind)
    s.start()
    next = ctx.currentTime
    setInterval(schedule, 80)
  }
  ctx.resume()
  music.gain.setTargetAtTime(settings.volume / 100, ctx.currentTime, 0.04)
}
export function motion(speed, vol, dt = 0, boost = 0, spray = 0, lift = 0) {
  if (!ctx) return
  wind.gain.setTargetAtTime(
    (vol * speed * (1 + boost * 0.48 + spray * 0.62 - lift * 0.29)) / 10100,
    ctx.currentTime,
    0.1,
  )
  windFilter?.frequency.setTargetAtTime(
    590 + speed * 7 + boost * 620 + spray * 2600,
    ctx.currentTime,
    0.06,
  )
  clack.gain.setTargetAtTime(speed ? vol / 100 : 0, ctx.currentTime, 0.04)
  engine += speed * dt
  if (engine > 2.6) {
    engine %= 2.6
    note(38, ctx.currentTime, 0.09, 0.095, 'triangle', clack)
    note(51, ctx.currentTime + 0.028, 0.055, 0.05, 'triangle', clack)
  }
}
export function background(hidden) {
  if (hidden) ctx?.suspend()
  else ctx?.resume()
}
