import { chromium, webkit, devices } from 'playwright'
import assert from 'node:assert/strict'

const url = process.argv[2] || 'http://127.0.0.1:4173/'
for (const [engine, model] of [
  [chromium, 'Pixel 7'],
  [webkit, 'iPhone 13'],
]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: 'chrome', args: ['--enable-gpu'] } : {},
  )
  try {
    const page = await browser.newPage(devices[model])
    const errors = [],
      loaded = []
    page.setDefaultTimeout(20000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
      loaded.push(new URL(r.url()).pathname.split('/').pop())
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    const tap = (selector) => page.locator(selector).tap()
    const ready = () =>
      page.waitForFunction(
        () =>
          !document.querySelector('#hud').hidden &&
          parseFloat(document.querySelector('#progress div').style.width) > 0.2,
      )
    const check = async (selectors) => {
      const blocked = await page.evaluate(
        (selectors) =>
          selectors.filter((s) => {
            const el = document.querySelector(s)
            const r = el.getBoundingClientRect()
            if (
              !r.width ||
              r.left < 0 ||
              r.right > innerWidth + 1 ||
              r.top < 0 ||
              r.bottom > innerHeight + 1
            )
              return true
            return !el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            )
          }),
        selectors,
      )
      assert.deepEqual(blocked, [], model + ' blocked: ' + blocked.join(','))
    }
    let swipe
    if (engine === chromium) {
      const session = await page.context().newCDPSession(page)
      swipe = async (x, y, dx, dy) => {
        for (let j = 0; j <= 12; j++) {
          const point = { x: x + (j * dx) / 12, y: y + (j * dy) / 12 }
          await session.send('Input.dispatchTouchEvent', {
            type: j ? 'touchMove' : 'touchStart',
            touchPoints: [point],
          })
          await page.waitForTimeout(14)
        }
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        })
      }
    }
    await page.goto(url, { waitUntil: 'networkidle' })
    assert.equal(await page.innerText('h1'), '晴空海湾')
    assert.deepEqual(
      loaded.filter((f) => f.endsWith('.webp') && !f.includes('-sm.')),
      ['bay.webp'],
    )
    if (swipe) {
      const box = await page.locator('#cards').boundingBox()
      await swipe(box.x + box.width - 30, box.y + box.height / 2, -240, 0)
      await page.waitForFunction(
        () => document.querySelector('#cards').scrollLeft > 50,
      )
    }
    await tap('.card:nth-child(4)')
    assert.equal(await page.getAttribute('#low', 'aria-pressed'), 'true')
    for (const [width, height] of [
      [320, 514],
      [390, 664],
      [667, 310],
      [844, 390],
      [412, 820],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(120)
      await check([
        '#settings',
        '#start',
        '#build',
        '#low',
        '#high',
        '.card.active',
      ])
      await tap('#build')
      await check([
        '#back',
        '#board',
        '#test',
        '#save',
        '#trick',
        '#add',
        '#altitude',
      ])
      await tap('#back')
    }
    await tap('#start')
    await ready()
    assert(!loaded.includes('lagoon.glb'))
    if (swipe) await swipe(200, 365, 120, 80)
    await page.setViewportSize({ width: 812, height: 338 })
    await page.waitForFunction(() => {
      const c = document.querySelector('#game canvas')
      return Math.abs(c.width / c.height - innerWidth / innerHeight) < 0.01
    })
    await check(['#back', '#pause', '#settings'])
    await page.waitForTimeout(350)
    await tap('#pause')
    await page.waitForSelector('#menu[open]', { timeout: 2500 })
    await check(['#resume', '#restart', '#routeBack'])
    await tap('#resume')
    await tap('#settings')
    await page.waitForSelector('#options[open]', { timeout: 2500 })
    await check(['#rate', '#steady', '#close'])
    await tap('#close')
    await tap('#back')
    await tap('#high')
    await tap('#start')
    await ready()
    assert(loaded.includes('lagoon.glb'))
    assert.match(await page.innerText('#meter'), /精细版/)
    await tap('#back')
    await tap('#low')
    await page.setViewportSize({ width: 390, height: 664 })
    await tap('#build')
    if (swipe) {
      const node = page.locator('[data-node="0"]')
      const before = await node.getAttribute('transform')
      const r = await node.boundingBox()
      await swipe(r.x + r.width / 2, r.y + r.height / 2, 31, -8)
      assert.notEqual(await node.getAttribute('transform'), before)
      await tap('#undo')
      assert.equal(await node.getAttribute('transform'), before)
    }
    await tap('#add')
    await tap('#save')
    await tap('#test')
    await ready()
    await tap('#back')
    assert(await page.locator('#editor').isVisible())
    assert.deepEqual(errors, [])
    console.log(
      model,
      engine.name(),
      'PASS: portrait, landscape, touch, quality, ride, rotation, editor',
    )
  } finally {
    await browser.close()
  }
}
