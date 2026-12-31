import { chromium, webkit } from 'playwright'
import { parse } from 'yaml'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const base = process.env.WF_URL || 'http://127.0.0.1:4840'
const folder = path.resolve(process.env.WF_EVIDENCE || 'evidence/proportion')
fs.mkdirSync(folder, { recursive: true })
for (const engine of [chromium, webkit]) {
  const phone = engine === webkit,
    b = await engine.launch(phone ? {} : { channel: 'chrome' })
  try {
    const p = await b.newPage({
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1250, height: 860 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
    })
    const prefix = path.join(folder, engine.name() + '-')
    p.setDefaultTimeout(6200)
    const turns = []
    const problems = []
    p.on('pageerror', (e) => problems.push(e.message))
    await p.goto(base + '/#chat')
    async function ask(q, expected, packet = false) {
      const n = turns.length
      await p.fill('#question', q)
      await p.click('#send')
      const text = await p.innerText('#reply-' + n)
      turns.push({ q, text })
      console.log(engine.name(), q.slice(0, 55), text.slice(0, 62))
      assert.match(text, expected)
      if (!packet)
        assert.doesNotMatch(
          text,
          /^schema:|AI-to-AI prompt · version|DRAFT · WF-/m,
        )
      return text
    }
    await ask('What is a prompt?', /message|instruction/i)
    await ask(
      'I want some ideas for handling appointment conflicts. Nothing to build yet.',
      /overlap|booking/i,
    )
    await ask(
      'Draft an email to the maintenance team. The Wednesday inspection moved to Friday. No reply needed.',
      /Wednesday.*Friday/,
    )
    const revision = await ask(
      'Make it warmer and move it to Monday.',
      /Hi maintenance team,[\s\S]*Monday/,
    )
    assert.doesNotMatch(revision, /Friday/)
    await p.screenshot({ path: prefix + 'editing.png' })
    const prompt = await ask(
      'Give me a prompt to build a browser application for stock levels. Flag any item below 9 units. No ordering.',
      /HTML[\s\S]*CSS[\s\S]*JavaScript/,
    )
    assert.match(prompt, /below 9 units/)
    await ask(
      'Commission a multi-agent handoff to build that tool. Use only Inventory r7. No edits to source data.',
      /AI-to-AI prompt · version 1/,
      true,
    )
    const save = async (name) => {
      const [file] = await Promise.all([
        p.waitForEvent('download'),
        p.locator('[data-file]').last().click(),
      ])
      await file.saveAs(prefix + name)
      return fs.readFileSync(prefix + name, 'utf8')
    }
    const data = await save('inventory.yaml')
    const packet = parse(data)
    assert.match(packet.context.prior, /below 9 units/)
    assert.match(packet.context.request, /Inventory r7/)
    assert.doesNotMatch(
      data,
      /maintenance team|Wednesday|appointment conflict/i,
    )
    assert.equal(packet.authority.execution, false)
    await ask('What is a macro?', /reusable|shortcut/)
    await p.goto(base + '/#B03-01')
    await p.waitForSelector('[data-reader=B03-01]')
    fs.writeFileSync(prefix + 'dialogue.json', JSON.stringify(turns, null, 2))
    turns.length = 0
    await ask(
      'Give me a prompt for an offline tally starting at 14 and incrementing by 6',
      /14 \+ 6 = 20/,
    )
    await save('tally.html')
    await p.goto(pathToFileURL(prefix + 'tally.html').href)
    const count = () => p.innerText('.tool-result')
    assert.match(await count(), /14/)
    await p.click('[data-tool=add]')
    assert.match(await count(), /20/)
    await p.click('[data-tool=undo]')
    assert.match(await count(), /14/)
    await p.click('[data-tool=add]')
    await p.click('[data-tool=reset]')
    assert.match(await count(), /14/)
    assert.deepEqual(problems, [])
  } finally {
    await b.close()
  }
}
