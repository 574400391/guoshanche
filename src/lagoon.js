import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Reflector } from 'three/addons/objects/Reflector.js'

const V = (...p) => new T.Vector3(...p)
const { sin, cos, PI } = Math
const tau = PI * 2
const layout = {
  Sauropod: [0, 0],
  Stego: [0, 32],
  Glider: [40, 0],
  Palm: [25, 28],
  Bromeliad: [36, 22],
}
let cached
export async function loadLagoon() {
  if (!cached) {
    const file = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('./lagoon.glb')
    const models = {}
    for (const [name, [x, y]] of Object.entries(layout)) {
      const obj = file.scene.getObjectByName(name),
        g = obj.geometry
      // Undo the modelling sheet layout and Meshopt position quantization once.
      const pos = g.attributes.position
      const decoded = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
      for (let i = 0; i < pos.count; i++) {
        const a = V()
          .fromBufferAttribute(pos, i)
          .applyMatrix4(obj.matrix)
          .add(V(-x, 0, y))
        decoded.setXYZ(i, a.x, a.y, a.z)
      }
      g.setAttribute('position', decoded)
      g.computeBoundingSphere()
      models[name] = g
    }
    cached = models
  }
  return (ctx) => populate(ctx, cached)
}

// Reflect the sky, terrain and animals in a small offscreen buffer, only when
// close to water. The cockpit, spray and rail batches are excluded.
function lake(scene, clock, noise, depth, touch) {
  const water = new Reflector(new T.PlaneGeometry(2300, 2300), {
    textureWidth: touch ? 320 : 480,
    textureHeight: touch ? 200 : 300,
    multisample: 0,
    shader: {
      uniforms: {
        ...Reflector.ReflectorShader.uniforms,
        clock: { value: 0 },
        depthMap: { value: null },
      },
      vertexShader: `uniform mat4 textureMatrix;varying vec4 proj; varying vec3 v;
   void main(){v=(modelMatrix*vec4(position,1.)).xyz;proj=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
      fragmentShader: `
   varying vec4 proj; varying vec3 v;
   uniform sampler2D tDiffuse,depthMap; uniform float clock;
   ${noise}
   void main(){
     vec2 p=v.xz;
     vec3 eye=normalize(cameraPosition-v);
     float dist=distance(cameraPosition,v);
     float fade=1.-smoothstep(20.,48.,cameraPosition.y);
     float a=noise(p*vec2(.82,2.7)+clock*1.4);
     float b=noise(p*vec2(1.32,3.7)-clock*.88);
     float c=noise(p*.36+clock*.29);
     float chop=a*.38+b*.38+c*.24;
     float depth=texture2D(depthMap,p/720.+.5).r;
     float shoal=clamp(depth*1.22+noise(p*.054)*.32+.15*c,0.,1.);
     vec3 col=mix(vec3(.002,.158,.32),vec3(.018,.83,.59),shoal)*(.71+.56*chop);
     vec2 uv=clamp(proj.xy/max(proj.w,.001)+vec2(b-.5,chop-.5)*vec2(.023,.064),.002,.998);
     float fresnel=.15+.65*pow(1.-max(0.,eye.y),2.);
     col=mix(col,texture2D(tDiffuse,uv).rgb,fade*fresnel);
     float crest=smoothstep(.75,.86,chop);
     float foam=smoothstep(.79,.88,depth+.085*(c-.5)+.025*sin(clock*2.+depth*80.));
     col+=vec3(.32,.52,.54)*foam*(.45+a);
     col+=vec3(1.,1.,.82)*crest*(.4+2.*pow(max(0.,dot(eye.xz,normalize(vec2(-.58,1.)))),8.));
     gl_FragColor=vec4(mix(col,vec3(.43,.81,.9),smoothstep(130.,560.,dist)),1.);
     #include <colorspace_fragment>
   }`,
    },
  })
  water.getRenderTarget().texture.type = T.UnsignedByteType
  water.material.uniforms.clock = clock
  water.material.uniforms.depthMap.value = depth
  water.rotation.x = -PI / 2
  const reflect = water.onBeforeRender
  water.onBeforeRender = function (r, s, c, ...args) {
    if (c.position.y < 48) reflect.call(this, r, s, c, ...args)
  }
  scene.add(water)
  return water
}

function populate(
  { scene, clock, noise, rand, pick, clear, renderer, sun, frames, touch },
  models,
) {
  scene.fog = new T.FogExp2(0x98ddee, 0.00312)
  const animated = []
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 1024, 1024)
  ctx.translate(512, 512)
  ctx.scale(1024 / 720, 1024 / 720)
  ctx.globalCompositeOperation = 'lighten'
  function shallow(x, z, r, animal = false) {
    const gradient = ctx.createRadialGradient(x, z, 0, x, z, r * 1.7)
    gradient.addColorStop(0, animal ? '#8f8f8f' : 'white')
    gradient.addColorStop(0.5, animal ? '#666666' : '#e8e8e8')
    gradient.addColorStop(0.63, animal ? '#444444' : '#9a9a9a')
    gradient.addColorStop(1, 'black')
    ctx.fillStyle = gradient
    ctx.fillRect(x - r * 2, z - r * 2, 4 * r, 4 * r)
  }
  const elements = {}
  function place(name, x, y, z, k, angle = 0, color = 0xffffff) {
    const m = new T.Matrix4()
      .makeRotationY(angle)
      .scale(V(k, k, k))
      .setPosition(x, y, z)
    ;(elements[name] ??= []).push([m, new T.Color(color)])
  }
  const verts = [],
    colors = [],
    indices = []
  function vertex(x, y, z, c) {
    verts.push(x, y, z)
    colors.push(c.r, c.g, c.b)
    return verts.length / 3 - 1
  }
  // Layered rings with shared ridges keep the silhouette and the shoreline irregular.
  function hill(x, z, r, h, kind) {
    const volcano = kind === 'volcano',
      isle = kind === 'isle'
    const n = volcano ? 80 : isle ? 22 : 32
    const phase = rand() * tau
    const bands = volcano
      ? [
          [1, -0.05, 0x124852],
          [0.88, 0.1, 0x237446],
          [0.68, 0.3, 0x3c804b],
          [0.57, 0.39, 0x344344],
          [0.45, 0.52, 0x59443c],
          [0.27, 0.8, 0x593739],
          [0.21, 0.88, 0x942e19],
          [0.15, 0.98, 0xf95c18],
          [0.12, 1, 0xffd54d],
          [0.06, 0.93, 0xff5010],
          [0, 0.93, 0xff5010],
        ]
      : isle
        ? [
            [1.03, -0.24, 0x937442],
            [0.96, 0.09, 0xfed99a],
            [0.85, 0.3, 0xffdf86],
            [0.79, 0.39, 0x408740],
            [0.71, 0.78, 0x4ea23f],
            [0.38, 0.99, 0x99ca4c],
            [0, 1, 0x86c349],
          ]
        : [
            [1, -0.05, 0x183840],
            [0.99, 0.1, 0x265453],
            [0.89, 0.22, 0x387557],
            [0.78, 0.36, 0x464d4c],
            [0.69, 0.65, 0x546465],
            [0.62, 0.78, 0x364951],
            [0.58, 0.83, 0x37764b],
            [0.43, 0.96, 0x4c9b44],
            [0.17, 1, 0x81c54c],
            [0, 1, 0x71af41],
          ]
    const base = verts.length / 3
    for (const [j, [radius, alt, c]] of bands.entries())
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n
        const wrinkle =
          sin(3 * a + phase) * 0.095 +
          cos(7 * a - phase) * 0.075 +
          sin(11 * a + phase) * 0.06
        const d = r * radius * (1 + wrinkle + rand() * 0.07)
        const high =
          alt +
          (wrinkle * 0.46 + (rand() - 0.5) * 0.07) * Math.min(1, radius * 3)
        const streak =
          volcano && j > 3 && j < 9 && sin(a * 17 + phase + j * 0.32) > 0.95
        const idx = vertex(
          x + d * cos(a),
          h * high,
          z + d * sin(a),
          new T.Color(streak ? 0xff6416 : c).multiplyScalar(
            0.81 + rand() * 0.28,
          ),
        )
        if (j > 0) {
          const k = base + j * n + ((i + 1) % n)
          indices.push(idx - n, idx, k, k, k - n, idx - n)
        }
      }
    if (r < 105) shallow(x, z, r)
    return { base, n }
  }
  const jungle = [0x267547, 0x5eae31, 0x208047, 0x629e2b, 0x0e6153]
  const batches = {}
  function scatter(name, c, x, y, z, w, h, d) {
    const m = new T.Matrix4()
      .makeRotationY(rand() * tau)
      .scale(V(w, h, d))
      .setPosition(x, y, z)
    ;(batches[name] ??= []).push([m, new T.Color(c)])
  }
  function grove(x, z, r, h, rich) {
    hill(x, z, r, h, 'isle')
    const count = Math.ceil(r * 0.53)
    for (let i = 0; i < count; i++) {
      const a = (i / count) * tau,
        rad = (0.23 + rand() * 0.49) * r
      const px = x + cos(a) * rad,
        pz = z + sin(a) * rad,
        y = h * (1 - (rad / r) * 0.66)
      const k = 0.69 + rand() * 0.69
      if (i % 3 === 0 && clear(px, pz, 3, 16)) {
        place(
          'Palm',
          px,
          y - 0.4,
          pz,
          k,
          a,
          pick([0xf5ffef, 0xfffdd0, 0xc7ffd7]),
        )
      }
      if (rich && i % 2 === 0) place('Bromeliad', px, y + 0.22, pz, k * 1.18, a)
      const size = 2 + rand() * 4
      scatter(
        'canopy',
        pick(jungle),
        px,
        y + 0.45,
        pz,
        size,
        1.7 + rand() * 2,
        size,
      )
      scatter(
        'stone',
        pick([0x536067, 0x687677, 0x43464c]),
        x + cos(a) * r * 0.86,
        0.48,
        z + sin(a) * r * 0.86,
        2 + rand() * 3,
        1 + rand() * 3,
        4,
      )
    }
  }
  for (let j = 0; j < 44; j++) {
    const a = (j * tau) / 44,
      r = 377 + rand() * 60
    const x = cos(a) * r,
      z = sin(a) * r
    if (z < -240 && x > -259 && x < 95) continue
    hill(x, z, 57 + rand() * 59, 48 + rand() * 129)
  }
  hill(-94, -348, 148, 166, 'volcano')
  // Smoke expands and drifts away from the crater.
  for (let i = 0; i < 23; i++) {
    const r = 8 + i * 1.22
    scatter(
      'smoke',
      pick([0xffe2d1, 0xc9b3b3, 0xa39aa5]),
      -94 + sin(i) * r * 0.29 - i * 2.05,
      165 + i * 3.13,
      -348 + cos(i) * r * 0.38,
      r,
      r * 0.92,
      r,
    )
  }
  const cliffs = [
    [-240, -94, 51, 59],
    [-177, -198, 46, 52],
    [-88, -214, 34, 62],
    [37, -219, 41, 69],
    [211, -129, 49, 71],
    [260, 55, 63, 93],
    [49, 218, 60, 73],
    [-238, 107, 73, 90],
    [92, 39, 22, 25],
  ]
  for (let i = 0; i < 25; i++) {
    const a = (tau * i) / 25
    cliffs.push([
      Math.cos(a) * 298,
      Math.sin(a) * 278,
      32 + rand() * 38,
      22 + rand() * 56,
    ])
  }
  const ledges = new Map()
  for (const [x, z, r, h] of cliffs) {
    if (!clear(x, z, r * 1.1, h)) continue
    ledges.set(x, hill(x, z, r, h))
    for (let k = 0; k < 33; k++) {
      const a = rand() * tau,
        d = rand() * 0.46 * r,
        sz = 3 + rand() * 6
      const y = h * (1 - (d / r) * 0.18)
      scatter(
        'canopy',
        pick(jungle),
        x + cos(a) * d,
        y,
        z + sin(a) * d,
        sz,
        sz * 0.86,
        sz,
      )
    }
  }
  // Thread the lagoon between islands. Keep the editor's custom routes clear.
  const islands = []
  for (const [x, z, r] of [
    [-171, -12, 15],
    [-116, -3, 17],
    [-192, -70, 17],
    [-103, -92, 17],
    [-154, -146, 18],
    [-91, -162, 15],
    [85, 32, 18],
    [6, -10, 18],
    [-118, 88, 15],
    [-180, 53, 21],
  ]) {
    if (clear(x, z, r * 1.1, 5)) {
      grove(x, z, r, 3.7, true)
      islands.push([x, z, r])
    }
  }
  for (let i = 0; i < 147; i++) {
    const x = rand() * 474 - 237,
      z = rand() * 412 - 206,
      r = 9 + rand() * 16
    if (
      !clear(x, z, r * 1.16, 6) ||
      islands.some(([a, b, d]) => Math.hypot(a - x, b - z) < (d + r) * 0.87)
    )
      continue
    if (x < -93 && x > -209 && z < 0 && z > -119) continue
    islands.push([x, z, r])
    grove(x, z, r, 2 + rand() * 3, i % 3 === 0)
  }
  // Break up the cliff faces with shelves, moss and stream outlets.
  const falls = [],
    sprays = []
  for (const [x, z, r, h] of cliffs) {
    if (!clear(x, z, r * 1.1, h)) continue
    for (let j = 0; j < 53; j++) {
      const { base, n } = ledges.get(x)
      const idx =
        3 * (base + n * (1 + Math.floor(rand() * 6)) + Math.floor(rand() * n))
      const px = verts[idx],
        py = verts[idx + 1],
        pz = verts[idx + 2]
      const size = r * (0.12 + rand() * 0.181)
      if (!clear(px, pz, size * 0.6, py + size)) continue
      scatter(
        'crag',
        pick([0x485057, 0x4c5955, 0x365454, 0x42505a]),
        px,
        py,
        pz,
        size,
        size * 1.56,
        size,
      )
      scatter(
        'canopy',
        pick(jungle),
        px,
        py + size * 0.6,
        pz,
        size * 0.94,
        size * 0.51,
        size * 0.87,
      )
    }
    if (![-177, -88, 211, 260, 49, -238].includes(x)) continue
    const dir = Math.atan2(-z, -x) + (x === -177 ? 0.56 : 0)
    // Three adjacent ribbons turn over the top ledge before falling into the bay.
    for (const [offset, width] of [
      [-0.22, 0.13],
      [0, 0.28],
      [0.31, 0.08],
    ]) {
      const a = dir + offset
      const w = width * r
      const u = cos(a),
        v = sin(a)
      const fx = x + u * r * 1.19,
        fz = z + v * r * 1.19
      if (!clear(fx, fz, w * 0.6, h)) continue
      const g = new T.PlaneGeometry(1, 1, 7, 18)
      const p = g.attributes.position
      for (let j = 0; j < p.count; j++) {
        const t = 0.5 - p.getY(j),
          s = p.getX(j)
        const d = r * (0.2 + 0.99 * (1 - (1 - t) ** 3.1))
        const cross = s * w * (0.76 + 0.54 * t) + 0.3 * sin(s * 8 + t * 4)
        p.setXYZ(
          j,
          x + d * u - cross * v,
          h * (0.986 - t * t * 1.02) + rand() * 0.22,
          z + d * v + cross * u,
        )
      }
      falls.push(g)
      for (let j = 0; j < 22; j++) {
        const x1 = fx + (rand() - 0.5) * w,
          z1 = fz + (rand() - 0.5) * w
        scatter(
          'foam',
          pick([0xd5f9ff, 0x98eaff, 0xf2ffff]),
          x1,
          0.12,
          z1,
          2 + rand() * 3,
          rand() * 3.7,
          2 + rand() * 3,
        )
        sprays.push(x1, rand() * 5, z1)
      }
    }
  }
  if (falls.length) {
    const curtain = new T.ShaderMaterial({
      uniforms: { clock },
      side: T.DoubleSide,
      vertexShader: `varying vec2 tex;
    void main(){tex=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float clock;varying vec2 tex;
    ${noise}
    void main(){
       float a=noise(vec2(tex.x*21.,tex.y*4.+clock*2.8));
       float b=noise(vec2(tex.x*47.,tex.y*7.+clock*4.));
       float w=.5*a+.5*b;
       float edge=smoothstep(.25,.51,abs(tex.x-.5));
       vec3 water=mix(vec3(.02,.57,.86),vec3(.91,1.,1.),smoothstep(.18,.93,w+edge*.28+pow(1.-tex.y,7.)*.29));
       gl_FragColor=vec4(water,1.);
       #include <colorspace_fragment>
    }`,
    })
    for (const g of falls) scene.add(new T.Mesh(g, curtain))
    const specks = new T.BufferGeometry()
    specks.setAttribute('position', new T.Float32BufferAttribute(sprays, 3))
    const spray = new T.Points(
      specks,
      new T.PointsMaterial({
        size: 0.52,
        color: 0xedfcff,
        transparent: true,
        opacity: 0.7,
      }),
    )
    scene.add(spray)
    animated.push((t) => {
      spray.position.y = sin(t * 8) * 0.7
    })
  }
  const ground = new T.BufferGeometry()
  ground.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  ground.setIndex(indices)
  ground.computeVertexNormals()
  const terrain = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  terrain.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 terrainPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n terrainPos=position;',
      )
    shader.fragmentShader =
      'varying vec3 terrainPos;\n' +
      noise +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 q=vec2(terrainPos.x*.7+terrainPos.z,terrainPos.y);
     float vein=noise(q*vec2(.12,.37))*.48+noise(q*.38)*.25+noise(q*1.35)*.19+noise(q*3.)*.08;
     float slope=smoothstep(4.,14.,terrainPos.y);
     float moss=smoothstep(.53,.68,vein+.1*sin(q.x*.17)+.08*cos(q.y*.2))*slope*(1.-smoothstep(85.,107.,terrainPos.y));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.044,.238,.052),moss*.8);
     diffuseColor.rgb*=.56+vein*.94;
   `,
      )
  }
  scene.add(new T.Mesh(ground, terrain))

  const herd = [
    ['Sauropod', -109, -57, 1.27, PI + 0.16],
    ['Sauropod', -183, -97, 1.03, -0.16],
    ['Sauropod', -212, -112, 0.54, 0.4],
    ['Stego', -123, -31, 0.64, PI - 0.4],
    ['Stego', -174, -41, 0.83, -0.45],
    ['Stego', -116, -159, 1.14, 0.12],
    ['Sauropod', -39, -171, 1.26, -1.2],
    ['Stego', 49, -165, 0.9, 0.35],
    ['Sauropod', 171, -46, 0.9, PI * 0.86],
    ['Sauropod', 96, 37, 0.74, 0.5],
    ['Stego', 54, 21, 0.79, PI],
    ['Stego', 93, 85, 0.48, -1],
    ['Sauropod', 31, 165, 1.17, 1.14],
    ['Stego', -3, 96, 1.08, PI * 0.9],
    ['Sauropod', -1, -6, 0.68, PI],
    ['Sauropod', -188, 68, 1.16, 0.5],
    ['Stego', -72, 101, 0.97, -1.1],
    ['Stego', -46, 13, 0.65, 0.82],
  ]
  for (const [type, x, z, k, a] of herd) {
    const big = type === 'Sauropod'
    const blocked = frames.some((f, j) => {
      if (j % 4) return false
      const dx = f.p.x - x,
        dz = f.p.z - z
      const along = (dx * cos(a) - dz * sin(a)) / k,
        lateral = (dx * sin(a) + dz * cos(a)) / k
      return (
        Math.abs(lateral) < (big ? 10 : 7) &&
        along > (big ? -35 : -19) &&
        along < (big ? 28 : 16) &&
        f.p.y < (big ? 44 : 17) * k
      )
    })
    if (!blocked) {
      place(
        type,
        x,
        -0.58,
        z,
        k,
        a,
        pick([0xfff6da, 0xbefffe, 0xe7ffcc, 0xfffcff]),
      )
      shallow(x, z, k * 12, true)
    }
  }
  const shade = new T.CanvasTexture(canvas)
  shade.flipY = false
  const water = lake(scene, clock, noise, shade, touch)
  function batch(g, material, list) {
    const mesh = new T.InstancedMesh(g, material, list.length)
    list.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, c)
    })
    mesh.computeBoundingSphere()
    scene.add(mesh)
    return mesh
  }
  for (const [name, items] of Object.entries(batches)) {
    const geo = new T.IcosahedronGeometry(0.5, name === 'stone' ? 0 : 1)
    const group = batch(
      geo,
      new T.MeshLambertMaterial({
        flatShading: name === 'stone' || name === 'crag',
      }),
      items,
    )
    if (name === 'foam')
      animated.push((t) => (group.position.y = 0.32 * sin(t * 7.3)))
    if (name === 'smoke')
      animated.push((t) => (group.position.x = sin(t * 0.58) * 3.4))
  }
  for (let j = 0; j < 10; j++) place('Glider', 0, 0, 0, 1, 0)
  for (const [name, items] of Object.entries(elements)) {
    const mat = new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      shininess: 16,
      specular: 0x101010,
    })
    const wing = name === 'Glider',
      long = name === 'Sauropod'
    if (wing || long || name === 'Stego') {
      mat.customProgramCacheKey = () => name
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.tLagoon = clock
        shader.vertexShader =
          'uniform float tLagoon;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
     #include <begin_vertex>
     float phase=tLagoon+instanceMatrix[3].x*.08;
     ${
       wing
         ? `transformed.y+=abs(position.z)*.3*sin(phase*3.3);`
         : `
     float neck=smoothstep(15.,39.,position.y);
     transformed.z+=neck*2.4*sin(phase*.76);
     transformed.y-=neck*(1.6+1.4*sin(phase*1.05));
     transformed.z+=2.45*smoothstep(6.,29.,-position.x)*sin(phase*1.28+position.x*.055);
     `
     }`,
          )
      }
    }
    const mesh = batch(models[name].clone(), mat, items)
    if (wing) {
      mesh.frustumCulled = false
      const bird = new T.Object3D()
      animated.push((t) => {
        for (let j = 0; j < items.length; j++) {
          const a = t * 0.16 + j * 0.23
          const first = j < 4
          const r = first ? 76 + j * 6 : 184
          bird.position.set(
            (first ? -132 : 0) + r * sin(a - 0.62),
            first ? 84 - j * 5 + 4 * sin(a * 4) : 62 + j * 4,
            (first ? 87 : 0) - r * cos(a - 0.62),
          )
          bird.rotation.set(0.16 * sin(a * 3), 0.62 - a, 0.08)
          bird.scale.setScalar(0.76 + (j % 3) * 0.18)
          bird.updateMatrix()
          mesh.setMatrixAt(j, bird.matrix)
        }
        mesh.instanceMatrix.needsUpdate = true
      })
    }
  }
  sun.position.set(120, 235, 132)
  sun.intensity = 2.34
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -244,
    right: 244,
    top: 244,
    bottom: -244,
    near: 1,
    far: 655,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(touch ? 1024 : 2048)
  sun.shadow.normalBias = 0.16
  sun.shadow.bias = -0.00018
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  renderer.shadowMap.enabled = true
  scene.traverse((o) => {
    if (o.isMesh && !o.material.isShaderMaterial) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  return {
    update: (t) => animated.forEach((fn) => fn(t)),
    dispose() {
      water.dispose()
      shade.dispose()
      sun.shadow.dispose()
      renderer.shadowMap.enabled = false
    },
  }
}
