// Landmarks use the same instanced batches as the rails and island scenery.
export function decorate(index, { V, put, bar, clear, rand, pick, frames }) {
  const ivory = 0xfff7d7,
    cyan = 0x52ffff,
    navy = 0x142352,
    gold = 0xffbd10,
    red = 0xff1749
  const cube = (c, x, y, z, w, h, d, rot, lit) =>
    put('box', c, V(x, y, z), w, h, d, rot, lit)
  const orb = (c, x, y, z, w, h = w, d = w, lit) =>
    put('ball', c, V(x, y, z), w, h, d, null, lit)
  const pole = (c, x, y, z, w, h, d = w) => put('bar', c, V(x, y, z), w, h, d)
  const roof = (c, x, y, z, w, h) => put('cone', c, V(x, y, z), w, h, w)
  if (index === 3) {
    function dino(x, z, k, sign, c) {
      if (!clear(x, z, k * 33, 54 * k)) return
      const pt = (a, b, d = 0) => V(x + sign * a * k, b * k, z + d * k)
      const ball = (color, a, b, d, w, h, l) =>
        put('ball', color, pt(a, b, d), k * w, k * h, k * l)
      ball(c, 0, 14, 0, 25, 16, 14)
      ball(0xffde80, 0, 11, 0, 21, 11, 13)
      for (const s of [-1, 1]) {
        for (const a of [-6, 6]) {
          bar(pt(a, 1, 4 * s), pt(a, 14, 4 * s), k * 4.5, c)
          ball(0x235e51, a, 1, 4 * s, 5, 3, 5)
        }
      }
      let prev = pt(7, 16)
      for (let i = 1; i <= 16; i++) {
        const u = i / 16,
          p = pt(
            7 + 13 * Math.sin(u * 1.6) + 6 * u ** 5,
            16 + 28 * Math.sin(u * 1.64),
          )
        bar(prev, p, k * (9 - 4 * u), c)
        put('ball', c, p, k * (9 - 4 * u), k * (9 - 4 * u), k * (9 - 4 * u))
        if (i % 2 === 0)
          ball(
            gold,
            6 + 13 * Math.sin(u * 1.6) + 6 * u ** 5,
            18 + 28 * Math.sin(u * 1.64),
            0,
            2.5,
            3,
            2.5,
          )
        prev = p
      }
      ball(c, 27, 44, 0, 10, 8, 8)
      ball(0xacf0a4, 31, 43, 0, 8, 5, 7)
      for (const s of [-1, 1]) {
        ball(ivory, 28, 45, 3.4 * s, 2.9, 3, 1.4)
        ball(navy, 28.5, 45, 4 * s, 1.45, 2, 0.8)
        ball(0x29614a, 33, 44.7, 1.7 * s, 1, 0.6, 0.7)
        for (let j = 0; j < 4; j++)
          ball(gold, 5 - j * 4, 17, 6 * s, 2.8, 3, 1.4)
      }
      for (let j = 0; j < 14; j++) {
        const tail = (t) => pt(-7 - 2 * t, 14 - 6 * Math.sin(t * 0.2), -t * 0.5)
        bar(tail(j), tail(j + 1), k * (8 - j * 0.53), c)
      }
    }
    dino(-105, -59, 1, -1, 0x1bb588)
    dino(-186, -92, 0.81, 1, 0x3ecf80)
    dino(30, -10, 0.63, 1, 0x009b9a)
    dino(77, 43, 0.87, -1, 0x82c935)
    dino(60, -178, 1.1, 1, 0x009b9a)
    dino(8, 174, 1, -1, 0x87c13b)
    for (let i = 0; i < 3; i++) {
      const x = -250 + i * 211
      roof(0x553b41, x, 57, -310, 175, 176)
      roof(0xe74c19, x, 128, -310, 40, 42)
      for (let j = 0; j < 6; j++)
        orb(
          0xaaa0a6,
          x + j * 5 + Math.sin(j) * 4,
          154 + j * 10,
          -309,
          12 + j * 5,
        )
    }
  }
  if (index === 4) {
    function titan(x, z, k) {
      if (!clear(x, z, 35 * k, 120 * k)) return
      const block = (c, a, b, d, w, h, l, r, lit) =>
        cube(c, x + a * k, b * k, z + d * k, w * k, h * k, l * k, r, lit)
      for (const s of [-1, 1]) {
        block(navy, s * 11, 24, 0, 14, 49, 16, [0, 0, s * 0.1])
        block(gold, s * 12, 19, 8, 13, 21, 6)
        block(navy, s * 14, 6, 5, 18, 12, 27)
        block(0x233777, s * 28, 52, 0, 12, 38, 14, [0, 0, s * 0.14])
        block(gold, s * 26, 70, 1, 19, 15, 23, [0, 0, -s * 0.22])
        block(navy, s * 30, 39, 4, 14, 19, 19)
        block(cyan, s * 30, 41, 14, 8, 3, 1, null, true)
        block(gold, s * 11, 88, 0, 3, 18, 4, [0, 0, -s * 0.31])
        block(gold, s * 12, 65, 12, 21, 7, 5, [0, 0, s * 0.35])
      }
      block(navy, 0, 55, 0, 36, 36, 23)
      block(0x315196, 0, 83, 0, 22, 20, 19)
      block(navy, 0, 84, 9, 23, 9, 3)
      block(cyan, 0, 84, 11, 21, 4, 1, null, true)
      block(gold, 0, 60, 13, 14, 14, 3, [0, 0, Math.PI / 4])
      block(cyan, 0, 60, 15, 10, 10, 3, [0, 0, Math.PI / 4], true)
    }
    titan(104, 59, 1)
    titan(-118, -203, 1.64)
  }
  if (index === 5) {
    const tiles = [0xf95193, 0x29cce9, 0x8266ff, 0xffb638, 0xffe59d]
    function island(x, y, z, castle) {
      if (!clear(x, z, 28, y + 65)) return
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) {
          const h = 8 + (4 - Math.abs(i) - Math.abs(j)) * 4
          cube(pick(tiles), x + i * 8, y - h / 2, z + j * 8, 7.97, h, 7.97)
        }
      cube(0x69d668, x, y, z, 41, 2, 41)
      if (castle) {
        cube(ivory, x, y + 10, z, 31, 20, 24)
        for (const i of [-1, 0, 1]) {
          const h = i ? 28 : 42
          pole(ivory, x + i * 14, y + h / 2, z + 6, 11, h)
          roof(i ? red : 0x248aff, x + i * 14, y + h + 8, z + 6, 16, 17)
          cube(navy, x + i * 14, y + h - 6, z + 11.5, 3, 7, 1)
        }
      } else {
        roof(ivory, x, y + 11, z, 16, 30)
        for (let j = 0; j < 4; j++) {
          const a = 0.6 + (j * Math.PI) / 2
          cube(
            tiles[j],
            x + Math.sin(a) * 8,
            y + 23 + Math.cos(a) * 8,
            z + 5,
            4,
            16,
            2,
            [0, 0, -a],
          )
        }
        orb(gold, x, y + 23, z + 6, 5)
      }
      put('gem', cyan, V(x, y + (castle ? 68 : 48), z), 10, 14, 10)
    }
    island(-105, 30, -90, true)
    island(82, 9, -72, true)
    island(22, 18, 82, true)
    for (let j = 0; j < 36; j++) {
      const a = j * 2.4
      island(
        Math.cos(a) * 237,
        18 + rand() * 78,
        Math.sin(a) * 222,
        j % 4 === 0,
      )
    }
  }
  if (index === 6) {
    // An open arch leaves the centre free for the car.
    const x = -163.5,
      z = -62
    const free =
      frames.some(
        (f) => Math.abs(f.p.x - x) < 1 && Math.abs(f.p.z - z) < 1 && f.p.y < 2,
      ) &&
      !frames.some(
        (f) =>
          Math.abs(f.p.z - z) < 7 &&
          Math.abs(f.p.x - x) < 23 &&
          (Math.abs(f.p.x - x) > 4 || f.p.y > 4),
      )
    const archZ = free ? z : -205
    const face = (c, a, b, d, w, h = w, l = w, lit = false) =>
      orb(c, x + a, b, archZ + d, w, h, l, lit)
    for (let j = 0; j < 21; j++) {
      const a = (Math.PI * j) / 20
      face(red, 9 * Math.cos(a), 1 + 9 * Math.sin(a), 0, 4)
      face(
        gold,
        9 * Math.cos(a),
        1 + 9 * Math.sin(a),
        2,
        1.15,
        1.15,
        1.15,
        true,
      )
    }
    face(ivory, 0, 22, 0, 33, 25, 12)
    for (const s of [-1, 1]) {
      face(ivory, s * 13, 10, 0, 9, 18, 10)
      for (let j = 0; j < 5; j++)
        face(0xff6b12, s * (16 + Math.sin(j) * 2), 9 + j * 5, -1, 11)
      face(navy, s * 6, 22, 5, 3, 6, 3)
      face(ivory, s * 6, 23, 6.5, 1)
      face(0xff6390, s * 10, 17, 4, 5, 4, 2)
    }
    face(red, 0, 16, 6, 9)
    face(ivory, -2, 18, 9.5, 1.4)
    pole(0x7218a7, x, 33, archZ, 35, 3)
    pole(0x7218a7, x, 40, archZ, 24, 13)
    pole(gold, x, 37, archZ, 25, 3)
    for (let j = 0; j < 35; j++) {
      const a = j * 2.4,
        r = 110 + rand() * 150,
        px = Math.cos(a) * r,
        pz = Math.sin(a) * r
      if (!clear(px, pz, 24, 46)) continue
      pole(ivory, px, 9, pz, 34, 18)
      roof(red, px, 28, pz, 41, 24)
      for (let q = 0; q < 20; q++) {
        const b = (q * Math.PI) / 10
        const dx = Math.sin(b),
          dz = Math.cos(b)
        if (q % 2 === 0)
          bar(
            V(px + dx * 17, 0, pz + dz * 17),
            V(px + dx * 17, 17, pz + dz * 17),
            4,
            red,
          )
        orb(gold, px + dx * 20, 17, pz + dz * 20, 1.6, 1.6, 1.6, true)
      }
      orb(gold, px, 40, pz, 4)
    }
  }
}
