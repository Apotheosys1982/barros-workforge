// Browser navigation, storage scope and geometry observations. The WebKit
// viewport is an emulation. Physical keyboard and instructional review remain separate.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { join } from 'node:path'

const base = new URL('/', process.env.WF_URL || 'http://127.0.0.1:4317')
const out = process.env.WF_EVIDENCE
if (out) fs.mkdirSync(out, { recursive: true })

for (const engine of [chromium, webkit]) {
  const phone = engine === webkit
  const browser = await engine.launch(phone ? {} : { channel: 'chrome' })
  const viewport = phone
    ? { width: 390, height: 844 }
    : { width: 1300, height: 800 }
  const page = await browser.newPage({
    viewport,
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + ' ' + response.url())
  })
  const shot = async (name) => {
    if (!out) return
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({
      path: join(out, engine.name() + '-entry-' + name + '.png'),
    })
  }
  const visible = (selector) =>
    page.locator(selector).waitFor({ state: 'visible' })
  const route = (hash) => page.waitForURL((url) => url.hash === '#' + hash)
  const field = page.locator('#question')
  const closeReaderChat = async () => {
    await page.click('#reader-close')
    await page.locator('#reader-chat[open]').waitFor({ state: 'detached' })
    await visible('#reader-launch')
  }
  const open = async () => {
    if (await page.isVisible('#reader-chat[open]')) await closeReaderChat()
    if (!(await page.isVisible('#rail'))) await page.click('#menu')
    await visible('#rail #search')
    await page.fill('#rail #search', '')
  }
  const recent = async (scope, title) => {
    await open()
    const item = page.locator(
      '#rail [data-fold="recent"] .chat-item[data-key="' +
        scope +
        '"] [data-thread][title="' +
        title +
        '"]',
    )
    await item.click()
  }
  const id = () => page.evaluate(() => history.state?.wfThread)
  const verifyThread = async (expectedDraft, expectedID) => {
    await page.waitForFunction(
      ([draft, thread]) =>
        document.querySelector('#question')?.value === draft &&
        !!history.state?.wfThread &&
        (!thread || history.state.wfThread === thread),
      [expectedDraft, expectedID],
    )
    const current = await id()
    assert.equal(typeof current, 'string')
    if (expectedID) assert.equal(current, expectedID)
    assert.equal(await field.inputValue(), expectedDraft)
    return current
  }
  const readingView = async (code, draft, thread) => {
    await route('module/' + code)
    await visible('[data-reader="' + code + '"] h1')
    await visible('#reader-launch')
    await page.locator('#reader-chat[open]').waitFor({ state: 'detached' })
    assert.equal(await field.isVisible(), false)
    assert.equal(
      await page.evaluate(() => document.activeElement.id === 'question'),
      false,
    )
    return verifyThread(draft, thread)
  }
  const moduleView = async (code, draft, thread) => {
    await route('module/' + code)
    await visible('#reader-chat[open] #thread-title h1')
    await visible('#reader-chat[open] #question')
    assert.equal(await page.locator('#question').count(), 1)
    return verifyThread(draft, thread)
  }
  const discuss = async (code, draft = '', thread) => {
    const current = await readingView(code, draft, thread)
    if (phone) await page.tap('#reader-launch')
    else await page.click('#reader-launch')
    await moduleView(code, draft, current)
    // On phones the reading overlay must open without summoning the keyboard.
    // Only an explicit editor tap should move focus into the composer.
    if (phone) {
      assert.equal(await page.evaluate(() => document.activeElement.id),'chat-scroll')
      await page.tap('#question')
    }
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'question',
    )
    return current
  }
  const toolView = async (name, draft) => {
    await route(name)
    // Both editors render #intro. Wait for the selected destination's view
    // after the hash changes before comparing its draft.
    await page
      .locator('#rail .work-links a[href="#' + name + '"][aria-current="page"]')
      .waitFor({ state: 'attached' })
    await visible('#intro')
    assert.equal(await field.inputValue(), draft)
    const thread = await id()
    assert.ok(thread)
    return thread
  }
  const geometry = async () => {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    )
    const state = await page.evaluate(() => {
      const v = window.visualViewport
      const rect = (selector) =>
        document.querySelector(selector).getBoundingClientRect()
      const failures = []
      const modal = rect('#reader-chat[open]')
      if (
        Math.abs(modal.top - v.offsetTop) > 2 ||
        Math.abs(modal.left - v.offsetLeft) > 2 ||
        Math.abs(modal.width - v.width) > 2 ||
        Math.abs(modal.height - v.height) > 2
      )
        failures.push({ fullViewport: modal.toJSON() })
      for (const selector of ['#ask', '#question', '#send']) {
        const r = rect(selector)
        if (
          r.width <= 0 ||
          r.height <= 0 ||
          r.left < v.offsetLeft - 1 ||
          r.top < v.offsetTop - 1 ||
          r.right > v.offsetLeft + v.width + 1 ||
          r.bottom > v.offsetTop + v.height + 1
        )
          failures.push({
            selector,
            rect: r.toJSON(),
            height: v.height,
            width: v.width,
          })
        if (
          selector !== '#ask' &&
          !document
            .elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
            ?.closest(selector)
        )
          failures.push({ obscured: selector })
      }
      // A stacked layout shares horizontal space. Detect an actual
      // intersection on both axes, including mirrored layouts.
      const editor = rect('#question'), send = rect('#send')
      if (
        Math.min(editor.right, send.right) - Math.max(editor.left, send.left) > 1 &&
        Math.min(editor.bottom, send.bottom) - Math.max(editor.top, send.top) > 1
      ) failures.push({overlap: [editor.toJSON(), send.toJSON()]})
      if (document.documentElement.scrollWidth > innerWidth + 1)
        failures.push('horizontal overflow')
      return failures
    })
    assert.deepEqual(state, [])
  }
  try {
    await page.goto(base.href)
    await visible('#site h1')
    assert.equal(await field.isVisible(), false)
    assert.ok(await page.isVisible('#site .paths [href="#module/WF-M04"]'))
    assert.ok(await page.isVisible('#site .paths [href="#module/WF-M31"]'))
    await shot('home')
    await page.click('#site .actions a[href="#modules"]')
    await route('modules')
    await visible('#module-search')
    assert.deepEqual(
      await page.locator('#directory-list section > h2').allTextContents(),
      ['Beginner', 'Intermediate', 'Advanced'],
    )
    await page.fill('#module-search', 'PascalCase')
    const macro = page.locator('#directory-list h3 [data-discuss="WF-M04"]')
    const macroTitle = await macro.innerText()
    assert.equal(
      await page.locator('#directory-list h3 [data-discuss="WF-M31"]').count(),
      0,
    )
    await shot('search')
    await macro.click()
    const first = await discuss('WF-M04')
    assert.equal(await page.innerText('#thread-title h1'), macroTitle)
    await geometry()
    const draftA = 'Create a shortcut for rehearsal notes.'
    const draftB = 'Keep only the practical steps.\nAdd a version date.'
    const draftC = 'Compare two sites for a community garden.'
    const coordinatorDraft = 'I need a design brief for my colleague.'
    const chatDraft = 'Explain the difference between frost and dew.'
    await field.fill(draftA)
    await open()
    await page.fill('#rail #search', 'macro prompting')
    await page.click('#rail [data-discuss="WF-M04"]:visible')
    const second = await discuss('WF-M04')
    assert.notEqual(second, first)
    await field.fill(draftB)
    await geometry()
    if (phone) {
      await page.setViewportSize({ width: viewport.width, height: 430 })
      await page.waitForFunction(() =>
        document.body.classList.contains('short-view'),
      )
      await geometry()
      assert.equal(await field.inputValue(), draftB)
      await shot('short-view')
      await page.setViewportSize(viewport)
      await page.waitForFunction(
        () => !document.body.classList.contains('short-view'),
      )
    }
    await open()
    await page.fill('#rail #search', 'council')
    const council = page
      .locator('#rail [data-discuss="WF-M31"]:visible')
      .first()
    const councilTitle = await council.innerText()
    await council.click()
    const third = await discuss('WF-M31')
    assert.equal(new Set([first, second, third]).size, 3)
    assert.equal(await page.innerText('#thread-title h1'), councilTitle)
    assert.notEqual(macroTitle, councilTitle)
    await field.fill(draftC)
    await shot('council')
    // First traverse only the chat layer. Then visit different threads with
    // the same URL. Inspecting them must not truncate the forward stack.
    await page.goBack()
    await readingView('WF-M31', draftC, third)
    await page.goForward()
    await moduleView('WF-M31', draftC, third)
    await page.goBack()
    await readingView('WF-M31', draftC, third)
    await page.goBack()
    await readingView('WF-M04', draftB, second)
    await page.goBack()
    await readingView('WF-M04', draftA, first)
    await page.goForward()
    await readingView('WF-M04', draftB, second)
    await page.goForward()
    await readingView('WF-M31', draftC, third)
    await recent('WF-M04', draftA)
    await moduleView('WF-M04', draftA, first)
    await closeReaderChat()
    await readingView('WF-M04', draftA, first)
    await shot('reading')
    await discuss('WF-M04', draftA, first)
    await geometry()
    await open()
    await page.click('#rail .coord')
    const coordinatorID = await toolView('coordinator', '')
    await field.fill(coordinatorDraft)
    await open()
    await page.click('#rail .work-links a[href="#chat"]')
    const chatID = await toolView('chat', '')
    assert.equal(new Set([first, second, third, coordinatorID, chatID]).size, 5)
    await field.fill(chatDraft)
    await recent('tool:coordinator', coordinatorDraft)
    assert.equal(await toolView('coordinator', coordinatorDraft), coordinatorID)
    await recent('tool:chat', chatDraft)
    assert.equal(await toolView('chat', chatDraft), chatID)
    await recent('WF-M04', draftB.replace('\n', ' '))
    await moduleView('WF-M04', draftB, second)
    await open()
    await shot('recent')
    await page.click('#rail .brand [href="#home"]')
    await visible('#site h1')
    assert.equal(await field.isVisible(), false)
    await page.goBack()
    await discuss('WF-M04', draftB, second)
    await geometry()
    await shot('resumed')
    assert.deepEqual(errors, [])
    console.log(
      JSON.stringify({
        browser: engine.name(),
        viewport,
        observed:
          'Home, directory, reading first, dedicated module chats, same-URL thread and dialog history, Recent draft restoration, reading, Coordinator and Chat isolation, composer bounds and Home return',
      }),
    )
  } catch (error) {
    await shot('failure').catch(() => {})
    console.error({
      url: page.url(),
      errors,
      thread: await id().catch(() => null),
    })
    throw error
  } finally {
    await browser.close()
  }
}
