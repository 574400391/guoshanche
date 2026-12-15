// Compare the first dive and loop using the same viewport, fresh context per run.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu'],
})
try {
  for (const quality of (process.argv[3] || 'low,high').split(',')) {
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const url = new URL(process.argv[2] || 'http://127.0.0.1:4173/')
    url.searchParams.set('park', 'dino')
    url.searchParams.set('quality', quality)
    await page.goto(url.href, { waitUntil: 'networkidle' })
    const result = await page.evaluate(async () => {
      const start = performance.now()
      document.querySelector('#start').click()
      const frames = []
      const tick = () =>
        new Promise((resolve) => requestAnimationFrame(resolve))
      while (
        !document.querySelector('#game canvas') ||
        document.querySelector('#hud').hidden
      ) {
        if (performance.now() - start > 20000)
          throw Error('Ride failed to start')
        await tick()
      }
      await tick()
      const ready = performance.now()
      const gl = document.querySelector('#game canvas').getContext('webgl2')
      const gpu = gl.getParameter(
        gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
      )
      let prev = await tick()
      const stages = new Set()
      while (prev - ready < 20000) {
        const now = await tick()
        frames.push(now - prev)
        prev = now
        const event = document.querySelector('#effect')
        if (!event.hidden) stages.add(event.textContent)
      }
      const model = performance
        .getEntriesByType('resource')
        .find((e) => e.name.includes('lagoon.glb'))
      const fps = (frames.length * 1000) / frames.reduce((a, b) => a + b, 0)
      frames.sort((a, b) => a - b)
      return {
        gpu,
        firstFrame: Math.round(ready - start),
        fps: fps.toFixed(1),
        p95: frames[Math.floor(frames.length * 0.95)].toFixed(2),
        over40: frames.filter((t) => t > 40).length,
        mode: document.querySelector('#meter').innerText,
        model: model?.decodedBodySize || 0,
        stages: [...stages],
      }
    })
    console.log(quality, result)
    assert.equal(result.model > 0, quality === 'high')
    assert(result.mode.startsWith(quality === 'high' ? '精细版' : '流畅版'))
    assert(
      result.stages.includes('掠水飞驰') && result.stages.includes('360° 回环'),
    )
    await page.click('#back')
    await page.click(quality === 'high' ? '#low' : '#high')
    await page.click('#start')
    await page.waitForSelector('#hud:not([hidden])')
    assert.match(
      await page.locator('#meter').innerText(),
      quality === 'high' ? /流畅版/ : /精细版/,
    )
    await page.click('#back')
    assert.deepEqual(errors, [])
    if (quality === 'high') {
      await page.route('**/lagoon.glb', (r) => r.abort())
      await page.reload({ waitUntil: 'networkidle' })
      await page.click('#start')
      await page.waitForSelector('#hud:not([hidden])')
      assert.match(await page.locator('#meter').innerText(), /流畅版/)
      assert.match(await page.locator('#toast').innerText(), /模型加载失败/)
      console.log('PASS: automatic fallback without GLB')
    }
    await page.close()
  }
} finally {
  await browser.close()
}
