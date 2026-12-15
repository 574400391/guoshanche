import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 680 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
  })
  page.setDefaultTimeout(15000)
  await page.goto(process.argv[2] || 'http://127.0.0.1:4173/', {
    waitUntil: 'networkidle',
  })
  const click = (s) => page.locator(s).click()
  const count = () => page.locator('[data-node]').count()
  const text = (s) => page.locator(s).innerText()
  await click('#music')
  assert.equal(await page.getAttribute('#music', 'aria-pressed'), 'true')
  await click('#music')
  assert.equal(await page.getAttribute('#music', 'aria-pressed'), 'false')
  await click('#next')
  await page.keyboard.press('ArrowRight')
  assert.equal(await text('h1'), '霓虹之城')
  await click('.card:first-child')
  await click('#build')
  const nodes = await count()
  await click('#add')
  assert.equal(await count(), nodes + 1)
  await click('#remove')
  assert.equal(await count(), nodes)
  await click('#undo')
  assert.equal(await count(), nodes + 1)
  await click('#reset')
  assert.equal(await count(), nodes)
  const node = page.locator('[data-node="0"]')
  const rect = await node.boundingBox()
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
  await page.mouse.down()
  await page.mouse.move(rect.x - 10, rect.y - 10, { steps: 6 })
  await page.mouse.up()
  const changed = await node.getAttribute('transform')
  assert.notEqual(changed, 'translate(-110,62)')
  await page.locator('#altitude').focus()
  await page.keyboard.press('End')
  await page.selectOption('#trick', 'roll')
  await click('#save')
  await page.reload({ waitUntil: 'networkidle' })
  await click('#build')
  assert.equal(await node.getAttribute('transform'), changed)
  assert.equal(await page.inputValue('#trick'), 'roll')
  assert.equal(await text('#alt'), '100 m')
  await click('#test')
  await page.waitForSelector('#game canvas')
  await page.keyboard.press('Space')
  assert.equal(await text('#menu h2'), '暂停乘坐')
  await click('#resume')
  await click('#settings')
  await click('#steady')
  await page.selectOption('#rate', '.7')
  await click('#close')
  await click('#back')
  assert.equal(await text('#alt'), '100 m')
  await click('#back')
  await page.setViewportSize({ width: 390, height: 844 })
  for (let i = 0; i < 7; i++) {
    await page.locator('.card').nth(i).click()
    await click('#start')
    await page.waitForFunction(
      () =>
        parseFloat(document.querySelector('#progress div').style.width) > 0.35,
    )
    assert.ok(Number(await text('#km')) > 0)
    await click('#pause')
    await click('#restart')
    await click('#back')
  }
  await click('#build')
  await click('#add')
  await click('#test')
  await click('#back')
  assert.deepEqual(errors, [])
  console.log(
    'PASS: music, tracks, editing, persistence, test ride, settings, pause, replay, mobile',
  )
} finally {
  await browser.close()
}
