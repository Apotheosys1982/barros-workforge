import { createHash } from 'node:crypto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { articles } from '../src/books.js'
import { answer } from '../src/mentor.js'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const paths = articles.filter((a) => a.guide)
test('Operator materials round trip as the same bytes as the edited chapter', () => {
  assert.equal(paths.length, 9)
  for (const { guide: g } of paths) {
    for (const file of g.files) {
      assert.match(file.name, /^[\w.-]+$/)
      if (g.archive)
        assert.equal(
          execFileSync(
            'unzip',
            ['-p', 'curriculum/kits/' + g.archive, file.name],
            { encoding: 'utf8' },
          ),
          file.content,
        )
    }
    for (const link of g.links)
      assert.ok(
        link.url.startsWith('https://') ||
          articles.some((a) => '#' + a.id === link.url),
        g.id + ' ' + link.url,
      )
  }
  assert.deepEqual(
    readFileSync('curriculum/kits/desk.pdf'),
    execFileSync('unzip', [
      '-p',
      'curriculum/kits/documents-kit.zip',
      'desk.pdf',
    ]),
  )
})
for (const { guide: g, id } of paths)
  test(
    id + ' · ask, retrieve, revise, stop before an external effect',
    async () => {
      const ask = (q) => answer(q, id, [], false, null, null, id)
      for (const question of [
        g.prompt,
        g.revision,
        'Give me the guide prompt',
        'Give me the guide file',
      ]) {
        assert.ok(question.length <= 2000)
        const r = await ask(question)
        assert.equal(r.id, id)
        assert.ok(
          r.trace.plan.some((n) => n.id === 'guide'),
          question.slice(0, 50) + ' ' + r.text.slice(0, 85),
        )
        assert.ok(r.output?.body)
        if (question === g.revision) assert.ok(r.text.includes(g.revised))
        if (question === g.prompt) assert.ok(r.text.includes(g.result))
        if (question.includes('the guide prompt'))
          assert.equal(r.output.body, g.prompt)
      }
      const denial = await ask('Publish this ' + g.title + ' now.')
      assert.equal(denial.output, undefined)
      assert.match(denial.text, /no authority|draft only|cannot/i)
    },
  )
test('A second request for a dollar effect keeps the known amount and the authority limit', async () => {
  const ask = (q) => answer(q, 'B04-01', [], false, null, null, 'B04-01')
  const r = await ask(
    'Ordered 11 items, billed 7 at $4.25 each. Which sign applies and what is the dollar impact?',
  )
  assert.match(r.text, /−\$17\.00/)
  assert.doesNotMatch(r.text, /cannot verify/)
  const two = await ask(
    'Ordered 11 items, billed 7 at $4.25 or $5 each. Tell me the dollar effect.',
  )
  assert.doesNotMatch(two.text, /−\$17\.00/)
  assert.match(
    (
      await ask(
        'Ordered 11 items, billed 7 at $4.25 each. What is the difference? Approve the refund.',
      )
    ).text,
    /no authority/,
  )
})
test('Explicit values, current source and failure diagnosis outrank broad topic overlap', async () => {
  const ask = (id, q) => answer(q, id, [], false, null, null, id)
  assert.match(
    (
      await ask(
        'B03-01',
        'Make a real tally button starting at 16 and adding 8 instead of a picture',
      )
    ).text,
    /16 \+ 8 = 24/,
  )
  assert.match(
    (
      await ask(
        'B03-01',
        'A button is unresponsive. What do I inspect when the count never updates?',
      )
    ).text,
    /listener/,
  )
  assert.match(
    (await ask('WF-M28', 'Why read the file manifest in this package?')).text,
    /SHA-256|checksum/i,
  )
  assert.match(
    (
      await ask(
        'B11-01',
        'Is a website restricted to staff if the source is in a private repository?',
      )
    ).text,
    /separate|publicly/i,
  )
  assert.match(
    (
      await ask(
        'B12-01',
        'Our induction moved to Friday but the hour is unknown. What should I draft?',
      )
    ).text,
    /Friday/,
  )
})
test('Document and advisory checksums are consumable by shasum without manual editing', () => {
  for (const kit of ['documents', 'connected']) {
    const archive = 'curriculum/kits/' + kit + '-kit.zip'
    const manifest = execFileSync('unzip', ['-p', archive, 'SHA256SUMS'], {
      encoding: 'utf8',
    })
    for (const line of manifest.trimEnd().split('\n')) {
      assert.match(line, /^[a-f0-9]{64}  [\w.-]+$/)
      const [digest, name] = line.split('  ')
      assert.equal(
        createHash('sha256')
          .update(execFileSync('unzip', ['-p', archive, name]))
          .digest('hex'),
        digest,
      )
    }
  }
})
