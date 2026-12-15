import * as T from 'three'
import { decorate } from './parks'
import { tracks } from './tracks'

const V = (...a) => new T.Vector3(...a)
const tau = Math.PI * 2
const up = V(0, 1, 0)
const palettes = [
  [0x1265db, 0x65cdff, 0xfff8db, 0x039acb, 0x42ecd9, 0x99dfff],
  [0x641566, 0xff7260, 0xffca65, 0x813760, 0xffb463, 0xffa075],
  [0x040633, 0x272493, 0xff67be, 0x07145b, 0x5344cf, 0x7950ce],
  [0x0860ad, 0x2ed6ec, 0xfff8bd, 0x047b98, 0x16e4bf, 0x91dfcb],
  [0x0731a2, 0x5268ed, 0xffb785, 0x06378b, 0x578dff, 0xaf8add],
  [0x363ae9, 0x5edbff, 0xffebef, 0x218fdb, 0x55faff, 0xefaadd],
  [0x15084c, 0x7a36aa, 0xff785b, 0x220c65, 0xbc50de, 0xd85bb0],
]

function atmosphere(scene, index, hd) {
  const [top, mid, low, sea, light, fog] = palettes[index].map(
    (c) => new T.Color(c),
  )
  scene.fog = new T.FogExp2(fog, 0.00255)
  const vertexShader = `
    varying vec3 v;
    void main(){v=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}
  `
  const noise = `
    float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float noise(vec2 p){
      vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
    }
  `
  const uniforms = {
    top: { value: top },
    mid: { value: mid },
    low: { value: low },
    sea: { value: sea },
    light: { value: light },
    fog: { value: fog },
    clock: { value: 0 },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(1200, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms,
      vertexShader,
      fragmentShader: `
    varying vec3 v;
    uniform vec3 top,mid,low;
    ${noise}
    void main(){
      vec3 d=normalize(v-cameraPosition);
      float y=max(d.y,0.);
      vec3 col=mix(low,mid,smoothstep(-.04,.21,y));
      col=mix(col,top,smoothstep(.1,.72,y));
      vec2 q=d.xz/(y+.05)*2.8;
      float n=noise(q)*.53+noise(q*2.3)*.27+noise(q*5.3)*.13+noise(q*12.)*.07;
      col=mix(col,mix(mid,low*1.5,smoothstep(.5,.7,n)),smoothstep(.51,.61,n)*smoothstep(.0,.14,y)*${[2, 6].includes(index) ? '.16' : '.87'});
      ${[2, 6].includes(index) ? 'col+=smoothstep(.996,1.,hash(floor(q*80.)))*smoothstep(.01,.3,y);' : ''}
      float s=distance(d,normalize(vec3(.58,.31,-1.)));
      col+=low*(.05/(s+.014)+smoothstep(.944,.949,1.-s)*4.);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  const water = new T.Mesh(
    new T.PlaneGeometry(2000, 2000),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: `
    varying vec3 v;
    uniform vec3 sea,light,fog;
    uniform float clock;
    ${noise}
    void main(){
      vec2 a=v.xz;
      float n=noise(a*vec2(.4,1.8)+clock*.6)*.6+noise(a*vec2(.65,2.6)-clock*.52)*.4;
      vec3 col=mix(sea,light,.6*noise(a*.035)+n*.25);
      col+=smoothstep(.75,.89,n)*1.6;
      gl_FragColor=vec4(mix(col,fog,smoothstep(70.,490.,distance(v,cameraPosition))),1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  water.rotation.x = -Math.PI / 2
  scene.add(sky)
  if (!hd) scene.add(water)
  else {
    water.geometry.dispose()
    water.material.dispose()
    top.set(0x084ebf)
    mid.set(0x49b9ff)
    low.set(0xfff5d6)
  }
  return { clock: uniforms.clock, noise }
}

export function createWorld(
  renderer,
  index,
  route,
  settings,
  lagoon,
  touch = false,
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(74, 1, 0.05, 1600)
  const night = [2, 4].includes(index),
    desert = index === 1
  const { clock, noise } = atmosphere(scene, index, lagoon)
  let seed = 7653
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const sun = new T.DirectionalLight(
    desert ? 0xffcf90 : 0xfff5df,
    night ? 0.9 : 2.05,
  )
  sun.position.set(160, 185, 80)
  scene.add(
    sun,
    new T.HemisphereLight(
      night ? 0xb7beff : 0xfffaff,
      night ? 0x9f40ff : 0x8cb8ef,
      night ? 1.25 : 1.85,
    ),
  )
  const shapes = {
    box: new T.BoxGeometry(),
    gem: new T.OctahedronGeometry(0.5),
    bar: new T.CylinderGeometry(0.5, 0.5, 1, touch ? 7 : 10),
    cone: new T.CylinderGeometry(0.03, 0.5, 1, 9),
    rock: new T.DodecahedronGeometry(0.5),
    ball: new T.SphereGeometry(0.5, touch ? 9 : 12, touch ? 6 : 9),
    mesa: new T.CylinderGeometry(0.39, 0.5, 1, 8),
  }
  const paint = new T.MeshPhongMaterial({
    flatShading: true,
    shininess: 18,
    specular: 0x333333,
  })
  const glow = new T.MeshBasicMaterial()
  const batches = {}
  function put(type, color, p, x, y, z, rotation, lit = false) {
    const key = type + Number(lit)
    if (!batches[key])
      batches[key] = { geo: shapes[type], mat: lit ? glow : paint, items: [] }
    const quat = rotation?.isQuaternion
      ? rotation
      : new T.Quaternion().setFromEuler(new T.Euler(...(rotation || [0, 0, 0])))
    batches[key].items.push([
      new T.Matrix4().compose(p, quat, V(x, y, z)),
      new T.Color(color),
    ])
  }
  function bar(a, b, d, c, lit = false) {
    const delta = b.clone().sub(a)
    put(
      'bar',
      c,
      a.clone().lerp(b, 0.5),
      d,
      delta.length(),
      d,
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
      lit,
    )
  }
  const { frames } = route,
    color = tracks[index].color
  const basis = (f) =>
    new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(f.right, f.up, f.dir.clone().negate()),
    )
  const offset = (f, x, y) =>
    f.p.clone().addScaledVector(f.right, x).addScaledVector(f.up, y)
  // Coarser rail tessellation for touch devices. Keep the camera path unchanged.
  const stride = touch ? 2 : 1
  for (let i = 0; i < frames.length - 1; i++) {
    const f = frames[i]
    if (i % stride === 0) {
      const g = frames[Math.min(frames.length - 1, i + stride)]
      for (const side of [-1, 1]) {
        const a = offset(f, side * 0.93, 0),
          b = offset(g, side * 0.93, 0)
        bar(a, b, 0.2, color, night)
        if (f.boost > 0.02 && i % 4 === 0) {
          const a = offset(f, side * 0.7, -0.06)
          bar(
            a,
            a
              .clone()
              .addScaledVector(f.dir, 0.91)
              .addScaledVector(f.right, -side * 0.55),
            0.15,
            lagoon ? 0xffdc3f : 0x50fffe,
            true,
          )
        }
        bar(
          offset(f, side * 0.93, 0.087),
          offset(g, side * 0.93, 0.087),
          0.055,
          night ? 0xffffff : 0xffe4ba,
          true,
        )
      }
      bar(
        offset(f, 0, -0.52),
        offset(g, 0, -0.52),
        0.35,
        night ? 0xff36ae : color,
        night,
      )
    }
    if (i % 3 === 0) {
      put(
        'box',
        night ? 0x4463db : color,
        offset(f, 0, -0.19),
        2.08,
        0.18,
        0.24,
        basis(f),
      )
      if (lagoon) {
        for (const side of [-1, 1]) {
          put(
            'box',
            0xa73517,
            offset(f, side * 0.83, -0.126),
            0.38,
            0.17,
            0.31,
            basis(f),
          )
          put(
            'bar',
            0xfee0a7,
            offset(f, side * 0.72, -0.027),
            0.086,
            0.052,
            0.086,
            basis(f),
          )
        }
      }
      put('box', color, offset(f, 0, -0.35), 0.44, 0.34, 0.25, basis(f))
    }
    if (f.boost > 0.1 && i % 16 === 0) {
      for (const side of [-1, 1]) {
        const base = offset(f, side * 3, -0.4)
        const end = offset(f, side * 3.5, 4)
        if (lagoon) {
          bar(offset(f, side * 2.98, -1), base, 0.48, 0x404654)
          bar(offset(f, 0, -0.5), base, 0.2, 0xcb521b)
          bar(base, end, 0.38, 0x153c4b)
          bar(
            base.clone().addScaledVector(f.dir, -0.15),
            end.clone().addScaledVector(f.dir, -0.15),
            0.16,
            0xffd42e,
            true,
          )
        } else bar(base, end, 0.29, 0x45fffe, true)
        bar(
          end,
          offset(f, side * 2.3, 5),
          0.29,
          lagoon ? 0xff811e : 0xfff987,
          true,
        )
      }
    }
    if (i % 24 === 0 && f.up.y > 0.55 && f.p.y > 2) {
      const foot = offset(f, 0, -0.6)
      if (
        !frames.some(
          (v, j) =>
            j % 6 === 0 &&
            v.p.y < foot.y - 2 &&
            Math.hypot(foot.x - v.p.x, foot.z - v.p.z) < 2.6,
        )
      ) {
        const support = night ? 0x5457ad : 0xeaf2ff
        bar(V(foot.x, -1, foot.z), foot, 0.83, support)
        put('bar', 0x476185, V(foot.x, 0.3, foot.z), 1.85, 1.4, 1.85)
        for (let y = foot.y - 0.45; y > 0; y -= 8)
          put('bar', 0x66819e, V(foot.x, y, foot.z), 0.94, 0.22, 0.94)
      }
    }
  }

  const candy = [0xff4b49, 0xffbd25, 0x1fc4ed, 0xf43888, 0x29d59c]
  const clear = (x, z, r, h) =>
    !frames.some(
      (f, j) =>
        j % 5 === 0 &&
        f.p.y < h + 3 &&
        Math.hypot(f.p.x - x, f.p.z - z) < r + 3,
    )
  function tree(x, z, h) {
    put('bar', 0x885027, V(x, h * 0.32 + 1, z), 0.55, h * 0.64, 0.55)
    if (desert) {
      for (let k = 0; k < 3; k++)
        put(
          'cone',
          k ? 0x286257 : 0x12464c,
          V(x, 1 + h * (0.5 + k * 0.17), z),
          h * (0.49 - k * 0.07),
          h * 0.6,
          h * (0.49 - k * 0.07),
        )
    } else {
      for (let k = 0; k < 7; k++) {
        const a = (k * tau) / 7
        const base = V(x, 1 + h * 0.68, z),
          end = V(
            x + Math.cos(a) * h * 0.52,
            h * (0.73 + rand() * 0.24),
            z + Math.sin(a) * h * 0.52,
          )
        put(
          'rock',
          pick([0x27ab57, 0x52cd42, 0x0f934f]),
          base.clone().lerp(end, 0.51),
          h * 0.18,
          h * 0.64,
          h * 0.09,
          new T.Quaternion().setFromUnitVectors(up, end.sub(base).normalize()),
        )
      }
    }
  }
  function tower(x, z, w, h) {
    const base = night
      ? pick([0x112953, 0x37255c, 0x26498b])
      : pick([0xe3eeff, 0x9ccce9, 0xffdfbc])
    const neon = pick([0x38faff, 0xff44c3, 0xffd561, 0xb182ff])
    put('box', base, V(x, h / 2, z), w, h, w)
    put(
      'box',
      night ? neon : 0x307ab1,
      V(x, h, z),
      w * 1.04,
      1,
      w * 1.04,
      null,
      night,
    )
    for (let y = 3; y < h; y += 4)
      put(
        'box',
        night ? pick([0x2353bf, 0x123471, neon]) : 0x61abdc,
        V(x, y, z),
        w + 0.12,
        1.1,
        w + 0.12,
        null,
        night,
      )
    if (night)
      put('box', neon, V(x - w / 2, h / 2, z + w / 2), 0.6, h, 0.6, null, true)
  }
  function mesa(x, z, w, h) {
    put('mesa', 0xae4936, V(x, h * 0.45, z), w, h, w)
    put('mesa', 0xfb8b46, V(x, h * 0.9, z), w * 0.84, h * 0.18, w * 0.84)
    put('mesa', 0xe26231, V(x, h * 0.67, z), w * 0.92, h * 0.07, w * 0.92)
  }
  if (!lagoon) {
    for (let k = 0; k < 110; k++) {
      const a = (tau * k) / 110,
        r = 320 + rand() * 150
      const x = r * Math.cos(a),
        z = r * Math.sin(a)
      if (desert) mesa(x, z, 45 + rand() * 110, 60 + rand() * 126)
      else if (night) tower(x, z, 19 + rand() * 35, 50 + rand() * 169)
      else
        put(
          'rock',
          pick([0x4478a3, 0x3f979b, 0x6caeb5]),
          V(x, 0, z),
          150,
          60 + rand() * 175,
          146,
        )
    }
    for (let k = 0; k < 92; k++) {
      const x = rand() * 520 - 260,
        z = rand() * 450 - 225,
        r = 11 + rand() * 28
      if (Math.hypot(x, z) < 32 || !clear(x, z, r + 3, 1.6)) continue
      if (index === 3 && x < -70 && z < 0) continue
      if (
        index === 4 &&
        (Math.hypot(x + 118, z + 203) < 80 ||
          Math.hypot(x - 104, z - 59) < 55 ||
          (x < -96 && x > -187 && z < 100))
      )
        continue
      if (index === 6 && x < -115 && z < 65) continue
      put(
        'bar',
        night ? 0x252566 : desert ? 0xe07e43 : 0xffdd90,
        V(x, 0, z),
        r * 2,
        1.6,
        r * 2,
      )
      put(
        'bar',
        night ? 0x122255 : desert ? 0xb56439 : 0x6fc956,
        V(x, 0.7, z),
        r * 1.75,
        1.2,
        r * 1.75,
      )
      const h = 10 + rand() * (night ? 100 : 60)
      if (clear(x, z, r * 0.67, h)) {
        if (index === 3 || index === 5 || index === 6) {
          put(
            'rock',
            index === 6 ? 0x9138bc : 0x2ca575,
            V(x, 1, z),
            r * 0.95,
            r * 0.4,
            r * 0.96,
          )
        } else if (night) tower(x, z, r * 0.78, h)
        else if (desert) mesa(x, z, r * 1.19, h)
        else if (k % 3 === 0) tower(x, z, r * 0.55, h * 0.58)
        else {
          put('bar', 0xfff6cc, V(x, 3, z), 9, 6, 9)
          put('cone', pick(candy), V(x, 8, z), 12, 6, 12)
          put('bar', 0xffffff, V(x, 12, z), 0.18, 4, 0.18)
          put('box', 0xff4134, V(x + 1.1, 13, z), 2.2, 1.3, 0.08)
        }
      }
      for (let j = 0; j < 9 && !night; j++) {
        const a = rand() * tau,
          px = x + r * 0.72 * Math.cos(a),
          pz = z + r * 0.72 * Math.sin(a)
        if (clear(px, pz, 3, 11)) tree(px, pz, 4 + rand() * 7)
      }
    }
    decorate(index, { V, put, bar, clear, rand, pick, frames })
  }
  const habitat = lagoon?.({
    scene,
    clock,
    noise,
    rand,
    pick,
    clear,
    renderer,
    sun,
    frames,
    touch,
  })
  if (lagoon) camera.layers.enable(1)
  if ([0, 2, 6].includes(index)) {
    const wx = 0
    let wz = -20
    while (wz < 220 && !clear(wx, wz, 32, 70)) wz += 10
    const white = night ? 0x36eeff : 0xffffff,
      rim = night ? 0xff409c : 0xff5744
    put('bar', 0x94a8bd, V(wx, 0, wz), 68, 2, 35)
    for (const sign of [-1, 1]) {
      bar(V(wx + sign * 17, 0, wz + 5), V(wx, 34, wz + 5), 1.6, white)
      bar(V(wx + sign * 17, 0, wz - 5), V(wx, 34, wz - 5), 1.6, white)
    }
    const ring = (a) => V(wx + Math.cos(a) * 28, 34 + Math.sin(a) * 28, wz)
    for (let k = 0; k < 48; k++) {
      const a = (k * tau) / 48,
        p = ring(a)
      bar(p, ring(a + tau / 48), 0.75, rim, night)
      if (k % 2) continue
      bar(p, V(wx, 34, wz), 0.31, white, night)
      put('ball', candy[(k / 2) % 5], p, 4.5, 4.5, 4.5, null, night)
      put('bar', 0x22436b, p, 4.6, 1.7, 4.6)
    }
    put('bar', rim, V(wx, 34, wz), 8, 12, 8, [Math.PI / 2, 0, 0], night)
  }
  if ([0, 1, 6].includes(index)) {
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16,
        x = Math.sin(a) * 238,
        z = Math.cos(a) * 238,
        y = 48 + rand() * 84
      const c = pick(candy)
      put('ball', c, V(x, y, z), 16, 19, 16)
      put('bar', 0xfff9da, V(x, y, z), 16.2, 3, 16.2)
      put('mesa', c, V(x, y - 7, z), 7, 7, 7, [Math.PI, 0, 0])
      put('box', 0x834127, V(x, y - 12, z), 3, 2, 3)
      bar(V(x, y - 9, z), V(x, y - 12, z), 0.4, 0x553521)
    }
  }
  for (const { geo, mat, items } of Object.values(batches)) {
    const batch = new T.InstancedMesh(geo, mat, items.length)
    items.forEach(([m, c], i) => {
      batch.setMatrixAt(i, m)
      batch.setColorAt(i, c)
    })
    batch.computeBoundingSphere()
    if (lagoon) {
      batch.layers.set(1)
      batch.receiveShadow = true
    }
    scene.add(batch)
  }
  const car = new T.Group()
  const shell = new T.Mesh(
    new T.TorusGeometry(1.09, 0.09, 12, 70, Math.PI),
    new T.MeshPhongMaterial({ color, shininess: 86 }),
  )
  shell.rotation.x = -Math.PI / 2
  shell.position.set(0, -0.81, -0.12)
  for (const angle of [0.91, 1.89]) {
    const grip = new T.Mesh(
      new T.TorusGeometry(1.09, 0.097, 10, 16, 0.34),
      new T.MeshPhongMaterial({ color: 0x233452 }),
    )
    grip.rotation.z = angle
    shell.add(grip)
    for (const end of [angle, angle + 0.34]) {
      const ring = new T.Mesh(
        new T.TorusGeometry(1.09, 0.102, 10, 4, 0.032),
        new T.MeshPhongMaterial({ color: 0xe3e8fa }),
      )
      ring.rotation.z = end
      shell.add(ring)
    }
  }
  car.add(shell)
  if (lagoon) car.traverse((o) => o.layers.set(1))
  scene.add(car)
  const droplets = new T.BufferGeometry()
  const coords = new T.BufferAttribute(new Float32Array(840), 3)
  droplets.setAttribute('position', coords)
  const mist = new T.Points(
    droplets,
    new T.PointsMaterial({
      color: 0xe8ffff,
      size: 0.068,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  )
  mist.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 diffuseColor.a*=1.-smoothstep(.16,.5,length(gl_PointCoord-.5));
 #include <opaque_fragment>`,
    )
  }
  mist.frustumCulled = false
  if (lagoon) mist.layers.set(1)
  car.add(mist)
  const seeds = Array.from({ length: coords.count }, () => [
    rand(),
    rand(),
    rand(),
  ])
  function splash(t, amount) {
    mist.visible = amount > 0.01
    if (!mist.visible) return
    mist.material.opacity = amount * 0.82
    seeds.forEach(([offset, r, h], j) => {
      const u = (t * 1.9 + offset) % 1
      coords.setXYZ(
        j,
        (j % 2 ? 1 : -1) * (1.12 + u * (r * 2 + 0.42)),
        -2.12 + u * (5 + h * 6) - 7 * u * u,
        -7 + u * 9,
      )
    })
    coords.needsUpdate = true
  }
  let i = 0
  function draw(t, look) {
    while (i > 0 && frames[i].time > t) i--
    while (i < frames.length - 2 && frames[i + 1].time < t) i++
    const a = frames[i],
      b = frames[i + 1],
      f = (t - a.time) / (b.time - a.time)
    const dir = a.dir.clone().lerp(b.dir, f).normalize()
    const normal = a.up.clone().lerp(b.up, f).normalize()
    const mix = (k) => T.MathUtils.lerp(a[k], b[k], f)
    const boost = mix('boost'),
      lift = mix('lift'),
      spray = mix('spray')
    splash(t, spray)
    camera.position.copy(a.p).lerp(b.p, f).addScaledVector(normal, 1.36)
    camera.up.copy(normal)
    camera.lookAt(camera.position.clone().add(dir))
    car.position.copy(camera.position)
    car.quaternion.copy(camera.quaternion)
    if (settings.steady) {
      camera.up.applyAxisAngle(dir, -mix('bank') * 0.83)
      camera.lookAt(camera.position.clone().add(dir))
    }
    if (!settings.steady)
      camera.position.addScaledVector(normal, 0.16 * lift - 0.045 * boost)
    camera.rotateY(look.x)
    camera.rotateX(look.y - 0.14 + spray * 0.13)
    const speed = T.MathUtils.lerp(a.speed, b.speed, f)
    camera.fov =
      (camera.aspect < 1 ? 90 : 73) +
      (settings.steady ? 0 : speed * 0.32 + boost * 6 + lift * 4)
    camera.updateProjectionMatrix()
    clock.value = t
    habitat?.update(t)
    renderer.render(scene, camera)
    return { speed, height: a.p.y, boost, spray, lift, action: a.action }
  }
  return {
    draw,
    resize(width = innerWidth, height = innerHeight) {
      camera.aspect = width / height
    },
    dispose() {
      habitat?.dispose()
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        o.geometry?.dispose()
        o.material?.dispose()
      })
    },
  }
}
