import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
    hasTouch: true,
  })
  const log = []
  await p.goto(process.env.WF_URL || 'http://127.0.0.1:4191', {
    waitUntil: 'networkidle',
  })
  await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  for (const theme of ['light', 'dark']) {
    // The Studio shell mounts the appearance control in the workspace.
    if (theme === 'dark') {
      await p.evaluate(() => (location.hash = 'chat'))
      await p.tap('#theme:visible, [data-act=theme]:visible')
      await p.waitForFunction(
        () => document.documentElement.dataset.mode === 'dark',
      )
    }
    for (const r of [
      'home',
      'textbooks',
      'modules',
      'prompts',
      'resources',
      'chat',
      'coordinator',
      'playground',
      'settings',
      'module/WF-M09',
      'B01',
      'B04-01',
      'B04-03',
      'B03-01',
      'B12-02',
      'academy',
      'workshop',
      'workshop-0-1',
      'workshop-1-2',
      'workshop-2-3',
      'workshop-2-4',
      'WF-M04',
      'WF-D02',
      'WF-D04',
      'WF-D13',
      'library',
      'WF-M40',
      'learn',
      'practice',
      'compare',
      'macro',
      'vault',
      'council',
      'configuration',
      'orchestration',
      'verification',
    ]) {
      await p.evaluate((id) => (location.hash = id), r)
      await p.waitForTimeout(65)
      const v = await p.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: {
              type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
            },
          })
        ).violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target).slice(0, 3),
        ]),
      )
      if (v.length) console.log(r, JSON.stringify(v))
      log.push({ theme, r, v })
      for (const width of [320, 360, 390, 650, 768, 1024, 1081, 1440]) {
        await p.setViewportSize({ width, height: 844 })
        const overflow = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        )
        if (overflow > 0) console.log('overflow', r, width, overflow)
        assert(overflow <= 0)
      }
      await p.setViewportSize({ width: 390, height: 844 })
    }
  }
  fs.writeFileSync('evidence/access.json', JSON.stringify(log, null, 2))
  assert.equal(log.filter((x) => x.v.length).length, 0)
} finally {
  await b.close()
}
