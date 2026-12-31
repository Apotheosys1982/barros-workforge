// Focused browser checks of the production presenter with a controlled
// already-approved reply. No model, network, content oracle or install.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium, webkit } from 'playwright'
const js = await build({
  entryPoints: ['src/reply-motion.js'],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'presenter',
  loader: { '.css': 'empty' },
})
const css = await Promise.all(
  ['desk', 'conversation-surface', 'reply-motion'].map((name) =>
    readFile('src/' + name + '.css', 'utf8'),
  ),
)
for (const browser of [chromium, webkit]) {
  const mobile = browser === webkit
  const b = await browser.launch(mobile ? {} : { channel: 'chrome' })
  try {
    const page = await b.newPage({
      viewport: mobile
        ? { width: 375, height: 620 }
        : { width: 1024, height: 644 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    const errors = []
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(
      '<meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="canvas" class="free-chat"><header>Conversation</header><div id="scroll"><div id="conversation"></div></div><div id="dock"><textarea id="question"></textarea><button id="cancel">Stop</button></div></div></body>',
    )
    for (const content of css) await page.addStyleTag({ content })
    await page.addStyleTag({
      content:
        'body{display:block;margin:0} #canvas{height:100%} #question{width:66%} #conversation{width:min(420px,90%)}',
    })
    await page.addScriptTag({ content: js.outputFiles[0].text })
    await page.evaluate(() => {
      const $ = (s) => document.querySelector(s)
      const log = $('#scroll'),
        history = $('#conversation')
      const sample = '🧑🏾‍💻 é 😎\n'.repeat(115)
      const prefixes = new Set()
      let t = ''
      for (const { segment } of new Intl.Segmenter(undefined, {
        granularity: 'grapheme',
      }).segment(sample)) {
        t += segment
        prefixes.add(t)
      }
      window.errors = []
      window.start = () => {
        history.innerHTML =
          '<div class="me">Question</div><section class="from"><p class="busy" role="status"></p></section>'
        window.run = { controller: new AbortController() }
        window.mode = 'Ready'
        const motion = presenter.fieldConversation(
          log,
          $('#question'),
          $,
          () => window.mode,
        )
        const row = $('.busy')
        const cease = motion.thinking(row)
        window.generate = () => {
          window.mode = 'Generating'
          window.dispatchEvent(new Event('intelligence'))
        }
        window.reveal = async () => {
          cease()
          const stream = document.createElement('div')
          stream.className = 'bodytext'
          row.replaceChildren(stream)
          row.removeAttribute('role')
          const monitor = new MutationObserver(() => {
            if (stream.textContent && !prefixes.has(stream.textContent))
              window.errors.push('broken grapheme')
          })
          monitor.observe(stream, {
            characterData: true,
            childList: true,
            subtree: true,
          })
          const task = window.run
          await motion.reveal(stream, { text: sample }, task)
          monitor.disconnect()
          if (task.controller.signal.aborted) return
          motion.beforeCommit()
          row.parentNode.replaceChildren(stream)
          stream.removeAttribute('aria-hidden')
          stream.textContent = sample
          motion.afterCommit()
        }
        $('#cancel').onclick = () => {
          const interrupted = window.run.partial
          window.run.controller.abort()
          presenter.clearReplyMotion(log)
          history.replaceChildren()
          interrupted?.()
        }
      }
      window.measure = () => ({
        text: $('.bodytext')?.textContent.length,
        offset: log.scrollTop,
        gap: log.scrollHeight - log.scrollTop - log.clientHeight,
        latest: $('#latest-reply')?.getBoundingClientRect().width > 0,
      })
      window.up = () => {
        log.dispatchEvent(new WheelEvent('wheel', { deltaY: -180 }))
        log.scrollTop = 0
      }
      window.start()
    })
    assert.equal(await page.locator('.thinking i').count(), 3)
    assert.equal(await page.locator('.thinking').textContent(), 'Thinking')
    await page.evaluate(() => window.generate())
    assert.equal(await page.locator('.thinking').textContent(), 'Generating')
    await page.evaluate(() => {
      window.reveal()
    })
    await page.waitForFunction(() => window.measure().offset > 180)
    assert.ok(await page.evaluate(() => window.measure().gap <= 2))
    const start = await page.evaluate(() => {
      window.up()
      return window.measure()
    })
    await page.waitForFunction(
      (n) => window.measure().text > n + 18,
      start.text,
    )
    assert.ok(
      await page.evaluate(
        () => window.measure().offset <= 1 && window.measure().latest,
      ),
    )
    await page.locator('#latest-reply').click()
    await page.waitForFunction(
      () => window.measure().gap <= 2 && !window.measure().latest,
    )
    await page.locator('#question').fill('Retain my draft')
    await page.locator('#cancel').click()
    assert.equal(
      await page.locator('#question').inputValue(),
      'Retain my draft',
    )
    const partial = await page
      .locator('.interrupted-reply .bodytext')
      .innerText()
    await page.waitForTimeout(160)
    assert.ok(partial.length > 0)
    assert.equal(
      partial,
      await page.locator('.interrupted-reply .bodytext').innerText(),
    )
    await page.evaluate(() => {
      window.start()
      window.reveal()
    })
    await page.waitForFunction(() => window.measure().offset > 120)
    await page.evaluate(() => window.up())
    await page.waitForSelector('.reply-announcement', { state: 'attached' })
    assert.ok(
      await page.evaluate(
        () => window.measure().offset <= 1 && window.measure().latest,
      ),
    )
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.evaluate(async () => {
      window.start()
      await window.reveal()
    })
    assert.ok(
      await page.evaluate(
        () => window.measure().gap <= 1 && !window.measure().latest,
      ),
    )
    assert.deepEqual(await page.evaluate(() => window.errors), [])
    assert.deepEqual(errors, [])
    console.log(
      browser.name(),
      'graphemes, phases, follow, detach, resume, interruption, detached commit and reduced motion passed',
    )
  } finally {
    await b.close()
  }
}
