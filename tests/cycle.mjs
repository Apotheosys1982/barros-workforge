import assert from 'node:assert/strict'
import fs from 'node:fs'
export async function cycle({ act, fill, p, order, shot }) {
  await p.click('#inputs a[href="#orchestration"]')
  await act('assign')
  assert.match(await p.innerText('#message'), /Blocked/)
  await p.selectOption('[name=permission]', 'Draft only')
  await act('assign')
  await fill('artifact', 'Unknown shelf codes go to review.')
  await act('pack')
  await act('verify')
  assert.match(await p.innerText('#message'), /constraints missing/)
  await fill('receivedSource', 'r0')
  await fill('received', 'changed')
  await act('verify')
  assert.match(await p.innerText('#message'), /Stale source.*Digest mismatch/)
  await act('recover')
  await act('verify')
  await fill('finding', 'Restrictions absent')
  await fill('correction', 'Restore restriction text')
  await fill('policy', 'Compare restrictions before review')
  await fill('test', 'Missing restriction must fail')
  await act('intervene')
  await shot('intervention')
  await p.click('#inputs a[href="#orchestration"]')
  await fill(
    'artifact',
    'Unknown shelf codes go to review.\n' + order.constraints,
  )
  await act('pack')
  await act('verify')
  assert.match(await p.innerText('#message'), /Human review pending/)
  await shot('verification')
  const [file] = await Promise.all([p.waitForEvent('download'), act('report')])
  const receipt = JSON.parse(fs.readFileSync(await file.path(), 'utf8'))
  assert.equal(receipt.executed, false)
  assert.equal(receipt.accepted, false)
  assert.equal(receipt.events.filter((x) => x.event === 'Package').length, 2)
  assert.equal(
    receipt.events.filter((x) => x.event === 'Intervention').length,
    1,
  )
  assert.equal(receipt.events.at(-1).details.version, 2)
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
  )
  fs.writeFileSync(
    'evidence/cycle-' + p.viewportSize().width + '.json',
    JSON.stringify(receipt, null, 2),
  )
  console.log(
    'PASS denied scope, missing constraints, stale source, changed bytes, intervention, v2, acceptance withheld',
  )
}
