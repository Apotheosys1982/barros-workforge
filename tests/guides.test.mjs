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
