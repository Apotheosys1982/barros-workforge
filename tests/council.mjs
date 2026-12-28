import { chromium, webkit } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { parse } from 'yaml'
const inputs = {
  objective: 'Route damaged library books for conservation triage.',
  constraints: 'No disposal. No patron data. Do not send notices.',
  revision: 'bindery-r8',
  view0: 'Group by urgency.',
  view1: 'No promises of completion dates.',
  view2: 'Reject entries without shelf codes.',
  challenge: 'A missing code could silently drop an item.',
  dissent: 'A label alone cannot determine urgency.',
  resolution: 'Keep an unresolved queue for missing labels.',
  next: 'Prepare a mock queue with human escalation.',
}
for (const engine of [chromium, webkit]) {
  const desktop = engine === chromium
  const b = await engine.launch(desktop ? { channel: 'chrome' } : {})
  try {
    const p = await b.newPage({
      viewport: desktop
        ? { width: 1300, height: 900 }
        : { width: 390, height: 844 },
    })
    p.on('pageerror', (e) => console.log('ERROR', e.message))
    p.setDefaultTimeout(5000)
    const act = (k) => p.click('[data-studio="' + k + '"]')
    const fill = (k, v) => p.fill('[name="' + k + '"]', v)
    const shot = async (k) => {
      if (desktop)
        await p.screenshot({ path: 'evidence/' + k + '.png', fullPage: true })
    }
    await p.goto((process.env.WF_URL || 'http://127.0.0.1:4191') + '/#council')
    for (const k of ['objective', 'constraints', 'revision'])
      await fill(k, inputs[k])
    await act('convene')
    await act('collect')
    assert.match(await p.innerText('#message'), /finding/)
    for (const k of ['view0', 'view1', 'view2']) await fill(k, inputs[k])
    await act('collect')
    for (const k of ['challenge', 'dissent', 'resolution', 'next'])
      await fill(k, inputs[k])
    await act('resolve')
    await fill('dissent', inputs.dissent + ' Verify a sample.')
    await act('configure')
    assert.match(await p.innerText('#message'), /verdict/)
    await act('resolve')
    await shot('council')
    const [macro] = await Promise.all([
      p.waitForEvent('download'),
      act('councilMacro'),
    ])
    assert.match(
      fs.readFileSync(await macro.path(), 'utf8'),
      /AwaitHumanReview/,
    )
    await act('configure')
    await fill('override', 'Intake triage table')
    await act('compile')
    const [yaml] = await Promise.all([p.waitForEvent('download'), act('yaml')])
    const order = parse(fs.readFileSync(await yaml.path(), 'utf8'))
    assert.equal(order.constraints, inputs.constraints)
    assert.equal(order.objective, inputs.objective)
    assert.deepEqual(order.effects, [])
    assert.equal(order.output.effective, 'Intake triage table')
    assert.equal(order.decision.independentReviews, 0)
    assert.match(order.decision.dissent, /Verify a sample/)
    await shot('configuration')
    console.log(
      engine.name(),
      'PASS independent expectations, revision invalidation, no effects, original constraints, YAML and macro',
    )
    if (process.argv.includes('--cycle'))
      await (await import('./cycle.mjs')).cycle({ act, fill, p, order, shot })
  } finally {
    await b.close()
  }
}
